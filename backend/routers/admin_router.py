import datetime
import json
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth
import anomaly_engine
from services import gemini_service

router = APIRouter(prefix="/api/v1/admin", tags=["Government/Admin"])


@router.get("/districts", response_model=List[schemas.DistrictHealthOut])
def get_district_health_overview(
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    districts = db.query(models.District).all()
    results = []
    now = datetime.datetime.utcnow()

    for d in districts:
        project_ids = [p.id for p in d.projects]
        officer_ids = [u.id for u in d.users if u.role == "officer"]

        open_high_flags = db.query(models.AnomalyFlag).filter(
            models.AnomalyFlag.resolved == False,
            models.AnomalyFlag.severity == "high",
            (models.AnomalyFlag.project_id.in_(project_ids) if project_ids else False) |
            (models.AnomalyFlag.officer_id.in_(officer_ids) if officer_ids else False),
        ).count()

        active_complaints = db.query(models.Complaint).filter(
            models.Complaint.status != "resolved",
            (models.Complaint.district_id == d.id) |
            models.Complaint.project.has(district_id=d.id) |
            models.Complaint.citizen.has(district_id=d.id)
        ).all()

        if active_complaints:
            backlog_days = [
                max(0.0, (now - c.created_at).total_seconds() / 86400.0)
                for c in active_complaints
            ]
            avg_backlog = sum(backlog_days) / len(backlog_days)
        else:
            avg_backlog = 0.0

        total_budget_alloc = sum(p.budget_allocated for p in d.projects)
        total_budget_util = sum(p.budget_utilized for p in d.projects)

        all_complaints = db.query(models.Complaint).filter(
            (models.Complaint.district_id == d.id) |
            models.Complaint.project.has(district_id=d.id) |
            models.Complaint.citizen.has(district_id=d.id)
        ).all()
        resolved_count = sum(1 for c in all_complaints if c.status == "resolved")

        # Get latest cached insight
        latest_insight = db.query(models.DistrictInsight).filter(
            models.DistrictInsight.district_id == d.id
        ).order_by(models.DistrictInsight.generated_at.desc()).first()

        results.append(schemas.DistrictHealthOut(
            district_id=d.id,
            name=d.name,
            state=d.state,
            health_score=d.health_score if d.health_score is not None else 100.0,
            open_high_severity_flags=open_high_flags,
            avg_complaint_backlog_days=round(avg_backlog, 1),
            total_projects=len(d.projects),
            total_budget_allocated=total_budget_alloc,
            total_budget_utilized=total_budget_util,
            total_complaints=len(all_complaints),
            resolved_complaints=resolved_count,
            ai_insight=latest_insight.summary_text if latest_insight else None,
        ))

    return results


@router.get("/districts/{district_id}/insight", response_model=schemas.DistrictInsightOut)
def get_district_insight(
    district_id: int,
    force_refresh: bool = False,
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    district = db.query(models.District).filter(models.District.id == district_id).first()
    if not district:
        raise HTTPException(status_code=404, detail="District not found")

    now = datetime.datetime.utcnow()
    # Check cache (valid if generated within 24 hours)
    if not force_refresh:
        cached = db.query(models.DistrictInsight).filter(
            models.DistrictInsight.district_id == district_id,
            models.DistrictInsight.generated_at >= now - datetime.timedelta(hours=24),
        ).order_by(models.DistrictInsight.generated_at.desc()).first()

        if cached:
            return schemas.DistrictInsightOut(
                id=cached.id,
                district_id=cached.district_id,
                district_name=district.name,
                summary_text=cached.summary_text,
                period=cached.period,
                generated_at=cached.generated_at,
            )

    # Aggregate stats for Gemini
    all_complaints = db.query(models.Complaint).filter(
        (models.Complaint.district_id == district_id) |
        models.Complaint.project.has(district_id=district_id) |
        models.Complaint.citizen.has(district_id=district_id)
    ).all()

    category_counts = {}
    for c in all_complaints:
        category_counts[c.category] = category_counts.get(c.category, 0) + 1

    resolved_count = sum(1 for c in all_complaints if c.status == "resolved")
    res_rate = round(resolved_count / len(all_complaints) * 100, 1) if all_complaints else 100.0

    stats = {
        "health_score": district.health_score,
        "total_projects": len(district.projects),
        "total_budget_allocated": sum(p.budget_allocated for p in district.projects),
        "total_budget_utilized": sum(p.budget_utilized for p in district.projects),
        "total_complaints": len(all_complaints),
        "resolution_rate": res_rate,
        "category_breakdown": category_counts,
    }

    # Call Gemini Pro/Flash
    summary_text = gemini_service.generate_district_insight(district.name, stats)

    insight_entry = models.DistrictInsight(
        district_id=district.id,
        summary_text=summary_text,
        period="weekly",
        generated_at=now,
    )
    db.add(insight_entry)
    db.commit()
    db.refresh(insight_entry)

    return schemas.DistrictInsightOut(
        id=insight_entry.id,
        district_id=insight_entry.district_id,
        district_name=district.name,
        summary_text=insight_entry.summary_text,
        period=insight_entry.period,
        generated_at=insight_entry.generated_at,
    )


@router.get("/overview/briefing", response_model=schemas.GlobalOverviewBriefingOut)
def get_global_overview_briefing(
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    districts = db.query(models.District).all()
    projects = db.query(models.Project).all()
    all_complaints = db.query(models.Complaint).all()
    unresolved_flags = db.query(models.AnomalyFlag).filter(models.AnomalyFlag.resolved == False).all()

    health_scores = [d.health_score for d in districts if d.health_score is not None]
    avg_health = round(sum(health_scores) / len(health_scores), 1) if health_scores else 85.0
    resolved_complaints = sum(1 for c in all_complaints if c.status == "resolved")

    critical_districts = [d.name for d in districts if d.health_score is not None and d.health_score < 70]

    stats_payload = {
        "total_districts": len(districts),
        "avg_health_score": avg_health,
        "total_projects": len(projects),
        "total_complaints": len(all_complaints),
        "resolved_complaints": resolved_complaints,
        "unresolved_anomalies": len(unresolved_flags),
        "critical_districts": critical_districts,
    }

    briefing_text = gemini_service.generate_global_overview_briefing(stats_payload)

    return schemas.GlobalOverviewBriefingOut(
        briefing=briefing_text,
        generated_at=datetime.datetime.utcnow(),
        stats=stats_payload,
    )


@router.get("/projects/at-risk", response_model=List[schemas.AtRiskProjectOut])
def get_at_risk_projects(
    limit: int = 5,
    current_user: models.User = Depends(auth.require_role(["government", "officer"])),
    db: Session = Depends(get_db),
):
    projects = db.query(models.Project).all()
    results = []
    now = datetime.datetime.utcnow()

    for p in projects:
        open_c = db.query(models.Complaint).filter(
            models.Complaint.project_id == p.id,
            models.Complaint.status != "resolved",
        ).count()

        latest_log = db.query(models.ProgressLog).filter(
            models.ProgressLog.project_id == p.id
        ).order_by(models.ProgressLog.created_at.desc()).first()

        days_stagnant = int((now - latest_log.created_at).total_seconds() / 86400.0) if latest_log else 14

        # Check budget variance
        alloc = p.budget_allocated or 1.0
        util = p.budget_utilized or 0.0
        util_pct = (util / alloc) * 100.0
        prog = p.progress_percent or 0.0

        risk_score = 20.0
        reason = "Project execution proceeding normally"
        risk_level = "low"

        if util_pct > prog + 15:
            risk_score = 88.0
            risk_level = "high"
            reason = f"Budget overrun alert ({round(util_pct)}% spent vs {round(prog)}% progress)"
        elif open_c >= 2:
            risk_score = 75.0
            risk_level = "high" if open_c >= 4 else "medium"
            reason = f"{open_c} active citizen grievances linked"
        elif days_stagnant > 20 and prog < 100:
            risk_score = 65.0
            risk_level = "medium"
            reason = f"Delayed milestone logs ({days_stagnant} days stagnant)"
        elif util_pct > 80 and prog < 70:
            risk_score = 60.0
            risk_level = "medium"
            reason = "Approaching budget allocation limit"

        # Match category icon hints
        cat = "infrastructure"
        title_l = p.title.lower()
        if "water" in title_l or "drainage" in title_l or "culvert" in title_l:
            cat = "water"
        elif "park" in title_l or "green" in title_l:
            cat = "park"
        elif "transit" in title_l or "bus" in title_l or "road" in title_l or "highway" in title_l:
            cat = "commute"

        results.append(schemas.AtRiskProjectOut(
            id=p.id,
            title=p.title,
            district_id=p.district_id,
            district_name=p.district.name if p.district else "District",
            risk_score=risk_score,
            risk_level=risk_level,
            reason=reason,
            progress_percent=prog,
            budget_allocated=alloc,
            budget_utilized=util,
            delayed_days=days_stagnant if days_stagnant > 7 else 0,
            category=cat,
        ))

    # Sort descending by risk score
    results.sort(key=lambda x: x.risk_score, reverse=True)
    return results[:limit]


@router.get("/officers", response_model=schemas.OfficerPerformanceListOut)
def get_officer_performance_matrix(
    search: Optional[str] = None,
    district_id: Optional[int] = None,
    sort_by: Optional[str] = "resolution_rate",
    sort_dir: Optional[str] = "desc",
    page: int = 1,
    page_size: int = 10,
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    query = db.query(models.User).filter(models.User.role == "officer")
    if district_id:
        query = query.filter(models.User.district_id == district_id)

    officers = query.all()
    all_rows = []
    now = datetime.datetime.utcnow()

    for off in officers:
        assigned = db.query(models.Complaint).filter(models.Complaint.assigned_officer_id == off.id).all()
        resolved = [c for c in assigned if c.status == "resolved"]

        res_rate = (len(resolved) / len(assigned) * 100) if assigned else 100.0

        durations = [
            (c.resolved_at - c.created_at).total_seconds() / 86400.0
            for c in resolved
            if c.resolved_at and c.created_at
        ]
        avg_turnaround = (sum(durations) / len(durations)) if durations else 0.0

        pending_7_days = sum(
            1 for c in assigned
            if c.status != "resolved" and (now - c.created_at).total_seconds() > (7 * 86400)
        )

        badge_num = f"Badge #{1000 + off.id * 137}"

        row = schemas.OfficerStatsOut(
            officer_id=off.id,
            name=off.name,
            email=off.email,
            badge_number=badge_num,
            photo_url=None,
            district_id=off.district_id,
            district_name=off.district.name if off.district else None,
            assigned_count=len(assigned),
            resolved_count=len(resolved),
            resolution_rate=round(res_rate, 1),
            avg_response_time_days=round(avg_turnaround, 1),
            pending_over_7_days=pending_7_days,
        )
        all_rows.append(row)

    # Filter by search term
    if search:
        s_lower = search.strip().lower()
        all_rows = [
            r for r in all_rows
            if s_lower in r.name.lower() or s_lower in r.email.lower() or s_lower in (r.badge_number or "").lower() or s_lower in (r.district_name or "").lower()
        ]

    # Sort
    reverse = (sort_dir or "desc").lower() == "desc"
    if sort_by == "name" or sort_by == "officer":
        all_rows.sort(key=lambda x: x.name.lower(), reverse=reverse)
    elif sort_by == "avg_response":
        all_rows.sort(key=lambda x: x.avg_response_time_days, reverse=reverse)
    elif sort_by == "pending":
        all_rows.sort(key=lambda x: x.pending_over_7_days, reverse=reverse)
    else:
        all_rows.sort(key=lambda x: x.resolution_rate, reverse=reverse)

    total = len(all_rows)
    total_pages = max(1, (total + page_size - 1) // page_size)
    page_clamped = max(1, min(page, total_pages))
    start_idx = (page_clamped - 1) * page_size
    page_items = all_rows[start_idx : start_idx + page_size]

    avg_res_overall = round(sum(r.resolution_rate for r in all_rows) / total, 1) if total else 0.0

    return schemas.OfficerPerformanceListOut(
        items=page_items,
        total=total,
        page=page_clamped,
        page_size=page_size,
        total_pages=total_pages,
        avg_resolution_rate=avg_res_overall,
    )


@router.get("/anomalies", response_model=List[schemas.AnomalyFlagOut])
def get_all_anomalies(
    resolved: Optional[bool] = None,
    severity: Optional[str] = None,
    flag_type: Optional[str] = None,
    search: Optional[str] = None,
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    query = db.query(models.AnomalyFlag)
    if resolved is not None:
        query = query.filter(models.AnomalyFlag.resolved == resolved)
    if severity and severity.lower() != "all":
        query = query.filter(models.AnomalyFlag.severity == severity.lower())
    if flag_type and flag_type.lower() != "all":
        query = query.filter(models.AnomalyFlag.flag_type == flag_type.lower())

    flags = query.order_by(models.AnomalyFlag.created_at.desc()).all()
    results = []
    for f in flags:
        res_admin_name = f.resolved_by.name if f.resolved_by else ("Admin" if f.resolved else None)
        item = schemas.AnomalyFlagOut(
            id=f.id,
            project_id=f.project_id,
            project_title=f.project.title if f.project else None,
            officer_id=f.officer_id,
            officer_name=f.officer.name if f.officer else None,
            flag_type=f.flag_type,
            details=f.details,
            ai_explanation=f.ai_explanation,
            severity=f.severity,
            created_at=f.created_at,
            resolved=f.resolved,
            resolved_at=f.resolved_at,
            resolved_by_id=f.resolved_by_id,
            resolved_by_name=res_admin_name,
        )

        if search:
            s_l = search.strip().lower()
            match = (
                s_l in str(f.id)
                or s_l in (f.flag_type or "").lower()
                or s_l in (item.project_title or "").lower()
                or s_l in (item.officer_name or "").lower()
                or s_l in (f.ai_explanation or "").lower()
            )
            if not match:
                continue

        results.append(item)

    return results


@router.patch("/anomalies/{anomaly_id}/resolve", response_model=schemas.AnomalyFlagOut)
def resolve_anomaly(
    anomaly_id: int,
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    flag = db.query(models.AnomalyFlag).filter(models.AnomalyFlag.id == anomaly_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Anomaly flag not found")

    flag.resolved = True
    flag.resolved_at = datetime.datetime.utcnow()
    flag.resolved_by_id = current_user.id
    db.commit()
    db.refresh(flag)

    if flag.project and flag.project.district_id:
        anomaly_engine.recalculate_district_health(flag.project.district_id, db)

    return schemas.AnomalyFlagOut(
        id=flag.id,
        project_id=flag.project_id,
        project_title=flag.project.title if flag.project else None,
        officer_id=flag.officer_id,
        officer_name=flag.officer.name if flag.officer else None,
        flag_type=flag.flag_type,
        details=flag.details,
        ai_explanation=flag.ai_explanation,
        severity=flag.severity,
        created_at=flag.created_at,
        resolved=flag.resolved,
        resolved_at=flag.resolved_at,
        resolved_by_id=flag.resolved_by_id,
        resolved_by_name=current_user.name,
    )


@router.post("/run-anomaly-scan")
def trigger_anomaly_scan(
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    anomaly_engine.run_full_anomaly_scan(db)
    return {"message": "Comprehensive surveillance scan completed across all districts and projects."}


@router.get("/projects/{project_id}/risk-forecast", response_model=schemas.ProjectRiskForecastOut)
def get_project_risk_forecast(
    project_id: int,
    current_user: models.User = Depends(auth.require_role(["government", "officer"])),
    db: Session = Depends(get_db),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    open_complaints = db.query(models.Complaint).filter(
        models.Complaint.project_id == project.id,
        models.Complaint.status != "resolved",
    ).count()

    latest_log = db.query(models.ProgressLog).filter(
        models.ProgressLog.project_id == project.id
    ).order_by(models.ProgressLog.created_at.desc()).first()

    now = datetime.datetime.utcnow()
    days_stagnant = int((now - latest_log.created_at).total_seconds() / 86400.0) if latest_log else 14

    features = {
        "title": project.title,
        "budget_allocated": project.budget_allocated,
        "budget_utilized": project.budget_utilized,
        "progress_percent": project.progress_percent,
        "open_complaints_count": open_complaints,
        "days_since_last_log": days_stagnant,
    }

    prediction = gemini_service.predict_project_risk(features)

    return schemas.ProjectRiskForecastOut(
        project_id=project.id,
        title=project.title,
        risk_score=prediction["risk_score"],
        risk_level=prediction["risk_level"],
        risk_factors=prediction["risk_factors"],
        recommendation=prediction.get("recommendation"),
    )


@router.get("/projects/{project_id}/audit-trail", response_model=schemas.ProjectAuditTrailOut)
def get_project_audit_trail(
    project_id: int,
    current_user: models.User = Depends(auth.require_role(["government"])),
    db: Session = Depends(get_db),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    logs = db.query(models.ProgressLog).filter(models.ProgressLog.project_id == project_id).order_by(models.ProgressLog.created_at.asc()).all()
    complaints = db.query(models.Complaint).filter(models.Complaint.project_id == project_id).order_by(models.Complaint.created_at.asc()).all()
    anomalies = db.query(models.AnomalyFlag).filter(models.AnomalyFlag.project_id == project_id).order_by(models.AnomalyFlag.created_at.asc()).all()

    # Risk forecast
    open_c = sum(1 for c in complaints if c.status != "resolved")
    features = {
        "title": project.title,
        "budget_allocated": project.budget_allocated,
        "budget_utilized": project.budget_utilized,
        "progress_percent": project.progress_percent,
        "open_complaints_count": open_c,
        "days_since_last_log": 12,
    }
    risk_pred = gemini_service.predict_project_risk(features)
    risk_forecast_out = schemas.ProjectRiskForecastOut(
        project_id=project.id,
        title=project.title,
        risk_score=risk_pred["risk_score"],
        risk_level=risk_pred["risk_level"],
        risk_factors=risk_pred["risk_factors"],
        recommendation=risk_pred.get("recommendation"),
    )

    proj_out = schemas.ProjectOut(
        id=project.id,
        title=project.title,
        description=project.description,
        district_id=project.district_id,
        district_name=project.district.name if project.district else None,
        ward=project.ward,
        budget_allocated=project.budget_allocated,
        budget_utilized=project.budget_utilized,
        contractor_name=project.contractor_name,
        status=project.status,
        progress_percent=project.progress_percent,
        start_date=project.start_date,
        expected_end_date=project.expected_end_date,
        created_by=project.created_by,
        created_at=project.created_at,
        complaint_count=len(complaints),
        open_complaints_count=open_c,
        anomaly_flags_count=len(anomalies),
        risk_score=risk_pred["risk_score"],
        risk_level=risk_pred["risk_level"],
    )

    logs_out = [
        schemas.ProgressLogOut(
            id=l.id,
            project_id=l.project_id,
            officer_id=l.officer_id,
            officer_name=l.officer.name if l.officer else None,
            progress_percent=l.progress_percent,
            fund_utilized_at_log=l.fund_utilized_at_log,
            note=l.note,
            ai_summary=l.ai_summary,
            photo_url=l.photo_url,
            created_at=l.created_at,
        )
        for l in logs
    ]

    complaints_out = [
        schemas.ComplaintOut(
            id=c.id,
            tracking_id=c.tracking_id,
            citizen_id=c.citizen_id,
            citizen_name=c.citizen.name if c.citizen else (f"Citizen ({c.contact_phone})" if c.contact_phone else "Public Citizen"),
            contact_phone=c.contact_phone,
            district_id=c.district_id,
            district_name=c.district.name if c.district else (c.project.district.name if c.project and c.project.district else None),
            project_id=c.project_id,
            project_title=project.title,
            category=c.category,
            description=c.description,
            original_description=c.original_description,
            photo_url=c.photo_url,
            latitude=c.latitude,
            longitude=c.longitude,
            status=c.status,
            assigned_officer_id=c.assigned_officer_id,
            assigned_officer_name=c.assigned_officer.name if c.assigned_officer else None,
            ai_severity=c.ai_severity,
            ai_detected_issue=c.ai_detected_issue,
            duplicate_of_id=c.duplicate_of_id,
            duplicate_count=c.duplicate_count,
            is_duplicate=c.duplicate_of_id is not None,
            created_at=c.created_at,
            resolved_at=c.resolved_at,
            resolution_photo_url=c.resolution_photo_url,
            resolution_remarks=c.resolution_remarks,
        )
        for c in complaints
    ]

    anomalies_out = [
        schemas.AnomalyFlagOut(
            id=a.id,
            project_id=a.project_id,
            project_title=project.title,
            officer_id=a.officer_id,
            officer_name=a.officer.name if a.officer else None,
            flag_type=a.flag_type,
            details=a.details,
            ai_explanation=a.ai_explanation,
            severity=a.severity,
            created_at=a.created_at,
            resolved=a.resolved,
            resolved_at=a.resolved_at,
        )
        for a in anomalies
    ]

    return schemas.ProjectAuditTrailOut(
        project=proj_out,
        progress_logs=logs_out,
        complaints=complaints_out,
        anomalies=anomalies_out,
        risk_forecast=risk_forecast_out,
    )

import json
import math
import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
import models
from services import gemini_service


def check_project_anomalies(project_id: int, db: Session) -> List[models.AnomalyFlag]:
    """
    Checks rules 1 & 2 for a specific project:
    1. budget_progress_mismatch: budget_utilized / budget_allocated > 0.85 AND progress_percent < 50
    2. completed_with_open_complaints: Project.status == "completed" AND any linked Complaint.status != "resolved"
    """
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        return []

    created_flags = []

    # Rule 1: Budget-Progress Mismatch
    if project.budget_allocated and project.budget_allocated > 0:
        ratio = project.budget_utilized / project.budget_allocated
        if ratio > 0.85 and project.progress_percent < 50:
            existing = db.query(models.AnomalyFlag).filter(
                models.AnomalyFlag.project_id == project.id,
                models.AnomalyFlag.flag_type == "budget_progress_mismatch",
                models.AnomalyFlag.resolved == False,
            ).first()

            if not existing:
                details_obj = {
                    "budget_allocated": project.budget_allocated,
                    "budget_utilized": project.budget_utilized,
                    "fund_ratio_percent": round(ratio * 100, 2),
                    "progress_percent": project.progress_percent,
                    "message": f"Fund utilization is {round(ratio*100, 1)}% while progress is only {project.progress_percent}%. High financial divergence risk.",
                }
                details_json = json.dumps(details_obj)

                # Generate AI explanation
                ai_exp = gemini_service.explain_anomaly(
                    "budget_progress_mismatch",
                    details_json,
                    {"project_title": project.title, "district": project.district.name if project.district else "District"},
                )

                flag = models.AnomalyFlag(
                    project_id=project.id,
                    officer_id=project.created_by,
                    flag_type="budget_progress_mismatch",
                    details=details_json,
                    ai_explanation=ai_exp,
                    severity="high",
                    created_at=datetime.datetime.utcnow(),
                    resolved=False,
                )
                db.add(flag)
                created_flags.append(flag)

    # Rule 2: Completed with Open Complaints
    if project.status == "completed":
        open_complaints = db.query(models.Complaint).filter(
            models.Complaint.project_id == project.id,
            models.Complaint.status != "resolved",
        ).all()

        if open_complaints:
            existing = db.query(models.AnomalyFlag).filter(
                models.AnomalyFlag.project_id == project.id,
                models.AnomalyFlag.flag_type == "completed_with_open_complaints",
                models.AnomalyFlag.resolved == False,
            ).first()

            if not existing:
                details_obj = {
                    "open_complaint_ids": [c.id for c in open_complaints],
                    "open_count": len(open_complaints),
                    "message": f"Project marked completed but has {len(open_complaints)} unresolved citizen complaint(s).",
                }
                details_json = json.dumps(details_obj)

                ai_exp = gemini_service.explain_anomaly(
                    "completed_with_open_complaints",
                    details_json,
                    {"project_title": project.title, "district": project.district.name if project.district else "District"},
                )

                flag = models.AnomalyFlag(
                    project_id=project.id,
                    officer_id=project.created_by,
                    flag_type="completed_with_open_complaints",
                    details=details_json,
                    ai_explanation=ai_exp,
                    severity="high",
                    created_at=datetime.datetime.utcnow(),
                    resolved=False,
                )
                db.add(flag)
                created_flags.append(flag)

    db.commit()
    if project.district_id:
        recalculate_district_health(project.district_id, db)
    return created_flags


def check_all_officer_outliers(district_id: Optional[int], db: Session) -> List[models.AnomalyFlag]:
    """
    Rule 3: officer_outlier_response_time
    Compute average resolution time per officer, flag officers whose average
    is > 2 standard deviations above district mean.
    """
    districts = [district_id] if district_id else [d.id for d in db.query(models.District).all()]
    new_flags = []

    for dist_id in districts:
        officers = db.query(models.User).filter(
            models.User.role == "officer",
            models.User.district_id == dist_id,
        ).all()

        if len(officers) < 3:
            continue

        officer_avg_times = {}
        for off in officers:
            resolved_complaints = db.query(models.Complaint).filter(
                models.Complaint.assigned_officer_id == off.id,
                models.Complaint.status == "resolved",
                models.Complaint.resolved_at != None,
            ).all()

            if resolved_complaints:
                durations = [
                    (c.resolved_at - c.created_at).total_seconds() / 86400.0
                    for c in resolved_complaints
                ]
                officer_avg_times[off.id] = sum(durations) / len(durations)
            else:
                pending = db.query(models.Complaint).filter(
                    models.Complaint.assigned_officer_id == off.id,
                    models.Complaint.status != "resolved",
                ).all()
                if pending:
                    now = datetime.datetime.utcnow()
                    ages = [(now - c.created_at).total_seconds() / 86400.0 for c in pending]
                    officer_avg_times[off.id] = sum(ages) / len(ages)

        if not officer_avg_times:
            continue

        times = list(officer_avg_times.values())
        mean_time = sum(times) / len(times)
        variance = sum((x - mean_time) ** 2 for x in times) / len(times)
        std_dev = math.sqrt(variance)

        threshold = mean_time + (2 * std_dev) if std_dev > 0.5 else mean_time + 5.0

        for off_id, avg_t in officer_avg_times.items():
            if avg_t > threshold and avg_t > 7.0:
                existing = db.query(models.AnomalyFlag).filter(
                    models.AnomalyFlag.officer_id == off_id,
                    models.AnomalyFlag.flag_type == "officer_outlier_response_time",
                    models.AnomalyFlag.resolved == False,
                ).first()

                if not existing:
                    off_user = db.query(models.User).filter(models.User.id == off_id).first()
                    details_obj = {
                        "officer_avg_days": round(avg_t, 2),
                        "district_mean_days": round(mean_time, 2),
                        "std_dev_days": round(std_dev, 2),
                        "message": f"Officer average resolution/backlog time ({round(avg_t, 1)} days) is >2σ higher than district mean ({round(mean_time, 1)} days).",
                    }
                    details_json = json.dumps(details_obj)

                    ai_exp = gemini_service.explain_anomaly(
                        "officer_outlier_response_time",
                        details_json,
                        {"officer_name": off_user.name if off_user else "Officer", "district": off_user.district.name if off_user and off_user.district else "District"},
                    )

                    flag = models.AnomalyFlag(
                        project_id=None,
                        officer_id=off_id,
                        flag_type="officer_outlier_response_time",
                        details=details_json,
                        ai_explanation=ai_exp,
                        severity="medium",
                        created_at=datetime.datetime.utcnow(),
                        resolved=False,
                    )
                    db.add(flag)
                    new_flags.append(flag)

    db.commit()
    return new_flags


def recalculate_district_health(district_id: int, db: Session) -> float:
    """
    Computes District.health_score:
    100 - (open_high_severity_flags * 15) - (avg_complaint_backlog_days * 0.5), clamped 0-100.
    """
    district = db.query(models.District).filter(models.District.id == district_id).first()
    if not district:
        return 100.0

    project_ids = [p.id for p in district.projects]
    officer_ids = [u.id for u in district.users if u.role == "officer"]

    open_high_flags = db.query(models.AnomalyFlag).filter(
        models.AnomalyFlag.resolved == False,
        models.AnomalyFlag.severity == "high",
        (models.AnomalyFlag.project_id.in_(project_ids) if project_ids else False) |
        (models.AnomalyFlag.officer_id.in_(officer_ids) if officer_ids else False),
    ).count()

    active_complaints = db.query(models.Complaint).filter(
        models.Complaint.status != "resolved",
        (models.Complaint.district_id == district_id) |
        models.Complaint.project.has(district_id=district_id) |
        models.Complaint.citizen.has(district_id=district_id)
    ).all()

    now = datetime.datetime.utcnow()
    if active_complaints:
        backlog_days = [
            max(0.0, (now - c.created_at).total_seconds() / 86400.0)
            for c in active_complaints
        ]
        avg_backlog = sum(backlog_days) / len(backlog_days)
    else:
        avg_backlog = 0.0

    raw_score = 100.0 - (open_high_flags * 15.0) - (avg_backlog * 0.5)
    health_score = round(max(0.0, min(100.0, raw_score)), 1)

    district.health_score = health_score
    db.commit()
    return health_score


def run_full_anomaly_scan(db: Session):
    """Runs complete rule checks across all projects, officers, and districts."""
    projects = db.query(models.Project).all()
    for p in projects:
        check_project_anomalies(p.id, db)

    check_all_officer_outliers(None, db)

    districts = db.query(models.District).all()
    for d in districts:
        recalculate_district_health(d.id, db)

import os
import uuid
import datetime
import json
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth
import anomaly_engine
from services import gemini_service

router = APIRouter(prefix="/api/v1", tags=["Officer"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.get("/complaints/assigned", response_model=List[schemas.ComplaintOut])
def get_assigned_complaints(
    status_filter: Optional[str] = None,
    current_user: models.User = Depends(auth.require_role(["officer", "government"])),
    db: Session = Depends(get_db),
):
    query = db.query(models.Complaint)
    if current_user.role == "officer":
        query = query.filter(models.Complaint.assigned_officer_id == current_user.id)

    if status_filter and status_filter.strip():
        query = query.filter(models.Complaint.status == status_filter.strip())

    complaints = query.all()

    # Sort in memory by AI severity (High > Medium > Low), then creation date
    severity_order = {"high": 3, "medium": 2, "low": 1}
    complaints.sort(
        key=lambda c: (
            severity_order.get((c.ai_severity or "medium").lower(), 2),
            c.created_at or datetime.datetime.min
        ),
        reverse=True,
    )

    results = []
    for c in complaints:
        results.append(schemas.ComplaintOut(
            id=c.id,
            tracking_id=c.tracking_id,
            citizen_id=c.citizen_id,
            citizen_name=c.citizen.name if c.citizen else (f"Citizen ({c.contact_phone})" if c.contact_phone else "Public Citizen"),
            contact_phone=c.contact_phone,
            district_id=c.district_id,
            district_name=c.district.name if c.district else (c.project.district.name if c.project and c.project.district else None),
            project_id=c.project_id,
            project_title=c.project.title if c.project else None,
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
        ))
    return results


@router.patch("/complaints/{complaint_id}/status", response_model=schemas.ComplaintOut)
async def update_complaint_status(
    complaint_id: int,
    status: str = Form(...),
    resolution_remarks: Optional[str] = Form(None),
    resolution_photo: Optional[UploadFile] = File(None),
    current_user: models.User = Depends(auth.require_role(["officer", "government"])),
    db: Session = Depends(get_db),
):
    complaint = db.query(models.Complaint).filter(models.Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if current_user.role == "officer" and complaint.assigned_officer_id != current_user.id:
        # allow re-assigning or operating if in same district
        if complaint.assigned_officer_id is None:
            complaint.assigned_officer_id = current_user.id

    valid_statuses = ["submitted", "under_review", "in_progress", "resolved"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {valid_statuses}")

    complaint.status = status
    if resolution_remarks:
        complaint.resolution_remarks = resolution_remarks

    resolution_bytes = None
    if resolution_photo and resolution_photo.filename:
        ext = os.path.splitext(resolution_photo.filename)[1].lower() or ".jpg"
        unique_name = f"resolution_{uuid.uuid4().hex[:10]}{ext}"
        filepath = os.path.join(UPLOAD_DIR, unique_name)
        resolution_bytes = await resolution_photo.read()
        with open(filepath, "wb") as f:
            f.write(resolution_bytes)
        complaint.resolution_photo_url = f"/uploads/{unique_name}"

    if status == "resolved":
        complaint.resolved_at = datetime.datetime.utcnow()

        # AI Feature 5: Resolution Quality Check
        if resolution_bytes:
            before_bytes = None
            if complaint.photo_url:
                local_photo_path = os.path.join(
                    os.path.dirname(os.path.dirname(__file__)),
                    complaint.photo_url.lstrip("/")
                )
                if os.path.exists(local_photo_path):
                    try:
                        with open(local_photo_path, "rb") as pf:
                            before_bytes = pf.read()
                    except Exception:
                        pass

            verification = gemini_service.compare_resolution_photos(
                before_bytes, resolution_bytes, complaint.description
            )

            # If AI flags concern, auto-create an AnomalyFlag (non-blocking)
            if verification.get("flags_concern"):
                details_obj = {
                    "complaint_id": complaint.id,
                    "confidence": verification.get("resolved_confidence"),
                    "ai_assessment": verification.get("ai_assessment"),
                    "message": "AI resolution quality audit flagged potential mismatch between reported defect and resolution proof.",
                }
                details_json = json.dumps(details_obj)
                ai_exp = gemini_service.explain_anomaly(
                    "unverified_resolution",
                    details_json,
                    {"complaint_id": complaint.id, "category": complaint.category, "officer": current_user.name}
                )

                flag = models.AnomalyFlag(
                    project_id=complaint.project_id,
                    officer_id=current_user.id,
                    flag_type="unverified_resolution",
                    details=details_json,
                    ai_explanation=ai_exp,
                    severity="medium",
                    created_at=datetime.datetime.utcnow(),
                    resolved=False,
                )
                db.add(flag)

    db.commit()
    db.refresh(complaint)

    # Recalculate health
    if complaint.project_id:
        anomaly_engine.check_project_anomalies(complaint.project_id, db)
    if current_user.district_id:
        anomaly_engine.recalculate_district_health(current_user.district_id, db)

    return schemas.ComplaintOut(
        id=complaint.id,
        tracking_id=complaint.tracking_id,
        citizen_id=complaint.citizen_id,
        citizen_name=complaint.citizen.name if complaint.citizen else (f"Citizen ({complaint.contact_phone})" if complaint.contact_phone else "Public Citizen"),
        contact_phone=complaint.contact_phone,
        district_id=complaint.district_id,
        district_name=complaint.district.name if complaint.district else (complaint.project.district.name if complaint.project and complaint.project.district else None),
        project_id=complaint.project_id,
        project_title=complaint.project.title if complaint.project else None,
        category=complaint.category,
        description=complaint.description,
        original_description=complaint.original_description,
        photo_url=complaint.photo_url,
        latitude=complaint.latitude,
        longitude=complaint.longitude,
        status=complaint.status,
        assigned_officer_id=complaint.assigned_officer_id,
        assigned_officer_name=complaint.assigned_officer.name if complaint.assigned_officer else None,
        ai_severity=complaint.ai_severity,
        ai_detected_issue=complaint.ai_detected_issue,
        duplicate_of_id=complaint.duplicate_of_id,
        duplicate_count=complaint.duplicate_count,
        is_duplicate=complaint.duplicate_of_id is not None,
        created_at=complaint.created_at,
        resolved_at=complaint.resolved_at,
        resolution_photo_url=complaint.resolution_photo_url,
        resolution_remarks=complaint.resolution_remarks,
    )


@router.post("/projects/{project_id}/progress-log", response_model=schemas.ProgressLogOut)
async def log_project_progress(
    project_id: int,
    progress_percent: float = Form(...),
    fund_utilized_at_log: float = Form(...),
    note: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    current_user: models.User = Depends(auth.require_role(["officer", "government"])),
    db: Session = Depends(get_db),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    photo_url = None
    if photo and photo.filename:
        ext = os.path.splitext(photo.filename)[1].lower() or ".jpg"
        unique_name = f"progress_{uuid.uuid4().hex[:10]}{ext}"
        filepath = os.path.join(UPLOAD_DIR, unique_name)
        content = await photo.read()
        with open(filepath, "wb") as f:
            f.write(content)
        photo_url = f"/uploads/{unique_name}"

    # AI Feature 4: Progress Report Summarization
    ai_summary = gemini_service.summarize_progress_note(
        raw_note=note or "",
        progress_percent=progress_percent,
        fund_utilized=fund_utilized_at_log,
    )

    log_entry = models.ProgressLog(
        project_id=project.id,
        officer_id=current_user.id,
        progress_percent=progress_percent,
        fund_utilized_at_log=fund_utilized_at_log,
        note=note,
        ai_summary=ai_summary,
        photo_url=photo_url,
        created_at=datetime.datetime.utcnow(),
    )
    db.add(log_entry)

    # Update project aggregates
    project.progress_percent = progress_percent
    project.budget_utilized = fund_utilized_at_log
    if progress_percent >= 100:
        project.status = "completed"
    elif progress_percent > 0:
        project.status = "ongoing"

    db.commit()
    db.refresh(log_entry)

    # Run anomaly check immediately on update
    anomaly_engine.check_project_anomalies(project.id, db)
    if project.district_id:
        anomaly_engine.recalculate_district_health(project.district_id, db)

    return schemas.ProgressLogOut(
        id=log_entry.id,
        project_id=log_entry.project_id,
        officer_id=log_entry.officer_id,
        officer_name=current_user.name,
        progress_percent=log_entry.progress_percent,
        fund_utilized_at_log=log_entry.fund_utilized_at_log,
        note=log_entry.note,
        ai_summary=log_entry.ai_summary,
        photo_url=log_entry.photo_url,
        created_at=log_entry.created_at,
    )


@router.post("/projects", response_model=schemas.ProjectOut)
def create_project(
    data: schemas.ProjectCreate,
    current_user: models.User = Depends(auth.require_role(["officer", "government"])),
    db: Session = Depends(get_db),
):
    project = models.Project(
        title=data.title,
        description=data.description,
        district_id=data.district_id,
        ward=data.ward,
        budget_allocated=data.budget_allocated,
        budget_utilized=0.0,
        contractor_name=data.contractor_name,
        status="planned",
        progress_percent=0.0,
        start_date=data.start_date or datetime.datetime.utcnow(),
        expected_end_date=data.expected_end_date,
        created_by=current_user.id,
        created_at=datetime.datetime.utcnow(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    return schemas.ProjectOut(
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
        complaint_count=0,
        open_complaints_count=0,
        anomaly_flags_count=0,
    )


@router.get("/officer/stats", response_model=schemas.OfficerStatsOut)
def get_officer_stats(
    current_user: models.User = Depends(auth.require_role(["officer"])),
    db: Session = Depends(get_db),
):
    assigned = db.query(models.Complaint).filter(models.Complaint.assigned_officer_id == current_user.id).all()
    resolved = [c for c in assigned if c.status == "resolved"]
    
    res_rate = (len(resolved) / len(assigned) * 100) if assigned else 100.0
    
    durations = [
        (c.resolved_at - c.created_at).total_seconds() / 86400.0
        for c in resolved
        if c.resolved_at and c.created_at
    ]
    avg_turnaround = (sum(durations) / len(durations)) if durations else 0.0

    now = datetime.datetime.utcnow()
    pending_7_days = sum(
        1 for c in assigned
        if c.status != "resolved" and (now - c.created_at).total_seconds() > (7 * 86400)
    )

    return schemas.OfficerStatsOut(
        officer_id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        district_name=current_user.district.name if current_user.district else None,
        assigned_count=len(assigned),
        resolved_count=len(resolved),
        resolution_rate=round(res_rate, 1),
        avg_response_time_days=round(avg_turnaround, 1),
        pending_over_7_days=pending_7_days,
    )

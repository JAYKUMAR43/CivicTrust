import os
import uuid
import time
import random
import string
import datetime
from collections import defaultdict
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Request, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import anomaly_engine
from services import gemini_service

router = APIRouter(prefix="/api/v1", tags=["Citizen"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# In-memory IP rate limiter for complaints (10 submissions per hour per IP)
_ip_complaint_timestamps = defaultdict(list)


def check_complaint_rate_limit(client_ip: str, max_requests: int = 10, window_seconds: int = 3600) -> bool:
    now = time.time()
    timestamps = _ip_complaint_timestamps[client_ip]
    _ip_complaint_timestamps[client_ip] = [t for t in timestamps if now - t < window_seconds]
    if len(_ip_complaint_timestamps[client_ip]) >= max_requests:
        return False
    _ip_complaint_timestamps[client_ip].append(now)
    return True


def generate_tracking_id(db: Session) -> str:
    """Generate a unique tracking code formatted as SG-XXXX."""
    for _ in range(100):
        suffix = f"{random.randint(1000, 9999)}"
        tid = f"SG-{suffix}"
        if not db.query(models.Complaint).filter(models.Complaint.tracking_id == tid).first():
            return tid
    random_code = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"SG-{random_code}"


@router.get("/districts", response_model=List[schemas.DistrictOut])
def get_districts(db: Session = Depends(get_db)):
    districts = db.query(models.District).all()
    results = []
    for d in districts:
        p_count = db.query(models.Project).filter(models.Project.district_id == d.id).count()
        c_count = db.query(models.Complaint).filter(
            models.Complaint.status != "resolved",
            (models.Complaint.district_id == d.id) |
            models.Complaint.project.has(district_id=d.id) |
            models.Complaint.citizen.has(district_id=d.id)
        ).count()
        a_count = db.query(models.AnomalyFlag).join(models.Project, models.AnomalyFlag.project_id == models.Project.id, isouter=True).filter(
            models.AnomalyFlag.resolved == False,
            (models.Project.district_id == d.id)
        ).count()

        results.append(schemas.DistrictOut(
            id=d.id,
            name=d.name,
            state=d.state,
            health_score=d.health_score if d.health_score is not None else 100.0,
            project_count=p_count,
            active_complaints=c_count,
            anomaly_count=a_count,
        ))
    return results


@router.get("/projects", response_model=List[schemas.ProjectOut])
def list_projects(
    district_id: Optional[int] = None,
    ward: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(models.Project)
    if district_id:
        query = query.filter(models.Project.district_id == district_id)
    if ward and ward.strip():
        query = query.filter(models.Project.ward.ilike(f"%{ward.strip()}%"))
    if status_filter and status_filter.strip():
        query = query.filter(models.Project.status == status_filter.strip())

    projects = query.order_by(models.Project.id.desc()).all()
    results = []
    for p in projects:
        c_total = db.query(models.Complaint).filter(models.Complaint.project_id == p.id).count()
        c_open = db.query(models.Complaint).filter(
            models.Complaint.project_id == p.id,
            models.Complaint.status != "resolved"
        ).count()
        a_open = db.query(models.AnomalyFlag).filter(
            models.AnomalyFlag.project_id == p.id,
            models.AnomalyFlag.resolved == False
        ).count()

        results.append(schemas.ProjectOut(
            id=p.id,
            title=p.title,
            description=p.description,
            district_id=p.district_id,
            district_name=p.district.name if p.district else None,
            ward=p.ward,
            budget_allocated=p.budget_allocated,
            budget_utilized=p.budget_utilized,
            contractor_name=p.contractor_name,
            status=p.status,
            progress_percent=p.progress_percent,
            latitude=p.latitude,
            longitude=p.longitude,
            start_date=p.start_date,
            expected_end_date=p.expected_end_date,
            created_by=p.created_by,
            created_at=p.created_at,
            complaint_count=c_total,
            open_complaints_count=c_open,
            anomaly_flags_count=a_open,
        ))
    return results


@router.get("/projects/{project_id}", response_model=schemas.ProjectOut)
def get_project_detail(project_id: int, db: Session = Depends(get_db)):
    p = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    c_total = db.query(models.Complaint).filter(models.Complaint.project_id == p.id).count()
    c_open = db.query(models.Complaint).filter(
        models.Complaint.project_id == p.id,
        models.Complaint.status != "resolved"
    ).count()
    a_open = db.query(models.AnomalyFlag).filter(
        models.AnomalyFlag.project_id == p.id,
        models.AnomalyFlag.resolved == False
    ).count()

    return schemas.ProjectOut(
        id=p.id,
        title=p.title,
        description=p.description,
        district_id=p.district_id,
        district_name=p.district.name if p.district else None,
        ward=p.ward,
        budget_allocated=p.budget_allocated,
        budget_utilized=p.budget_utilized,
        contractor_name=p.contractor_name,
        status=p.status,
        progress_percent=p.progress_percent,
        latitude=p.latitude,
        longitude=p.longitude,
        start_date=p.start_date,
        expected_end_date=p.expected_end_date,
        created_by=p.created_by,
        created_at=p.created_at,
        complaint_count=c_total,
        open_complaints_count=c_open,
        anomaly_flags_count=a_open,
    )


@router.get("/projects/{project_id}/fund-log", response_model=List[schemas.ProgressLogOut])
def get_project_fund_log(project_id: int, db: Session = Depends(get_db)):
    logs = db.query(models.ProgressLog).filter(
        models.ProgressLog.project_id == project_id
    ).order_by(models.ProgressLog.created_at.desc()).all()

    results = []
    for log in logs:
        results.append(schemas.ProgressLogOut(
            id=log.id,
            project_id=log.project_id,
            officer_id=log.officer_id,
            officer_name=log.officer.name if log.officer else "Assigned Officer",
            progress_percent=log.progress_percent,
            fund_utilized_at_log=log.fund_utilized_at_log,
            note=log.note,
            ai_summary=log.ai_summary,
            photo_url=log.photo_url,
            created_at=log.created_at,
        ))
    return results


@router.post("/complaints", response_model=schemas.ComplaintOut)
async def submit_complaint(
    req: Request,
    category: str = Form(...),
    description: str = Form(...),
    project_id: Optional[int] = Form(None),
    district_id: Optional[int] = Form(None),
    contact_phone: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    # Lightweight Abuse Guard: IP rate-limiting
    client_ip = req.client.host if req.client else "unknown"
    forwarded = req.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()

    if not check_complaint_rate_limit(client_ip, max_requests=10, window_seconds=3600):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Complaint submission rate limit reached (max 10 submissions per hour per IP). Please try again later.",
        )

    raw_desc = description.strip()
    original_description = raw_desc
    translated_desc = gemini_service.translate_text(raw_desc, target_lang="en")

    photo_bytes = None
    photo_url = None
    if photo and photo.filename:
        ext = os.path.splitext(photo.filename)[1].lower() or ".jpg"
        unique_name = f"complaint_{uuid.uuid4().hex[:10]}{ext}"
        filepath = os.path.join(UPLOAD_DIR, unique_name)
        photo_bytes = await photo.read()
        with open(filepath, "wb") as f:
            f.write(photo_bytes)
        photo_url = f"/uploads/{unique_name}"

    # AI Feature 1: Photo Verification & Severity Scoring
    analysis = gemini_service.analyze_complaint_photo(photo_bytes, translated_desc)
    ai_severity = analysis.get("severity", "medium")
    ai_detected_issue = analysis.get("detected_issue", translated_desc)

    # AI Feature 2: Duplicate Pre-Filtering & Semantic Check
    duplicate_of_id = None
    is_duplicate = False

    if latitude and longitude:
        # Pre-filter complaints within ~100m (lat/lng diff ~ 0.001), same category, active
        nearby = db.query(models.Complaint).filter(
            models.Complaint.category == category.lower(),
            models.Complaint.status != "resolved",
            models.Complaint.latitude.between(latitude - 0.0015, latitude + 0.0015),
            models.Complaint.longitude.between(longitude - 0.0015, longitude + 0.0015),
        ).all()

        if nearby:
            nearby_list = [{"id": c.id, "category": c.category, "description": c.description} for c in nearby]
            dup_res = gemini_service.check_duplicate(translated_desc, latitude, longitude, nearby_list)
            if dup_res.get("is_duplicate") and dup_res.get("matched_complaint_id"):
                matched_id = dup_res["matched_complaint_id"]
                target_comp = db.query(models.Complaint).filter(models.Complaint.id == matched_id).first()
                if target_comp:
                    target_comp.duplicate_count = (target_comp.duplicate_count or 0) + 1
                    duplicate_of_id = matched_id
                    is_duplicate = True

    # Determine district and officer
    final_district_id = district_id
    assigned_officer_id = None
    if project_id:
        proj = db.query(models.Project).filter(models.Project.id == project_id).first()
        if proj:
            if not final_district_id:
                final_district_id = proj.district_id
            if proj.created_by:
                assigned_officer_id = proj.created_by

    if not assigned_officer_id and final_district_id:
        officer = db.query(models.User).filter(
            models.User.role == "officer",
            models.User.district_id == final_district_id
        ).first()
        if officer:
            assigned_officer_id = officer.id

    tracking_id = generate_tracking_id(db)

    complaint = models.Complaint(
        tracking_id=tracking_id,
        citizen_id=None,
        contact_phone=contact_phone.strip() if contact_phone and contact_phone.strip() else None,
        district_id=final_district_id,
        project_id=project_id,
        category=category.lower(),
        description=translated_desc,
        original_description=original_description if original_description != translated_desc else None,
        photo_url=photo_url,
        latitude=latitude,
        longitude=longitude,
        status="submitted",
        assigned_officer_id=assigned_officer_id,
        ai_severity=ai_severity,
        ai_detected_issue=ai_detected_issue,
        duplicate_of_id=duplicate_of_id,
        duplicate_count=0,
        created_at=datetime.datetime.utcnow(),
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # Anomaly and health updates
    if project_id:
        anomaly_engine.check_project_anomalies(project_id, db)
    if final_district_id:
        anomaly_engine.recalculate_district_health(final_district_id, db)

    return schemas.ComplaintOut(
        id=complaint.id,
        tracking_id=complaint.tracking_id,
        citizen_id=complaint.citizen_id,
        citizen_name=f"Citizen ({complaint.contact_phone})" if complaint.contact_phone else "Public Citizen",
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
        assigned_officer_name=complaint.assigned_officer.name if complaint.assigned_officer else "Assigned Field Officer",
        ai_severity=complaint.ai_severity,
        ai_detected_issue=complaint.ai_detected_issue,
        duplicate_of_id=complaint.duplicate_of_id,
        duplicate_count=complaint.duplicate_count,
        is_duplicate=is_duplicate,
        created_at=complaint.created_at,
        resolved_at=complaint.resolved_at,
        resolution_photo_url=complaint.resolution_photo_url,
        resolution_remarks=complaint.resolution_remarks,
    )


@router.get("/complaints/track/{tracking_id}", response_model=schemas.ComplaintOut)
def track_complaint(tracking_id: str, db: Session = Depends(get_db)):
    clean_id = tracking_id.strip()
    complaint = db.query(models.Complaint).filter(
        models.Complaint.tracking_id.ilike(clean_id)
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No complaint found matching tracking code '{tracking_id}'. Please check your code and try again.",
        )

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
        assigned_officer_name=complaint.assigned_officer.name if complaint.assigned_officer else "Assigned Field Officer",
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

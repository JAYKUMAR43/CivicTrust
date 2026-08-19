import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth
from services import gemini_service

router = APIRouter(prefix="/api/v1", tags=["AI Chatbot"])


@router.post("/chat", response_model=schemas.ChatResponse)
async def chat_assistant(
    request: schemas.ChatRequest,
    req: Request,
    current_user: Optional[models.User] = Depends(auth.get_optional_current_user),
    db: Session = Depends(get_db),
):
    client_ip = req.client.host if req.client else "unknown"
    user_id_str = f"user_{current_user.id}" if current_user else f"ip_{client_ip}"
    # In-memory rate limiting check (25 messages / hour)
    if not gemini_service.check_rate_limit(user_id_str, max_requests=25, window_seconds=3600):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Chat rate limit reached (25 queries/hour). Please wait before asking more questions.",
        )

    role = (current_user.role if current_user else None) or request.role or "citizen"
    user_context = {
        "id": current_user.id if current_user else None,
        "name": current_user.name if current_user else "Public Citizen",
        "email": current_user.email if current_user else None,
        "role": role,
        "district_id": current_user.district_id if current_user else None,
        "district_name": current_user.district.name if current_user and current_user.district else "National / Local District",
        "ward": current_user.ward if current_user else None,
    }

    # Fetch live database grounding data
    db_context = {}

    if role == "citizen":
        local_projects = db.query(models.Project).limit(6).all()

        db_context["local_district_schemes"] = [
            {
                "id": p.id,
                "title": p.title,
                "district": p.district.name if p.district else "",
                "ward": p.ward,
                "progress_percent": p.progress_percent,
                "budget_utilized": p.budget_utilized,
                "status": p.status,
            }
            for p in local_projects
        ]

    elif role == "officer":
        assigned_complaints = db.query(models.Complaint).filter(
            models.Complaint.assigned_officer_id == current_user.id,
            models.Complaint.status != "resolved",
        ).limit(8).all()

        my_projects = db.query(models.Project).filter(
            models.Project.created_by == current_user.id
        ).all()

        db_context["active_assigned_queue"] = [
            {
                "id": c.id,
                "category": c.category,
                "description": c.description,
                "status": c.status,
                "ai_severity": c.ai_severity,
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
            for c in assigned_complaints
        ]
        db_context["supervised_projects"] = [
            {
                "id": p.id,
                "title": p.title,
                "progress_percent": p.progress_percent,
                "budget_allocated": p.budget_allocated,
                "budget_utilized": p.budget_utilized,
            }
            for p in my_projects
        ]

    elif role == "government":
        anomalies = db.query(models.AnomalyFlag).filter(
            models.AnomalyFlag.resolved == False
        ).order_by(models.AnomalyFlag.created_at.desc()).limit(6).all()

        districts = db.query(models.District).all()

        db_context["high_priority_anomalies"] = [
            {
                "id": a.id,
                "flag_type": a.flag_type,
                "severity": a.severity,
                "project": a.project.title if a.project else "General/Officer",
                "officer": a.officer.name if a.officer else "None",
                "ai_explanation": a.ai_explanation,
            }
            for a in anomalies
        ]
        db_context["district_health_scores"] = [
            {
                "district": d.name,
                "health_score": d.health_score,
                "projects": len(d.projects),
            }
            for d in districts
        ]

    # Generate response
    reply_text = gemini_service.generate_chat_reply(
        message=request.message,
        role=role,
        user_context=user_context,
        db_context=db_context,
    )

    return schemas.ChatResponse(
        reply=reply_text,
        role=role,
        timestamp=datetime.datetime.utcnow().isoformat(),
    )

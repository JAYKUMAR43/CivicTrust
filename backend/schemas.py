from typing import Optional, List, Dict, Any
import datetime
from pydantic import BaseModel, EmailStr, Field


# --- Auth Schemas ---
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "officer"  # officer | government
    district_id: Optional[int] = None
    ward: Optional[str] = None
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: "UserOut"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    district_id: Optional[int] = None
    district_name: Optional[str] = None
    ward: Optional[str] = None
    phone: Optional[str] = None
    created_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True


# --- District Schemas ---
class DistrictOut(BaseModel):
    id: int
    name: str
    state: str
    health_score: Optional[float] = 100.0
    project_count: Optional[int] = 0
    active_complaints: Optional[int] = 0
    anomaly_count: Optional[int] = 0

    class Config:
        from_attributes = True


class DistrictCreate(BaseModel):
    name: str
    state: str


class DistrictInsightOut(BaseModel):
    id: int
    district_id: int
    district_name: Optional[str] = None
    summary_text: str
    period: str = "weekly"
    generated_at: datetime.datetime

    class Config:
        from_attributes = True


# --- Project Schemas ---
class ProgressLogOut(BaseModel):
    id: int
    project_id: int
    officer_id: int
    officer_name: Optional[str] = None
    progress_percent: float
    fund_utilized_at_log: float
    note: Optional[str] = None
    ai_summary: Optional[str] = None
    photo_url: Optional[str] = None
    created_at: datetime.datetime

    class Config:
        from_attributes = True


class ProgressLogCreate(BaseModel):
    progress_percent: float = Field(..., ge=0, le=100)
    fund_utilized_at_log: float = Field(..., ge=0)
    note: Optional[str] = None


class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = None
    district_id: int
    ward: Optional[str] = None
    budget_allocated: float = Field(..., gt=0)
    contractor_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    start_date: Optional[datetime.datetime] = None
    expected_end_date: Optional[datetime.datetime] = None


class ProjectOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    district_id: int
    district_name: Optional[str] = None
    ward: Optional[str] = None
    budget_allocated: float
    budget_utilized: float
    contractor_name: Optional[str] = None
    status: str
    progress_percent: float
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    start_date: Optional[datetime.datetime] = None
    expected_end_date: Optional[datetime.datetime] = None
    created_by: Optional[int] = None
    created_at: datetime.datetime
    complaint_count: Optional[int] = 0
    open_complaints_count: Optional[int] = 0
    anomaly_flags_count: Optional[int] = 0
    risk_score: Optional[int] = None
    risk_level: Optional[str] = None

    class Config:
        from_attributes = True


class ProjectRiskForecastOut(BaseModel):
    project_id: int
    title: str
    risk_score: int
    risk_level: str  # Low | Medium | High
    risk_factors: List[str]
    recommendation: Optional[str] = None


# --- Complaint Schemas ---
class ComplaintCreate(BaseModel):
    category: str
    description: str
    project_id: Optional[int] = None
    district_id: Optional[int] = None
    contact_phone: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class ComplaintStatusUpdate(BaseModel):
    status: str  # submitted | under_review | in_progress | resolved
    resolution_remarks: Optional[str] = None
    resolution_photo_url: Optional[str] = None


class ComplaintOut(BaseModel):
    id: int
    tracking_id: str
    citizen_id: Optional[int] = None
    citizen_name: Optional[str] = None
    contact_phone: Optional[str] = None
    district_id: Optional[int] = None
    district_name: Optional[str] = None
    project_id: Optional[int] = None
    project_title: Optional[str] = None
    category: str
    description: str
    original_description: Optional[str] = None
    photo_url: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: str
    assigned_officer_id: Optional[int] = None
    assigned_officer_name: Optional[str] = None
    created_at: datetime.datetime
    resolved_at: Optional[datetime.datetime] = None
    resolution_photo_url: Optional[str] = None
    resolution_remarks: Optional[str] = None
    ai_severity: Optional[str] = "medium"
    ai_detected_issue: Optional[str] = None
    duplicate_of_id: Optional[int] = None
    duplicate_count: Optional[int] = 0
    is_duplicate: Optional[bool] = False

    class Config:
        from_attributes = True


# --- Anomaly Schemas ---
class AnomalyFlagOut(BaseModel):
    id: int
    project_id: Optional[int] = None
    project_title: Optional[str] = None
    officer_id: Optional[int] = None
    officer_name: Optional[str] = None
    flag_type: str
    details: Optional[str] = None
    ai_explanation: Optional[str] = None
    severity: str
    created_at: datetime.datetime
    resolved: bool
    resolved_at: Optional[datetime.datetime] = None
    resolved_by_id: Optional[int] = None
    resolved_by_name: Optional[str] = None

    class Config:
        from_attributes = True


# --- Officer & Admin Stats Schemas ---
class OfficerStatsOut(BaseModel):
    officer_id: int
    name: str
    email: str
    badge_number: Optional[str] = None
    photo_url: Optional[str] = None
    district_id: Optional[int] = None
    district_name: Optional[str] = None
    assigned_count: int
    resolved_count: int
    resolution_rate: float
    avg_response_time_days: float
    pending_over_7_days: int


class OfficerPerformanceListOut(BaseModel):
    items: List[OfficerStatsOut]
    total: int
    page: int
    page_size: int
    total_pages: int
    avg_resolution_rate: float


class GlobalOverviewBriefingOut(BaseModel):
    briefing: str
    generated_at: datetime.datetime
    stats: Dict[str, Any]


class AtRiskProjectOut(BaseModel):
    id: int
    title: str
    district_id: int
    district_name: str
    risk_score: float
    risk_level: str  # high | medium | low
    reason: str
    progress_percent: float
    budget_allocated: float
    budget_utilized: float
    delayed_days: int = 0
    category: str = "infrastructure"


class DistrictHealthOut(BaseModel):
    district_id: int
    name: str
    state: str
    health_score: float
    open_high_severity_flags: int
    avg_complaint_backlog_days: float
    total_projects: int
    total_budget_allocated: float
    total_budget_utilized: float
    total_complaints: int
    resolved_complaints: int
    ai_insight: Optional[str] = None


class ProjectAuditTrailOut(BaseModel):
    project: ProjectOut
    progress_logs: List[ProgressLogOut]
    complaints: List[ComplaintOut]
    anomalies: List[AnomalyFlagOut]
    risk_forecast: Optional[ProjectRiskForecastOut] = None


# --- Chat Schemas ---
class ChatRequest(BaseModel):
    message: str
    role: Optional[str] = "citizen"
    context: Optional[Dict[str, Any]] = None


class ChatResponse(BaseModel):
    reply: str
    role: str
    timestamp: str

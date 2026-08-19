import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    ForeignKey,
    DateTime,
    Boolean,
    Text,
)
from sqlalchemy.orm import relationship, backref
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)  # officer | government
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=True)
    ward = Column(String(50), nullable=True)
    phone = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    district = relationship("District", back_populates="users")
    created_projects = relationship("Project", back_populates="creator", foreign_keys="Project.created_by")
    submitted_complaints = relationship("Complaint", back_populates="citizen", foreign_keys="Complaint.citizen_id")
    assigned_complaints = relationship("Complaint", back_populates="assigned_officer", foreign_keys="Complaint.assigned_officer_id")
    progress_logs = relationship("ProgressLog", back_populates="officer")
    anomaly_flags = relationship("AnomalyFlag", back_populates="officer", foreign_keys="AnomalyFlag.officer_id")


class District(Base):
    __tablename__ = "districts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    state = Column(String(100), nullable=False)
    health_score = Column(Float, nullable=True, default=100.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    users = relationship("User", back_populates="district")
    projects = relationship("Project", back_populates="district")
    insights = relationship("DistrictInsight", back_populates="district", order_by="desc(DistrictInsight.generated_at)")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=False)
    ward = Column(String(50), nullable=True)
    budget_allocated = Column(Float, nullable=False, default=0.0)
    budget_utilized = Column(Float, nullable=False, default=0.0)
    contractor_name = Column(String(150), nullable=True)
    status = Column(String(30), default="planned")  # planned | ongoing | completed
    progress_percent = Column(Float, default=0.0)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    start_date = Column(DateTime, nullable=True)
    expected_end_date = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    district = relationship("District", back_populates="projects")
    creator = relationship("User", back_populates="created_projects", foreign_keys=[created_by])
    complaints = relationship("Complaint", back_populates="project")
    progress_logs = relationship("ProgressLog", back_populates="project", order_by="desc(ProgressLog.created_at)")
    anomaly_flags = relationship("AnomalyFlag", back_populates="project")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    tracking_id = Column(String(20), unique=True, index=True, nullable=False)
    citizen_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    contact_phone = Column(String(20), nullable=True)
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    category = Column(String(50), nullable=False)  # roads | water | electricity | sanitation | other
    description = Column(Text, nullable=False)
    original_description = Column(Text, nullable=True)  # Hindi/regional original text
    photo_url = Column(String(255), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    status = Column(String(30), default="submitted")  # submitted | under_review | in_progress | resolved
    assigned_officer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    resolution_photo_url = Column(String(255), nullable=True)
    resolution_remarks = Column(Text, nullable=True)

    # AI Fields
    ai_severity = Column(String(20), default="medium")  # low | medium | high
    ai_detected_issue = Column(Text, nullable=True)
    duplicate_of_id = Column(Integer, ForeignKey("complaints.id"), nullable=True)
    duplicate_count = Column(Integer, default=0)

    # Relationships
    citizen = relationship("User", back_populates="submitted_complaints", foreign_keys=[citizen_id])
    assigned_officer = relationship("User", back_populates="assigned_complaints", foreign_keys=[assigned_officer_id])
    project = relationship("Project", back_populates="complaints")
    district = relationship("District")
    parent_complaint = relationship("Complaint", remote_side=[id], backref="duplicates")


class ProgressLog(Base):
    __tablename__ = "progress_logs"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    officer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    progress_percent = Column(Float, nullable=False)
    fund_utilized_at_log = Column(Float, nullable=False)
    note = Column(Text, nullable=True)
    ai_summary = Column(Text, nullable=True)  # AI executive summary
    photo_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    project = relationship("Project", back_populates="progress_logs")
    officer = relationship("User", back_populates="progress_logs")


class AnomalyFlag(Base):
    __tablename__ = "anomaly_flags"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    officer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    flag_type = Column(String(80), nullable=False)  # budget_progress_mismatch | completed_with_open_complaints | officer_outlier_response_time | unverified_resolution
    details = Column(Text, nullable=True)  # JSON diagnostic data
    ai_explanation = Column(Text, nullable=True)  # Natural language explanation
    severity = Column(String(20), default="medium")  # low | medium | high
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved = Column(Boolean, default=False)
    resolved_at = Column(DateTime, nullable=True)
    resolved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Relationships
    project = relationship("Project", back_populates="anomaly_flags")
    officer = relationship("User", back_populates="anomaly_flags", foreign_keys=[officer_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])


class DistrictInsight(Base):
    __tablename__ = "district_insights"

    id = Column(Integer, primary_key=True, index=True)
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=False)
    summary_text = Column(Text, nullable=False)
    period = Column(String(30), default="weekly")
    generated_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    district = relationship("District", back_populates="insights")

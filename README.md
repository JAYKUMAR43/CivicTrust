# Smart Governance — Tri-Panel Civic Transparency Platform

Smart Governance is a full-stack civic transparency, grievance remediation, and automated public oversight platform built with **FastAPI**, **SQLAlchemy ORM**, **JWT Authentication**, and a modern **React + Tailwind CSS** interface.

---

## 🏛️ Tri-Panel System Architecture

```
                                  ┌───────────────────────────────┐
                                  │   Smart Governance Platform   │
                                  └───────────────┬───────────────┘
                                                  │
                ┌─────────────────────────────────┼─────────────────────────────────┐
                ▼                                 ▼                                 ▼
      ┌───────────────────┐             ┌───────────────────┐             ┌───────────────────┐
      │   CITIZEN PANEL   │             │   OFFICER PANEL   │             │ GOVERNMENT PANEL  │
      ├───────────────────┤             ├───────────────────┤             ├───────────────────┤
      │ • Geotagged Issue │             │ • Assigned Queue  │             │ • District Health │
      │   Lodging & Photos│             │ • Status Updates  │             │   Index (0-100)   │
      │ • Scheme Explorer │             │ • Progress & Fund │             │ • Officer Matrix  │
      │ • Public Fund Log │             │   Logger + Photos │             │ • Anomaly Center  │
      │ • Grievance Stepper             │ • KPI Dashboard   │             │ • Audit Trails    │
      └───────────────────┘             └───────────────────┘             └───────────────────┘
```

---

## 💻 Tech Stack

- **Backend**: Python 3.14 / FastAPI (Versioned REST API `/api/v1`)
- **Database**: SQLite (default `smart_governance.db`) / PostgreSQL compatible via SQLAlchemy ORM
- **Auth**: JWT (Access + Refresh tokens), bcrypt password hashing, role guards (`citizen`, `officer`, `government`)
- **File Storage**: Local `/uploads` with static endpoint (swappable to AWS S3 / Cloudinary)
- **Frontend**: React 19 + Tailwind CSS + Lucide Icons
- **Rules Engine**: Automated anomaly detector & dynamic mathematical District Health Score calculator

---

## 🚀 Quickstart

To launch both backend and frontend servers with 1 click on Windows:
```cmd
StartApp.bat
```

Or manually:

```bash
# 1. Start Backend
cd backend
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000

# 2. Start Frontend
cd frontend
npm install
npm start
```

---

## 🔑 Demo Access

- **Government Admin**: `admin@gov.in` / `admin123`
- **Field Officer (Pune)**: `officer.pune1@gov.in` / `officer123`
- **Field Officer (Varanasi)**: `officer.varanasi1@gov.in` / `officer123`
- **Citizen (Pune)**: `citizen.rahul@gmail.com` / `citizen123`
- **Citizen (Varanasi)**: `citizen.rohit@gmail.com` / `citizen123`

*(You can also use the 1-Click Persona Quick Switcher directly in the UI)*.

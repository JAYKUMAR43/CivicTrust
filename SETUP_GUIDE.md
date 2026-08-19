# Smart Governance Tri-Panel Platform — Setup & Quickstart Guide

Smart Governance is a civic transparency and automated public oversight platform featuring 3 dedicated panels (**Citizen**, **Officer**, **Government/Admin**), automated financial/operational anomaly detection, and real-time District Health scoring.

---

## 🚀 Quick Launch (Windows 1-Click)

Simply double-click the startup script located in the project root:
```cmd
StartApp.bat
```
This will automatically:
1. Verify Node.js and Python environments.
2. Initialize and seed the database (`smart_governance.db`) if not already present.
3. Launch the FastAPI Backend on `http://localhost:8000`.
4. Launch the React Frontend on `http://localhost:3000`.
5. Open your default browser to `http://localhost:3000`.

---

## 🔑 Demo Personas & Credentials

The platform is seeded with realistic demonstration personas. You can log in using these credentials or use the **1-Click Demo Persona buttons** directly in the login screen and navigation bar:

| Role | Persona Name | Email | Password | Scope / Jurisdiction |
| :--- | :--- | :--- | :--- | :--- |
| 👑 **Government Admin** | Principal Secretary Verma | `admin@gov.in` | `admin123` | State-wide Oversight & Anomaly Center |
| 👮 **Field Officer (Pune)** | Eng. Rajesh Deshmukh | `officer.pune1@gov.in` | `officer123` | Pune District (Ward 1–5) |
| 👮 **Field Officer (Varanasi)** | CPO Manoj Pandey | `officer.varanasi1@gov.in` | `officer123` | Varanasi District (Ward 1–6) |
| 👮 **Field Officer (Jaipur)** | PWD Off. Vikram Rathore | `officer.jaipur1@gov.in` | `officer123` | Jaipur District (Ward 1–5) |
| 🏛️ **Citizen (Pune)** | Rahul Sharma | `citizen.rahul@gmail.com` | `citizen123` | Pune District (Ward 4) |
| 🏛️ **Citizen (Varanasi)** | Rohit Mishra | `citizen.rohit@gmail.com` | `citizen123` | Varanasi District (Ward 1) |
| 🏛️ **Citizen (Jaipur)** | Kavita Shekhawat | `citizen.kavita@gmail.com` | `citizen123` | Jaipur District (Ward 2) |

---

## 🛠️ Manual Execution (Step-by-Step)

### 1. Backend Setup (FastAPI + SQLAlchemy)

```bash
cd backend

# Install Python requirements
pip install -r requirements.txt

# Reset and seed the database with realistic demo records & anomalies
python seed.py

# Start the backend server
uvicorn main:app --reload --port 8000
```
- **Backend API**: `http://localhost:8000`
- **Interactive Swagger Docs**: `http://localhost:8000/docs`

### 2. Frontend Setup (React + Tailwind CSS)

```bash
cd frontend

# Install dependencies (if needed)
npm install

# Start the frontend dev server
npm start
```
- **Frontend App**: `http://localhost:3000`

---

## 🧠 Anomaly Detection Rules & District Health Index

The backend surveillance rules engine continuously monitors data writes:

1. **Budget-Progress Divergence**:
   $$\frac{\text{Budget Utilized}}{\text{Budget Allocated}} > 85\% \quad \text{AND} \quad \text{Progress} < 50\% \implies \text{High Severity Anomaly}$$
2. **Premature Completion**:
   $$\text{Project Status} = \text{"completed"} \quad \text{AND} \quad \exists \text{ Open Citizen Complaints} \implies \text{High Severity Anomaly}$$
3. **Statistical Response Outliers**:
   $$\text{Officer Avg Turnaround} > \mu_{\text{district}} + 2\sigma_{\text{district}} \implies \text{Medium Severity Anomaly}$$
4. **District Health Score**:
   $$\text{Health Score} = \text{clamp}\Big(100 - (\text{HighRiskFlags} \times 15) - (\text{AvgBacklogDays} \times 0.5),\, 0,\, 100\Big)$$

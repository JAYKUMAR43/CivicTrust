# ?? Deployment Guide — Render (Backend) & Vercel (Frontend)

This guide provides step-by-step instructions to deploy **CivicTrust (Bharat Panchayat Transparency)** to production.

---

## ??? PART 1: Deploy Backend on Render

### Step 1: Create a New Web Service on Render
1. Go to [Render Dashboard](https://dashboard.render.com/) and click **New +** -> **Web Service**.
2. Connect your GitHub repository (BHARAT PANCHAYAT TRANSPARENCY).
3. Configure the following settings:
   - **Name**: harat-panchayat-backend (or your preferred name)
   - **Region**: Singapore or Frankfurt (choose nearest)
   - **Branch**: main
   - **Root Directory**: ackend
   - **Runtime**: Python 3
   - **Build Command**: pip install -r requirements.txt
   - **Start Command**: uvicorn main:app --host 0.0.0.0 --port 

### Step 2: Set Environment Variables on Render
Under the **Environment Variables** section in Render, add:
- GEMINI_API_KEY: Your Google Gemini API Key
- SECRET_KEY: smart_governance_jwt_secret_key_2026 (or any 32+ char secret string)
- DATABASE_URL: sqlite:///./smart_governance.db
- PYTHON_VERSION: 3.11.0

### Step 3: Deploy & Copy Backend URL
- Click **Create Web Service**.
- Render will build and deploy the FastAPI backend.
- Once deployed, copy your live backend URL (e.g., https://bharat-panchayat-backend.onrender.com).
- Verify it works by opening https://bharat-panchayat-backend.onrender.com/docs in your browser.

---

## ? PART 2: Deploy Frontend on Vercel

### Step 1: Import Project on Vercel
1. Go to [Vercel Dashboard](https://vercel.com/new) and click **Add New...** -> **Project**.
2. Select your GitHub repository.
3. Configure the build settings:
   - **Framework Preset**: Create React App
   - **Root Directory**: Click *Edit* and select rontend
   - **Build Command**: 
pm run build
   - **Output Directory**: uild
   - **Install Command**: 
pm install

### Step 2: Configure Environment Variables on Vercel
Under **Environment Variables**, add:
- REACT_APP_API_URL: Paste your Render backend URL (e.g. https://bharat-panchayat-backend.onrender.com) without trailing slash.
- REACT_APP_NAME: CivicTrust

### Step 3: Deploy
- Click **Deploy**.
- Vercel will build and deploy the React frontend in ~1-2 minutes.
- Once finished, you will receive your live domain (e.g., https://bharat-panchayat.vercel.app).

---

## ?? Default Login Credentials for Production

### ??? Government Administration Portal
- **URL**: https://your-frontend.vercel.app/login?role=government
- **Official Email**: dmin@gov.in
- **Password**: dmin123

### ?? Ward Field Officers Portal
- **URL**: https://your-frontend.vercel.app/login?role=officer
- **Pune District**: officer.pune1@gov.in | Password: officer123
- **Varanasi District**: officer.varanasi1@gov.in | Password: officer123
- **Jaipur District**: officer.jaipur1@gov.in | Password: officer123

### ?? Public Citizen Portal
- **URL**: https://your-frontend.vercel.app/citizen
- No login required (100% public transparency access).

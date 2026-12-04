# CyberKill Deployment Guide

## Local Development

### Backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

## Production Deployment

- **Frontend (Vercel / Cloudflare Pages)**:
  - Build command: `npm run build`
  - Output directory: `dist`
  - Environment variable: `VITE_API_BASE_URL=https://<your-backend-domain>/api/v1`
- **Backend (Render / Railway)**:
  - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - Environment variables: `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, `ENVIRONMENT=production`, `DEBUG=false`
- **Database**: Managed PostgreSQL (configured via `DATABASE_URL`).

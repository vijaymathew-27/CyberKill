# CyberKill

**Detect. Connect. Prevent.**

Multi-Layer Digital Fraud Intelligence & Prevention Platform, powered by **KinesisGraph**.

## Architecture

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Lucide Icons
- **Backend**: Python, FastAPI, SQLAlchemy, Alembic, Pydantic, JWT Authentication
- **Database**: PostgreSQL (with SQLite fallback for local development when PostgreSQL is unavailable)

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

### Health Check

`GET http://127.0.0.1:8000/api/v1/health`

## Testing

```powershell
cd backend
.venv\Scripts\python.exe -m pytest
```

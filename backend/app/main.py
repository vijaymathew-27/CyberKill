from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.audit import router as audit_router
from app.api.auth import router as auth_router
from app.api.caller import router as caller_router
from app.api.dashboard import router as dashboard_router
from app.api.device import router as device_router
from app.api.email import router as email_router
from app.api.events import router as events_router
from app.api.graph import router as graph_router
from app.api.health import router as health_router
from app.api.integrations import router as integrations_router
from app.api.intelligence import router as intelligence_router
from app.api.intelligence_providers import router as intelligence_providers_router
from app.api.ip import router as ip_router
from app.api.ip_lookup import router as ip_lookup_router
from app.api.location_share import router as location_share_router
from app.api.map_events import router as map_router
from app.api.notifications import router as notifications_router
from app.api.payment import router as payment_router
from app.api.reports import router as reports_router
from app.api.sms import router as sms_router
from app.api.url import router as url_router
from app.core.config import get_settings
from app.database.session import Base, engine
from app.models import audit as _audit_model  # noqa: F401
from app.models import auth_token as _auth_token_model  # noqa: F401
from app.models import caller as _caller_model  # noqa: F401
from app.models import device_report as _device_model  # noqa: F401
from app.models import email_report as _email_model  # noqa: F401
from app.models import incident as _incident_model  # noqa: F401
from app.models import ip_report as _ip_model  # noqa: F401
from app.models import location_session as _location_session_model  # noqa: F401
from app.models import notification as _notification_model  # noqa: F401
from app.models import url_report as _url_model  # noqa: F401
from app.models import payment as _payment_model  # noqa: F401
from app.models import security_report as _security_report_model  # noqa: F401
from app.models import sms_event as _sms_model  # noqa: F401
from app.models import threat_event as _threat_event_model  # noqa: F401
from app.models import user as _user_model  # noqa: F401


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with engine.begin() as conn:
        for stmt in [
            "ALTER TABLE users ADD COLUMN username VARCHAR(64)",
            "ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT 0 NOT NULL",
            "ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0 NOT NULL",
            "ALTER TABLE users ADD COLUMN locked_until DATETIME",
        ]:
            try:
                conn.exec_driver_sql(stmt)
            except Exception:
                pass
    yield


settings = get_settings()

app = FastAPI(
    title="CyberKill API",
    description="Multi-Layer Digital Fraud Intelligence & Prevention Platform",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(payment_router, prefix="/api/v1")
app.include_router(graph_router, prefix="/api/v1")
app.include_router(caller_router, prefix="/api/v1")
app.include_router(email_router, prefix="/api/v1")
app.include_router(url_router, prefix="/api/v1")
app.include_router(ip_router, prefix="/api/v1")
app.include_router(device_router, prefix="/api/v1")
app.include_router(intelligence_router, prefix="/api/v1")
app.include_router(intelligence_providers_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(audit_router, prefix="/api/v1")
app.include_router(events_router, prefix="/api/v1")
app.include_router(integrations_router, prefix="/api/v1")
app.include_router(map_router, prefix="/api/v1")
app.include_router(sms_router, prefix="/api/v1")
app.include_router(notifications_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(ip_lookup_router, prefix="/api/v1")
app.include_router(location_share_router, prefix="/api/v1")

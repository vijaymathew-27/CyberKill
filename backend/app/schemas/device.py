from pydantic import BaseModel, Field


class DeviceAnalyzeRequest(BaseModel):
    remote_apps_installed: list[str] = Field(default_factory=list)
    active_remote_session: bool = False
    screen_sharing_active: bool = False
    accessibility_service_enabled: bool = False
    screen_overlay_active: bool = False
    during_payment_session: bool = False

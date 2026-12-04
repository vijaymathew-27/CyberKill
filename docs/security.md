# CyberKill Security Architecture

- **Authentication & Authorisation**: JWT-based authentication (`python-jose`) with bcrypt password hashing (`passlib`) and role-based access (`analyst`).
- **SSRF Protection**: `analyze_url_safety` restricts URL schemes to `http`/`https` and blocks private, loopback, and link-local IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `localhost`).
- **Input Validation**: All API payloads are validated via Pydantic v2 schemas.
- **Secret Management**: Secrets (`SECRET_KEY`, `DATABASE_URL`, optional provider keys) are loaded from environment variables; never exposed in frontend code.
- **Audit Logging**: `AuditLog` model records analyst and system actions with timestamps.

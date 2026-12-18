from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Churchgate"
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    # MySQL in production: mysql+pymysql://user:pass@host:3306/db
    # SQLite for local dev/tests: sqlite:///./church.db
    database_url: str = "sqlite:///./church.db"

    cors_origins: str = (
        "http://localhost:5173,http://localhost:3000,"
        "tauri://localhost,http://tauri.localhost"
    )

    # Google sign-in (OAuth "Desktop app" client from Google Cloud Console)
    google_client_id: str = ""
    google_client_secret: str = ""

    # Optional one-time bootstrap: creates the first system admin at startup
    # if (and only if) no system admin exists yet. Remove after first login.
    first_admin_username: str = ""
    first_admin_password: str = ""
    first_admin_email: str = ""
    first_admin_full_name: str = "System Administrator"

    # Public base URL used in QR payloads (e.g. https://cms.example.org)
    public_base_url: str = "http://localhost:5173"

    # Email settings for OTP
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()

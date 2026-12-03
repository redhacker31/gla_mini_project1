"""Application Configuration Module.

Loads settings from environment variables and .env file with safe defaults.
"""
from typing import List, Optional, Union
from pydantic import AnyHttpUrl, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_SECRET_KEY = "fraud-shield-academic-secret-key-change-in-production"
DEFAULT_HMAC_SECRET_KEY = "fraud-shield-hmac-key-2026"
DEFAULT_ADMIN_API_KEY = "fraud-shield-local-admin-key-2026"


class Settings(BaseSettings):
    """Central configuration class for Fraud Shield."""

    # Project metadata
    APP_NAME: str = "Fraud Shield"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"

    # Security secrets & authentication
    SECRET_KEY: str = DEFAULT_SECRET_KEY
    HMAC_SECRET_KEY: str = DEFAULT_HMAC_SECRET_KEY
    ADMIN_API_KEY: str = DEFAULT_ADMIN_API_KEY
    REPLAY_ATTACK_WINDOW_SECONDS: int = 300

    # Rate Limiting & Denial of Service Protection
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_REQUESTS_PER_MINUTE: int = 120
    RATE_LIMIT_BURST_CAPACITY: int = 40

    # HTTP Security Headers
    SECURITY_HEADERS_ENABLED: bool = True

    # Database & Storage
    DATABASE_URL: str = "sqlite:///./fraud_shield.db"
    MODEL_ARTIFACT_PATH: Optional[str] = None

    # Risk Engine Thresholds (Configurable)
    # Low Risk: < 0.45, Medium Risk: [0.45, 0.80), High Risk: >= 0.80
    RISK_THRESHOLD_LOW: float = 0.45
    RISK_THRESHOLD_HIGH: float = 0.80

    # OTP Lifecycle Settings
    OTP_EXPIRY_SECONDS: int = 180
    OTP_MAX_ATTEMPTS: int = 3
    OTP_RESEND_MAX: int = 2
    ENABLE_SANDBOX_OTP_ENDPOINT: Optional[bool] = None
    ENABLE_SANDBOX_SIGNING_ENDPOINT: Optional[bool] = None

    @model_validator(mode="after")
    def _resolve_environment_defaults(self) -> "Settings":
        """Disable sandbox OTP & signing helpers by default in production unless explicitly overridden."""
        is_non_prod = self.ENVIRONMENT.strip().lower() != "production"
        if self.ENABLE_SANDBOX_OTP_ENDPOINT is None:
            self.ENABLE_SANDBOX_OTP_ENDPOINT = is_non_prod
        if self.ENABLE_SANDBOX_SIGNING_ENDPOINT is None:
            self.ENABLE_SANDBOX_SIGNING_ENDPOINT = is_non_prod
        return self

    def has_insecure_default_secrets(self) -> bool:
        """Return True if any security key still uses its built-in academic default."""
        return (
            self.SECRET_KEY == DEFAULT_SECRET_KEY
            or self.HMAC_SECRET_KEY == DEFAULT_HMAC_SECRET_KEY
            or self.ADMIN_API_KEY == DEFAULT_ADMIN_API_KEY
        )

    # Optional External AI Integration
    GEMINI_API_KEY: str = ""

    # CORS settings
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()


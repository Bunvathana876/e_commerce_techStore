from collections.abc import Generator
from pathlib import Path
import socket
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


def _normalize_database_url(raw_url: str) -> str:
    url = raw_url
    if url.startswith("sqlite"):
        return url

    # Normalize legacy postgres:// scheme to postgresql+psycopg2:// for SQLAlchemy 2 compatibility
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg2://", 1)
    elif url.startswith("postgresql://") and not url.startswith("postgresql+"):
        url = url.replace("postgresql://", "postgresql+psycopg2://", 1)

    # When running directly on the host OS (outside Docker), rewrite unresolvable
    # `host.docker.internal` to `127.0.0.1` so root `.env` works locally too.
    if "host.docker.internal" in url and not Path("/.dockerenv").exists():
        parsed = make_url(url)
        if parsed.host == "host.docker.internal":
            try:
                socket.gethostbyname("host.docker.internal")
            except OSError:
                url = parsed.set(host="127.0.0.1").render_as_string(hide_password=False)

    return url


def _create_engine():
    url = _normalize_database_url(settings.DATABASE_URL)
    # SQLite (used in test isolation) does not accept QueuePool parameters
    if url.startswith("sqlite"):
        return create_engine(url, pool_pre_ping=True)

    connect_args: dict = {"connect_timeout": 10}
    # If connecting to Supabase or managed cloud PostgreSQL, enforce SSL if not in URL
    if ("supabase.co" in url or "supabase.com" in url) and "sslmode" not in url:
        connect_args["sslmode"] = "require"

    return create_engine(
        url,
        pool_pre_ping=True,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        pool_timeout=settings.DB_POOL_TIMEOUT,
        pool_recycle=settings.DB_POOL_RECYCLE,
        connect_args=connect_args,
    )


engine = _create_engine()

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()

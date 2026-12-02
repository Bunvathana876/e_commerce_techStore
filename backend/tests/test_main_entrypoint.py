"""Verify local ASGI entrypoints and host-outside-Docker URL normalization."""

from pathlib import Path
import socket
from uvicorn.importer import import_from_string

from app.db.database import _normalize_database_url


def test_top_level_main_entrypoint_matches_app_main(client):
    root_app = import_from_string("main:app")
    package_app = import_from_string("app.main:app")
    assert root_app is package_app

    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "healthy"}


def test_normalize_database_url_rewrites_unresolvable_docker_host_outside_container(monkeypatch):
    monkeypatch.setattr(Path, "exists", lambda self: False)

    def fail_lookup(_host: str) -> str:
        raise socket.gaierror(8, "nodename nor servname provided, or not known")

    monkeypatch.setattr(socket, "gethostbyname", fail_lookup)

    normalized = _normalize_database_url(
        "postgresql://demo_user:demo_pass@host.docker.internal:5433/ecommerce_db"
    )
    assert normalized == "postgresql+psycopg2://demo_user:demo_pass@127.0.0.1:5433/ecommerce_db"

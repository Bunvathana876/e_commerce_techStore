import os
import subprocess
from pathlib import Path

import pytest


@pytest.mark.parametrize(
    ("environment", "reload_expected"),
    [("development", True), ("production", False), ("staging", False), ("", False)],
)
def test_container_uses_reload_only_in_development(
    tmp_path: Path, environment: str, reload_expected: bool
) -> None:
    uvicorn = tmp_path / "uvicorn"
    uvicorn.write_text('#!/bin/sh\nprintf "%s\\n" "$@"\n')
    uvicorn.chmod(0o755)
    python = tmp_path / "python"
    python.write_text("#!/bin/sh\nexit 0\n")
    python.chmod(0o755)

    env = os.environ.copy()
    env.update(
        ENVIRONMENT=environment,
        DATABASE_URL="",
        PATH=f"{tmp_path}{os.pathsep}{env['PATH']}",
    )
    entrypoint = Path(__file__).resolve().parents[1] / "docker-entrypoint.sh"
    result = subprocess.run(
        ["sh", str(entrypoint)], env=env, capture_output=True, text=True
    )

    assert result.returncode == 0, result.stderr
    assert ("--reload" in result.stdout.splitlines()) is reload_expected

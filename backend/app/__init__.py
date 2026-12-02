"""Ensure local backend/.venv packages are importable even if global Python/uvicorn is used."""

from pathlib import Path
import site
import sys


def ensure_local_venv() -> None:
    backend_dir = Path(__file__).resolve().parents[1]
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))

    venv_dir = backend_dir / ".venv"
    if not venv_dir.is_dir() or Path(sys.prefix).resolve() == venv_dir.resolve():
        return

    py_ver = f"python{sys.version_info.major}.{sys.version_info.minor}"
    for site_packages in (
        venv_dir / "lib" / py_ver / "site-packages",
        venv_dir / "Lib" / "site-packages",
    ):
        if site_packages.is_dir():
            site.addsitedir(str(site_packages))
            break


ensure_local_venv()

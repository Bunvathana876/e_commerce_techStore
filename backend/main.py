"""Top-level ASGI entrypoint so `uvicorn main:app`, `uvicorn app.main:app`, and `python3 main.py` work."""

from pathlib import Path
import sys

_BACKEND_DIR = Path(__file__).resolve().parent
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

import app as _app_pkg  # noqa: E402,F401 (bootstraps backend/.venv if needed)
from app.main import app, create_app  # noqa: E402

__all__ = ["app", "create_app"]


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, reload_dirs=[str(_BACKEND_DIR)])

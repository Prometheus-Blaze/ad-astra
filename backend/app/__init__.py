# App package
from __future__ import annotations

import os
from pathlib import Path

_IS_READONLY_HOME = bool(
    os.getenv("VERCEL")
    or os.getenv("VERCEL_ENV")
    or os.getenv("VERCEL_REGION")
    or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
)
if not _IS_READONLY_HOME:
    try:
        _IS_READONLY_HOME = not os.access(Path.home(), os.W_OK)
    except OSError:
        _IS_READONLY_HOME = True

if _IS_READONLY_HOME:
    _tmp_home = Path("/tmp/tc_home")
    (_tmp_home / ".cache").mkdir(parents=True, exist_ok=True)
    (_tmp_home / ".mplconfig").mkdir(parents=True, exist_ok=True)
    os.environ["HOME"] = str(_tmp_home)
    os.environ["XDG_CACHE_HOME"] = str(_tmp_home / ".cache")
    os.environ["MPLCONFIGDIR"] = str(_tmp_home / ".mplconfig")

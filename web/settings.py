"""Django settings for Shorthand's pages. Values come from environment variables."""

import os
from pathlib import Path

# -------- Core: paths, secrets and debug mode --------
BASE_DIR = Path(__file__).resolve().parent.parent
# Off by default on Vercel (which sets VERCEL), so a forgotten variable never exposes debug pages.
DEBUG = os.environ.get("DEBUG", "false" if os.environ.get("VERCEL") else "true").lower() == "true"
# "or": an empty SECRET_KEY= line in .env counts as not set
SECRET_KEY = os.environ.get("SECRET_KEY") or ("dev-only-insecure-key" if DEBUG else "")
if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY must be set when DEBUG is false")

ALLOWED_HOSTS = os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1,testserver").split(",")

# -------- Pages: routes and templates --------
ROOT_URLCONF = "web.urls"
INSTALLED_APPS = []
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "web" / "templates"],
    }
]

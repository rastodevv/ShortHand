"""Settings from the environment. Loads .env once, before anything else reads it."""

import os
from pathlib import Path

from dotenv import load_dotenv

# -------- Load .env: the project's file wins over leftover Windows/user variables --------
# (On Vercel there is no .env file, so the platform's variables are used as they are.)
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)

# -------- Agent settings --------
MODEL = os.environ.get("SHORTHAND_MODEL", "gpt-6-luna")


def openai_api_key() -> str:
    # strip(): a stray line break pasted with the key makes every request fail
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise RuntimeError("OPENAI_API_KEY is not set: copy .env.example to .env and add it")
    return key

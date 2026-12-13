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
MODERATION_MODEL = "omni-moderation-latest"
EMBEDDING_MODEL = "text-embedding-3-small"  # 1536 dimensions, matches knowledge_chunks


def _key(name: str) -> str:
    # strip(): a stray line break pasted with the key makes every request fail
    key = os.environ.get(name, "").strip()
    if not key:
        raise RuntimeError(f"{name} is not set: copy .env.example to .env and add it")
    return key


def openai_api_key() -> str:
    """Main agent key."""
    return _key("OPENAI_API_KEY")


def openai_guard_api_key() -> str:
    """Safety key (moderation + guard agent), kept apart so its spending is tracked alone."""
    return _key("OPENAI_GUARD_API_KEY")


def supabase_db_url() -> str:
    """Postgres connection for the server (bypasses RLS: never send it to a browser)."""
    return _key("SUPABASE_DB_URL")


def db_connect():
    """An autocommit connection to the database, safe behind Supabase's pooler.

    prepare_threshold=None: the transaction pooler (port 6543), the one short-lived serverless
    functions should use, hands each statement to any server connection, so prepared
    statements can't be kept between them.
    """
    import psycopg

    return psycopg.connect(supabase_db_url(), autocommit=True, prepare_threshold=None)


def supabase_url() -> str:
    return _key("SUPABASE_URL").rstrip("/")


def supabase_anon_key() -> str:
    """Public key: safe in the browser, RLS decides what it can read."""
    return _key("SUPABASE_ANON_KEY")


def supabase_service_key() -> str:
    """Server only: bypasses RLS. Never send it to a browser."""
    return _key("SUPABASE_SERVICE_ROLE_KEY")

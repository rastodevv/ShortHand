"""Test settings: fixed values, so tests never depend on the developer's .env."""

import os

import api.config  # noqa: F401  (loads .env first, so the values below win over it)

# -------- Environment for every test: debug mode, the test host, no real keys --------
os.environ.update(
    DEBUG="true",
    SECRET_KEY="test-only-secret",
    ALLOWED_HOSTS="testserver",
    OPENAI_API_KEY="",
    OPENAI_GUARD_API_KEY="",
)

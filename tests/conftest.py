"""Test settings: fixed values, so tests never depend on the developer's .env."""

import os

import pytest

import api.config  # noqa: F401  (loads .env first, so the values below win over it)

# -------- Environment for every test: debug mode, the test host, no real keys --------
os.environ.update(
    DEBUG="true",
    SECRET_KEY="test-only-secret",
    ALLOWED_HOSTS="testserver",
    OPENAI_API_KEY="",
    OPENAI_GUARD_API_KEY="",
)


@pytest.fixture(autouse=True)
def fresh_rate_limits(monkeypatch):
    """Each test starts with empty per-IP counts (every test client shares one address)."""
    from api import limits

    monkeypatch.setattr(limits, "limiter", limits.Limiter())

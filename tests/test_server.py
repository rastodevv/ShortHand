"""Phase 0 checks: the API and the pages are both served by the one app."""

from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)


# -------- API: FastAPI answers under /api --------
def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


# -------- Pages: Django answers everything else --------
def test_home_page():
    response = client.get("/")
    assert response.status_code == 200
    assert "Shorthand" in response.text


def test_unknown_page_is_404():
    assert client.get("/no-such-page").status_code == 404


# -------- Settings: an empty key in .env must not count as set --------
def test_openai_key_missing_gives_a_clear_error():
    import pytest

    from api.config import openai_api_key

    with pytest.raises(RuntimeError, match="OPENAI_API_KEY"):
        openai_api_key()

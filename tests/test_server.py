"""Phase 0 checks: the API and the pages are both served by the one app."""

from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)


# -------- API: FastAPI answers under /api --------
def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


# -------- Pages: Django serves the React app for every other path --------
def test_pages_are_the_app_with_a_strict_content_policy(monkeypatch, tmp_path):
    from web import urls

    index = tmp_path / "index.html"
    index.write_text("<title>Shorthand</title>")
    monkeypatch.setattr(urls, "INDEX", index)
    for path in ("/", "/create", "/skills/123"):  # the browser routes these
        response = client.get(path)
        assert response.status_code == 200 and "Shorthand" in response.text
    policy = response.headers["Content-Security-Policy"]
    assert "script-src 'self'" in policy and "frame-ancestors 'none'" in policy


def test_without_a_build_the_page_says_how_to_make_one(monkeypatch, tmp_path):
    from web import urls

    monkeypatch.setattr(urls, "INDEX", tmp_path / "missing.html")
    response = client.get("/")
    assert response.status_code == 503 and "npm run build" in response.text


def test_unknown_api_route_is_404_not_the_app():
    assert client.get("/api/no-such-route").status_code == 404


# -------- Settings: an empty key in .env must not count as set --------
def test_openai_key_missing_gives_a_clear_error():
    import pytest

    from api.config import openai_api_key

    with pytest.raises(RuntimeError, match="OPENAI_API_KEY"):
        openai_api_key()

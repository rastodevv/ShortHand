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


def test_a_host_that_is_not_allowed_gets_no_page(monkeypatch, tmp_path):
    from web import urls

    index = tmp_path / "index.html"
    index.write_text("<title>Shorthand</title>")
    monkeypatch.setattr(urls, "INDEX", index)
    response = client.get("/", headers={"Host": "evil.example"})
    assert response.status_code == 400 and "Shorthand" not in response.text


def test_a_gallery_name_is_the_app_and_a_gallery_file_is_the_file(monkeypatch, tmp_path):
    from fastapi import FastAPI

    from api.main import Cached
    from web import urls

    index = tmp_path / "index.html"
    index.write_text("<title>Shorthand</title>")
    monkeypatch.setattr(urls, "INDEX", index)
    files = tmp_path / "gallery"
    files.mkdir()
    (files / "notes.md").write_text("---\nname: notes\n---\n")
    site = FastAPI()
    site.mount("/gallery", Cached(3600, pages=True, directory=files))
    gallery = TestClient(site)
    assert gallery.get("/gallery/notes.md").text.startswith("---")
    page = gallery.get("/gallery/notes")  # the page that shows notes.md on the board
    assert page.status_code == 200 and "Shorthand" in page.text
    assert "script-src 'self'" in page.headers["Content-Security-Policy"]
    assert gallery.get("/gallery/missing.md").status_code == 404  # a missing file stays missing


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

"""Page routes: every page is the React app (frontend/), which does its own routing."""

from django.http import HttpResponse
from django.shortcuts import render
from django.urls import re_path

from api.config import supabase_url
from web.settings import BASE_DIR

INDEX = BASE_DIR / "frontend" / "dist" / "index.html"


# -------- Security headers: the page may only talk to us and to Supabase sign-in --------
def csp() -> str:
    return "; ".join(
        [
            "default-src 'self'",
            f"connect-src 'self' {supabase_url()}",
            "img-src 'self' data:",
            "style-src 'self'",  # React and Motion set styles through the DOM, which CSP allows
            "script-src 'self'",
            "object-src 'none'",
            "base-uri 'none'",
            "frame-ancestors 'none'",
            "form-action 'self'",
        ]
    )


def page_headers() -> dict[str, str]:
    return {
        "Content-Security-Policy": csp(),
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "same-origin",
    }


def app(request):
    request.get_host()  # refuses (400) a host that isn't in ALLOWED_HOSTS
    if not INDEX.exists():  # no build yet: say how to make one
        return render(request, "home.html", status=503)
    html = INDEX.read_bytes()
    return HttpResponse(html, content_type="text/html; charset=utf-8", headers=page_headers())


# Unknown /api/ paths stay 404s, so a typo in the API never returns a web page.
urlpatterns = [re_path(r"^(?!api/).*$", app, name="app")]

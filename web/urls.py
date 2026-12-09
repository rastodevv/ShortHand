"""Page routes."""

from django.urls import path
from django.views.generic import TemplateView

# -------- Routes: one page for now --------
urlpatterns = [
    path("", TemplateView.as_view(template_name="home.html"), name="home"),
]

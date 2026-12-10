"""Delivered files in Supabase Storage (private "generations" bucket). Server-side only.

Files live at <user id>/<generation id>/<file name>; the bucket's RLS lets each user read only
their own folder, and the server (service key) writes them.
"""

import urllib.parse
import urllib.request

from api.config import supabase_service_key, supabase_url

BUCKET = "generations"


def _request(method: str, path: str, data: bytes | None = None, content_type: str = ""):
    url = f"{supabase_url()}/storage/v1/object/{BUCKET}/{urllib.parse.quote(path)}"
    key = supabase_service_key()
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    if content_type:
        headers["Content-Type"] = content_type
    return urllib.request.Request(url, data=data, method=method, headers=headers)


TYPES = {".md": "text/markdown", ".zip": "application/zip"}


def content_type(filename: str) -> str:
    """Only .md and .zip: anything else is refused (a real check found a '.exe' accepted
    when every non-zip file was labelled as Markdown)."""
    for extension, kind in TYPES.items():
        if filename.endswith(extension):
            return kind
    raise ValueError(f"only .md and .zip files are stored, not {filename!r}")


# -------- Entry points --------
def upload(path: str, data: bytes) -> None:
    """Store a file; raises on failure (the caller keeps the job's result as a fallback)."""
    request = _request("POST", path, data, content_type(path))
    with urllib.request.urlopen(request, timeout=30):
        pass


def download(path: str) -> bytes:
    with urllib.request.urlopen(_request("GET", path), timeout=30) as response:
        return response.read()

"""Who is calling? The browser sends its Supabase login token; Supabase tells us whose it is."""

import json
import urllib.error
import urllib.request

from api.config import supabase_anon_key, supabase_url


def user_id_from_token(token: str) -> str | None:
    """The user's id if Supabase accepts the token, else None. Never raises for a bad token."""
    request = urllib.request.Request(
        supabase_url() + "/auth/v1/user",
        headers={"apikey": supabase_anon_key(), "Authorization": f"Bearer {token}"},
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return json.loads(response.read()).get("id")
    except (urllib.error.URLError, ValueError):
        return None

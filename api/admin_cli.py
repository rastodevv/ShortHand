"""Give or remove the admin role (admins see everyone's work and the blocked requests).

    python -m api.admin_cli make-admin you@example.com
    python -m api.admin_cli remove-admin you@example.com

The person must have signed up first. Uses the server database connection.
"""

import sys

import psycopg

from api.config import supabase_db_url

ROLES = {"make-admin": "admin", "remove-admin": "user"}


def main() -> int:
    if len(sys.argv) != 3 or sys.argv[1] not in ROLES:
        print(__doc__)
        return 1
    command, email = sys.argv[1], sys.argv[2].strip().lower()
    with psycopg.connect(supabase_db_url(), autocommit=True) as conn:
        changed = conn.execute(
            "update public.profiles set role = %s"
            " where id = (select id from auth.users where lower(email) = %s)",
            (ROLES[command], email),
        ).rowcount
    print(f"{email} is now {ROLES[command]}." if changed else f"No account found for {email}.")
    return 0 if changed else 2


if __name__ == "__main__":
    sys.exit(main())

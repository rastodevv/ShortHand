# Sign-up and sign-in setup (Supabase Auth)

Shorthand uses Supabase Auth: email and password, with an email confirmation. The website (Phase 8) calls Supabase directly with the public (anon) key. Our API only checks the login token on each request (`api/auth.py`). These settings live in the Supabase dashboard, not in code.

## 1. Settings to check (dashboard)

| Where | Setting | Value |
|---|---|---|
| Authentication → Sign In / Providers → Email | Email provider | On |
| Same page | Confirm email | **On** (new accounts must click the link in their email) |
| Same page | Minimum password length | 8 or more |
| Authentication → URL Configuration | Site URL | `http://127.0.0.1:<port>` while developing; the live address later |
| Same page | Redirect URLs | Add `http://127.0.0.1:*/**` for local development |

## 2. Emails: the built-in sender is for testing only

Supabase's built-in email sender only sends a few emails per hour, and only to addresses in your Supabase team. Before real users sign up (Phase 10), connect your own email sender under **Authentication → Emails → SMTP Settings**, for example Resend (free tier). The confirmation and password-reset templates can be edited on the same page.

## 3. Make yourself an admin

Admins have no quota and can see everyone's saved work and the blocked requests.
1. Sign up on the site (Phase 8), or in the dashboard under **Authentication → Users → Add user**.
2. Then run:

```powershell
.venv\Scripts\python -m api.admin_cli make-admin you@example.com
```

## 4. What each flow uses

| Flow | Handled by |
|---|---|
| Sign up, confirm email, sign in, sign out, reset password | Supabase Auth, from the website (supabase-js) |
| Checking who is calling the API | `api/auth.py` (asks Supabase about the token) |
| Profile row and role | Created automatically at sign-up (`handle_new_user` trigger) |
| Quotas, saved work, admin pages | Our API (`/api/me`, `/api/generations`, `/api/admin/...`) |

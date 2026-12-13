# Deploying to Vercel

Import the GitHub repo in Vercel, add the variables below, and deploy. `vercel.json` does the rest: it builds the website, ships it with the API as one Python function, and allows each request up to 300 seconds. Every push to `main` then redeploys.

Leave the framework, build and output settings on their defaults.

## 1. Environment variables

Add these in Vercel under **Project → Settings → Environment Variables** (Production, and Preview if you want preview links to work).

| Variable | What it is | Where to find it | Production value |
|---|---|---|---|
| `SECRET_KEY` | Django's signing key | Make one: `python -c "import secrets; print(secrets.token_urlsafe(50))"` | the long random text |
| `DEBUG` | Debug pages | | `false` |
| `ALLOWED_HOSTS` | Addresses the site answers to | Your Vercel address | `.vercel.app` (and your own domain, comma-separated) |
| `TRUST_PROXY` | Read each visitor's own address behind Vercel | | `1` |
| `OPENAI_API_KEY` | The model that chats and writes skills | platform.openai.com → API keys | your key |
| `OPENAI_GUARD_API_KEY` | The safety checks, billed separately | A second key in the same place | your second key |
| `SHORTHAND_MODEL` | The model's name | | `gpt-6-luna` (or leave it out) |
| `SUPABASE_URL` | Your Supabase project | Supabase → Project Settings → API | `https://<ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Public key, used in the browser | Same page ("anon" / "publishable") | the key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server key that bypasses row security | Same page ("service_role" / "secret") | the key |
| `SUPABASE_DB_URL` | Database connection | Supabase → **Connect** → **Transaction pooler** | `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres` |

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are built into the website, so change them and then **redeploy**. The build stops with a message if either is missing.

Only those two reach the browser. Never give any other key a name starting with `VITE_`.

## 2. Your steps, in order

1. **Apply the database migrations** from your computer (they include the shared rate-limit table). Use the **Session pooler** string (port 5432) from your `.env`:
   ```powershell
   npx supabase db push --dry-run "--remote=$env:SUPABASE_DB_URL"
   ```
   Read the list, then run it without `--dry-run`.
2. **Import the repo in Vercel** and add the variables above, then deploy.
3. **Supabase → Authentication → URL Configuration:** set **Site URL** to `https://<your-app>.vercel.app`, and add `https://<your-app>.vercel.app/**` to **Redirect URLs** (keep `http://127.0.0.1:*/**` for local work).
4. **Connect an email sender** under **Authentication → Emails → SMTP Settings** (for example Resend). Supabase's built-in sender only mails your own team, so nobody else could confirm an account.
5. **Set a monthly spending limit on both OpenAI keys** in the OpenAI dashboard.
6. **Make yourself an admin** after signing up: `.venv\Scripts\python -m api.admin_cli make-admin you@example.com`

## 3. Check after deploying

1. `https://<your-app>.vercel.app/api/health` answers `{"status":"ok"}`.
2. Sign up with a new address.
3. Open the confirmation email and click the link; you land signed in.
4. Ask for one skill. The reply, the checklist and the file should appear piece by piece, not all at once.
5. Download it.
6. Ask for a second skill the same day: you get the "Limit reached" card with a countdown.
7. Open `https://<your-app>.vercel.app/standards` and refresh: the page loads.
8. Ask for a workflow (the longest job) and check it finishes.

## Limits worth knowing

- **300 seconds per request** is the Hobby plan's maximum with Fluid compute (on by default). A workflow takes about 90 to 150 seconds. If one is cut off, it is saved and **Resume** continues it.
- A job cut off that way can be resumed once it has been idle for 15 minutes.
- Node uses Vercel's default version; if the build fails on Node, set **Settings → Build and Deployment → Node.js Version** to 24.x.

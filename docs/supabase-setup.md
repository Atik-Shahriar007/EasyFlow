# Connecting EasyFlow to Supabase and Vercel

This guide lists the exact one-time owner steps needed to activate cloud sync (Phase 3).
Nothing in this guide commits secrets: values live in `app/.env.local` (gitignored),
`app/.env.rls.local` (gitignored), and Vercel/Supabase dashboards.

## 1. Create the Supabase project

1. Sign in at <https://supabase.com/dashboard> and create a new project:
   - Name: `easyflow` (or `easyflow-prod`).
   - Database password: generate a strong one and keep it in your password manager.
   - Region: **Southeast Asia (Singapore) — `ap-southeast-1`** (recommended; Mumbai is the
     alternative only if you specifically want India data residency).
   - Plan: Free is sufficient for the first release.
2. Wait for provisioning, then open **Project Settings → API** and note:
   - **Project URL**
   - **anon public** key
   - **Project ref** (also visible in the dashboard URL or Settings → General)
3. Open **Authentication → URL Configuration**:
   - **Site URL**: your Vercel production URL (e.g. `https://easyflow-<you>.vercel.app`)
     — during first local testing you can temporarily use `http://localhost:5173`, then
     update it to production before release.
   - **Redirect URLs** (add all that apply):
     - `http://localhost:5173/**`
     - `http://127.0.0.1:5173/**`
     - `https://<your-production-domain>/**`
     - `https://*-<your-vercel-team-slug>.vercel.app/**` (for preview deployments)
4. Keep **Authentication → Providers → Email** enabled. Magic links use `signInWithOtp`;
   the live RLS verification script creates temporary password users via the admin API and
   signs them in with email/password, so leave Email+Password sign-in available as well.

## 2. Local environment files (never commit)

In `app/`:

```powershell
Copy-Item .env.example .env.local
```

Fill `app/.env.local` with the two public browser values from Supabase:

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

For the live RLS verification script, create `app/.env.rls.local` (also gitignored):

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-public-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

Only the RLS script reads the service-role key; it never enters the browser bundle or
repository. You can delete `.env.rls.local` when done if you prefer.

## 3. Supabase CLI login, link, migrate

In a terminal at the repository root, run once:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
```

`login` opens a browser to authorize the CLI on this machine; `link` asks for the database
password you stored in step 1.

Then apply the schema and deploy the Edge Function (the agent can run these after you are
linked):

```powershell
npx supabase db push
npx supabase functions deploy delete-account
```

Verify the security model with two temporary users (cleaned up automatically):

```powershell
cd app
npm run verify:rls
```

With `.env.rls.local` present (service-role key), also verify the real browser cloud
sync flow locally (starts its own Vite server, creates and removes a temporary user):

```powershell
npm run verify:cloud
```

To verify a deployed environment instead, pass `EASYFLOW_APP_URL=https://<deployment>/`.

## 4. Connect Vercel through GitHub

1. At <https://vercel.com/new>, import the GitHub repository
   `Atik-Shahriar007/EasyFlow`.
2. Set **Root Directory** to `app`. Framework preset: Vite. Build command:
   `npm run build`; output directory: `dist`.
3. Add Environment Variables (for Production, Preview, and Development as desired):
   - `VITE_SUPABASE_URL` = project URL
   - `VITE_SUPABASE_ANON_KEY` = anon public key
4. Deploy. Vercel builds on every push to `main` and creates preview deployments for
   branches.
5. After the first deployment, copy the production URL into Supabase **Site URL** and
   add it to **Redirect URLs** (step 1) so magic links redirect correctly.

## 5. Verify staging

- Open the preview/production URL, choose **Sign in**, request a magic link, and complete
  the email link flow. You should see the top bar show **Synced** and your email/avatar.
- Optionally run the live browser check against the deployment:
  `EASYFLOW_APP_URL=https://<deployment>/ npm run verify:cloud` (with
  `SUPABASE_SERVICE_ROLE_KEY` set locally).
- Sign out and confirm the local workspace is still accessible and the cached cloud data
  is cleared.
- Optional: delete a test account from Settings → **Delete account** and confirm the
  Edge Function runs and returns you to the local workspace.

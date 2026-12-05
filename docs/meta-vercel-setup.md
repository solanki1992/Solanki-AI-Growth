# Meta Instagram API with Unified Login and Vercel setup

## Meta configuration

Use **Instagram API → API setup with Unified login** in the Meta app dashboard.

Create or select a Facebook Login for Business configuration with the Instagram assets and permissions the product needs. The configuration must be marked **Instagram Login Compatible**. Register the callback URLs for every environment you will test. Production:

`https://solanki-ai-growth.vercel.app/api/instagram/callback`

Vercel Preview branch alias (use the current stable branch domain shown in Vercel → Deployments → deployment details):

`https://solanki-ai-growth-git-feature-instagram-logi-a72a5e-solanki1992.vercel.app/api/instagram/callback`

The login route builds the redirect URI from the exact host serving the dashboard so the OAuth state cookie and callback stay on the same domain. The callback also sends that same URI during the authorization-code exchange. If Vercel changes the branch alias, update the registered Meta redirect URI to match.

Set its configuration ID as `META_CONFIG_ID`. The ID is not a secret.

The app's login button opens the Meta-hosted Facebook Login for Business dialog using `client_id`, `config_id`, `redirect_uri`, `response_type=code`, `display=popup`, and `prompt=login`.

## Required Vercel environment variables

Configure these in Vercel → Project → Settings → Environment Variables. Use Production and Preview only where intended.

- `META_APP_ID`: Meta App ID from App Settings → Basic.
- `META_APP_SECRET`: Meta App Secret from App Settings → Basic. Keep private.
- `META_CONFIG_ID`: Configuration ID shown under Instagram API → API setup with Unified login.
- `META_SESSION_SECRET`: unique cryptographically random secret with at least 32 characters. Keep private.
- `POSTGRES_URL`: Neon pooled Postgres connection string created by the Vercel Neon integration. The code also accepts `DATABASE_URL` as a backwards-compatible alternative.
- `META_GRAPH_API_VERSION`: optional supported Graph API version. The current fallback is `v27.0`.

Never commit these values or send them in chat or screenshots. Redeploy after changing environment variables.

## Database provisioning and migration

The app uses Neon Postgres through Vercel Marketplace. Ensure `POSTGRES_URL` is available to the deployment.

Run `db/migrations/001_instagram_sessions.sql` once against the connected database before enabling Instagram login. The migration creates the `instagram_sessions` table.

## Permissions and assets

The Meta configuration controls the requested permissions and assets. For the current connection flow, it must include:
- `instagram_basic`
- The Instagram professional account that the user intends to connect

Add publishing, comments, messaging, and insights permissions only when those features are implemented and needed. Meta may require App Review / Advanced Access before accounts outside app roles can use them.

## Unified Login flow

1. The browser starts OAuth at Meta's Facebook Login for Business dialog with the configured `config_id`.
2. Meta redirects to the callback with a short-lived authorization code.
3. The server exchanges the code at `graph.facebook.com/{version}/oauth/access_token` using the Meta App ID and App Secret.
4. The server reads `client_business_id` from `/me?fields=client_business_id`.
5. The server reads shared Instagram professional accounts from `/me/assigned_instagram_accounts?fields=id,username`.
6. This first version connects exactly one shared Instagram account. If zero or multiple accounts are returned, it asks the user to retry with the intended account selected.

Unified Login does not require the Instagram account to be linked to a Facebook Page. The app uses the Instagram account ID directly with Graph API endpoints.

## Phase 1 security design

- OAuth state is random, HttpOnly, Secure, SameSite=Lax, and short-lived.
- The callback validates OAuth state and performs code/token exchanges on the server.
- The access token, client business ID, configuration ID, and account metadata are encrypted with AES-256-GCM before being stored in Postgres.
- The browser cookie is an opaque random session ID. Only its SHA-256 hash is stored in Postgres.
- The browser cookie is HttpOnly, Secure, SameSite=Lax and contains no access token or account details.
- `GET /api/instagram/session` returns safe account metadata only; it never returns tokens.
- `POST /api/instagram/disconnect` deletes the local server-side session and clears the browser cookie. To revoke the business integration itself, remove it from Meta Business settings.
- Sessions expire after 30 days. If Meta returns an explicit `expires_in`, the session is also invalidated at that time. Token expiration otherwise follows the Meta configuration selected in the App Dashboard.

## Operational notes

- The database migration must be applied before OAuth login can complete.
- Configure a strong random `META_SESSION_SECRET` (32+ characters) before deployment.
- Keep database credentials and Meta secrets in Vercel environment variables only.
- This is still a single-account integration. Account switching, multi-user isolation, audit logging, token refresh automation, and automated deletion workflows are outside Phase 1.

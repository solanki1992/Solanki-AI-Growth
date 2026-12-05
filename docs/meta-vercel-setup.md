# Meta OAuth and Vercel setup

## Callback URL

Register this exact URL in the Meta app's Facebook Login / Facebook Login for Business OAuth redirect URI allowlist:

`https://solanki-ai-growth.vercel.app/api/instagram/callback`

The app uses Facebook Login with a linked Facebook Page and Instagram Professional account.

## Required Vercel environment variables

Configure these in Vercel → Project → Settings → Environment Variables. Use Production and Preview only where intended.

- `META_APP_ID`: App ID from Meta App Settings → Basic.
- `META_APP_SECRET`: App Secret from Meta App Settings → Basic. Keep private.
- `META_SESSION_SECRET`: unique cryptographically random secret with at least 32 characters. Keep private.
- `POSTGRES_URL`: Neon pooled Postgres connection string created by the Vercel Neon integration. The code also accepts `DATABASE_URL` as a backwards-compatible alternative.
- `META_GRAPH_API_VERSION`: optional pinned Graph API version supported by Meta. The current code fallback is `v25.0`.

Never commit these values or send them in chat or screenshots. Redeploy after changing environment variables.

## Database provisioning and migration

The app uses Neon Postgres through Vercel Marketplace. Vercel Postgres is no longer offered for new projects; connect a Neon Postgres integration and ensure `POSTGRES_URL` is available to the deployment.

Run `db/migrations/001_instagram_sessions.sql` once against the connected database before enabling Instagram login. The migration creates the `instagram_sessions` table.

## Permissions

The current login route requests:
- `pages_show_list`
- `pages_read_engagement`
- `instagram_basic`
- `instagram_content_publish`
- `instagram_manage_comments`
- `instagram_manage_messages`
- `instagram_manage_insights`

Only request permissions that are enabled for the app and needed by the product. Meta may require App Review / Advanced Access before accounts outside app roles can use them.

## Phase 1 security design

- OAuth state is random, HttpOnly, Secure, SameSite=Lax, and short-lived.
- The callback validates OAuth state and performs code/token exchanges on the server.
- The callback refuses to create a session if the long-lived token exchange fails; it never falls back to persisting a short-lived token.
- A random opaque session ID is placed in the browser cookie. Only its SHA-256 hash is stored in Postgres.
- The Page access token, user access token, and account metadata are encrypted with AES-256-GCM before being stored in Postgres.
- The browser cookie is HttpOnly, Secure, SameSite=Lax and contains no access token or account details.
- `GET /api/instagram/session` returns safe account metadata only; it never returns tokens.
- `POST /api/instagram/disconnect` deletes the server-side session and clears the browser cookie. It also attempts to revoke the Meta permission.
- Sessions expire after 30 days. When the exchanged user token's reported expiry is reached, the session is invalidated and the user must authorize again.

## Operational notes

- The database migration must be applied before OAuth login can complete.
- Configure a strong random `META_SESSION_SECRET` (32+ characters) before deployment.
- Keep database credentials and Meta secrets in Vercel environment variables only.
- Token expiry is tracked conservatively from Meta's token-exchange response. Expired tokens require reauthorization; automatic refresh is intentionally not assumed.
- This is still a single-account integration. Account switching, multi-user isolation, audit logging, and automated deletion workflows are outside Phase 1.

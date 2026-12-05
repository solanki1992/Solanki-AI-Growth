# Instagram Login and Vercel setup

## Instagram Login callback URL

Register this exact URL in Meta App Dashboard → Instagram → API setup with Instagram login → Business login settings → OAuth redirect URIs:

`https://solanki-ai-growth.vercel.app/api/instagram/callback`

The app uses Instagram API with Instagram Login. A Facebook Page is not required.

## Meta app setup

1. In Meta for Developers, open the app and add the Instagram product / Instagram API with Instagram Login.
2. Complete Business Login settings.
3. Add the production callback URL above to OAuth redirect URIs.
4. Configure the app's required permissions and access level. Standard Access is for Instagram professional accounts you own/manage and have added to the app; Advanced Access is needed for accounts you do not own/manage.
5. Copy the **Instagram App ID** and **Instagram App Secret** from Instagram → API setup with Instagram login → Business login settings. These are the credentials required by this implementation; do not assume the Facebook App ID/Secret are interchangeable.

Official setup and OAuth flow: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login

## Required Vercel environment variables

Configure these in Vercel → Project → Settings → Environment Variables. Use Production and Preview only where intended.

- `INSTAGRAM_APP_ID`: Instagram App ID from the Instagram Login settings.
- `INSTAGRAM_APP_SECRET`: Instagram App Secret from the Instagram Login settings. Keep private.
- `META_SESSION_SECRET`: unique cryptographically random secret with at least 32 characters. Keep private.
- `POSTGRES_URL`: Neon pooled Postgres connection string created by the Vercel Neon integration. The code also accepts `DATABASE_URL` as a backwards-compatible alternative.
- `META_GRAPH_API_VERSION`: optional Graph API version for profile/API requests. Current fallback is `v27.0`.

The old `META_APP_ID` and `META_APP_SECRET` variables belong to the previous Facebook Login flow and are no longer read by the Instagram Login callback. Keep secrets in Vercel only; never commit or send them in chat or screenshots. Redeploy after changing environment variables.

## Permissions requested

The Instagram Login route requests:
- `instagram_business_basic`
- `instagram_business_content_publish`
- `instagram_business_manage_comments`
- `instagram_business_manage_messages`

Meta may require App Review / Advanced Access before accounts outside app roles can use these permissions.

## Token flow

- Authorization starts at `https://www.instagram.com/oauth/authorize`.
- The one-time code is exchanged server-side at `https://api.instagram.com/oauth/access_token`.
- The short-lived token is exchanged server-side at `https://graph.instagram.com/access_token` for a long-lived token.
- The professional account ID and username are read from `/v27.0/me?fields=user_id,username`.
- The long-lived Instagram token is encrypted with AES-256-GCM in Neon Postgres. Only a random opaque session ID is placed in the HttpOnly, Secure, SameSite=Lax cookie; only its SHA-256 hash is stored in Postgres.
- Session status returns account metadata only; it never returns access tokens.
- Disconnect deletes the local server-side session and clears the cookie. The user can revoke the app's authorization from Instagram's Apps and Websites settings.
- The authorization code is single-use. Long-lived tokens are valid for 60 days and can be refreshed while valid; automatic refresh is not implemented in this phase.

## Database provisioning and migration

The app uses Neon Postgres through Vercel Marketplace. Ensure `POSTGRES_URL` is available to the deployment.

Run `db/migrations/001_instagram_sessions.sql` once against the connected database before enabling Instagram login. The migration creates the `instagram_sessions` table.

## Phase 1 security design

- OAuth state is random, HttpOnly, Secure, SameSite=Lax, and short-lived.
- The callback validates OAuth state and performs code/token exchanges on the server.
- The callback refuses to create a session if token exchange or expiry metadata is missing.
- Access tokens are encrypted with AES-256-GCM before being stored in Postgres.
- The browser cookie contains no access token or account details.
- Sessions expire after 30 days or when the token expires, whichever comes first.
- Keep database credentials and Instagram App Secret in Vercel environment variables only.

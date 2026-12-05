# Meta OAuth and Vercel setup

## Callback URL

Register this exact URL in the Meta app's Facebook Login / Facebook Login for Business OAuth redirect URI allowlist:

`https://solanki-ai-growth.vercel.app/api/instagram/callback`

The app uses the Facebook Login path for the Instagram API with Facebook Login (the Meta dashboard's Unified Login setup), because this configuration uses a linked Facebook Page.

## Vercel environment variables

In Vercel → Project → Settings → Environment Variables, add these values for Production (and Preview only if you intend to test there):

- `META_APP_ID`: App ID from Meta App Settings → Basic.
- `META_APP_SECRET`: App Secret from Meta App Settings → Basic. Keep private.
- `META_SESSION_SECRET`: a unique random secret of at least 32 characters, generated and stored privately.
- `META_GRAPH_API_VERSION`: optional; set to a currently supported Graph API version after checking Meta's changelog. The code fallback is `v25.0`.

Redeploy after adding or changing environment variables.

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

## Security notes

- Never commit app secrets or access tokens to GitHub.
- Never send secrets or tokens in chat or screenshots.
- The callback validates OAuth state, exchanges the code server-side, and encrypts the selected Page token in an HttpOnly, Secure cookie.
- The current callback intentionally refuses to choose an account if zero or multiple linked professional Instagram accounts are returned.
- This is an initial single-account integration; add persistent token storage, token refresh, account switching, disconnect, and data deletion flows before production use with other users.

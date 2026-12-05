import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const appId = process.env.META_APP_ID;
  const configId = process.env.META_CONFIG_ID;

  if (!appId || !configId) {
    return NextResponse.json(
      { error: "META_APP_ID and META_CONFIG_ID must be configured in Vercel." },
      { status: 503 },
    );
  }

  const state = randomBytes(32).toString("hex");
  const url = new URL("https://www.facebook.com/dialog/oauth");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("config_id", configId);
  // Keep the OAuth state cookie and callback on the same host. This supports
  // Vercel Preview deployments as well as the production domain.
  const redirectUri = new URL("/api/instagram/callback", request.url).toString();
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("override_default_response_type", "true");
  url.searchParams.set("display", "popup");
  url.searchParams.set("prompt", "login");
  url.searchParams.set("state", state);

  const response = NextResponse.redirect(url);
  response.headers.set("cache-control", "no-store");
  response.headers.set("referrer-policy", "no-referrer");
  response.cookies.set("ig_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}

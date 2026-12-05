import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

const REDIRECT_URI = "https://solanki-ai-growth.vercel.app/api/instagram/callback";

export async function GET() {
  const appId = process.env.INSTAGRAM_APP_ID;
  if (!appId) {
    return NextResponse.json(
      { error: "INSTAGRAM_APP_ID is not configured in Vercel." },
      { status: 503 },
    );
  }

  const state = randomBytes(32).toString("hex");
  const scopes = [
    "instagram_business_basic",
    "instagram_business_content_publish",
    "instagram_business_manage_comments",
    "instagram_business_manage_messages",
  ].join(",");

  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes);
  url.searchParams.set("state", state);
  url.searchParams.set("enable_fb_login", "false");
  url.searchParams.set("force_reauth", "true");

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

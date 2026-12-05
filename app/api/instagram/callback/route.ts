import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  createInstagramSession,
  sessionCookieMaxAge,
} from "@/lib/instagram-session";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";
const REDIRECT_URI = "https://solanki-ai-growth.vercel.app/api/instagram/callback";

function safePage(html: string, status = 200) {
  const response = new NextResponse(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
    },
  });
  response.cookies.set("ig_oauth_state", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

function oauthErrorPage(message: string, status = 400) {
  return safePage(
    `<h1>Instagram connection failed</h1><p>${message}</p><p>Return to Solanki AI Growth and try again. If the problem continues, check the Instagram Login settings in Meta for Developers.</p>`,
    status,
  );
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const expectedState = (await cookies()).get("ig_oauth_state")?.value;

  if (url.searchParams.has("error")) {
    return oauthErrorPage("You cancelled Instagram authorization or did not grant access.");
  }

  if (!code || !returnedState || !expectedState || returnedState !== expectedState) {
    return oauthErrorPage("The authorization response could not be verified. Please start again from the dashboard.", 400);
  }

  const appId = process.env.INSTAGRAM_APP_ID;
  const appSecret = process.env.INSTAGRAM_APP_SECRET;
  const sessionSecret = process.env.META_SESSION_SECRET;
  if (!appId || !appSecret || !sessionSecret || sessionSecret.length < 32) {
    return oauthErrorPage("Setup is incomplete. The app owner must configure Instagram App ID, Instagram App Secret, session secret, and database in Vercel.", 503);
  }

  try {
    // Exchange the one-time authorization code for a short-lived Instagram token.
    const form = new FormData();
    form.set("client_id", appId);
    form.set("client_secret", appSecret);
    form.set("grant_type", "authorization_code");
    form.set("redirect_uri", REDIRECT_URI);
    form.set("code", code);

    const tokenResponse = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      body: form,
      cache: "no-store",
    });
    const tokenData = await tokenResponse.json();
    const shortLivedToken =
      typeof tokenData.access_token === "string"
        ? tokenData.access_token
        : typeof tokenData.data?.[0]?.access_token === "string"
          ? tokenData.data[0].access_token
          : null;

    if (!tokenResponse.ok || !shortLivedToken) {
      console.error("Instagram short-lived token exchange failed", {
        status: tokenResponse.status,
        errorType: tokenData.error_type,
        errorCode: tokenData.code,
      });
      return oauthErrorPage("Meta could not exchange the authorization code. Check the Instagram App ID, App Secret, and exact OAuth redirect URI.");
    }

    // Exchange for a long-lived token. This request must remain server-side.
    const longUrl = new URL("https://graph.instagram.com/access_token");
    longUrl.searchParams.set("grant_type", "ig_exchange_token");
    longUrl.searchParams.set("client_secret", appSecret);
    longUrl.searchParams.set("access_token", shortLivedToken);

    const longResponse = await fetch(longUrl, { cache: "no-store" });
    const longData = await longResponse.json();
    if (
      !longResponse.ok ||
      typeof longData.access_token !== "string" ||
      typeof longData.expires_in !== "number" ||
      longData.expires_in <= 0
    ) {
      console.error("Instagram long-lived token exchange failed", {
        status: longResponse.status,
        errorType: longData.error_type,
        errorCode: longData.code,
      });
      return oauthErrorPage("Instagram did not issue a valid long-lived token. No session was created. Please retry after checking the Meta app configuration.");
    }

    // Read the professional account identity directly; no Facebook Page is needed.
    const profileUrl = new URL(`https://graph.instagram.com/${GRAPH_VERSION}/me`);
    profileUrl.searchParams.set("fields", "user_id,username");
    profileUrl.searchParams.set("access_token", longData.access_token);
    const profileResponse = await fetch(profileUrl, { cache: "no-store" });
    const profileData = await profileResponse.json();
    const profile = Array.isArray(profileData.data) ? profileData.data[0] : profileData;

    if (
      !profileResponse.ok ||
      typeof profile?.user_id !== "string" && typeof profile?.id !== "string" ||
      typeof profile?.username !== "string"
    ) {
      console.error("Instagram profile lookup failed", {
        status: profileResponse.status,
        errorType: profileData.error_type,
        errorCode: profileData.code,
      });
      return oauthErrorPage("Instagram authorized the app, but the professional account profile could not be read. Confirm instagram_business_basic is enabled.");
    }

    const instagramUserId = String(profile.user_id ?? profile.id);
    const tokenExpiresAt = new Date(Date.now() + longData.expires_in * 1000);

    const sessionId = await createInstagramSession(
      {
        instagramUserId,
        instagramUsername: profile.username,
        instagramAccessToken: longData.access_token,
        connectedAt: new Date().toISOString(),
      },
      tokenExpiresAt,
    );

    const response = NextResponse.redirect(new URL("/", request.url));
    response.headers.set("cache-control", "no-store");
    response.headers.set("referrer-policy", "no-referrer");
    response.cookies.set("ig_session_v2", sessionId, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: sessionCookieMaxAge(),
    });
    response.cookies.set("ig_oauth_state", "", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("Instagram OAuth callback failed", error);
    return oauthErrorPage("Something went wrong while completing Instagram authorization. Please try again later.", 500);
  }
}

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  createInstagramSession,
  sessionCookieMaxAge,
} from "@/lib/instagram-session";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v25.0";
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

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const expectedState = (await cookies()).get("ig_oauth_state")?.value;

  if (url.searchParams.get("error")) {
    return safePage(
      "<h1>Instagram connection cancelled</h1><p>You did not grant access. You can close this tab and try again.</p>",
    );
  }

  if (!code || !returnedState || !expectedState || returnedState !== expectedState) {
    return safePage(
      "<h1>Connection could not be verified</h1><p>Please return to the dashboard and try connecting again.</p>",
      400,
    );
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const sessionSecret = process.env.META_SESSION_SECRET;
  if (!appId || !appSecret || !sessionSecret || sessionSecret.length < 32) {
    return safePage(
      "<h1>Setup incomplete</h1><p>The app owner must configure Meta credentials, a 32-character session secret, and the database in Vercel.</p>",
      503,
    );
  }

  try {
    const tokenUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`,
    );
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("redirect_uri", REDIRECT_URI);
    tokenUrl.searchParams.set("code", code);

    const tokenResponse = await fetch(tokenUrl, { cache: "no-store" });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || typeof tokenData.access_token !== "string") {
      return safePage(
        "<h1>Meta token exchange failed</h1><p>Check the Meta App ID, App Secret, redirect URI, and requested permissions.</p>",
        400,
      );
    }

    const longUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`,
    );
    longUrl.searchParams.set("grant_type", "fb_exchange_token");
    longUrl.searchParams.set("client_id", appId);
    longUrl.searchParams.set("client_secret", appSecret);
    longUrl.searchParams.set("fb_exchange_token", tokenData.access_token);

    const longResponse = await fetch(longUrl, { cache: "no-store" });
    const longData = await longResponse.json();
    if (!longResponse.ok || typeof longData.access_token !== "string" || typeof longData.expires_in !== "number" || longData.expires_in <= 0) {
      // Do not silently persist a short-lived token as a fallback.
      return safePage(
        "<h1>Long-lived token exchange failed</h1><p>No session was created. Please retry the connection and check the Meta app configuration.</p>",
        400,
      );
    }

    const pagesUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts`,
    );
    pagesUrl.searchParams.set(
      "fields",
      "id,name,access_token,instagram_business_account{id,username}",
    );
    pagesUrl.searchParams.set("access_token", longData.access_token);

    const pagesResponse = await fetch(pagesUrl, { cache: "no-store" });
    const pagesData = await pagesResponse.json();
    if (!pagesResponse.ok || !Array.isArray(pagesData.data)) {
      return safePage(
        "<h1>Could not read Facebook Pages</h1><p>Confirm pages_show_list and pages_read_engagement access, and that the Facebook profile manages the linked Page.</p>",
        400,
      );
    }

    const connected = pagesData.data.filter(
      (page: any) =>
        page.instagram_business_account?.id && page.access_token,
    );

    if (connected.length !== 1) {
      return safePage(
        connected.length === 0
          ? "<h1>No linked Instagram professional account found</h1><p>Link your Instagram Creator or Business account to a Facebook Page managed by this Facebook profile.</p>"
          : "<h1>More than one Instagram account found</h1><p>For safety, no account was selected. An account picker is required before connecting multiple accounts.</p>",
        400,
      );
    }

    const page = connected[0];
    const tokenExpiresAt = new Date(Date.now() + longData.expires_in * 1000);

    const sessionId = await createInstagramSession(
      {
        pageId: String(page.id),
        pageName: String(page.name),
        pageAccessToken: String(page.access_token),
        userAccessToken: String(longData.access_token),
        instagramUserId: String(page.instagram_business_account.id),
        instagramUsername:
          typeof page.instagram_business_account.username === "string"
            ? page.instagram_business_account.username
            : null,
        connectedAt: new Date().toISOString(),
      },
      tokenExpiresAt,
    );

    const response = NextResponse.redirect(new URL("/", request.url));
    response.headers.set("cache-control", "no-store");
    response.headers.set("referrer-policy", "no-referrer");
    response.cookies.set("ig_session", sessionId, {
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
  } catch {
    return safePage(
      "<h1>Connection error</h1><p>Something went wrong while completing Meta authorization. Please try again later.</p>",
      500,
    );
  }
}

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v25.0";
const REDIRECT_URI = "https://solanki-ai-growth.vercel.app/api/instagram/callback";

function encryptionKey() {
  const secret = process.env.META_SESSION_SECRET;
  if (!secret) throw new Error("META_SESSION_SECRET is not configured.");
  return createHash("sha256").update(secret).digest();
}

function seal(value: object) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function safePage(html: string, status = 200) {
  return new NextResponse(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
  });
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const expectedState = (await cookies()).get("ig_oauth_state")?.value;

  if (url.searchParams.get("error")) {
    return safePage("<h1>Instagram connection cancelled</h1><p>You did not grant access. You can close this tab and try again.</p>");
  }
  if (!code || !returnedState || !expectedState || returnedState !== expectedState) {
    return safePage("<h1>Connection could not be verified</h1><p>Please return to the dashboard and try connecting again.</p>", 400);
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  if (!appId || !appSecret || !process.env.META_SESSION_SECRET) {
    return safePage("<h1>Setup incomplete</h1><p>The app owner must finish the Meta credentials and secure session configuration in Vercel.</p>", 503);
  }

  try {
    const tokenUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("redirect_uri", REDIRECT_URI);
    tokenUrl.searchParams.set("code", code);

    const tokenResponse = await fetch(tokenUrl, { cache: "no-store" });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      return safePage("<h1>Meta token exchange failed</h1><p>Check the Meta App ID, App Secret, redirect URI, and requested permissions in Vercel and Meta.</p>", 400);
    }

    const longUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
    longUrl.searchParams.set("grant_type", "fb_exchange_token");
    longUrl.searchParams.set("client_id", appId);
    longUrl.searchParams.set("client_secret", appSecret);
    longUrl.searchParams.set("fb_exchange_token", tokenData.access_token);
    const longResponse = await fetch(longUrl, { cache: "no-store" });
    const longData = await longResponse.json();
    const userToken = longResponse.ok && longData.access_token ? longData.access_token : tokenData.access_token;

    const pagesUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/me/accounts`);
    pagesUrl.searchParams.set("fields", "id,name,access_token,instagram_business_account{id,username}");
    pagesUrl.searchParams.set("access_token", userToken);
    const pagesResponse = await fetch(pagesUrl, { cache: "no-store" });
    const pagesData = await pagesResponse.json();
    if (!pagesResponse.ok || !Array.isArray(pagesData.data)) {
      return safePage("<h1>Could not read Facebook Pages</h1><p>Meta did not return your Pages. Confirm pages_show_list and pages_read_engagement access, and that the Facebook profile manages the linked Page.</p>", 400);
    }

    const connected = pagesData.data.filter((page: any) => page.instagram_business_account?.id && page.access_token);
    if (connected.length !== 1) {
      return safePage(
        connected.length === 0
          ? "<h1>No linked Instagram professional account found</h1><p>Make sure the Facebook Page you manage is linked to your Instagram Creator or Business account and that the correct Facebook profile was used.</p>"
          : "<h1>More than one Instagram account found</h1><p>For safety, no account was selected. We need to add an account picker before connecting one.</p>",
        400
      );
    }

    const page = connected[0];
    const session = seal({
      pageId: page.id,
      pageName: page.name,
      pageAccessToken: page.access_token,
      instagramUserId: page.instagram_business_account.id,
      instagramUsername: page.instagram_business_account.username || null,
      connectedAt: new Date().toISOString()
    });

    const response = NextResponse.redirect(new URL("/", request.url));
    response.cookies.set("ig_session", session, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30
    });
    response.cookies.set("ig_oauth_state", "", { httpOnly: true, secure: true, path: "/", maxAge: 0 });
    return response;
  } catch {
    return safePage("<h1>Connection error</h1><p>Something went wrong while completing Meta authorization. Please try again later.</p>", 500);
  }
}

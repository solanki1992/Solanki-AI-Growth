import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  createInstagramSession,
  sessionCookieMaxAge,
} from "@/lib/instagram-session";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";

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
  const configId = process.env.META_CONFIG_ID;
  const sessionSecret = process.env.META_SESSION_SECRET;
  if (!appId || !appSecret || !configId || !sessionSecret || sessionSecret.length < 32) {
    return safePage(
      "<h1>Setup incomplete</h1><p>The app owner must configure Meta App ID, App Secret, Login Configuration ID, a 32-character session secret, and the database in Vercel.</p>",
      503,
    );
  }

  try {
    // Unified Login returns a Business Integration System User Access Token.
    // The code exchange is server-to-server; never expose the app secret.
    const tokenUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`,
    );
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("code", code);
    // The token exchange must use the exact redirect URI used at authorization.
    tokenUrl.searchParams.set("redirect_uri", new URL("/api/instagram/callback", request.url).toString());

    const tokenResponse = await fetch(tokenUrl, { cache: "no-store" });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || typeof tokenData.access_token !== "string") {
      const metaError = tokenData?.error ?? {};
      const details = [
        typeof metaError.type === "string" ? `Type: ${metaError.type}` : null,
        typeof metaError.code === "number" ? `Code: ${metaError.code}` : null,
        typeof metaError.error_subcode === "number" ? `Subcode: ${metaError.error_subcode}` : null,
        typeof metaError.message === "string" ? metaError.message : null,
        typeof metaError.fbtrace_id === "string" ? `Trace ID: ${metaError.fbtrace_id}` : null,
      ].filter(Boolean).join(" | ");
      console.error("Meta OAuth token exchange failed", {
        status: tokenResponse.status,
        type: metaError.type,
        code: metaError.code,
        error_subcode: metaError.error_subcode,
        message: metaError.message,
        fbtrace_id: metaError.fbtrace_id,
      });
      const escapedDetails = details.replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
      })[char] ?? char);
      return safePage(
        `<h1>Meta token exchange failed</h1><p>${escapedDetails || "Meta returned no diagnostic details."}</p><p>Return to the dashboard and start a fresh login attempt.</p>`,
        400,
      );
    }

    const accessToken = tokenData.access_token as string;
    const tokenExpiresAt =
      typeof tokenData.expires_in === "number" && tokenData.expires_in > 0
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : null;

    const businessUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/me`);
    businessUrl.searchParams.set("fields", "client_business_id");
    businessUrl.searchParams.set("access_token", accessToken);
    const businessResponse = await fetch(businessUrl, { cache: "no-store" });
    const businessData = await businessResponse.json();
    if (
      !businessResponse.ok ||
      typeof businessData.client_business_id !== "string"
    ) {
      return safePage(
        "<h1>Business portfolio could not be identified</h1><p>In Meta's login window, select the business portfolio that owns your Instagram professional account and try again.</p>",
        400,
      );
    }

    const accountsUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/me/assigned_instagram_accounts`,
    );
    accountsUrl.searchParams.set("fields", "id,username");
    accountsUrl.searchParams.set("access_token", accessToken);
    const accountsResponse = await fetch(accountsUrl, { cache: "no-store" });
    const accountsData = await accountsResponse.json();
    if (!accountsResponse.ok || !Array.isArray(accountsData.data)) {
      return safePage(
        "<h1>Could not read shared Instagram accounts</h1><p>Check that the Unified Login configuration includes instagram_basic and that you shared your Instagram professional account.</p>",
        400,
      );
    }

    const accounts = accountsData.data.filter(
      (account: any) =>
        typeof account.id === "string" &&
        (typeof account.username === "string" || account.username == null),
    );

    if (accounts.length !== 1) {
      return safePage(
        accounts.length === 0
          ? "<h1>No Instagram account was shared</h1><p>Repeat login and select your Instagram professional account in the business asset selection step.</p>"
          : "<h1>Multiple Instagram accounts were shared</h1><p>This first version connects one account at a time. Adjust the Meta configuration to share only the account you want to connect.</p>",
        400,
      );
    }

    const account = accounts[0];
    const sessionId = await createInstagramSession(
      {
        clientBusinessId: String(businessData.client_business_id),
        configId,
        accessToken,
        instagramUserId: String(account.id),
        instagramUsername:
          typeof account.username === "string" ? account.username : null,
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

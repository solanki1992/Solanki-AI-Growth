import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  deleteInstagramSession,
  getInstagramSession,
} from "@/lib/instagram-session";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v25.0";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const cookieStore = await cookies();
  const sessionId = cookieStore.get("ig_session")?.value;

  try {
    const session = await getInstagramSession(sessionId);
    if (session?.userAccessToken) {
      const revokeUrl = new URL(
        `https://graph.facebook.com/${GRAPH_VERSION}/me/permissions`,
      );
      revokeUrl.searchParams.set("access_token", session.userAccessToken);
      try {
        await fetch(revokeUrl, { method: "DELETE", cache: "no-store" });
      } catch {
        // Local disconnect must still complete if Meta is temporarily unavailable.
      }
    }
    await deleteInstagramSession(sessionId);
  } catch {
    return NextResponse.json(
      { error: "Could not safely disconnect. Please try again." },
      { status: 503 },
    );
  }

  const response = NextResponse.json(
    { disconnected: true },
    { headers: { "cache-control": "no-store" } },
  );
  response.cookies.set("ig_session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

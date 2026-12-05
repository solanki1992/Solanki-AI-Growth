import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { deleteInstagramSession } from "@/lib/instagram-session";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const cookieStore = await cookies();
  const sessionId = cookieStore.get("ig_session_v2")?.value;

  try {
    // Remove the local encrypted token/session. Users can also revoke app access
    // from Instagram's Apps and Websites settings at any time.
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
  response.cookies.set("ig_session_v2", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

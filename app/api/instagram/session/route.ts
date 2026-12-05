import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getInstagramSession } from "@/lib/instagram-session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = await getInstagramSession(cookieStore.get("ig_session")?.value);
    if (!session) {
      return NextResponse.json(
        { connected: false },
        { headers: { "cache-control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        connected: true,
        account: {
          pageId: session.pageId,
          pageName: session.pageName,
          instagramUserId: session.instagramUserId,
          instagramUsername: session.instagramUsername,
          connectedAt: session.connectedAt,
        },
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Session service is unavailable." },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getInstagramSession } from "@/lib/instagram-session";

export const dynamic = "force-dynamic";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";

type MetaError = {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
};

async function graphGet(path: string, accessToken: string, fields?: string) {
  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${path}`);
  url.searchParams.set("access_token", accessToken);
  if (fields) url.searchParams.set("fields", fields);
  const response = await fetch(url, { cache: "no-store" });
  const data = await response.json();
  if (!response.ok || data?.error) {
    const error = (data?.error ?? {}) as MetaError;
    return {
      ok: false as const,
      error: {
        message: typeof error.message === "string" ? error.message : "Meta API request failed.",
        code: typeof error.code === "number" ? error.code : null,
        subcode: typeof error.error_subcode === "number" ? error.error_subcode : null,
      },
    };
  }
  return { ok: true as const, data };
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = await getInstagramSession(cookieStore.get("ig_session")?.value);
    if (!session) {
      return NextResponse.json({ error: "Instagram is not connected." }, {
        status: 401,
        headers: { "cache-control": "no-store" },
      });
    }

    const profileResult = await graphGet(
      session.instagramUserId,
      session.accessToken,
      "id,username,account_type,media_count",
    );
    if (!profileResult.ok) {
      return NextResponse.json({
        profile: null,
        media: [],
        checks: { profile: false, media: false },
        error: profileResult.error,
      }, { status: 502, headers: { "cache-control": "no-store" } });
    }

    const mediaResult = await graphGet(
      `${session.instagramUserId}/media`,
      session.accessToken,
      "id,caption,media_type,permalink,timestamp,like_count,comments_count",
    );

    return NextResponse.json({
      profile: {
        id: profileResult.data.id,
        username: profileResult.data.username ?? session.instagramUsername,
        accountType: profileResult.data.account_type ?? null,
        mediaCount: typeof profileResult.data.media_count === "number"
          ? profileResult.data.media_count
          : null,
      },
      media: mediaResult.ok && Array.isArray(mediaResult.data.data)
        ? mediaResult.data.data.slice(0, 6).map((item: any) => ({
            id: item.id,
            caption: typeof item.caption === "string" ? item.caption : "",
            mediaType: item.media_type ?? null,
            permalink: item.permalink ?? null,
            timestamp: item.timestamp ?? null,
            likeCount: typeof item.like_count === "number" ? item.like_count : null,
            commentsCount: typeof item.comments_count === "number" ? item.comments_count : null,
          }))
        : [],
      checks: { profile: true, media: mediaResult.ok },
      mediaError: mediaResult.ok ? null : mediaResult.error,
    }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Instagram data could not be loaded. Please try again." },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

"use client";

import { useCallback, useEffect, useState } from "react";

type ConnectedAccount = {
  instagramUsername: string | null;
  connectedAt: string;
};

type MediaItem = {
  id: string;
  caption: string;
  mediaType: string | null;
  permalink: string | null;
  timestamp: string | null;
  likeCount: number | null;
  commentsCount: number | null;
};

type Overview = {
  profile: {
    username: string | null;
    accountType: string | null;
    mediaCount: number | null;
  } | null;
  media: MediaItem[];
  checks: { profile: boolean; media: boolean };
  mediaError?: { message: string; code: number | null } | null;
  error?: { message: string; code: number | null } | string;
};

type SessionState =
  | { status: "loading" }
  | { status: "disconnected" }
  | { status: "connected"; account: ConnectedAccount }
  | { status: "error" };

export default function InstagramConnection() {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState("");

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError("");
    try {
      const response = await fetch("/api/instagram/overview", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await response.json();
      if (!response.ok) {
        const message = typeof data?.error === "string"
          ? data.error
          : data?.error?.message || "Instagram data could not be loaded.";
        throw new Error(message);
      }
      setOverview(data as Overview);
    } catch (error) {
      setOverviewError(error instanceof Error ? error.message : "Instagram data could not be loaded.");
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/instagram/session", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Session lookup failed");
      const data = await response.json();
      if (data.connected && data.account) {
        setState({ status: "connected", account: data.account });
      } else {
        setState({ status: "disconnected" });
        setOverview(null);
      }
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (state.status === "connected") void loadOverview();
  }, [state.status, loadOverview]);

  const disconnect = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/instagram/disconnect", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Disconnect failed");
      setOverview(null);
      setState({ status: "disconnected" });
    } catch {
      setState({ status: "error" });
    } finally {
      setBusy(false);
    }
  };

  if (state.status === "loading") {
    return <p role="status">Checking Instagram connection…</p>;
  }

  if (state.status === "connected") {
    return (
      <div>
        <p>
          Connected to <strong>{state.account.instagramUsername ? `@${state.account.instagramUsername}` : "your Instagram account"}</strong>
        </p>
        <button
          type="button"
          onClick={disconnect}
          disabled={busy}
          style={{
            background: "#991b1b",
            color: "white",
            padding: "10px 14px",
            border: 0,
            borderRadius: 8,
            fontWeight: 700,
            cursor: busy ? "wait" : "pointer",
          }}
        >
          {busy ? "Disconnecting…" : "Disconnect Instagram"}
        </button>

        <section aria-live="polite" style={{ marginTop: 22, borderTop: "1px solid #e2e8f0", paddingTop: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <h3 style={{ margin: 0, fontSize: 18 }}>Instagram API verification</h3>
            <button type="button" onClick={loadOverview} disabled={overviewLoading} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", background: "white", cursor: overviewLoading ? "wait" : "pointer" }}>
              {overviewLoading ? "Checking…" : "Refresh data"}
            </button>
          </div>

          {overviewLoading && !overview && <p role="status">Checking profile and recent media with Meta…</p>}
          {overviewError && <p role="alert" style={{ color: "#b91c1c" }}>{overviewError}</p>}

          {overview && (
            <div style={{ marginTop: 14 }}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                <span style={{ background: overview.checks.profile ? "#dcfce7" : "#fee2e2", color: overview.checks.profile ? "#166534" : "#991b1b", borderRadius: 999, padding: "6px 10px", fontSize: 13, fontWeight: 700 }}>
                  Profile: {overview.checks.profile ? "OK" : "Failed"}
                </span>
                <span style={{ background: overview.checks.media ? "#dcfce7" : "#fef3c7", color: overview.checks.media ? "#166534" : "#92400e", borderRadius: 999, padding: "6px 10px", fontSize: 13, fontWeight: 700 }}>
                  Recent media: {overview.checks.media ? "OK" : "Needs permission"}
                </span>
              </div>

              {overview.profile && (
                <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginBottom: 18, color: "#334155" }}>
                  <span><strong>Username:</strong> @{overview.profile.username || state.account.instagramUsername || "—"}</span>
                  <span><strong>Account type:</strong> {overview.profile.accountType || "Not provided"}</span>
                  <span><strong>Total media:</strong> {overview.profile.mediaCount ?? "Not provided"}</span>
                </div>
              )}

              {!overview.checks.media && overview.mediaError && (
                <p role="alert" style={{ color: "#92400e", fontSize: 13 }}>
                  Media request: {overview.mediaError.message} (Meta code: {overview.mediaError.code ?? "not provided"})
                </p>
              )}

              {overview.media.length > 0 ? (
                <div style={{ display: "grid", gap: 10 }}>
                  <h4 style={{ margin: "4px 0" }}>Recent posts</h4>
                  {overview.media.map((item) => (
                    <article key={item.id} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", fontSize: 13, color: "#64748b" }}>
                        <span>{item.mediaType || "Media"}{item.timestamp ? ` · ${new Date(item.timestamp).toLocaleDateString()}` : ""}</span>
                        <span>{item.likeCount ?? "—"} likes · {item.commentsCount ?? "—"} comments</span>
                      </div>
                      {item.caption && <p style={{ margin: "8px 0", whiteSpace: "pre-wrap" }}>{item.caption}</p>}
                      {item.permalink && <a href={item.permalink} target="_blank" rel="noreferrer" style={{ color: "#166534", fontWeight: 700 }}>View on Instagram</a>}
                    </article>
                  ))}
                </div>
              ) : overview.checks.media ? (
                <p>No recent media was returned for this account.</p>
              ) : null}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div>
      {state.status === "error" && (
        <p role="alert">Could not check the connection. Please try again.</p>
      )}
      <a
        href="/api/instagram/login"
        style={{
          display: "inline-block",
          background: "#166534",
          color: "white",
          padding: "12px 18px",
          borderRadius: 10,
          textDecoration: "none",
          fontWeight: 700,
        }}
      >
        Continue with Instagram or Facebook
      </a>
    </div>
  );
}

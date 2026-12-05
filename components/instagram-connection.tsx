"use client";

import { useCallback, useEffect, useState } from "react";

type ConnectedAccount = {
  pageName: string;
  instagramUsername: string | null;
  connectedAt: string;
};

type SessionState =
  | { status: "loading" }
  | { status: "disconnected" }
  | { status: "connected"; account: ConnectedAccount }
  | { status: "error" };

export default function InstagramConnection() {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [busy, setBusy] = useState(false);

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
      }
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const disconnect = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/instagram/disconnect", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Disconnect failed");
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
          Connected to <strong>{state.account.instagramUsername ? `@${state.account.instagramUsername}` : state.account.pageName}</strong>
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
        Continue with Facebook
      </a>
    </div>
  );
}

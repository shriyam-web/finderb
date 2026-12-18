"use client";

import { useEffect } from "react";
import {
  alreadyAttemptedChunkReload,
  isChunkLoadError,
  tryReloadForChunkError,
} from "@/lib/chunkLoadRecovery";

export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
    if (isChunkLoadError(error)) {
      tryReloadForChunkError(error);
    }
  }, [error]);

  const chunkSkew =
    isChunkLoadError(error) && alreadyAttemptedChunkReload();

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily:
            "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "#f8fafc",
          color: "#0f172a",
        }}
      >
        <main
          style={{
            maxWidth: 420,
            padding: 24,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            gap: 16,
            alignItems: "center",
          }}
        >
          <h1 style={{ fontSize: 20, margin: 0, fontWeight: 600 }}>
            {chunkSkew ? "Updating FinderB…" : "This page couldn’t load"}
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: "#475569", lineHeight: 1.5 }}>
            {chunkSkew
              ? "A newer version of the site just went live. Reload to continue."
              : "Reload to try again, or go back."}
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                border: 0,
                borderRadius: 8,
                background: "#0f172a",
                color: "#fff",
                padding: "10px 16px",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => unstable_retry()}
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                background: "#fff",
                color: "#0f172a",
                padding: "10px 16px",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}

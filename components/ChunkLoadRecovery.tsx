"use client";

import { useEffect } from "react";
import {
  clearChunkReloadGuard,
  isChunkLoadError,
  tryReloadForChunkError,
} from "@/lib/chunkLoadRecovery";

/**
 * Catches deploy/version-skew chunk failures that happen outside React
 * (dynamic import / script load) and hard-reloads once so the user gets
 * a matching HTML + asset set.
 */
export default function ChunkLoadRecovery() {
  useEffect(() => {
    const clearTimer = window.setTimeout(() => {
      clearChunkReloadGuard();
    }, 8_000);

    const onError = (event: ErrorEvent) => {
      const candidate =
        event.error ??
        (event.message ? new Error(event.message) : null) ??
        (event.filename?.includes("/_next/")
          ? new Error(`Failed to load ${event.filename}`)
          : null);
      if (!candidate) return;
      if (
        isChunkLoadError(candidate) ||
        (typeof event.filename === "string" &&
          event.filename.includes("/_next/static/") &&
          event.message)
      ) {
        tryReloadForChunkError(candidate);
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      tryReloadForChunkError(event.reason);
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.clearTimeout(clearTimer);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}

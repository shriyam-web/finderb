const RELOAD_KEY = "finderb-chunk-reload";
const RELOAD_TTL_MS = 15_000;

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = error instanceof Error ? error.name : "";
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error);
  return (
    name === "ChunkLoadError" ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /ChunkLoadError/i.test(message)
  );
}

function readReloadStamp(): number | null {
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY);
    if (!raw) return null;
    const stamp = Number(raw);
    return Number.isFinite(stamp) ? stamp : null;
  } catch {
    return null;
  }
}

/** True when we already auto-reloaded recently (avoid loops). */
export function alreadyAttemptedChunkReload(): boolean {
  const stamp = readReloadStamp();
  if (stamp == null) return false;
  return Date.now() - stamp < RELOAD_TTL_MS;
}

/**
 * Hard-reload once after a deploy/version-skew chunk failure.
 * Returns true if a reload was started.
 */
export function tryReloadForChunkError(error?: unknown): boolean {
  if (error != null && !isChunkLoadError(error)) return false;
  if (typeof window === "undefined") return false;
  if (alreadyAttemptedChunkReload()) return false;

  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Still attempt reload even if storage is blocked.
  }

  window.location.reload();
  return true;
}

/** Clear the reload guard after a healthy page stay. */
export function clearChunkReloadGuard(): void {
  try {
    sessionStorage.removeItem(RELOAD_KEY);
  } catch {
    // ignore
  }
}

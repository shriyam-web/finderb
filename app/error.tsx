"use client";

import { useEffect } from "react";
import {
  alreadyAttemptedChunkReload,
  isChunkLoadError,
  tryReloadForChunkError,
} from "@/lib/chunkLoadRecovery";

export default function Error({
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
    <main className="flex min-h-[50vh] flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <h1 className="text-xl font-semibold tracking-tight text-slate-900">
        {chunkSkew ? "Updating FinderB…" : "Something went wrong"}
      </h1>
      <p className="max-w-md text-sm text-slate-600">
        {chunkSkew
          ? "A newer version of the site just went live. Reload to continue."
          : "This page hit an unexpected error. You can try again, or go back."}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          Reload
        </button>
        <button
          type="button"
          onClick={() => unstable_retry()}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800"
        >
          Try again
        </button>
      </div>
    </main>
  );
}

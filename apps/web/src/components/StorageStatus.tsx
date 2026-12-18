import { useSyncExternalStore } from "react";
import { deviceStorageHealth } from "@/utils/deviceStorage";

/**
 * Keep editing available when browser storage is unavailable, but never let
 * users mistake an in-memory draft for a safely persisted document.
 */
export function StorageStatus() {
  const isAvailable = useSyncExternalStore(
    deviceStorageHealth.subscribe,
    deviceStorageHealth.getSnapshot,
    () => true,
  );

  if (isAvailable) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-3 mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
    >
      <strong className="font-semibold">Changes aren’t being saved on this device.</strong>{" "}
      Your current draft is still open, but it may be lost if you close or refresh
      this tab. Export your Markdown, free some browser storage, then make a small
      edit to retry saving. We won’t delete documents automatically.
    </div>
  );
}

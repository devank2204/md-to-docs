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
  const failedOperation = deviceStorageHealth.getLastFailedOperation();

  if (isAvailable) return null;

  const guidance = failedOperation === "write"
    ? "The browser rejected a save. Free some browser storage or review its privacy settings, then make a small edit to retry."
    : failedOperation === "read"
      ? "The browser blocked access to saved data. Check its privacy settings before refreshing this tab."
      : "The browser blocked a storage update. Check its privacy settings and export important drafts before leaving.";

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-3 mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
    >
      <strong className="font-semibold">Changes aren’t being saved on this device.</strong>{" "}
      Your current draft is still open, but it may be lost if you close or refresh
      this tab. {guidance} We won’t delete documents automatically.
    </div>
  );
}

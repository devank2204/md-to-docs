import { useEffect, useRef, useState } from "react";
import {
  compareJSON,
  changesFromDelta,
  jsonError,
  type Change,
  type JSONScrollPair,
} from "./model";
export type JSONReviewStatus = {
  a: string;
  b: string;
  count: number;
  ready: boolean;
  changes?: Change[];
  scrollPairs?: JSONScrollPair[];
  error?: string;
  errors?: [string | undefined, string | undefined];
};
export default function JsonResult({
  a,
  b,
  selected,
  onSelect,
  nav,
  onStatus,
  ignoreDynamicKeys = false,
}: {
  a: string;
  b: string;
  selected: number;
  onSelect: (index: number) => void;
  nav: React.MutableRefObject<((next: boolean) => void) | null>;
  onStatus: (status: JSONReviewStatus) => void;
  ignoreDynamicKeys?: boolean;
}) {
  const [result, setResult] = useState<JSONReviewStatus>();
  const callbacks = useRef({ onStatus, onSelect });
  callbacks.current = { onStatus, onSelect };
  useEffect(() => {
    const timer = setTimeout(() => {
      let next: JSONReviewStatus;
      const errors: [string | undefined, string | undefined] = [
        !a.trim() || a.length > 200000 ? undefined : jsonError(a),
        !b.trim() || b.length > 200000 ? undefined : jsonError(b),
      ];
      try {
        if (a.length > 200000 || b.length > 200000)
          throw new Error(
            "Payload exceeds the 200,000 character comparison limit.",
          );
        if (errors.some(Boolean))
          throw new Error(
            errors
              .map((error, i) =>
                error ? `${i ? "Updated" : "Original"}: ${error}` : "",
              )
              .filter(Boolean)
              .join("\n"),
          );
        if (!a.trim() || !b.trim())
          next = { a, b, count: 0, ready: false, errors };
        else {
          const { delta, left, scrollPairs } = compareJSON(a, b, {
            ignoreDynamicKeys,
          });
          const changes = changesFromDelta(delta, left);
          next = {
            a,
            b,
            count: changes.length,
            changes,
            scrollPairs,
            ready: true,
            errors,
          };
        }
      } catch (error) {
        next = {
          a,
          b,
          count: 0,
          ready: false,
          error: (error as Error).message,
          errors,
        };
      }
      setResult(next);
      callbacks.current.onStatus(next);
      callbacks.current.onSelect(-1);
    }, 200);
    return () => clearTimeout(timer);
  }, [a, b, ignoreDynamicKeys]);
  const current = result?.a === a && result?.b === b;
  const ready = current && result.ready;
  const changes = ready ? (result.changes ?? []) : [];
  const move = (next: boolean) => {
    if (!changes.length) return;
    onSelect(
      selected < 0
        ? next
          ? 0
          : changes.length - 1
        : (selected + (next ? 1 : -1) + changes.length) % changes.length,
    );
  };
  useEffect(() => {
    nav.current = move;
    return () => {
      nav.current = null;
    };
  });

  return null;
}


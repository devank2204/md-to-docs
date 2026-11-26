import { create, type Delta } from "jsondiffpatch";
import BaseFormatter from "jsondiffpatch/formatters/base";
// No inferred object identity: array edits are positional; reorders are add/remove.
const engine = create({ arrays: { detectMove: false } });
export type Change = {
  path: string;
  segments: (string | number)[];
  type: string;
  originalPath?: string;
  updatedPath?: string;
  originalSegments?: (string | number)[];
  updatedSegments?: (string | number)[];
  originalParentSegments?: (string | number)[];
  updatedParentSegments?: (string | number)[];
  old?: unknown;
  next?: unknown;
};
// Reuse the upstream formatter's array index correspondence. Underscored delta
// keys are old indices; other keys are new indices after insertions/removals.
// Only the pure enumeration method is used: no formatter HTML is generated.
const arrayFormatter = {
  includeMoveDestinations: false,
  forEachDeltaKey: BaseFormatter.prototype.forEachDeltaKey,
};
export function changesFromDelta(delta: Delta, left?: unknown): Change[] {
  const visit = (
    node: Delta,
    original: unknown,
    oldPath: (string | number)[],
    newPath: (string | number)[],
  ): Change[] => {
    if (!node) return [];
    if (Array.isArray(node)) {
      const added = node.length === 1;
      const removed = node.length > 2;
      const segments = removed ? oldPath : newPath;
      return [
        {
          path: jsonPath(segments),
          segments,
          originalPath: added ? undefined : jsonPath(oldPath),
          updatedPath: removed ? undefined : jsonPath(newPath),
          originalSegments: added ? undefined : oldPath,
          updatedSegments: removed ? undefined : newPath,
          originalParentSegments: oldPath.slice(0, -1),
          updatedParentSegments: newPath.slice(0, -1),
          type: added ? "Added" : removed ? "Removed" : "Modified",
          old: added ? undefined : decode(node[0]),
          next: added ? decode(node[0]) : removed ? undefined : decode(node[1]),
        },
      ];
    }
    const changes: Change[] = [];
    if (node._t === "a") {
      arrayFormatter.forEachDeltaKey(node, original, (key, leftKey) => {
        const child = (node as Record<string, Delta>)[key];
        if (!child) return;
        const oldIndex = Number(leftKey),
          newIndex = Number(key.replace(/^_/, ""));
        changes.push(
          ...visit(
            child,
            Array.isArray(original) ? original[oldIndex] : undefined,
            [...oldPath, oldIndex],
            [...newPath, newIndex],
          ),
        );
      });
    } else {
      for (const [encodedKey, child] of Object.entries(node)) {
        const key = encodedKey.slice(1);
        const oldValue =
          original &&
          typeof original === "object" &&
          Object.hasOwn(original, key)
            ? (original as Record<string, unknown>)[key]
            : undefined;
        changes.push(
          ...visit(
            child as Delta,
            oldValue,
            [...oldPath, key],
            [...newPath, key],
          ),
        );
      }
    }
    return changes;
  };
  return visit(delta, left, [], []);
}
export type JSONScrollPair = {
  original: (string | number)[];
  updated: (string | number)[];
};
// Navigation correspondence, not a diff: jsondiffpatch owns all matching. Its
// formatter enumerates unchanged and changed pairs with their old/new indices.
function scrollPairsFromDelta(
  delta: Delta,
  left: unknown,
  right: unknown,
): JSONScrollPair[] {
  const pairs: JSONScrollPair[] = [];
  const visit = (
    node: Delta,
    oldValue: unknown,
    newValue: unknown,
    original: (string | number)[],
    updated: (string | number)[],
  ) => {
    pairs.push({ original, updated });
    if (Array.isArray(node)) return;
    if (
      !oldValue ||
      !newValue ||
      typeof oldValue !== "object" ||
      typeof newValue !== "object"
    )
      return;
    const array = Array.isArray(oldValue) && Array.isArray(newValue);
    if (Array.isArray(oldValue) !== Array.isArray(newValue)) return;
    const current = node ?? (array ? { _t: "a" as const } : {});
    arrayFormatter.forEachDeltaKey(current, oldValue, (key, leftKey) => {
      if (array && key.startsWith("_")) return;
      const oldKey = array ? Number(leftKey) : key;
      const newKey = array ? Number(key) : key;
      if (!Object.hasOwn(oldValue, oldKey) || !Object.hasOwn(newValue, newKey))
        return;
      const child = (current as Record<string, Delta>)[key];
      if (Array.isArray(child) && child.length !== 2) return;
      visit(
        child,
        (oldValue as Record<string, unknown>)[oldKey],
        (newValue as Record<string, unknown>)[newKey],
        [...original, array ? oldKey : key.slice(1)],
        [...updated, array ? newKey : key.slice(1)],
      );
    });
  };
  visit(delta, left, right, [], []);
  return pairs;
}
export function jsonPath(segments: (string | number)[]): string {
  return (
    "$" +
    segments
      .map((key) =>
        typeof key === "number"
          ? `[${key}]`
          : /^[A-Za-z_$][\w$]*$/.test(key)
            ? `.${key}`
            : `[${JSON.stringify(key)}]`,
      )
      .join("")
  );
}
// Escape every object key before the library sees it. This prevents __proto__
// assignment loss in upstream delta construction, with a reversible key mapping.
function encode(text: string) {
  return JSON.parse(text, (_key, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).map(([k, v]) => ["$" + k, v]))
      : value,
  );
}
function decode(value: unknown): unknown {
  return value && typeof value === "object"
    ? Array.isArray(value)
      ? value.map(decode)
      : Object.fromEntries(
          Object.entries(value).map(([k, v]) => [k.slice(1), decode(v)]),
        )
    : value;
}
export function compareJSON(
  a: string,
  b: string,
  options?: { ignoreDynamicKeys?: boolean },
) {
  let left = JSON.parse(a),
    right = JSON.parse(b);
  if (options?.ignoreDynamicKeys) {
    left = filterDynamicKeys(left);
    right = filterDynamicKeys(right);
  }
  // Bound library array-LCS work before comparison; traversal validates size only.
  const stack = [
    { value: left, depth: 0 },
    { value: right, depth: 0 },
  ];
  let nodes = 0;
  while (stack.length) {
    const { value, depth } = stack.pop()!;
    if (++nodes > 20000 || depth > 100)
      throw new Error("Payload exceeds the structural complexity limit.");
    if (Array.isArray(value) && value.length > 1000)
      throw new Error(
        "Arrays are limited to 1,000 items for responsive comparison.",
      );
    if (value && typeof value === "object")
      for (const child of Object.values(value))
        stack.push({ value: child, depth: depth + 1 });
  }
  const strLeft = options?.ignoreDynamicKeys ? JSON.stringify(left) : a;
  const strRight = options?.ignoreDynamicKeys ? JSON.stringify(right) : b;
  const encodedLeft = encode(strLeft),
    encodedRight = encode(strRight);
  const delta = engine.diff(encodedLeft, encodedRight);
  return {
    left,
    right,
    delta,
    scrollPairs: scrollPairsFromDelta(delta, encodedLeft, encodedRight),
  };
}
export function jsonError(text: string): string | undefined {
  try {
    JSON.parse(text);
    return undefined;
  } catch (error) {
    const message = (error as Error).message;
    const position = /position (\d+)/.exec(message);
    if (!position) return message;
    const before = text.slice(0, Number(position[1]));
    const lines = before.split("\n");
    return `${message} (line ${lines.length}, column ${lines.at(-1)!.length + 1})`;
  }
}

export function sortJSON(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJSON);
  }
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>).sort((a, b) =>
      a.localeCompare(b),
    );
    const sorted: Record<string, unknown> = {};
    for (const key of keys) {
      sorted[key] = sortJSON((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function formatJSON(
  text: string,
  sortKeys = false,
  indent = 2,
): string {
  const parsed = JSON.parse(text);
  const data = sortKeys ? sortJSON(parsed) : parsed;
  return JSON.stringify(data, null, indent);
}

export function minifyJSON(text: string): string {
  return JSON.stringify(JSON.parse(text));
}

export function repairJSON(text: string): {
  repaired: string;
  fixed: boolean;
  error?: string;
} {
  try {
    const parsed = JSON.parse(text);
    return { repaired: JSON.stringify(parsed, null, 2), fixed: false };
  } catch (initialError) {
    let candidate = text;
    // 1. Remove comments
    candidate = candidate.replace(/\/\*[\s\S]*?\*\/|([^:]|^)\/\/.*$/gm, "$1");
    // 2. Replace single-quoted strings
    candidate = candidate.replace(
      /'((?:\\.|[^'])*)'/g,
      (_match, content) => `"${content.replace(/"/g, '\\"')}"`,
    );
    // 3. Quote unquoted object keys
    candidate = candidate.replace(
      /([{,]\s*)([A-Za-z0-9_$]+)(\s*:)/g,
      '$1"$2"$3',
    );
    // 4. Remove trailing commas before } or ]
    candidate = candidate.replace(/,(\s*[}\]])/g, "$1");

    try {
      const parsed = JSON.parse(candidate);
      return { repaired: JSON.stringify(parsed, null, 2), fixed: true };
    } catch {
      return {
        repaired: text,
        fixed: false,
        error: (initialError as Error).message,
      };
    }
  }
}

export function unescapeJSONString(text: string): {
  unescaped: string;
  wasEscaped: boolean;
} {
  const trimmed = text.trim();
  if (!trimmed) return { unescaped: text, wasEscaped: false };

  // Case 1: Outer-quoted string containing JSON (e.g. "{\"name\":\"test\"}")
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      const unwrapped = JSON.parse(trimmed);
      if (typeof unwrapped === "string") {
        const parsedInner = JSON.parse(unwrapped);
        return {
          unescaped: JSON.stringify(parsedInner, null, 2),
          wasEscaped: true,
        };
      }
    } catch {
      // Continue to next check
    }
  }

  // Case 2: Contains escaped quotes \"
  if (trimmed.includes('\\"')) {
    try {
      const unescaped = trimmed.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      const parsed = JSON.parse(unescaped);
      return {
        unescaped: JSON.stringify(parsed, null, 2),
        wasEscaped: true,
      };
    } catch {
      // Continue
    }
  }

  return { unescaped: text, wasEscaped: false };
}

export function extractJSONFromText(text: string): {
  extracted: string;
  found: boolean;
} {
  const trimmed = text.trim();
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "{" || ch === "[") {
      const open = ch;
      const close = ch === "{" ? "}" : "]";
      let depth = 0;
      let inString = false;
      let escape = false;

      for (let j = i; j < trimmed.length; j++) {
        const c = trimmed[j];
        if (inString) {
          if (escape) {
            escape = false;
          } else if (c === "\\") {
            escape = true;
          } else if (c === '"') {
            inString = false;
          }
        } else {
          if (c === '"') {
            inString = true;
          } else if (c === open) {
            depth++;
          } else if (c === close) {
            depth--;
            if (depth === 0) {
              const candidate = trimmed.slice(i, j + 1);
              try {
                const parsed = JSON.parse(candidate);
                if (typeof parsed === "object" && parsed !== null) {
                  return {
                    extracted: JSON.stringify(parsed, null, 2),
                    found: true,
                  };
                }
              } catch {
                // Keep searching
              }
              break;
            }
          }
        }
      }
    }
  }
  return { extracted: text, found: false };
}

export const DEFAULT_NOISE_KEYS = new Set([
  "id",
  "_id",
  "uuid",
  "guid",
  "timestamp",
  "createdat",
  "updatedat",
  "created_at",
  "updated_at",
  "traceid",
  "trace_id",
  "spanid",
  "span_id",
  "requestid",
  "request_id",
]);

export function filterDynamicKeys(
  value: unknown,
  customKeys?: string[],
): unknown {
  const filterSet = customKeys
    ? new Set(customKeys.map((k) => k.toLowerCase()))
    : DEFAULT_NOISE_KEYS;

  if (Array.isArray(value)) {
    return value.map((item) => filterDynamicKeys(item, customKeys));
  }
  if (value !== null && typeof value === "object") {
    const filtered: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!filterSet.has(k.toLowerCase())) {
        filtered[k] = filterDynamicKeys(v, customKeys);
      }
    }
    return filtered;
  }
  return value;
}

export function generateMarkdownDiffTable(changes: Change[]): string {
  if (!changes.length) {
    return "### Diff Summary\n\nNo differences found between Original and Updated.";
  }
  const rows = [
    "### JSON Diff Summary",
    "",
    "| Path | Type | Original | Updated |",
    "| :--- | :--- | :--- | :--- |",
  ];
  for (const c of changes) {
    const oldStr =
      c.old === undefined
        ? "—"
        : "`" +
          JSON.stringify(c.old)
            .replace(/\|/g, "\\|")
            .slice(0, 80) +
          "`";
    const nextStr =
      c.next === undefined
        ? "—"
        : "`" +
          JSON.stringify(c.next)
            .replace(/\|/g, "\\|")
            .slice(0, 80) +
          "`";
    rows.push(`| \`${c.path}\` | **${c.type}** | ${oldStr} | ${nextStr} |`);
  }
  return rows.join("\n");
}

export function applyChangeToJSON(sourceText: string, change: Change): string {
  const root = JSON.parse(sourceText);
  const segments = change.segments;
  if (!segments.length) {
    if (change.type === "Modified" || change.type === "Added") {
      return JSON.stringify(change.next, null, 2);
    }
    return sourceText;
  }

  let curr: any = root;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    if (curr[seg] === undefined || curr[seg] === null) {
      curr[seg] = typeof segments[i + 1] === "number" ? [] : {};
    }
    curr = curr[seg];
  }

  const lastKey = segments[segments.length - 1];
  if (change.type === "Removed") {
    if (Array.isArray(curr) && typeof lastKey === "number") {
      curr.splice(lastKey, 1);
    } else if (typeof curr === "object" && curr !== null) {
      delete curr[lastKey];
    }
  } else {
    curr[lastKey] = change.next;
  }

  return JSON.stringify(root, null, 2);
}



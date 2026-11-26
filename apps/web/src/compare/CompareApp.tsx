import { CompareHeader } from "./CompareHeader";
import type { JSONReviewStatus } from "./JsonResult";
import {
  Copy,
  AlignLeft,
  LockKeyhole,
  Link2,
  Unlink2,
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowUpDown,
  Minimize2,
  Trash2,
  Maximize2,
  Sparkles,
  SlidersHorizontal,
  Download,
  ChevronLeft,
  ChevronRight,
  Wrench,
} from "lucide-react";
import {
  formatJSON,
  minifyJSON,
  repairJSON,
  unescapeJSONString,
  extractJSONFromText,
  applyChangeToJSON,
  type Change,
} from "./model";
import { DiffInspectorDrawer } from "./DiffInspectorDrawer";
import { HomeIntroduction } from "../components/HomeIntroduction";

import { CapacityDecision } from "../components/CapacityDecision";
import { SupportDialog } from "../components/SupportDialog";
import { useAppAppearance } from "../hooks/useAppAppearance";
import { useStore } from "../store";
import { Button, Menu } from "../components/Controls";

import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { WorkspaceSidebar } from "../components/WorkspaceSidebar";
import { compareRoute } from "../routes/compareRoutes";
import type { LandingRoutePath } from "../routes/landingData";
import "./compare.css";

const compareMobileQuery = "(max-width: 768px)";
function useCompareMobile() {
  return useSyncExternalStore(
    (callback) => {
      const media = window.matchMedia(compareMobileQuery);
      media.addEventListener("change", callback);
      return () => media.removeEventListener("change", callback);
    },
    () => typeof window !== "undefined" && window.matchMedia(compareMobileQuery).matches,
    () => false,
  );
}

const TextEditors = lazy(() =>
  import("./TextEditors").then((m) => ({ default: m.TextEditors })),
);
const AboutModal = lazy(() =>
  import("../components/AboutModal").then((m) => ({ default: m.AboutModal })),
);
const DocumentHistoryModal = lazy(() =>
  import("../components/DocumentHistoryModal").then((m) => ({
    default: m.DocumentHistoryModal,
  })),
);
const JsonEditors = lazy(() => import("./JsonEditors"));
const JsonResult = lazy(() => import("./JsonResult"));
// Ephemeral module memory survives tool navigation; never enters document storage or URLs.
const memory = { text: ["", ""], json: ["", ""] };

function InputTabs({
  active,
  onChange,
  unified = false,
  options,
  disabledChanges = false,
}: {
  active: string;
  onChange: (value: string) => void;
  unified?: boolean;
  options?: string[][];
  disabledChanges?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label="Comparison view"
      onKeyDown={(event) => {
        const tabs = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            "button:not(:disabled)",
          ),
        );
        const index = tabs.indexOf(event.target as HTMLButtonElement);
        let next = index;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft")
          next = (index + tabs.length - 1) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        tabs[next].click();
        tabs[next].focus();
      }}
    >
      {(
        options ?? [
          ["original", "Original"],
          ["updated", "Updated"],
          ...(unified ? [["unified", "Unified"]] : []),
        ]
      ).map(([value, label]) => (
        <Button
          key={value}
          disabled={
            value === "changes" && disabledChanges && active !== "changes"
          }
          role="tab"
          aria-selected={active === value}
          state={active === value ? "selected" : "idle"}
          tabIndex={active === value ? 0 : -1}
          onClick={() => onChange(value)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

function JSONInputStatus({
  kind,
  label,
  title,
}: {
  kind: string;
  label: string;
  title: string;
}) {
  const Icon =
    kind === "valid"
      ? CheckCircle2
      : kind === "error" || kind === "blocked"
        ? AlertCircle
        : Circle;
  return (
    <span
      className="compare-input-valid"
      data-valid={kind === "error" || kind === "blocked" ? false : undefined}
      title={title}
    >
      <Icon size={11} aria-hidden="true" />
      <span className="compare-input-status-text">{label}</span>
    </span>
  );
}

export default function CompareApp({
  path,
  navigate,
}: {
  path: string;
  navigate: (path: string) => void;
}) {
  useAppAppearance();
  const sidebarOpen = useStore((state) => state.isSidebarOpen);
  const root = useRef<HTMLDivElement>(null);
  const [syncScroll, setSyncScroll] = useState(true);
  const [selectedJSON, setSelectedJSON] = useState(-1);
  const [jsonStatus, setJSONStatus] = useState<JSONReviewStatus>();
  const [activeChange, setActiveChange] = useState(0);
  const [textReady, setTextReady] = useState(false);
  const pendingJump = useRef<boolean | null>(null);
  const about = useStore((state) => state.isAboutModalOpen);
  const historyOpen = useStore((state) => state.isHistoryModalOpen);
  const json = path === "/json-compare";
  const spec = compareRoute(path)!;
  const [inputs, setInputs] = useState(() => [
    ...memory[json ? "json" : "text"],
  ]);
  const [mode, setMode] = useState("side");
  const mobile = useCompareMobile();
  const [whitespace, setWhitespace] = useState(false);
  const [ignoreSpace, setIgnoreSpace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [context, setContext] = useState(3);
  const [count, setCount] = useState(0);
  const [approx, setApprox] = useState(false);
  const [notice, setNotice] = useState("");
  const [zenMode, setZenMode] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [focusDiff, setFocusDiff] = useState(false);
  const nav = useRef<((next: boolean) => void) | null>(null);
  const importVersion = useRef([0, 0]);
  useEffect(() => {
    return () => {
      importVersion.current[0]++;
      importVersion.current[1]++;
    };
  }, []);
  const update = (side: 0 | 1, value: string) => {
    importVersion.current[side]++;
    setInputs((old) => {
      const next = [...old];
      next[side] = value;
      memory[json ? "json" : "text"] = next;
      return next;
    });
  };
  const replace = (next: string[]) => {
    importVersion.current[0]++;
    importVersion.current[1]++;
    memory[json ? "json" : "text"] = next;
    setInputs(next);
  };
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied");
    } catch {
      setNotice("Clipboard unavailable. Select and copy the input instead.");
    }
  };
  const sortBoth = () => {
    try {
      if (!inputs[0].trim() && !inputs[1].trim()) return;
      const next0 = inputs[0].trim() ? formatJSON(inputs[0], true, 2) : inputs[0];
      const next1 = inputs[1].trim() ? formatJSON(inputs[1], true, 2) : inputs[1];
      replace([next0, next1]);
      setNotice("Sorted keys alphabetically and formatted both inputs.");
    } catch {
      setNotice("Could not sort keys. Make sure inputs contain valid JSON.");
    }
  };
  const autoRepair = (side: 0 | 1) => {
    const res = repairJSON(inputs[side]);
    if (res.fixed) {
      update(side, res.repaired);
      setNotice(`Repaired syntax in ${side === 0 ? "Original" : "Updated"}.`);
    } else {
      setNotice(`Could not automatically repair syntax: ${res.error || "unknown error"}`);
    }
  };
  const formatSide = (side: 0 | 1, sortKeys: boolean) => {
    try {
      update(side, formatJSON(inputs[side], sortKeys, 2));
      if (sortKeys) {
        setNotice(`Sorted keys alphabetically for ${side === 0 ? "Original" : "Updated"}.`);
      }
    } catch {
      setNotice(`${side === 0 ? "Original" : "Updated"} contains invalid JSON.`);
    }
  };
  const minifySide = (side: 0 | 1) => {
    try {
      update(side, minifyJSON(inputs[side]));
    } catch {
      setNotice(`${side === 0 ? "Original" : "Updated"} contains invalid JSON.`);
    }
  };
  const clearSide = (side: 0 | 1) => {
    update(side, "");
  };
  const moveJSON = (next: boolean) => {
    if (!jsonChanges.length) return;
    setSelectedJSON((prev) =>
      prev < 0
        ? next
          ? 0
          : jsonChanges.length - 1
        : (prev + (next ? 1 : -1) + jsonChanges.length) % jsonChanges.length,
    );
  };
  const copyUnifiedDiff = async () => {
    try {
      const { createTwoFilesPatch } = await import("diff");
      await copy(
        createTwoFilesPatch(
          "Original",
          "Updated",
          inputs[0],
          inputs[1],
          undefined,
          undefined,
          { context },
        ),
      );
      setNotice("Copied unified diff patch to clipboard.");
    } catch {
      setNotice("Could not generate diff patch.");
    }
  };
  const downloadPatch = async () => {
    try {
      const { createTwoFilesPatch } = await import("diff");
      const patch = createTwoFilesPatch(
        "Original",
        "Updated",
        inputs[0],
        inputs[1],
        undefined,
        undefined,
        { context },
      );
      const blob = new Blob([patch], { type: "text/x-diff;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `diff-${new Date().toISOString().slice(0, 10)}.patch`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setNotice("Downloaded .patch file.");
    } catch {
      setNotice("Could not generate patch file.");
    }
  };
  const getTextStats = (text: string) => {
    if (!text) return "0 lines · 0 words · 0 chars";
    const lines = text.split("\n").length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    return `${lines} lines · ${words} words · ${chars.toLocaleString()} chars`;
  };
  const handleUnescape = (side: 0 | 1) => {
    const res = unescapeJSONString(inputs[side]);
    if (res.wasEscaped) {
      update(side, res.unescaped);
      setNotice(`Unescaped JSON in ${side === 0 ? "Original" : "Updated"}.`);
    } else {
      setNotice("Input does not appear to be an escaped JSON string.");
    }
  };
  const handleExtract = (side: 0 | 1) => {
    const res = extractJSONFromText(inputs[side]);
    if (res.found) {
      update(side, res.extracted);
      setNotice(`Extracted clean JSON from ${side === 0 ? "Original" : "Updated"}.`);
    } else {
      setNotice("No valid JSON payload found in text.");
    }
  };



  const validJSON =
    !json &&
    inputs.every((value) => {
      try {
        JSON.parse(value);
        return true;
      } catch {
        return false;
      }
    });
  const importFile = async (file: File | undefined, side: 0 | 1) => {
    if (!file) return;
    if (file.size > 2_000_000) {
      setNotice("Import limit is 2 MB per input.");
      return;
    }
    const version = ++importVersion.current[side];
    try {
      const text = await file.text();
      if (version === importVersion.current[side]) update(side, text);
    } catch {
      setNotice("Could not read this file. Your inputs are unchanged.");
    }
  };
  const normalized = ignoreSpace || ignoreCase;
  const projection = (value: string) => {
    let result = value;
    if (ignoreSpace)
      result = result.replace(/[^\S\n]+/g, "").replace(/\r/g, "");
    if (ignoreCase) result = result.toLowerCase();
    return result;
  };
  const effectiveMode = mobile
    ? mode === "side"
      ? "original"
      : mode
    : mode === "original" || mode === "updated"
      ? "side"
      : mode;
  const currentJSON =
    jsonStatus?.a === inputs[0] && jsonStatus?.b === inputs[1];
  const canReview = currentJSON && jsonStatus.ready;
  const jsonChanges = canReview ? (jsonStatus.changes ?? []) : [];
  const selectedJSONChange = jsonChanges[selectedJSON];
  const handleApplyChange = (change: Change) => {
    try {
      const next = applyChangeToJSON(inputs[0], change);
      update(0, next);
      setNotice(`Applied change at ${change.path} to Original.`);
    } catch {
      setNotice(`Could not apply change at ${change.path}.`);
    }
  };
  const handleApplyAll = () => {
    try {
      let res = inputs[0];
      for (const c of jsonChanges) {
        res = applyChangeToJSON(res, c);
      }
      update(0, res);
      setNotice(`Applied all ${jsonChanges.length} changes to Original.`);
    } catch {
      setNotice("Could not apply all changes to Original.");
    }
  };
  const comparisonBlocked =
    currentJSON && jsonStatus.error && !jsonStatus.errors?.some(Boolean);
  const inputFeedback = (index: number) => {
    if (!inputs[index].trim())
      return {
        kind: "empty",
        label: "Awaiting JSON",
        title: "Paste or import this version.",
      };
    if (!currentJSON)
      return {
        kind: "pending",
        label: "Checking…",
        title: "Checking JSON syntax…",
      };
    const error = jsonStatus?.errors?.[index];
    if (error) return { kind: "error", label: "Invalid JSON", title: error };
    if (comparisonBlocked)
      return {
        kind: "blocked",
        label: "Not compared",
        title: jsonStatus?.error || "Comparison could not run.",
      };
    const selectedPath = index
      ? selectedJSONChange?.updatedPath
      : selectedJSONChange?.originalPath;
    return {
      kind: "valid",
      label: selectedJSONChange
        ? (selectedPath ?? "Not present here")
        : "Valid JSON",
      title: selectedJSONChange
        ? `Valid JSON · ${selectedPath ?? "This field is not present in this input"}`
        : "Strict JSON syntax is valid",
    };
  };
  const jump = (next: boolean) => {
    if (mobile && effectiveMode !== "unified") {
      pendingJump.current = next;
      setMode("unified");
    } else nav.current?.(next);
  };
  useEffect(() => {
    if (effectiveMode !== "unified" || pendingJump.current === null) return;
    const next = pendingJump.current;
    pendingJump.current = null;
    const frame = requestAnimationFrame(() => nav.current?.(next));
    return () => cancelAnimationFrame(frame);
  }, [effectiveMode]);
  return (
    <div
      ref={root}
      data-sidebar={sidebarOpen}
      data-zen={zenMode}
      onKeyDown={(event) => {
        if (event.key === "Escape" && zenMode) {
          event.preventDefault();
          setZenMode(false);
          return;
        }
        if (event.key === "F7" && !event.defaultPrevented) {
          event.preventDefault();
          if (json) nav.current?.(!event.shiftKey);
          else jump(!event.shiftKey);
        }
      }}
      className="compare-app bg-surface text-on-surface font-body-md text-body-md"
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        const target = (event.target as Element).closest("[data-compare-side]");
        const side = target
          ? (Number(target.getAttribute("data-compare-side")) as 0 | 1)
          : (event.target as Element).closest(".cm-merge-b")
            ? 1
            : 0;
        void importFile(event.dataTransfer.files[0], side);
      }}
    >
      <CompareHeader path={path} navigate={navigate} />
      <div className="compare-layout">
        <div className="compare-sidebar" hidden={!sidebarOpen}>
          <WorkspaceSidebar
            onNavigateRoute={navigate as (path: LandingRoutePath) => void}
          />
        </div>
        <main className="compare-main">
          <div className="compare-heading">
            <HomeIntroduction content={spec} />
          </div>
          <div className="compare-tool-surface">
            <div className="compare-toolbar font-code-sm text-code-sm">
              {json && (
                <>
                  {mobile && (
                    <InputTabs active={effectiveMode} onChange={setMode} />
                  )}
                  <Suspense fallback={null}>
                    <JsonResult
                      a={inputs[0]}
                      b={inputs[1]}
                      selected={selectedJSON}
                      onSelect={setSelectedJSON}
                      nav={nav}
                      onStatus={setJSONStatus}
                    />
                  </Suspense>
                  {!mobile && (
                    <Button
                      className="compare-sync-toggle"
                      state={syncScroll ? "selected" : "idle"}
                      aria-pressed={syncScroll}
                      title={
                        canReview
                          ? "Keep corresponding JSON fields aligned while scrolling. Click to scroll independently."
                          : "Scroll together by position until both inputs contain valid JSON."
                      }
                      onClick={() => setSyncScroll((value) => !value)}
                    >
                      {syncScroll ? (
                        <Link2 size={13} aria-hidden="true" />
                      ) : (
                        <Unlink2 size={13} aria-hidden="true" />
                      )}
                      <span>Sync scroll</span>
                    </Button>
                  )}
                  <Button
                    className="compare-sort-both"
                    onClick={sortBoth}
                    title="Recursively sort all object keys alphabetically (A to Z) on both sides and format with 2 spaces"
                  >
                    <ArrowUpDown size={13} aria-hidden="true" />
                    <span>Sort Keys (A→Z) & Format Both</span>
                  </Button>
                  <Button
                    className="json-inspect-diffs"
                    state={inspectorOpen ? "selected" : "idle"}
                    aria-pressed={inspectorOpen}
                    disabled={!canReview || !jsonChanges.length}
                    title="Open Diff Inspector drawer to search, filter, and inspect differences"
                    onClick={() => setInspectorOpen((v) => !v)}
                  >
                    <SlidersHorizontal size={13} aria-hidden="true" />
                    <span>Inspect Diffs {jsonChanges.length > 0 ? `(${jsonChanges.length})` : ""}</span>
                  </Button>
                </>
              )}
              {json && (
                <div className="compare-toolbar-actions">
                  <Button
                    className="compare-example"
                    onClick={() =>
                      replace([
                        JSON.stringify(
                          { user: { id: 5, role: "admin" }, active: true },
                          null,
                          2,
                        ),
                        JSON.stringify(
                          { active: true, user: { role: "editor", id: 5 } },
                          null,
                          2,
                        ),
                      ])
                    }
                    title="Load sample JSON comparison"
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Try example</span>
                  </Button>
                  <Button
                    className="compare-clear-both"
                    title="Clear both inputs"
                    disabled={!inputs[0] && !inputs[1]}
                    onClick={() => replace(["", ""])}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>Clear both</span>
                  </Button>
                  <Button
                    className="compare-zen-toggle"
                    state={zenMode ? "selected" : "idle"}
                    title={zenMode ? "Exit Fullscreen (Esc)" : "Zen Fullscreen Mode"}
                    onClick={() => setZenMode((v) => !v)}
                  >
                    {zenMode ? (
                      <Minimize2 size={13} aria-hidden="true" />
                    ) : (
                      <Maximize2 size={13} aria-hidden="true" />
                    )}
                    <span>{zenMode ? "Exit Zen" : "Fullscreen"}</span>
                  </Button>
                </div>
              )}

              {!json && (
                <>
                  {mobile ? (
                    <InputTabs
                      active={effectiveMode}
                      onChange={setMode}
                      unified
                    />
                  ) : (
                    <InputTabs
                      active={effectiveMode}
                      onChange={setMode}
                      options={[
                        ["side", "Side by side"],
                        ["unified", "Unified"],
                      ]}
                    />
                  )}
                  <span role="status">
                    {!textReady ? (
                      "Preparing comparison…"
                    ) : (
                      <>
                        {count} {count === 1 ? "difference" : "differences"}
                      </>
                    )}
                    {approx ? " · Approximate matching" : ""}
                  </span>
                  <span className="compare-current-change">
                    {activeChange
                      ? `${activeChange} of ${count}`
                      : "Navigate changes"}
                  </span>
                  <Button
                    disabled={!textReady || !count}
                    title="Previous difference (Shift+F7)"
                    onClick={() => jump(false)}
                  >
                    Previous
                  </Button>
                  <Button
                    disabled={!textReady || !count}
                    title="Next difference (F7)"
                    onClick={() => jump(true)}
                  >
                    Next
                  </Button>
                  <Button
                    onClick={copyUnifiedDiff}
                    title="Copy standard unified diff patch to clipboard"
                  >
                    <Copy size={14} aria-hidden="true" />
                    Copy diff
                  </Button>
                  <Button
                    onClick={downloadPatch}
                    title="Download unified .patch file (for git apply)"
                  >
                    <Download size={14} aria-hidden="true" />
                    Download .patch
                  </Button>
                  <Button
                    state={focusDiff ? "selected" : "idle"}
                    aria-pressed={focusDiff}
                    title="Focus mode: collapse unchanged lines to highlight differences"
                    onClick={() => setFocusDiff((v) => !v)}
                  >
                    Focus Diff
                  </Button>
                  <Menu name="Options" label="Options">
                    <label>
                      <input
                        type="checkbox"
                        checked={ignoreSpace}
                        onChange={(e) => setIgnoreSpace(e.target.checked)}
                      />{" "}
                      Ignore whitespace
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={ignoreCase}
                        onChange={(e) => setIgnoreCase(e.target.checked)}
                      />{" "}
                      Ignore case
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={whitespace}
                        onChange={(e) => setWhitespace(e.target.checked)}
                      />{" "}
                      Show whitespace
                    </label>
                    <label>
                      Context lines{" "}
                      <input
                        type="number"
                        onKeyDown={(event) => {
                          if (event.key.startsWith("Arrow"))
                            event.stopPropagation();
                        }}
                        min="0"
                        max="100"
                        value={context}
                        onChange={(e) =>
                          setContext(
                            Math.max(0, Math.min(100, Number(e.target.value))),
                          )
                        }
                      />
                    </label>
                  </Menu>
                  <Button
                    className="compare-example"
                    onClick={() =>
                      replace([
                        "# Project plan\n\nReview the first draft.\n",
                        " # Project plan\n\nReview the updated draft.\n",
                      ])
                    }
                  >
                    Try example
                  </Button>
                  <Button
                    title="Clear both inputs"
                    disabled={!inputs[0] && !inputs[1]}
                    onClick={() => replace(["", ""])}
                  >
                    Clear both
                  </Button>
                  <Button
                    className="compare-zen-toggle"
                    state={zenMode ? "selected" : "idle"}
                    title={zenMode ? "Exit Fullscreen (Esc)" : "Zen Fullscreen Mode"}
                    onClick={() => setZenMode((v) => !v)}
                  >
                    {zenMode ? (
                      <Minimize2 size={14} aria-hidden="true" />
                    ) : (
                      <Maximize2 size={14} aria-hidden="true" />
                    )}
                    {zenMode ? "Exit Zen" : "Fullscreen"}
                  </Button>
                </>
              )}
              {!json && validJSON && (
                <Button
                  onClick={() => {
                    memory.json = [...inputs];
                    navigate("/json-compare");
                  }}
                >
                  Compare as JSON
                </Button>
              )}
            </div>
            {json && (
              <div
                className="json-diff-bar font-code-sm text-code-sm"
                data-state={
                  jsonChanges.length > 0
                    ? "changes"
                    : canReview
                      ? "match"
                      : "empty"
                }
              >
                {jsonChanges.length > 0 ? (
                  <>
                    <div className="json-diff-bar-main">
                      <span className="json-diff-badge">
                        {jsonChanges.length} {jsonChanges.length === 1 ? "change" : "changes"}
                      </span>
                      <span className="json-diff-counts">
                        {(() => {
                          const counts = ["Modified", "Added", "Removed"]
                            .map((t) => {
                              const c = jsonChanges.filter((ch) => ch.type === t).length;
                              return c ? `${c} ${t.toLowerCase()}` : null;
                            })
                            .filter(Boolean);
                          return counts.join(" · ");
                        })()}
                      </span>
                      <span className="json-diff-divider" aria-hidden="true">|</span>
                      <div className="json-diff-crumb">
                        {selectedJSONChange ? (
                          <>
                            <span className={`diff-tag diff-tag-${selectedJSONChange.type.toLowerCase()}`}>
                              {selectedJSONChange.type === "Added"
                                ? "+ Added"
                                : selectedJSONChange.type === "Removed"
                                  ? "− Removed"
                                  : "~ Modified"}
                            </span>
                            <code title={selectedJSONChange.path} className="json-diff-path">
                              {selectedJSONChange.path}
                            </code>
                            <span className="json-diff-vals">
                              <span className="diff-val-old" title={String(selectedJSONChange.old)}>
                                {selectedJSONChange.old === undefined
                                  ? "none"
                                  : JSON.stringify(selectedJSONChange.old)?.slice(0, 45)}
                              </span>
                              <span className="diff-val-arrow" aria-hidden="true">→</span>
                              <span className="diff-val-new" title={String(selectedJSONChange.next)}>
                                {selectedJSONChange.next === undefined
                                  ? "none"
                                  : JSON.stringify(selectedJSONChange.next)?.slice(0, 45)}
                              </span>
                            </span>
                            <button
                              type="button"
                              className="diff-copy-path-btn"
                              title={`Copy field path "${selectedJSONChange.path}"`}
                              onClick={() => void copy(selectedJSONChange.path)}
                            >
                              <Copy size={12} aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <span className="json-diff-hint">
                            Select a change or click Next to navigate
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="json-diff-bar-nav">
                      <label className="json-diff-select-wrapper">
                        <span className="sr-only">Jump to change</span>
                        <select
                          className="json-diff-select"
                          aria-label="Jump to change"
                          value={selectedJSON >= 0 ? selectedJSON : -1}
                          onChange={(e) => setSelectedJSON(Number(e.target.value))}
                        >
                          <option value={-1} disabled>
                            Jump to changed field… ({jsonChanges.length})
                          </option>
                          {jsonChanges.map((c, i) => (
                            <option key={i} value={i}>
                              {i + 1}. {c.type === "Added" ? "+" : c.type === "Removed" ? "−" : "~"} {c.path}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="json-diff-buttons">
                        <Button
                          className="json-diff-nav-btn"
                          disabled={!jsonChanges.length}
                          title="Previous change (Shift+F7)"
                          onClick={() => moveJSON(false)}
                        >
                          <ChevronLeft size={13} aria-hidden="true" /> Prev
                        </Button>
                        <Button
                          className="json-diff-nav-btn"
                          disabled={!jsonChanges.length}
                          title="Next change (F7)"
                          onClick={() => moveJSON(true)}
                        >
                          Next <ChevronRight size={13} aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </>
                ) : canReview ? (
                  <div className="json-diff-empty-msg match">
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>JSON values match identically · No structural differences</span>
                  </div>
                ) : (
                  <div className="json-diff-empty-msg">
                    <span>Paste or drop JSON on both sides to compare · Differences highlight automatically</span>
                  </div>
                )}
              </div>
            )}
            {json && currentJSON && jsonStatus.error && (
              <div className="json-error" role="alert">
                <div className="json-error-header">
                  <AlertCircle size={15} aria-hidden="true" className="json-error-icon" />
                  <strong>
                    {jsonStatus.errors?.some(Boolean)
                      ? "Fix JSON syntax"
                      : "Comparison unavailable"}
                  </strong>
                </div>
                {jsonStatus.errors?.map((err, i) => {
                  if (!err) return null;
                  const canFix = repairJSON(inputs[i]).fixed;
                  return (
                    <div key={i} className="json-error-item font-code-sm text-code-sm">
                      <span className="json-error-side-label">{i === 0 ? "Original" : "Updated"}:</span>
                      <span className="json-error-desc">{err}</span>
                      {canFix && (
                        <Button
                          className="json-repair-btn"
                          onClick={() => autoRepair(i as 0 | 1)}
                          title="Automatically remove trailing commas, fix quotes, or unquoted keys"
                        >
                          <Wrench size={12} aria-hidden="true" />
                          Auto-repair syntax
                        </Button>
                      )}
                    </div>
                  );
                })}
                {!jsonStatus.errors?.some(Boolean) && <p>{jsonStatus.error}</p>}
              </div>
            )}
            <div className="compare-input-labels font-code-sm text-code-sm">
              {(["Original", "Updated"] as const).map((label, index) => (
                <section
                  key={label}
                  data-compare-side={index}
                  hidden={
                    mobile &&
                    effectiveMode !== "unified" &&
                    (effectiveMode === "updated" ? 1 : 0) !== index
                  }
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void importFile(
                      event.dataTransfer.files[0],
                      index as 0 | 1,
                    );
                  }}
                >
                  <div className="compare-input-name">
                    <strong>
                      <span className="compare-step">
                        {index === 0 ? "01" : "02"}
                      </span>{" "}
                      {label}
                    </strong>
                    {json ? (
                      <div className="compare-input-meta">
                        <JSONInputStatus {...inputFeedback(index)} />
                        {inputs[index].trim() && (
                          <span className="compare-character-count">
                            {inputs[index].split("\n").length} lines · {inputs[index].length.toLocaleString()} chars
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="compare-character-count">
                        {inputs[index]
                          ? getTextStats(inputs[index])
                          : "Paste text or drop a file"}
                      </span>
                    )}
                  </div>
                  <div className="compare-input-actions">
                    {inputs[index].trim() && (
                      <>
                        {json && (
                          <>
                            <Button
                              aria-label={`Sort keys in ${label} alphabetically`}
                              title="Sort object keys alphabetically (A to Z) recursively"
                              onClick={() => formatSide(index as 0 | 1, true)}
                            >
                              <ArrowUpDown size={13} aria-hidden="true" /> Sort Keys (A→Z)
                            </Button>
                            <Button
                              aria-label={
                                inputs[index].includes("\n")
                                  ? `Minify ${label}`
                                  : `Format ${label}`
                              }
                              title={
                                inputs[index].includes("\n")
                                  ? "Minify into a single compact line"
                                  : "Format with 2 spaces"
                              }
                              onClick={() =>
                                inputs[index].includes("\n")
                                  ? minifySide(index as 0 | 1)
                                  : formatSide(index as 0 | 1, false)
                              }
                            >
                              {inputs[index].includes("\n") ? (
                                <Minimize2 size={13} aria-hidden="true" />
                              ) : (
                                <AlignLeft size={13} aria-hidden="true" />
                              )}
                              {inputs[index].includes("\n") ? "Minify" : "Format"}
                            </Button>
                            {inputs[index].includes('\\"') && (
                              <Button
                                className="compare-sanitize-btn"
                                title="Unescape stringified JSON (removes backslashes and unwraps outer quotes)"
                                onClick={() => handleUnescape(index as 0 | 1)}
                              >
                                <Sparkles size={13} aria-hidden="true" /> Unescape
                              </Button>
                            )}
                            {!inputs[index].trim().startsWith("{") &&
                              !inputs[index].trim().startsWith("[") &&
                              (inputs[index].includes("{") ||
                                inputs[index].includes("[")) && (
                                <Button
                                  className="compare-sanitize-btn"
                                  title="Extract clean JSON from surrounding log or text"
                                  onClick={() => handleExtract(index as 0 | 1)}
                                >
                                  <Sparkles size={13} aria-hidden="true" /> Extract JSON
                                </Button>
                              )}
                          </>
                        )}
                        <Button
                          aria-label={`Copy ${label}`}
                          title="Copy to clipboard"
                          onClick={() => void copy(inputs[index])}
                        >
                          <Copy size={13} aria-hidden="true" />
                          <span className="compare-copy-label">Copy</span>
                        </Button>
                        <Button
                          aria-label={`Clear ${label}`}
                          title="Clear this input"
                          onClick={() => clearSide(index as 0 | 1)}
                        >
                          <Trash2 size={13} aria-hidden="true" /> Clear
                        </Button>
                      </>
                    )}
                  </div>
                </section>
              ))}
            </div>
            <div
              className="compare-editor-stage"
              data-kind={json ? "json" : "text"}
            >
              {json ? (
                <>
                  <Suspense fallback={<p>Loading JSON comparison…</p>}>
                    <JsonEditors
                      a={inputs[0]}
                      b={inputs[1]}
                      onChange={update}
                      mobile={mobile}
                      active={effectiveMode === "updated" ? 1 : 0}
                      changes={jsonChanges}
                      selected={selectedJSON}
                      onSelect={setSelectedJSON}
                      syncScroll={syncScroll}
                      scrollPairs={
                        canReview ? (jsonStatus.scrollPairs ?? []) : []
                      }
                    />
                  </Suspense>
                  <DiffInspectorDrawer
                    open={inspectorOpen}
                    onClose={() => setInspectorOpen(false)}
                    changes={jsonChanges}
                    selected={selectedJSON}
                    onSelect={(idx) => setSelectedJSON(idx)}
                    onApplyChange={handleApplyChange}
                    onApplyAll={handleApplyAll}
                  />
                </>
              ) : (
                <>
                  {normalized && (
                    <p>
                      Ignore options show a normalized, read-only comparison
                      below. Original inputs remain unchanged; turn options off
                      to edit.
                    </p>
                  )}
                  <Suspense fallback={<p>Loading comparison editor…</p>}>
                    <div>
                      <TextEditors
                        readOnly={normalized}
                        a={normalized ? projection(inputs[0]) : inputs[0]}
                        b={normalized ? projection(inputs[1]) : inputs[1]}
                        onChange={normalized ? () => {} : update}
                        mode={effectiveMode}
                        whitespace={whitespace}
                        context={context}
                        nav={nav}
                        focusDiff={focusDiff}
                        onStatus={(n, p, active) => {
                          setTextReady(true);
                          setCount(n);
                          setApprox(p);
                          setActiveChange(active || 0);
                        }}
                      />
                    </div>
                  </Suspense>
                </>
              )}
            </div>
            <div className="compare-editor-footer font-code-sm text-code-sm">
              <span className="compare-legend">
                <span className="legend-item legend-removed">− Removed</span>
                <span className="legend-item legend-added">+ Added</span>
                {json && <span className="legend-item legend-modified">~ Modified</span>}
              </span>
              <span className="compare-footer-privacy">
                <LockKeyhole size={11} aria-hidden="true" />
                Client-side only · Nothing is uploaded or saved
              </span>
            </div>
            {!json && inputs.some((value) => value.includes("\r")) && (
              <p>
                Carriage returns are shown as control characters so CRLF and LF
                line endings compare exactly.
              </p>
            )}
            <p
              role="status"
              className="compare-notice font-code-sm text-code-sm"
            >
              {notice}
            </p>
          </div>
          <details className="compare-guidance">
            <summary>About this comparison · privacy and limits</summary>
            <section className="compare-support text-secondary text-sm leading-relaxed">
              <h2 className="font-serif text-lg font-medium text-on-surface mb-3">
                Review technical revisions before sharing
              </h2>
              <p>
                {json
                  ? "Compare API examples and JSON in technical specifications. Object key order and indentation do not affect results. Arrays retain their order; object changes are compared by position without inferred IDs."
                  : "Inspect AI-generated document changes and Markdown revisions in the editors. Unified patches include the original inputs; ignore options only affect the displayed comparison."}
              </p>
              <p>
                Processing stays in your browser. Inputs are held in memory only
                and disappear on refresh. JSON duplicate keys follow JSON.parse
                semantics: the last value wins. No automatic repair or merging
                is performed.
              </p>
              <p>
                For responsiveness, imports are limited to 2 MB. JSON structural
                comparisons are limited to 200,000 characters per side; larger
                inputs remain available for copying.
              </p>
            </section>
          </details>
        </main>
      </div>
      <CapacityDecision />
      <SupportDialog />
      <Suspense fallback={null}>
        {about && <AboutModal />}
        {historyOpen && (
          <DocumentHistoryModal
            isOpen={historyOpen}
            onClose={() => useStore.getState().setIsHistoryModalOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
}

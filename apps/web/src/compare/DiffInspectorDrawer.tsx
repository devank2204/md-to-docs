import { useState } from "react";
import { Button } from "../components/Controls";
import {
  X,
  Search,
  Copy,
  ArrowLeft,
  Check,
} from "lucide-react";
import type { Change } from "./model";

export function DiffInspectorDrawer({
  open,
  onClose,
  changes,
  selected,
  onSelect,
  onApplyChange,
  onApplyAll,
}: {
  open: boolean;
  onClose: () => void;
  changes: Change[];
  selected: number;
  onSelect: (index: number) => void;
  onApplyChange?: (change: Change) => void;
  onApplyAll?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!open) return null;

  const filteredChanges = changes.filter((c) => {
    if (filterType !== "all" && c.type.toLowerCase() !== filterType.toLowerCase()) {
      return false;
    }
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    const pathMatches = c.path.toLowerCase().includes(q);
    const oldMatches = c.old !== undefined && JSON.stringify(c.old).toLowerCase().includes(q);
    const nextMatches = c.next !== undefined && JSON.stringify(c.next).toLowerCase().includes(q);
    return pathMatches || oldMatches || nextMatches;
  });

  const counts = {
    added: changes.filter((c) => c.type === "Added").length,
    removed: changes.filter((c) => c.type === "Removed").length,
    modified: changes.filter((c) => c.type === "Modified").length,
  };

  const copyPath = async (path: string, index: number, event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(path);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <aside className="diff-inspector-drawer font-code-sm text-code-sm" aria-label="Diff Inspector Drawer">
      <div className="diff-inspector-header">
        <div className="diff-inspector-title">
          <strong>Diff Inspector</strong>
          <span className="diff-inspector-badge">{changes.length}</span>
        </div>
        <div className="diff-inspector-header-actions">
          {onApplyAll && changes.length > 0 && (
            <Button
              className="diff-apply-all-btn"
              title="Apply all changes from Updated into Original"
              onClick={onApplyAll}
            >
              <ArrowLeft size={13} aria-hidden="true" /> Apply All
            </Button>
          )}
          <button
            type="button"
            className="diff-inspector-close"
            aria-label="Close Diff Inspector"
            onClick={onClose}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="diff-inspector-toolbar">
        <div className="diff-inspector-search">
          <Search size={13} aria-hidden="true" className="diff-search-icon" />
          <input
            type="search"
            placeholder="Filter paths or values…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter changes"
          />
          {query && (
            <button
              type="button"
              className="diff-search-clear"
              aria-label="Clear filter"
              onClick={() => setQuery("")}
            >
              <X size={12} />
            </button>
          )}
        </div>
        <div className="diff-inspector-filters" role="tablist" aria-label="Filter by change type">
          <button
            type="button"
            className={`diff-filter-pill ${filterType === "all" ? "active" : ""}`}
            onClick={() => setFilterType("all")}
          >
            All ({changes.length})
          </button>
          {counts.modified > 0 && (
            <button
              type="button"
              className={`diff-filter-pill pill-modified ${filterType === "modified" ? "active" : ""}`}
              onClick={() => setFilterType("modified")}
            >
              ~ {counts.modified}
            </button>
          )}
          {counts.added > 0 && (
            <button
              type="button"
              className={`diff-filter-pill pill-added ${filterType === "added" ? "active" : ""}`}
              onClick={() => setFilterType("added")}
            >
              + {counts.added}
            </button>
          )}
          {counts.removed > 0 && (
            <button
              type="button"
              className={`diff-filter-pill pill-removed ${filterType === "removed" ? "active" : ""}`}
              onClick={() => setFilterType("removed")}
            >
              − {counts.removed}
            </button>
          )}
        </div>
      </div>

      <div className="diff-inspector-list" role="list">
        {filteredChanges.length === 0 ? (
          <div className="diff-inspector-empty">
            <p>{query ? "No changes match your search." : "No changes detected."}</p>
          </div>
        ) : (
          filteredChanges.map((change) => {
            const index = changes.indexOf(change);
            const isSelected = selected === index;
            const kindClass = change.type.toLowerCase();

            return (
              <div
                key={index}
                role="listitem"
                data-selected={isSelected}
                data-kind={kindClass}
                className={`diff-change-card diff-card-${kindClass} ${isSelected ? "selected" : ""}`}
                onClick={() => onSelect(index)}
              >
                <div className="diff-card-header">
                  <span className={`diff-kind-badge badge-${kindClass}`}>
                    {change.type === "Added" ? "+" : change.type === "Removed" ? "−" : "~"}
                  </span>
                  <code className="diff-card-path" title={change.path}>
                    {change.path}
                  </code>
                  <div className="diff-card-actions">
                    <button
                      type="button"
                      className="diff-card-btn"
                      title="Copy path"
                      onClick={(e) => copyPath(change.path, index, e)}
                    >
                      {copiedIndex === index ? (
                        <Check size={12} className="diff-copied-check" />
                      ) : (
                        <Copy size={12} />
                      )}
                    </button>
                    {onApplyChange && (
                      <button
                        type="button"
                        className="diff-card-btn diff-apply-btn"
                        title="Apply this change to Original"
                        onClick={(e) => {
                          e.stopPropagation();
                          onApplyChange(change);
                        }}
                      >
                        <ArrowLeft size={12} />
                        <span>Apply</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="diff-card-values">
                  {change.old !== undefined && (
                    <div className="diff-val diff-val-old" title="Original Value">
                      <span className="diff-val-label">Old</span>
                      <code>{JSON.stringify(change.old)?.slice(0, 80)}</code>
                    </div>
                  )}
                  {change.next !== undefined && (
                    <div className="diff-val diff-val-new" title="Updated Value">
                      <span className="diff-val-label">New</span>
                      <code>{JSON.stringify(change.next)?.slice(0, 80)}</code>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

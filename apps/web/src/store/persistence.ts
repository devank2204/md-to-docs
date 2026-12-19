import { extractDocumentTitle, type DocumentItem, type DocumentSnapshot } from '@mdtodocs/renderers/src/documentManager';

const destinations = ['google-docs', 'word', 'pdf', 'clipboard'] as const;
type PersistedDestination = (typeof destinations)[number];

export interface PersistedWorkspaceFields {
  markdown: string;
  documents: DocumentItem[];
  activeDocumentId: string;
  snapshots: DocumentSnapshot[];
  documentCapacity: number;
  currentView: 'landing' | 'workspace';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function normalizeDocument(value: unknown): DocumentItem | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !value.id.trim()) return null;
  if (typeof value.content !== 'string' || typeof value.title !== 'string') return null;

  const now = Date.now();
  const destination = destinations.includes(value.destination as PersistedDestination)
    ? (value.destination as PersistedDestination)
    : undefined;

  return {
    id: value.id,
    title: value.title.trim() ? value.title : extractDocumentTitle(value.content),
    content: value.content,
    createdAt: isFiniteTimestamp(value.createdAt) ? value.createdAt : now,
    updatedAt: isFiniteTimestamp(value.updatedAt) ? value.updatedAt : now,
    ...(typeof value.customTitle === 'boolean' ? { customTitle: value.customTitle } : {}),
    ...(destination ? { destination } : {}),
  };
}

function normalizeSnapshot(value: unknown): DocumentSnapshot | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== 'string' ||
    typeof value.docId !== 'string' ||
    typeof value.docTitle !== 'string' ||
    typeof value.label !== 'string' ||
    typeof value.content !== 'string' ||
    !isFiniteTimestamp(value.timestamp) ||
    typeof value.wordCount !== 'number' ||
    !Number.isFinite(value.wordCount) ||
    typeof value.lineCount !== 'number' ||
    !Number.isFinite(value.lineCount)
  ) return null;

  return {
    id: value.id,
    docId: value.docId,
    docTitle: value.docTitle,
    label: value.label,
    timestamp: value.timestamp,
    content: value.content,
    wordCount: Math.max(0, Math.floor(value.wordCount)),
    lineCount: Math.max(0, Math.floor(value.lineCount)),
  };
}

/**
 * Normalize persisted workspace data without discarding a recoverable Markdown draft.
 * This runs during every hydration, including migrations from the unversioned store.
 */
export function normalizePersistedWorkspace(value: unknown): PersistedWorkspaceFields {
  const persisted = isRecord(value) ? value : {};
  const hasPersistedMarkdown = typeof persisted.markdown === 'string';
  const markdown = hasPersistedMarkdown ? persisted.markdown as string : '';
  const rawDocuments = Array.isArray(persisted.documents) ? persisted.documents : [];
  const seenIds = new Set<string>();
  const documents = rawDocuments.flatMap((item) => {
    const document = normalizeDocument(item);
    if (!document || seenIds.has(document.id)) return [];
    seenIds.add(document.id);
    return [document];
  });

  if (documents.length === 0) {
    const id = typeof persisted.activeDocumentId === 'string' && persisted.activeDocumentId.trim()
      ? persisted.activeDocumentId
      : 'doc-default';
    const now = Date.now();
    documents.push({
      id,
      title: markdown.trim() ? 'Recovered Document' : 'Untitled Document',
      content: markdown,
      createdAt: now,
      updatedAt: now,
    });
  }

  const requestedActiveId = typeof persisted.activeDocumentId === 'string'
    ? persisted.activeDocumentId
    : '';
  const activeDocumentId = documents.some((document) => document.id === requestedActiveId)
    ? requestedActiveId
    : documents[0].id;
  const hasRequestedActiveDocument = documents.some((document) => document.id === requestedActiveId);
  const activeMarkdown = hasPersistedMarkdown && (hasRequestedActiveDocument || markdown.length > 0)
    ? markdown
    : documents.find((document) => document.id === activeDocumentId)!.content;

  const normalizedDocuments = documents.map((document) =>
    document.id === activeDocumentId && document.content !== activeMarkdown
      ? {
          ...document,
          content: activeMarkdown,
          title: document.customTitle ? document.title : extractDocumentTitle(activeMarkdown),
        }
      : document,
  );
  const snapshots = Array.isArray(persisted.snapshots)
    ? persisted.snapshots.flatMap((snapshot) => {
        const normalized = normalizeSnapshot(snapshot);
        return normalized ? [normalized] : [];
      })
    : [];
  const requestedCapacity = Number.isSafeInteger(persisted.documentCapacity)
    ? (persisted.documentCapacity as number)
    : 5;

  return {
    markdown: activeMarkdown,
    documents: normalizedDocuments,
    activeDocumentId,
    snapshots,
    documentCapacity: Math.max(5, requestedCapacity, normalizedDocuments.length),
    currentView: persisted.currentView === 'landing' || persisted.currentView === 'workspace'
      ? persisted.currentView
      : activeMarkdown.trim() ? 'workspace' : 'landing',
  };
}

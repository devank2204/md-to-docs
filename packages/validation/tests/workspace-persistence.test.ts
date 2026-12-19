import { describe, expect, it } from 'vitest';
import { normalizePersistedWorkspace } from '../../../apps/web/src/store/persistence';

describe('persisted workspace migration', () => {
  it('recovers a Markdown draft when the document list is missing', () => {
    const result = normalizePersistedWorkspace({
      markdown: '# Recovered draft',
      activeDocumentId: 'legacy-active',
    });

    expect(result.markdown).toBe('# Recovered draft');
    expect(result.activeDocumentId).toBe('legacy-active');
    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]).toMatchObject({
      id: 'legacy-active',
      content: '# Recovered draft',
    });
    expect(result.currentView).toBe('workspace');
  });

  it('drops malformed and duplicate documents without losing the active draft', () => {
    const result = normalizePersistedWorkspace({
      markdown: '# Latest editor content',
      activeDocumentId: 'doc-a',
      documents: [
        { id: 'doc-a', title: 'A', content: '# Older stored content', createdAt: 1, updatedAt: 2 },
        { id: 'doc-a', title: 'Duplicate', content: 'duplicate', createdAt: 1, updatedAt: 2 },
        { id: 'broken', title: 'Missing content', createdAt: 1, updatedAt: 2 },
        { id: 'doc-b', title: 'B', content: 'Second', createdAt: 3, updatedAt: 4 },
      ],
    });

    expect(result.documents.map((document) => document.id)).toEqual(['doc-a', 'doc-b']);
    expect(result.documents[0].content).toBe('# Latest editor content');
    expect(result.activeDocumentId).toBe('doc-a');
  });

  it('repairs a stale active id and raises capacity to preserve all documents', () => {
    const result = normalizePersistedWorkspace({
      markdown: '',
      activeDocumentId: 'deleted-id',
      documentCapacity: 1,
      documents: [
        { id: 'doc-a', title: 'A', content: 'First', createdAt: 1, updatedAt: 2 },
        { id: 'doc-b', title: 'B', content: 'Second', createdAt: 3, updatedAt: 4 },
      ],
    });

    expect(result.activeDocumentId).toBe('doc-a');
    expect(result.markdown).toBe('First');
    expect(result.documentCapacity).toBe(5);
  });

  it('preserves an intentionally empty active draft instead of reviving stale document content', () => {
    const result = normalizePersistedWorkspace({
      markdown: '',
      activeDocumentId: 'doc-a',
      documents: [
        { id: 'doc-a', title: 'A', content: 'stale text', createdAt: 1, updatedAt: 2 },
      ],
    });
    expect(result.markdown).toBe('');
    expect(result.documents[0].content).toBe('');
    expect(result.documents[0].title).toBe('Untitled Document');
  });

  it('keeps the first valid document when the persisted active id is stale', () => {
    const result = normalizePersistedWorkspace({
      markdown: '',
      activeDocumentId: 'removed-id',
      documents: [
        { id: 'doc-a', title: 'A', content: 'recoverable content', createdAt: 1, updatedAt: 2 },
      ],
    });
    expect(result.activeDocumentId).toBe('doc-a');
    expect(result.markdown).toBe('recoverable content');
  });

  it('preserves a non-empty draft even when its persisted active id is stale', () => {
    const result = normalizePersistedWorkspace({
      markdown: '# Latest draft',
      activeDocumentId: 'removed-id',
      documents: [
        { id: 'doc-a', title: 'A', content: 'older document content', createdAt: 1, updatedAt: 2 },
      ],
    });
    expect(result.activeDocumentId).toBe('doc-a');
    expect(result.markdown).toBe('# Latest draft');
    expect(result.documents[0].content).toBe('# Latest draft');
    expect(result.documents[0].title).toBe('Latest draft');
  });

  it('filters malformed snapshots and clamps invalid counts', () => {
    const result = normalizePersistedWorkspace({
      snapshots: [
        { id: 'snap-a', docId: 'doc-a', docTitle: 'A', label: 'Before', timestamp: 1, content: 'x', wordCount: -2, lineCount: 1.8 },
        { id: 'broken', content: 'missing required fields' },
      ],
    });

    expect(result.snapshots).toHaveLength(1);
    expect(result.snapshots[0].wordCount).toBe(0);
    expect(result.snapshots[0].lineCount).toBe(1);
  });

  it('handles unreadable persisted values by creating a safe empty workspace', () => {
    const result = normalizePersistedWorkspace('not-an-object');

    expect(result.documents).toHaveLength(1);
    expect(result.markdown).toBe('');
    expect(result.currentView).toBe('landing');
    expect(result.documentCapacity).toBe(5);
  });
});

import { requestDiagramReview } from "@/utils/diagramReviewRequest";
import { Menu } from './Controls';
import { ToolsLinks } from './SiteFooter';
import { DirectDelivery } from './DirectDelivery';
import { AppAppearance } from './AppAppearance';
import { RenameTitle } from './RenameTitle';
import { FeatureBoundary } from './FeatureBoundary';
import { LandingContext } from '../routes/LandingContext';
import { lazy, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { deviceStorageHealth } from '@/utils/deviceStorage';
import type {
  DocumentTheme,
  DocumentDiagnostic,
} from '@mdtodocs/compiler-core';
import type { DestinationType } from '@mdtodocs/capability-graph';
import { useStore } from '@/store';
const DocumentPreview = lazy(() => import('./DocumentPreview').then(m => ({ default: m.DocumentPreview })));
const MermaidRepairAssistant = lazy(() => import('./MermaidRepairAssistant').then(m => ({ default: m.MermaidRepairAssistant })));
import { HomeIntroduction } from './HomeIntroduction';
import { BrandWordmark } from './BrandWordmark';
const MobileWorkspaceSheets = lazy(() => import('./MobileWorkspaceSheets').then(m => ({ default: m.MobileWorkspaceSheets })));
import type { MobileSheet } from '@/utils/mobileDestinations';
import { DOCUMENT_TEMPLATES } from '@/data/templates';
import { analytics, getDocLengthBucket } from '@/utils/analytics';
import { convertClipboardTable } from '@mdtodocs/renderers/src/tableClipboard';
import type { ExportTarget, Signature } from '@/utils/exportHelpers';

// A conservative browser input budget, not a promise about device performance.
export const MAX_IMPORT_BYTES = 1_000_000;
interface Props {
  markdown: string;
  onInput: (value: string) => void;
  destination: DestinationType;
  onDestinationChange: (value: DestinationType) => void;
  activeTheme: DocumentTheme;
  documentSignature: Signature;
  isCompiling: boolean;
  diagnostics: DocumentDiagnostic[];
  compilationError: boolean;
}

export function MobileWorkspace(props: Props) {
  const landingSpec = useContext(LandingContext);
  const {
    markdown,
    onInput,
    destination,
    onDestinationChange,
    documentSignature,
    isCompiling,
    diagnostics,
    compilationError,
  } = props;
  const store = useStore();
  const storageAvailable = useSyncExternalStore(
    deviceStorageHealth.subscribe,
    deviceStorageHealth.getSnapshot,
    () => true,
  );
  const [repairLoaded, setRepairLoaded] = useState(() => markdown.includes('```mermaid'));
  // Keep an opened assistant mounted so source changes retain stale/undo guards.
  if (!repairLoaded && markdown.includes('```mermaid')) setRepairLoaded(true);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [sheet, setSheet] = useState<MobileSheet | null>(null);
  const [pageLayout, setPageLayout] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [pasteUndo, setPasteUndo] = useState<{ before: string; after: string; start: number; end: number; rows: number; columns: number } | null>(null);
  const [pendingImport, setPendingImport] = useState<string | null>(null);
  const { htmlOutput, setHtmlOutput } = store;
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const hasContent = !!markdown.trim();
  const target: ExportTarget = htmlOutput && destination === 'clipboard' ? 'html' : destination;
  const warnings = diagnostics.filter(
    (d) => d.severity === 'warning' || d.severity === 'error',
  );

  useEffect(() => {
    const viewport = window.visualViewport;
    let baseline = viewport?.height || window.innerHeight;
    const update = () => {
      const focused = document.activeElement === editor.current;
      const height = viewport?.height || window.innerHeight;
      if (!focused) baseline = Math.max(height, baseline);
      const open = focused && baseline - height > 140;
      setKeyboardOpen(open);
      // Size to the visible viewport only while editing with a soft keyboard.
      document.documentElement.style.setProperty(
        '--mobile-height',
        open ? `${height}px` : '100dvh',
      );
    };
    const rotate = () => {
      baseline = viewport?.height || window.innerHeight;
      update();
    };
    viewport?.addEventListener('resize', update);
    window.addEventListener('focusin', update);
    window.addEventListener('focusout', update);
    window.addEventListener('orientationchange', rotate);
    return () => {
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('focusin', update);
      window.removeEventListener('focusout', update);
      window.removeEventListener('orientationchange', rotate);
      document.documentElement.style.removeProperty('--mobile-height');
    };
  }, []);

  const switchTab = (next: 'edit' | 'preview') => {
    if (next === 'preview') {
      editor.current?.blur();
      analytics.track('mobile_preview', { destination: target });
    }
    setTab(next);
  };
  const receiveInput = (value: string, action: 'paste' | 'drop' | 'sample') => {
    analytics.track('editor_action', {
      action,
      docLengthBucket: getDocLengthBucket(value.length),
    });
    if (hasContent) {
      setPendingImport(value);
      setSheet('import');
    } else {
      onInput(value);
      setInputMessage('');
      setTab('edit');
    }
  };
  const paste = async () => {
    const sourceId = store.activeDocumentId;
    try {
      const text = await navigator.clipboard.readText();
      if (useStore.getState().activeDocumentId !== sourceId) {
        setInputMessage(
          'Document changed while reading the clipboard. Tap Paste again.',
        );
        return;
      }
      if (!text.trim()) {
        setInputMessage(
          'Your clipboard has no text. Paste Markdown or choose a file.',
        );
        return;
      }
      if (new Blob([text]).size > MAX_IMPORT_BYTES) {
        setInputMessage(
          'Use a document smaller than 1 MB. Your current text is unchanged.',
        );
        return;
      }
      if (useStore.getState().markdown.trim()) {
        setPendingImport(text);
        setSheet('import');
      } else receiveInput(text, 'paste');
    } catch {
      setInputMessage('Touch and hold in the text box, then tap Paste.');
      editor.current?.focus();
    }
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name)) {
      setInputMessage('Choose a .md, .markdown, or .txt file.');
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setInputMessage(
        'Choose a file smaller than 1 MB. Your current text is unchanged.',
      );
      return;
    }
    const sourceId = store.activeDocumentId;
    try {
      const text = await file.text();
      if (useStore.getState().activeDocumentId !== sourceId) {
        setInputMessage(
          'Document changed while opening the file. Choose it again.',
        );
        return;
      }
      if (text.includes('\0')) {
        setInputMessage(
          'This file is not a text document. Choose a Markdown or text file.',
        );
        return;
      }
      if (!text.trim()) {
        setInputMessage('This file is empty. Choose another file.');
        return;
      }
      // Always recheck current content after asynchronous file reading.
      if (useStore.getState().markdown.trim()) {
        setPendingImport(text);
        setSheet('import');
      } else receiveInput(text, 'drop');
    } catch {
      setInputMessage(
        'Could not open this file. Your text is safe. Please try again.',
      );
    }
  };
  useEffect(() => {
    const review = () => setSheet('notes');
    window.addEventListener('mdtodocs:review', review);
    return () => window.removeEventListener('mdtodocs:review', review);
  }, []);
  useEffect(()=>{const opened=()=>{setSheet(null);setTab('edit')};window.addEventListener('mdtodocs:document-opened',opened);return()=>window.removeEventListener('mdtodocs:document-opened',opened)},[]);
  const chooseTarget = (value: ExportTarget) => {
    setHtmlOutput(value === 'html');
    analytics.track('destination_change', { from: target, to: value });
    onDestinationChange(value === 'html' ? 'clipboard' : value);
    setSheet(null);
  };
  return (
    <div className={`mobile-workspace ${keyboardOpen ? 'keyboard-open' : ''}`}>
      <header className="mobile-header" data-print-hide>
        <button type="button" className="mobile-menu mobile-document-title" onClick={()=>setSheet('documents')} aria-label="Open documents" aria-haspopup="dialog">
          {hasContent?<span className="material-symbols-outlined" aria-hidden="true">folder_open</span>:<BrandWordmark/>}
        </button>
        {hasContent&&<RenameTitle/>}
        {hasContent&&<DirectDelivery/>}
        <AppAppearance/><Menu name="Tools" className="workspace-menu mobile-tools" label="Tools"><button onClick={()=>setSheet('options')}>Document options</button><ToolsLinks/></Menu>

      </header>
      {hasContent && <div className="mobile-document-actions" aria-label="Document actions">
        <button className="ux-button" onClick={() => useStore.getState().setIsHistoryModalOpen(true)}><span className="material-symbols-outlined" aria-hidden="true">history</span>Version history</button>
        {/(?:```|:::)\s*mermaid\b/i.test(markdown) && <button className="ux-button" onClick={() => {setRepairLoaded(true);requestDiagramReview();}}><span className="material-symbols-outlined" aria-hidden="true">auto_fix_high</span>Review diagram fixes</button>}
      </div>}
      <div
        className="mobile-tabs"
        role="tablist"
        aria-label="Document view"
        data-print-hide
      >
        {(['edit', 'preview'] as const).map((value) => (
          <button
            type="button"
            key={value}
            role="tab"
            id={`mobile-${value}-tab`}
            aria-selected={tab === value}
            aria-controls={`mobile-${value}-panel`}
            tabIndex={tab === value ? 0 : -1}
            onClick={() => switchTab(value)}
            onKeyDown={(event) => {
              if (
                ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
              ) {
                event.preventDefault();
                const next =
                  event.key === 'Home'
                    ? 'edit'
                    : event.key === 'End'
                      ? 'preview'
                      : tab === 'edit'
                        ? 'preview'
                        : 'edit';
                switchTab(next);
                document.getElementById(`mobile-${next}-tab`)?.focus();
              }
            }}
          >
            {value === 'edit' ? 'Edit Markdown' : 'Preview'}
            {value === 'preview' && hasContent && <span className="tab-dot" />}
          </button>
        ))}
      </div>
      {repairLoaded && <FeatureBoundary fallback={null}><MermaidRepairAssistant /></FeatureBoundary>}
      <section
        role="tabpanel"
        id="mobile-edit-panel"
        aria-labelledby="mobile-edit-tab"
        hidden={tab !== 'edit'}
        className="mobile-edit-panel"
        data-print-hide
      >
        {(!hasContent || landingSpec.path !== "/") && (
          <div className="mobile-intro">
            <HomeIntroduction />
          </div>
        )}
        <div className="mobile-input-actions">
          <button type="button" data-startup-action="paste" onClick={paste}>
            <span className="material-symbols-outlined" aria-hidden="true">
              content_paste
            </span>
            Paste text
          </button>
          <button type="button" data-startup-action="file" onClick={() => fileInput.current?.click()}>
            <span className="material-symbols-outlined" aria-hidden="true">
              upload_file
            </span>
            Choose file
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".md,.markdown,.txt,text/plain,text/markdown"
          hidden
          aria-label="Import Markdown file"
          onChange={(e) => {
            void importFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {inputMessage && (
          <p role="status" className="mobile-input-message">
            {inputMessage}
          </p>
        )}
        <label className="sr-only" htmlFor="mobile-markdown">
          Markdown text
        </label>
        <textarea
          ref={editor}
          data-source-editor
          id="mobile-markdown"
          value={markdown}
          onChange={(e) => onInput(e.target.value)}
          onPaste={(e) => {
            const table = convertClipboardTable(e.clipboardData.getData('text/html'), e.clipboardData.getData('text/plain'));
            if (table) {
              e.preventDefault();
              const start = e.currentTarget.selectionStart;
              const end = e.currentTarget.selectionEnd;
              const before = markdown;
              const after = before.slice(0, start) + table.markdown + before.slice(end);
              onInput(after);
              setPasteUndo({ before, after, start, end, rows: table.rows, columns: table.columns });
              requestAnimationFrame(() => {
                editor.current?.focus();
                editor.current?.setSelectionRange(start + table.markdown.length, start + table.markdown.length);
              });
              return;
            }
            const pasted = e.clipboardData.getData('text');
            if (
              new Blob([
                markdown.slice(0, e.currentTarget.selectionStart),
                pasted,
                markdown.slice(e.currentTarget.selectionEnd),
              ]).size > MAX_IMPORT_BYTES
            ) {
              e.preventDefault();
              setInputMessage(
                'Paste a smaller document (under 1 MB). Your text is unchanged.',
              );
            }
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder={
            '# A good place to start\n\nPaste or type your Markdown here…'
          }
        />
        {pasteUndo && markdown === pasteUndo.after && (
          <div className="mobile-input-message" role="status">
            Pasted a {pasteUndo.rows} × {pasteUndo.columns} table
            <button type="button" className="ml-2 underline" onClick={() => {
              onInput(pasteUndo.before);
              requestAnimationFrame(() => {
                editor.current?.focus();
                editor.current?.setSelectionRange(pasteUndo.start, pasteUndo.end);
              });
              setPasteUndo(null);
            }}>Undo</button>
          </div>
        )}
        <div className="mobile-editor-meta">
          {hasContent ? (
            <span>
              {markdown.trim().split(/\s+/).length.toLocaleString()} words ·
              {storageAvailable ? 'Saved on this device' : 'Not saved'}
            </span>
          ) : (
            <button
              type="button"
              onClick={() =>
                receiveInput(DOCUMENT_TEMPLATES[0].content, 'sample')
              }
            >
              Try an example <span aria-hidden="true">→</span>
            </button>
          )}
          <button type="button" onClick={() => switchTab('preview')}>
            Preview <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>
      <section
        role="tabpanel"
        id="mobile-preview-panel"
        aria-labelledby="mobile-preview-tab"
        hidden={tab !== 'preview'}
        className={`mobile-preview-panel ${pageLayout ? 'page-layout' : ''}`}
      >
        {(tab === "preview") && <FeatureBoundary><DocumentPreview
            reviewNotes={isCompiling ? [] : diagnostics}
          markdown={markdown}
          destination={destination}
          isCompiling={isCompiling}
          documentSignature={documentSignature}
          collapsibleHeadings={false}
          readingLayout={!pageLayout}
        /></FeatureBoundary>}
      </section>
      {!storageAvailable && (
        <p className="mobile-storage-warning" role="alert" data-print-hide>
          Browser storage is unavailable or full. Keep this tab open and
          download your document to save it.
        </p>
      )}
      {sheet && (
        <FeatureBoundary><MobileWorkspaceSheets
          key={sheet}
          sheet={sheet}
          setSheet={setSheet}
          onImport={() => { setSheet(null); fileInput.current?.click(); }}
          pageLayout={pageLayout}
          setPageLayout={setPageLayout}
          target={target}
          chooseTarget={chooseTarget}
          setTab={setTab}
          pendingImport={pendingImport}
          setPendingImport={setPendingImport}
          onInput={onInput}
          warnings={warnings}
          compilationError={compilationError}
          isCompiling={isCompiling}
        /></FeatureBoundary>
      )}
    </div>
  );
}

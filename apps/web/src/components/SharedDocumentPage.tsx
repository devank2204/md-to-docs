import { useEffect, useState } from 'react';
import type { PublicShareReadResult, PublicShareRepository, SharedDocumentSnapshot } from '@/cloud/shareRepository';
import { SiteFooter } from './SiteFooter';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

type PageState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | PublicShareReadResult;

interface SharedDocumentPageProps {
  token: string;
  repository: PublicShareRepository | null;
  onRemix: (markdown: string, title: string) => void;
}

function formatExpiry(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'an unknown date'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function downloadMarkdown(document: SharedDocumentSnapshot) {
  const blob = new Blob([document.markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = `${document.title.replace(/[^a-z0-9-_ ]/gi, '').trim() || 'document'}.md`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SharedDocumentPage({ token, repository, onRemix }: SharedDocumentPageProps) {
  const [state, setState] = useState<PageState>({ status: 'loading' });
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    let active = true;
    if (!token || !repository) {
      setState({ status: 'unavailable' });
      return () => { active = false; };
    }
    setState({ status: 'loading' });
    repository.read(token).then((result) => {
      if (active) setState(result);
    }).catch(() => {
      if (active) setState({ status: 'not_found' });
    });
    return () => { active = false; };
  }, [token, repository]);

  const document = state.status === 'available' ? state.document : null;

  useEffect(() => {
    if (state.status === 'available') window.document.title = `${state.document.title} · MDToDocs`;
    else if (state.status !== 'loading') window.document.title = 'Shared document · MDToDocs';
  }, [state]);
  const copyMarkdown = async () => {
    if (!document) return;
    try {
      await navigator.clipboard.writeText(document.markdown);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <header className="h-14 border-b border-outline-variant/40 flex items-center justify-between px-4 sm:px-8">
        <a href="/" className="font-semibold text-sm tracking-tight hover:underline">MDToDocs</a>
        <span className="text-xs text-secondary">Shared document · Read only</span>
      </header>
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {state.status === 'loading' ? (
          <div role="status" className="py-20 text-center text-sm text-secondary">Loading shared document…</div>
        ) : state.status !== 'available' ? (
          <section className="max-w-xl mx-auto py-16 text-center">
            <div className="text-xs uppercase tracking-[0.16em] text-secondary mb-3">MDToDocs share</div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold mb-3">
              {state.status === 'unavailable' ? 'Public sharing is not connected yet' :
                state.status === 'expired' ? 'This link has expired' :
                state.status === 'revoked' ? 'This link is no longer available' :
                'Shared document not found'}
            </h1>
            <p className="text-sm leading-6 text-secondary">
              {state.status === 'unavailable'
                ? 'The public sharing service is not configured in this environment. No document content has been loaded.'
                : state.status === 'expired'
                  ? `The owner’s share link expired on ${formatExpiry(state.expiresAt)}.`
                  : state.status === 'revoked'
                    ? 'The owner has revoked access to this shared snapshot.'
                    : 'The link may be incorrect, expired, or no longer available.'}
            </p>
            <a href="/" className="inline-flex mt-7 px-4 py-2 border border-outline-variant rounded-md text-sm hover:bg-surface-container">Open MDToDocs</a>
          </section>
        ) : (
          <>
            <div className="max-w-3xl mx-auto mb-6">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-secondary mb-3">
                <span>Shared snapshot</span><span aria-hidden="true">·</span>
                <span>Published {formatExpiry(state.document.publishedAt)}</span>
                <span aria-hidden="true">·</span><span>Expires {formatExpiry(state.document.expiresAt)}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight break-words">{state.document.title}</h1>
              <div className="flex flex-wrap gap-2 mt-5" data-print-hide>
                <button type="button" onClick={copyMarkdown} className="rounded-md border border-outline-variant px-3 py-2 text-sm hover:bg-surface-container"> {copyState === 'copied' ? 'Copied Markdown' : 'Copy Markdown'} </button>
                <button type="button" onClick={() => downloadMarkdown(state.document)} className="rounded-md border border-outline-variant px-3 py-2 text-sm hover:bg-surface-container">Download .md</button>
                <button type="button" onClick={() => onRemix(state.document.markdown, state.document.title)} className="rounded-md bg-on-surface text-surface px-3 py-2 text-sm hover:opacity-85">Remix in MDToDocs</button>
                {copyState === 'failed' && <span role="status" className="self-center text-xs text-secondary">Clipboard unavailable. Select and copy from the source file instead.</span>}
              </div>
            </div>
            <article className="shared-document-paper max-w-3xl mx-auto w-full rounded-sm border border-outline-variant/30 bg-white text-[#202020] shadow-sm px-5 py-7 sm:px-10 sm:py-10">
              <div className="prose prose-slate max-w-none break-words [overflow-wrap:anywhere]">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}>
                  {state.document.markdown}
                </ReactMarkdown>
              </div>
            </article>
            <p className="max-w-3xl mx-auto mt-5 text-xs text-secondary text-center">A read-only snapshot. Changes made in your copy will not affect the original document.</p>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

import {compareRoute} from './routes/compareRoutes';
import { SharedDocumentPage } from './components/SharedDocumentPage';
import { getPublicShareRepository } from './cloud/shareRepository';
import { trustRoute, type TrustRouteSpec } from './routes/trustRoutes';
import { LoadingSkeleton } from "./components/LoadingSkeleton";
import { SupportDialog } from "./components/SupportDialog";
import { GlobalFileDrop } from './components/GlobalFileDrop';
import { SiteFooter } from './components/SiteFooter';
import { StorageStatus } from './components/StorageStatus';
import { FeatureBoundary } from './components/FeatureBoundary';
import { MobileWorkspace } from './components/MobileWorkspace';
import { structuredData } from './routes/metadata';
import { LandingContext } from './routes/LandingContext';
import { HomeIntroduction } from './components/HomeIntroduction';
import { LandingPageContent } from './components/LandingPageContent';
import { lazy, useLayoutEffect, useEffect, useState, useMemo } from 'react';
import { useAppAppearance } from '@/hooks/useAppAppearance';
import { useMobileLayout } from '@/hooks/useMobileLayout';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { BookmarkPrompt } from '@/components/BookmarkPrompt';
import { THEMES } from '@mdtodocs/compiler-core/src/theme';
import type { DocumentTheme } from '@mdtodocs/compiler-core';
import { useStore } from '@/store';
import { getRouteSpec } from '@/routes/landingData';
import type { LandingRoutePath } from '@/routes/landingData';
import { analytics, getDocLengthBucket } from '@/utils/analytics';

const MobileCompilation = lazy(() => import('./hooks/useDocumentCompilation').then(m => ({ default: m.MobileCompilation })));
const Workspace = lazy(() => import('@/components/Workspace').then(m => ({ default: m.Workspace })));
const CommandPalette = lazy(() => import('@/components/CommandPalette').then(m => ({ default: m.CommandPalette })));
const TemplateGalleryModal = lazy(() => import('@/components/TemplateGalleryModal').then(m => ({ default: m.TemplateGalleryModal })));
const ReconciliationModal = lazy(() => import('@/components/ReconciliationModal').then(m => ({ default: m.ReconciliationModal })));
const DocumentHistoryModal = lazy(() => import('@/components/DocumentHistoryModal').then(m => ({ default: m.DocumentHistoryModal })));
const AboutModal = lazy(() => import('@/components/AboutModal').then(m => ({ default: m.AboutModal })));
const MermaidUtilityView = lazy(() => import('@/components/MermaidUtilityView').then(m => ({ default: m.MermaidUtilityView })));

export type AppState = 'EMPTY' | 'WORKSPACE';

function DocumentApp() {
  useAppAppearance();
  useLayoutEffect(() => {
    const startup = (window as any).__mdStartup;
    if (startup?.edited && startup.value !== useStore.getState().markdown) useStore.getState().setMarkdown(startup.value || '');
    const selection = [startup?.start, startup?.end];
    // React now owns the input; native capture must stop before restoring focus.
    startup?.dispose();
    if (startup?.focused) {
      const input = document.querySelector<HTMLTextAreaElement>('textarea');
      input?.focus();
      input?.setSelectionRange(selection[0], selection[1]);
      startup.focused = false;
    }
  }, []);
  const isMobile = useMobileLayout();
  const markdown = useStore(state => state.markdown);
  const [compilationLoaded, setCompilationLoaded] = useState(() => !!markdown.trim());
  // Once activated, keep compiling clears and document switches as the studio did.
  if (!compilationLoaded && markdown.trim()) setCompilationLoaded(true);
  const currentView = useStore(state => state.currentView);
  const destination = useStore(state => state.destination);
  const themeId = useStore(state => state.themeId);
  const baseFontSize = useStore(state => state.baseFontSize);
  const documentSignature = useStore(state => state.documentSignature);
  const isCommandPaletteOpen = useStore(state => state.isCommandPaletteOpen);
  const isTemplateGalleryOpen = useStore(state => state.isTemplateGalleryOpen);
  const isReconciliationModalOpen = useStore(state => state.isReconciliationModalOpen);
  const isAboutModalOpen = useStore(state => state.isAboutModalOpen);
  const diagnostics = useStore(state => state.diagnostics);
  const diagnosticsFailed = useStore(state => state.diagnosticsFailed);
  const diagnosticsKey = useStore(state => state.diagnosticsKey);
  const activeDocumentId = useStore(state => state.activeDocumentId);
  const isCompiling = useStore(state => state.isCompiling);
  const isHistoryModalOpen = useStore(state => state.isHistoryModalOpen);
  
  const setMarkdown = useStore(state => state.setMarkdown);
  const setDestination = useStore(state => state.setDestination);
  const setIsCommandPaletteOpen = useStore(state => state.setIsCommandPaletteOpen);
  const setIsTemplateGalleryOpen = useStore(state => state.setIsTemplateGalleryOpen);
  const setIsReconciliationModalOpen = useStore(state => state.setIsReconciliationModalOpen);
  const setIsHistoryModalOpen = useStore(state => state.setIsHistoryModalOpen);
  const createDocument = useStore(state => state.createDocument);
  const toggleSidebar = useStore(state => state.toggleSidebar);
  const setIsInspectorOpen = useStore(state => state.setIsInspectorOpen);
  const setIsFidelityPanelOpen = useStore(state => state.setIsFidelityPanelOpen);
  const setIsSuggestModalOpen = useStore(state => state.setIsSuggestModalOpen);

  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname.toLowerCase().replace(/\/$/, '') || '/';
    }
    return '/';
  });

  const appState: AppState = currentView === 'landing' ? 'EMPTY' : 'WORKSPACE';

  const activeTheme: DocumentTheme = useMemo(() => ({
    ...THEMES[themeId],
    typography: { ...THEMES[themeId].typography, baseFontSizePt: baseFontSize },
  }), [themeId, baseFontSize]);

  const handleNavigateRoute = (path: LandingRoutePath) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path === '/' ? '/' : `${path}/`);
      setCurrentPath(path);
      const spec = getRouteSpec(path);
      if (spec && path !== '/') {
        setDestination(spec.destination);
        useStore.getState().setHtmlOutput(spec.path === '/markdown-to-html');
        if (!markdown.trim()) {
          document.title = spec.title;
        }
      }
    }
  };

  useEffect(()=>{
    const open=()=>{
      useStore.setState({isHistoryModalOpen:false,isTemplateGalleryOpen:false,isReconciliationModalOpen:false,isCommandPaletteOpen:false,isAboutModalOpen:false,isInspectorOpen:false,isSuggestModalOpen:false});
      useStore.getState().setIsReviewMode(false);
      if(currentPath.startsWith('/mermaid-')||!getRouteSpec(currentPath)){window.history.pushState({},'', '/');setCurrentPath('/');}
    };
    window.addEventListener('mdtodocs:document-opened',open);
    return()=>window.removeEventListener('mdtodocs:document-opened',open);
  },[currentPath]);

  useEffect(() => {
    const handlePopState = () => {
      const path = (window.location.pathname.toLowerCase().replace(/\/$/, '') || '/') as LandingRoutePath;
      setCurrentPath(path);
      const spec = getRouteSpec(path);
      if (spec && path !== '/') {
        setDestination(spec.destination);
        useStore.getState().setHtmlOutput(spec.path === '/markdown-to-html');
        if (!markdown.trim()) {
          document.title = spec.title;
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [markdown, setDestination]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(!isCommandPaletteOpen);
      } else if ((e.metaKey || e.ctrlKey) && e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createDocument('', 'Untitled Document');
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        if (target?.tagName !== 'INPUT') {
          e.preventDefault();
          toggleSidebar();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setIsCommandPaletteOpen, createDocument, toggleSidebar]);

  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const editing = e.target instanceof Element && e.target.closest('input, textarea, [contenteditable]');
      if (!isMobile && !e.defaultPrevented && !editing && appState === 'EMPTY') {
        const text = e.clipboardData?.getData('text');
        if (text) {
          setMarkdown(text);
        }
      }
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [appState, setMarkdown, isMobile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pathname = window.location.pathname.toLowerCase().replace(/\/$/, '') || '/';
    const spec = getRouteSpec(pathname);
    if (spec && pathname !== '/' && !useStore.getState().markdown.trim()) {
      setDestination(spec.destination);
      useStore.getState().setHtmlOutput(spec.path === '/markdown-to-html');
      if (!useStore.getState().markdown.trim()) {
        document.title = spec.title;
      }
    }
  }, [setDestination]);

  const routeSpec = getRouteSpec(currentPath);
  useEffect(() => {
    if (!routeSpec) return;
    document.title = routeSpec.title;
    const set = (selector: string, attribute: string, value: string) => {
      document.querySelector(selector)?.setAttribute(attribute, value);
    };
    set('meta[name="description"]', 'content', routeSpec.description);
    set('link[rel="canonical"]', 'href', routeSpec.canonical);
    for (const prefix of ['og', 'twitter']) {
      for (const [key, value] of Object.entries({ title: routeSpec.title, description: routeSpec.description, url: routeSpec.canonical })) {
        set(`meta[${prefix === 'og' ? 'property' : 'name'}="${prefix}:${key}"]`, 'content', value);
      }
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema) schema.textContent = JSON.stringify(structuredData(routeSpec));
  }, [routeSpec]);

  useEffect(() => {
    analytics.track('page_view', {
      path: currentPath,
      referrer: typeof document !== 'undefined' ? document.referrer : '',
    });
  }, [currentPath]);

  const handleInput = (newMarkdown: string) => {
    analytics.track('editor_action', {
      action: newMarkdown.trim() ? 'type' : 'clear',
      docLengthBucket: getDocLengthBucket(newMarkdown.length),
    });
    setMarkdown(newMarkdown);
  };

  return (
    <LandingContext.Provider value={routeSpec || getRouteSpec('/')!}><div className={`${isMobile ? 'mobile-app' : 'min-h-screen'} flex flex-col bg-surface text-on-surface`}>
      {(!isMobile || currentPath.startsWith('/mermaid-')) && <Header
        appState={appState}
        markdown={markdown}
        destination={destination}
        onDestinationChange={setDestination}
        activeTheme={activeTheme}
        documentSignature={documentSignature}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />}
      <main className={`flex-1 flex flex-col relative ${isMobile && !currentPath.startsWith('/mermaid-') ? 'mobile-main' : 'mt-12'}`}>
        {appState === 'WORKSPACE' && <StorageStatus />}
        {(!routeSpec) ? <section className="p-10"><h1>Page Not Found (404)</h1><a href="/">Return to MDToDocs</a></section> : null}
        {routeSpec && currentPath !== '/' && appState !== 'EMPTY' && !isMobile && !currentPath.startsWith('/mermaid-') && <HomeIntroduction />}
        {!routeSpec ? null : currentPath === '/mermaid-to-svg' || currentPath === '/mermaid-to-png' ? (
          <FeatureBoundary fallback={<><HomeIntroduction /><LoadingSkeleton label="Loading diagram tool" /><LandingPageContent spec={routeSpec} onNavigateRoute={handleNavigateRoute} /></>}><MermaidUtilityView
            currentPath={currentPath}
            onNavigateRoute={handleNavigateRoute}
            onOpenInStudio={(importedMarkdown) => {
              setMarkdown(importedMarkdown);
              handleNavigateRoute('/');
            }}
          /></FeatureBoundary>
        ) : isMobile ? <><MobileWorkspace markdown={markdown} onInput={handleInput} destination={destination} onDestinationChange={setDestination} activeTheme={activeTheme} documentSignature={documentSignature} isCompiling={compilationLoaded && (isCompiling || diagnosticsKey !== JSON.stringify([activeDocumentId, markdown, destination, activeTheme]))} diagnostics={diagnostics} compilationError={diagnosticsFailed} />{compilationLoaded && <FeatureBoundary fallback={null}><MobileCompilation activeTheme={activeTheme} /></FeatureBoundary>}</> : !isMobile && appState === 'EMPTY' ? (
          <EmptyState onInput={handleInput} />
        ) : (
          <FeatureBoundary fallback={<><LoadingSkeleton label="Loading workspace" compact /><EmptyState onInput={handleInput} pendingValue={markdown} showIntroduction={currentPath === "/"} /></>}><Workspace
            onNavigateRoute={handleNavigateRoute}
            isMobile={isMobile}
            markdown={markdown}
            onInput={handleInput}
            destination={destination}
            onDestinationChange={setDestination}
            activeTheme={activeTheme}
            documentSignature={documentSignature}
          /></FeatureBoundary>
        )}
        {routeSpec && !currentPath.startsWith('/mermaid-') && <LandingPageContent spec={routeSpec} onNavigateRoute={handleNavigateRoute} />}
      </main>
      <SiteFooter onNavigateRoute={handleNavigateRoute} />
<GlobalFileDrop /><SupportDialog />

      {isCommandPaletteOpen && <FeatureBoundary><CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenInspector={() => setIsInspectorOpen(true)}
        onOpenFidelityPanel={() => setIsFidelityPanelOpen(true)}
        onOpenSuggestModal={() => setIsSuggestModalOpen(true)}
        activeTheme={activeTheme}
      /></FeatureBoundary>}

      {isTemplateGalleryOpen && <FeatureBoundary><TemplateGalleryModal
        isOpen={isTemplateGalleryOpen}
        onClose={() => setIsTemplateGalleryOpen(false)}
        onSelectTemplate={setMarkdown}
        currentMarkdownLength={markdown.length}
      /></FeatureBoundary>}

      {isReconciliationModalOpen && <FeatureBoundary><ReconciliationModal
        isOpen={isReconciliationModalOpen}
        onClose={() => setIsReconciliationModalOpen(false)}
      /></FeatureBoundary>}

      {isHistoryModalOpen && <FeatureBoundary><DocumentHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
      /></FeatureBoundary>}

      {isAboutModalOpen && <FeatureBoundary><AboutModal /></FeatureBoundary>}

      {!isMobile && <BookmarkPrompt />}
    </div></LandingContext.Provider>
  );
}



const CompareApp = lazy(() => import("./compare/CompareApp"));
function App() {
  const [path, setPath] = useState(
    () => window.location.pathname.replace(/\/$/, "") || "/",
  );
  useEffect(() => {
    const pop = () =>
      setPath(window.location.pathname.replace(/\/$/, "") || "/");
    const click = (event: MouseEvent) => {
      if(event.defaultPrevented||event.shiftKey||event.altKey)return;
      const anchor = (event.target as Element).closest?.("a");
      if (
        anchor &&
        ["/text-compare/", "/json-compare/"].includes(
          anchor.getAttribute("href") || "",
        ) &&
        !event.ctrlKey &&
        !event.metaKey &&
        event.button === 0
      ) {
        event.preventDefault();
        history.pushState({}, "", anchor.href);
        pop();
      }
    };
    window.addEventListener("popstate", pop);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("popstate", pop);
      document.removeEventListener("click", click);
    };
  }, []);
  useEffect(() => {
    const open = () => {
      if (compareRoute(window.location.pathname.replace(/\/$/, ""))) {
        history.pushState({}, "", "/");
        setPath("/");
      }
    };
    window.addEventListener("mdtodocs:document-opened", open);
    return () => window.removeEventListener("mdtodocs:document-opened", open);
  }, []);
  const trustSpec = trustRoute(path);
  const spec = compareRoute(path);
  const sharedMatch = path.match(/^\/s\/([^/]+)$/);
  const isSharedRoute = sharedMatch !== null;
  const shareToken = sharedMatch ? (() => {
    try { return decodeURIComponent(sharedMatch[1]); } catch { return ''; }
  })() : '';
  useLayoutEffect(() => {
    if (spec || trustSpec || sharedMatch) {
      const startup = (window as any).__mdStartup;
      startup?.dispose();
      if (startup) {
        startup.edited = false;
        startup.value = undefined;
        startup.focused = false;
      }
    }
  }, [spec, trustSpec, isSharedRoute]);
  useEffect(() => {
    const active = spec ?? trustSpec;
    if (!active) return;
    document.title = active.title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", active.description);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute("href", active.canonical);
    for (const key of ["title", "description", "url"] as const) {
      document
        .querySelector(`meta[property="og:${key}"]`)
        ?.setAttribute("content", key === "url" ? active.canonical : active[key]);
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema) schema.textContent = JSON.stringify(structuredData(active));
  }, [spec, trustSpec]);
  if (isSharedRoute) {
    return (
      <SharedDocumentPage
        token={shareToken}
        repository={getPublicShareRepository()}
        onRemix={(markdown, title) => {
          useStore.getState().createDocument(markdown, title);
          history.pushState({}, '', '/');
          setPath('/');
          window.dispatchEvent(new Event('mdtodocs:document-opened'));
        }}
      />
    );
  }
  if (trustSpec) {
    return (
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
        <header className="h-12 border-b border-outline-variant/30 bg-surface-container-low flex items-center px-4 sm:px-6">
          <a href="/" className="text-sm font-medium text-on-surface hover:underline">
            ← Back to MDToDocs
          </a>
        </header>
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <HomeIntroduction content={trustSpec} />
          <div className="space-y-8 text-secondary text-sm leading-relaxed">
            {(trustSpec as TrustRouteSpec).sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-serif text-lg font-medium text-on-surface mb-2">
                  {section.heading}
                </h2>
                <div className="space-y-3">
                  {section.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }
  return spec ? (
    <FeatureBoundary>
      <CompareApp
        key={path}
        path={path}
        navigate={(next) => {
          history.pushState({}, "", next === "/" ? "/" : next + "/");
          setPath(next);
        }}
      />
    </FeatureBoundary>
  ) : (
    <DocumentApp key={path} />
  );
}
export default App;

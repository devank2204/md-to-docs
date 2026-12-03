import { SiteFooter } from './components/SiteFooter';
import { renderToStaticMarkup } from 'react-dom/server';
import { LandingContext } from './routes/LandingContext';
import { HomeIntroduction } from './components/HomeIntroduction';
import { LandingPageContent } from './components/LandingPageContent';
import { EmptyState } from './components/EmptyState';
import { Header } from './components/Header';
import { MobileWorkspace } from './components/MobileWorkspace';
import { THEMES } from '@mdtodocs/compiler-core/src/theme';
import type { RouteLandingSpec } from './routes/landingData';
import type { TrustRouteSpec } from './routes/trustRoutes';

export function renderTrustPage(spec: TrustRouteSpec) {
  return renderToStaticMarkup(
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <header className="h-12 border-b border-outline-variant/30 bg-surface-container-low flex items-center px-4 sm:px-6">
        <a href="/" className="text-sm font-medium text-on-surface hover:underline">
          ← Back to MDToDocs
        </a>
      </header>
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <HomeIntroduction content={spec} />
        <div className="space-y-8 text-secondary text-sm leading-relaxed">
          {spec.sections.map((section) => (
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
 export function renderCompare(spec: { path: string; h1: string; lead: string }) {
  return renderToStaticMarkup(
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <a href="/">MDToDocs</a>
        <HomeIntroduction content={spec} />
        <p className="text-secondary text-sm leading-relaxed mb-6">
          Compare AI-generated drafts, Markdown revisions and JSON in technical specifications. Processing stays local in your browser; inputs are never saved.
        </p>
        <div className="flex gap-4 text-sm">
          <a href="/text-compare/">Text Compare</a>
          <a href="/json-compare/">JSON Compare</a>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function renderLanding(spec: RouteLandingSpec, mobile = false) {
 const diagram = spec.path.startsWith('/mermaid-');
 const signature = { enabled: false, placement: 'every-page' as const };
 return renderToStaticMarkup(<LandingContext.Provider value={spec}>
 <div className={`${mobile && !diagram ? 'mobile-app' : 'min-h-screen'} flex flex-col bg-surface text-on-surface`}>
 {(!mobile || diagram) && <Header appState="EMPTY" markdown="" destination={spec.destination} onDestinationChange={() => {}} activeTheme={THEMES.default} documentSignature={signature} />}
 <main className={`flex-1 flex flex-col relative ${mobile && !diagram ? 'mobile-main' : 'mt-12'}`}>
 {diagram ? <HomeIntroduction /> : mobile ? <MobileWorkspace markdown="" onInput={() => {}} destination={spec.destination} onDestinationChange={() => {}} activeTheme={THEMES.default} documentSignature={signature} isCompiling={false} diagnostics={[]} compilationError={false} /> : <EmptyState onInput={() => {}} />}
 <LandingPageContent spec={spec} /></main><SiteFooter /></div></LandingContext.Provider>);
}

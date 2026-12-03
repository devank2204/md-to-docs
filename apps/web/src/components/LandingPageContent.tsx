import { DESTINATIONS } from '@mdtodocs/capability-graph';
import type { RouteLandingSpec, LandingRoutePath } from '../routes/landingData';

const RELATED_ROUTES: Record<string, { href: string; label: string }[]> = {
  '/': [
    { href: '/markdown-to-word/', label: 'Markdown to Word (.docx)' },
    { href: '/markdown-to-google-docs/', label: 'Markdown to Google Docs' },
    { href: '/markdown-to-pdf/', label: 'Markdown to PDF' },
    { href: '/chatgpt-to-word/', label: 'ChatGPT to Word' },
    { href: '/claude-to-google-docs/', label: 'Claude to Google Docs' },
  ],
  '/markdown-to-word': [
    { href: '/chatgpt-to-word/', label: 'ChatGPT to Word' },
    { href: '/markdown-tables-to-word/', label: 'Markdown Tables to Word' },
    { href: '/markdown-to-google-docs/', label: 'Markdown to Google Docs' },
    { href: '/text-compare/', label: 'Text Compare' },
  ],
  '/markdown-to-pdf': [
    { href: '/markdown-to-word/', label: 'Markdown to Word (.docx)' },
    { href: '/markdown-to-html/', label: 'Markdown to HTML' },
    { href: '/mermaid-to-png/', label: 'Mermaid to PNG' },
  ],
  '/markdown-to-google-docs': [
    { href: '/claude-to-google-docs/', label: 'Claude to Google Docs' },
    { href: '/markdown-to-word/', label: 'Markdown to Word (.docx)' },
    { href: '/markdown-to-rich-text/', label: 'Markdown to Rich Text' },
  ],
  '/markdown-to-html': [
    { href: '/markdown-to-rich-text/', label: 'Markdown to Rich Text' },
    { href: '/markdown-to-pdf/', label: 'Markdown to PDF' },
    { href: '/json-compare/', label: 'JSON Compare' },
  ],
  '/markdown-to-rich-text': [
    { href: '/markdown-to-google-docs/', label: 'Markdown to Google Docs' },
    { href: '/markdown-to-html/', label: 'Markdown to HTML' },
    { href: '/markdown-to-word/', label: 'Markdown to Word (.docx)' },
  ],
  '/mermaid-to-svg': [
    { href: '/mermaid-to-png/', label: 'Mermaid to PNG' },
    { href: '/markdown-to-word/', label: 'Markdown to Word (.docx)' },
    { href: '/markdown-to-pdf/', label: 'Markdown to PDF' },
  ],
  '/mermaid-to-png': [
    { href: '/mermaid-to-svg/', label: 'Mermaid to SVG' },
    { href: '/markdown-to-google-docs/', label: 'Markdown to Google Docs' },
    { href: '/markdown-to-pdf/', label: 'Markdown to PDF' },
  ],
};

export function LandingPageContent({ spec, onNavigateRoute }: {
  spec: RouteLandingSpec;
  onLoadSample?: (markdown: string) => void;
  onNavigateRoute?: (path: LandingRoutePath) => void;
}) {
  const diagram = spec.path.startsWith('/mermaid-');
  const action = spec.path === '/markdown-to-word' ? 'Choose Export, then Word document (.docx).'
    : spec.path === '/markdown-to-pdf' ? 'Choose Export, then Print / Save as PDF. Open Print and choose a browser save or print option.'
    : spec.path === '/markdown-to-html' ? 'Choose Export, then HTML.'
    : diagram ? `Download the ${spec.path.endsWith('svg') ? 'SVG' : 'PNG'} from the diagram toolbar.`
    : spec.path === '/' ? 'Choose an output from Export, then copy or download the document.'
    : 'Choose Export, then Copy for Google Docs, and paste into your destination editor.';
  const related = RELATED_ROUTES[spec.path] ?? RELATED_ROUTES['/'];

  return (
    <section className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 text-secondary text-sm leading-relaxed select-text" aria-label={`${spec.h1} guidance`}>
      <h2 className="font-serif text-lg font-medium text-on-surface mb-3">How to convert</h2>
      <ol className="list-decimal pl-5 mb-6 space-y-1">
        <li>{diagram ? 'Paste Mermaid source into the diagram editor.' : 'Paste Markdown or import a Markdown file.'}</li>
        <li>{diagram ? 'Inspect the rendered diagram and resolve any syntax errors.' : 'Inspect the preview and review formatting warnings.'}</li>
        <li>{action}</li>
      </ol>

      {spec.featureBullets.length > 0 && (
        <div className="mb-8">
          <h2 className="font-serif text-lg font-medium text-on-surface mb-3">What is supported</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            {spec.featureBullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        </div>
      )}

      {spec.formatMatrix.length > 0 && (
        <div className="mb-8 overflow-x-auto">
          <h2 className="font-serif text-lg font-medium text-on-surface mb-3">Format compatibility</h2>
          <table className="w-full border-collapse text-left border border-outline-variant/30">
            <thead>
              <tr className="border-b border-outline-variant/30 text-on-surface">
                <th className="py-2 px-3 font-medium">Element</th>
                <th className="py-2 px-3 font-medium">Target behavior</th>
                <th className="py-2 px-3 font-medium">Handling</th>
              </tr>
            </thead>
            <tbody>
              {spec.formatMatrix.map((row) => (
                <tr key={row.feature} className="border-b border-outline-variant/20">
                  <td className="py-2 px-3 text-on-surface font-medium">{row.feature}</td>
                  <td className="py-2 px-3">{row.targetBehavior}</td>
                  <td className="py-2 px-3 capitalize">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-outline-variant/30 pt-6 mb-6">
        <h2 className="font-serif text-lg font-medium text-on-surface mb-3">Formatting and limitations</h2>
        <p className="mb-3">
          {diagram
            ? 'SVG keeps vector shapes; PNG is a raster image. Larger scales use more browser memory and do not guarantee a particular print quality. Fonts and image support can vary in the receiving application.'
            : `Headings, lists, tables and code are rendered by the application. The ${DESTINATIONS[spec.destination].name} planner supports up to ${DESTINATIONS[spec.destination].maxTableColumns} table columns before a layout fallback may apply. Column widths and pagination can change in the receiving application.`}
        </p>
        {!diagram && (
          <p className="mb-3">
            Math and diagrams have destination-specific representations. Clipboard paste may change equations, images, footnotes and spacing. Inspect the result in your destination and use a Word-file handoff if formatted paste needs adjustment. Automated rendering checks do not establish compatibility with every receiving application.
          </p>
        )}
        {spec.destination === 'google-docs' && (
          <p className="mb-3">
            Google Docs also offers native Markdown workflows. This tool adds a document preview and technical formatting preparation. Formatted copy does not create a cloud Google Doc; paste into an open document or import the downloaded DOCX.
          </p>
        )}
        {spec.limitations.length > 0 && (
          <ul className="list-disc pl-5 space-y-1.5 mt-3">
            {spec.limitations.map((item) => (
              <li key={item.boundary}>
                <strong className="text-on-surface font-medium">{item.boundary}:</strong> {item.details}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div id="document-privacy" className="border-t border-outline-variant/30 pt-6 mb-6">
        <h2 className="font-serif text-lg font-medium text-on-surface mb-2">Is my document private?</h2>
        <p>
          Conversion runs in your browser without mandatory login. Saved documents stay in this browser. Remote images, fonts and application resources can make network requests; avoid remote assets when your workflow requires no external requests.
        </p>
      </div>

      {spec.faqs.length > 0 && (
        <div className="border-t border-outline-variant/30 pt-6 mb-6 space-y-4">
          <h2 className="font-serif text-lg font-medium text-on-surface">Frequently asked questions</h2>
          {spec.faqs.map((faq) => (
            <div key={faq.q}>
              <h3 className="font-serif text-base font-medium text-on-surface mb-1">{faq.q}</h3>
              <p>{faq.a}</p>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-outline-variant/30 pt-6">
        <h2 className="font-serif text-lg font-medium text-on-surface mb-2">Related tools</h2>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {related.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-on-surface underline underline-offset-4 decoration-outline-variant hover:decoration-on-surface transition-colors"
              onClick={(e) => {
                const target = item.href.replace(/\/$/, '') || '/';
                if (
                  onNavigateRoute &&
                  target !== '/text-compare' &&
                  target !== '/json-compare' &&
                  e.button === 0 &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.shiftKey &&
                  !e.altKey
                ) {
                  e.preventDefault();
                  onNavigateRoute(target as LandingRoutePath);
                }
              }}
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

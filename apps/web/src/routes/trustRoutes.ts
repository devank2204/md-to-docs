export interface TrustRouteSpec {
  path: '/privacy' | '/about';
  title: string;
  description: string;
  canonical: string;
  h1: string;
  lead: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export const TRUST_ROUTES: Record<TrustRouteSpec['path'], TrustRouteSpec> = {
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy — Local Browser Processing | MDToDocs',
    description:
      'MDToDocs runs Markdown and diagram conversion locally in your browser without mandatory sign-in or server-side document storage.',
    canonical: 'https://mdtodocs.com/privacy/',
    h1: 'Privacy & Local Processing',
    lead: 'Conversion runs in your browser without mandatory sign-in. Saved documents stay on this device.',
    sections: [
      {
        heading: 'How your documents are handled',
        paragraphs: [
          'MDToDocs compiles Markdown, math, and Mermaid diagrams directly in your browser. Pasting text or importing a local .md file does not upload your document to an MDToDocs backend.',
          'Saved documents, version history, and preferences (such as app appearance) are stored locally in browser storage on this device and can be cleared at any time.',
        ],
      },
      {
        heading: 'Network requests and external assets',
        paragraphs: [
          'Loading the application fetches static assets and web fonts. If your Markdown references remote image URLs, your browser will request those images when rendering the preview.',
          'Avoid referencing remote image URLs when your workflow requires zero external network requests.',
        ],
      },
      {
        heading: 'Export destinations',
        paragraphs: [
          'Word (.docx) and HTML exports are generated locally and downloaded by your browser. PDF export opens your browser Print / Save as PDF dialog.',
          'Google Docs export uses formatted clipboard paste or a downloaded .docx file; MDToDocs does not request Google Drive OAuth permissions or create cloud files on your behalf.',
        ],
      },
    ],
  },
  '/about': {
    path: '/about',
    title: 'About MDToDocs — Markdown to Word, Google Docs & PDF',
    description:
      'Learn how MDToDocs converts technical Markdown, tables, LaTeX math, and Mermaid diagrams into clean Word, Google Docs, PDF, and HTML.',
    canonical: 'https://mdtodocs.com/about/',
    h1: 'About MDToDocs.com',
    lead: 'Turn technical Markdown from AI tools, developer notes, and specs into documents ready for Word, Google Docs, and PDF.',
    sections: [
      {
        heading: 'Why MDToDocs exists',
        paragraphs: [
          'People bringing Markdown from AI assistants, engineering notes, and technical proposals often lose tables, equations, and diagrams when copying into Word or Google Docs.',
          'MDToDocs provides a focused workspace: paste or drop Markdown, inspect the rendered document and formatting diagnostics, and export to the destination you need.',
        ],
      },
      {
        heading: 'Supported workflows',
        paragraphs: [
          'Document exports include Microsoft Word (.docx) with native headings, repeating table headers, and OMML equations; Google Docs formatted clipboard; browser Print / Save as PDF; standalone HTML; and rich text.',
          'Dedicated utilities also support Mermaid-to-SVG, Mermaid-to-PNG, side-by-side Text Compare, and structural JSON Compare.',
        ],
      },
      {
        heading: 'No account required',
        paragraphs: [
          'MDToDocs works without sign-up. Keep an exported .docx or .md copy for long-term backup if you clear browser data.',
        ],
      },
    ],
  },
};

export function trustRoute(pathname: string): TrustRouteSpec | null {
  const normalized = pathname.toLowerCase().replace(/\/$/, '') || '/';
  return TRUST_ROUTES[normalized as TrustRouteSpec['path']] ?? null;
}

import type { RouteLandingSpec } from './landingData';

export type UseCaseRoutePath =
  | '/chatgpt-to-word'
  | '/claude-to-google-docs'
  | '/markdown-tables-to-word';

export const USE_CASE_ROUTES: Record<UseCaseRoutePath, RouteLandingSpec> = {
  '/chatgpt-to-word': {
    path: '/chatgpt-to-word' as RouteLandingSpec['path'],
    destination: 'word',
    title: 'Convert ChatGPT Markdown to Word (.docx) | MDToDocs',
    description:
      'Paste ChatGPT Markdown responses with tables, code blocks, and LaTeX math, inspect the preview, and export a clean Microsoft Word (.docx) file.',
    canonical: 'https://mdtodocs.com/chatgpt-to-word/',
    h1: 'Convert ChatGPT Markdown to Word (.docx)',
    lead: 'Paste ChatGPT output with tables, code, and equations, preview the layout, and download a clean .docx file.',
    badge: 'ChatGPT to Word Workflow',
    sampleFileName: 'chatgpt-report.docx',
    sampleMarkdown:
      '# Quarterly Architecture Summary\n\nPaste a ChatGPT response with headings, tables, and equations directly here.\n\n| Component | Role | Status |\n| :--- | :--- | :--- |\n| **Compiler** | Markdown AST to OOXML | Ready |\n| **Math** | LaTeX to Word OMML | Ready |\n\n$$E = mc^2$$\n',
    featureBullets: [
      'Cleans up raw ChatGPT Markdown hashes, fences, and tables into native Word styles',
      'Converts LaTeX math ($...$ and $$...$$) into editable Word OMML equations',
      'Renders Mermaid diagrams from AI responses into embedded figures',
      'Runs locally in your browser without uploading AI drafts',
    ],
    limitations: [
      {
        boundary: 'Custom Word templates',
        details: 'Exports use MDToDocs document styling; apply your corporate Word template styles after opening if needed.',
        status: 'handled-gracefully',
      },
    ],
    formatMatrix: [
      { feature: 'ChatGPT Tables', targetBehavior: 'Native Word tables with repeating headers', status: 'native', evidence: 'DOCX table planner' },
      { feature: 'LaTeX Equations', targetBehavior: 'Editable Word OMML math objects', status: 'native', evidence: 'MathML-to-OMML converter' },
      { feature: 'Code Blocks', targetBehavior: 'Monospace styled blocks with preserved indentation', status: 'styled', evidence: 'DOCX code renderer' },
    ],
    faqs: [
      {
        q: 'Why does pasting directly from ChatGPT into Word break tables or math?',
        a: 'Direct browser copy often carries inconsistent HTML and raw LaTeX delimiters. MDToDocs compiles the Markdown AST into native .docx tables and OMML equations.',
      },
      {
        q: 'Is my ChatGPT conversation uploaded anywhere?',
        a: 'No. Conversion runs client-side in your browser without sign-in.',
      },
    ],
  },
  '/claude-to-google-docs': {
    path: '/claude-to-google-docs' as RouteLandingSpec['path'],
    destination: 'google-docs',
    title: 'Paste Claude Markdown into Google Docs | MDToDocs',
    description:
      'Turn Claude Artifacts and Markdown responses into formatted Google Docs content via clean clipboard copy or Word (.docx) handoff.',
    canonical: 'https://mdtodocs.com/claude-to-google-docs/',
    h1: 'Paste Claude Markdown into Google Docs',
    lead: 'Preview Claude Markdown and Artifacts, then copy formatted content into Google Docs or export a .docx file.',
    badge: 'Claude to Google Docs',
    sampleFileName: 'claude-artifact.gdoc',
    sampleMarkdown:
      '# Product Specification\n\nPaste a Claude response or Artifact here to prepare it for Google Docs.\n\n## Key Milestones\n\n| Phase | Deliverable | Owner |\n| :--- | :--- | :--- |\n| **Phase 1** | Spec & Review | Product |\n| **Phase 2** | Implementation | Engineering |\n',
    featureBullets: [
      'Formats Claude Markdown headings, lists, callouts, and tables for Google Docs',
      'Supports both one-click formatted clipboard copy and .docx import handoff',
      'Renders Mermaid diagrams from Claude Artifacts for preview and export',
      'Requires no Google Drive OAuth or account connection',
    ],
    limitations: [
      {
        boundary: 'Google Docs cloud creation',
        details: 'Formatted copy pastes into an open Google Doc; use the .docx export if you prefer importing via Google Drive.',
        status: 'handled-gracefully',
      },
    ],
    formatMatrix: [
      { feature: 'Headings & Nested Lists', targetBehavior: 'Native Google Docs heading and list hierarchy', status: 'native', evidence: 'Google Docs clipboard planner' },
      { feature: 'Markdown Tables', targetBehavior: 'Structured HTML tables ready for Docs paste', status: 'styled', evidence: 'Clipboard HTML sanitizer' },
    ],
    faqs: [
      {
        q: 'How do I move a Claude Artifact with Mermaid diagrams into Google Docs?',
        a: 'Paste the Markdown here to render the Mermaid diagram, then export as .docx and open it in Google Docs for the cleanest image handoff.',
      },
    ],
  },
  '/markdown-tables-to-word': {
    path: '/markdown-tables-to-word' as RouteLandingSpec['path'],
    destination: 'word',
    title: 'Convert Markdown Tables & Math to Word | MDToDocs',
    description:
      'Convert GitHub Flavored Markdown tables and LaTeX equations into properly formatted Microsoft Word (.docx) tables with repeating headers.',
    canonical: 'https://mdtodocs.com/markdown-tables-to-word/',
    h1: 'Convert Markdown Tables & Math to Word',
    lead: 'Turn pipe-delimited Markdown tables and LaTeX formulas into clean Word tables and native OMML equations.',
    badge: 'Tables & Math to DOCX',
    sampleFileName: 'technical-tables.docx',
    sampleMarkdown:
      '# Benchmark Results\n\n| Engine | Parse Time | Memory | Notes |\n| :--- | :---: | :---: | :--- |\n| **AST Core** | 12 ms | 4.2 MB | Repeating header row |\n| **MathML** | 8 ms | 1.8 MB | Native OMML output |\n\n$$\\sum_{i=1}^n x_i = n\\bar{x}$$\n',
    featureBullets: [
      'Preserves column alignments (left, center, right) from GFM pipe tables',
      'Automatically repeats table header rows on multi-page Word documents',
      'Prevents table rows from splitting mid-line across page breaks',
      'Warns when a table exceeds Word column limits before export',
    ],
    limitations: [
      {
        boundary: '63-column Word limit',
        details: 'Microsoft Word caps tables at 63 columns; wider tables trigger a layout fallback diagnostic.',
        status: 'handled-gracefully',
      },
    ],
    formatMatrix: [
      { feature: 'GFM Pipe Tables', targetBehavior: 'Native Word tables with column alignment and repeating headers', status: 'native', evidence: 'DOCX table planner' },
      { feature: 'Inline & Block Math', targetBehavior: 'Native Word OMML equations', status: 'native', evidence: 'MathML-to-OMML converter' },
    ],
    faqs: [
      {
        q: 'Do wide Markdown tables break in Word?',
        a: 'MDToDocs flags wide tables in diagnostics and uses clean cell padding so you can inspect and adjust before sharing.',
      },
    ],
  },
};

export function getUseCaseSpec(pathname: string): RouteLandingSpec | null {
  const normalized = pathname.toLowerCase().replace(/\/$/, '') || '/';
  return USE_CASE_ROUTES[normalized as UseCaseRoutePath] ?? null;
}

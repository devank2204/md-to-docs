import type { DestinationType } from '@mdtodocs/capability-graph';
import { getUseCaseSpec } from './useCaseRoutes';

export type LandingRoutePath =
  | '/'
  | '/markdown-to-word'
  | '/markdown-to-pdf'
  | '/markdown-to-google-docs'
  | '/markdown-to-html'
  | '/markdown-to-rich-text'
  | '/mermaid-to-svg'
  | '/mermaid-to-png';

export interface LimitationItem {
  boundary: string;
  details: string;
  status: 'supported' | 'handled-gracefully' | 'blocked';
}

export interface FormatMatrixItem {
  feature: string;
  targetBehavior: string;
  status: 'native' | 'styled' | 'fallback' | 'blocked';
  evidence: string;
}

export interface RouteLandingSpec {
  path: LandingRoutePath;
  destination: DestinationType;
  title: string;
  description: string;
  canonical: string;
  h1: string;
  lead: string;
  badge: string;
  sampleFileName: string;
  sampleMarkdown: string;
  featureBullets: string[];
  limitations: LimitationItem[];
  formatMatrix: FormatMatrixItem[];
  faqs: { q: string; a: string }[];
}

export const BASE_URL = 'https://mdtodocs.com';

export const LANDING_ROUTES: Record<LandingRoutePath, RouteLandingSpec> = {
  "/": {
    "path": "/",
    "destination": "google-docs",
    "title": "Markdown to Word, PDF & Google Docs Converter | MDToDocs",
    "description": "Paste Markdown, preview technical content, and choose Word, Google Docs, PDF, HTML or formatted rich text. No account required.",
    "canonical": "https://mdtodocs.com/",
    "h1": "Markdown to Docs",
    "lead": "Paste Markdown, preview technical content, and choose Word, Google Docs, PDF, HTML or formatted rich text. No account required.",
    "badge": "Multi-Destination Exporter",
    "sampleFileName": "product-launch-plan.md",
    "sampleMarkdown": "# Product Launch Plan\n\nA high-performance technical document compiler converting Markdown into Word, Google Docs, and PDF.\n\n## Engineering Milestones\n\n| Milestone | Deliverable | Owner | Status |\n| :--- | :--- | :---: | :--- |\n| **Alpha** | AST Parser & Capability Graph | Infra | Done |\n| **Beta** | MathML Equations & Ondine WASM | Systems | Done |\n| **v1.0** | Technical SEO & Conversion Engine | Core | In Progress |\n\n## Throughput Formula\n\n$$\\mathcal{T}_{compiler} = \\frac{N_{nodes}}{\\Delta t_{parse} + \\Delta t_{render}}$$\n\n:::note\nZero silent drops guarantee: unhandled HTML tags degrade to styled code blocks and wide tables linearize cleanly.\n:::\n\n- [x] Client-side in-browser conversion\n- [x] Vector SVG Mermaid diagrams\n- [ ] Automated regression bench\n",
    "featureBullets": [
      "Convert GitHub Flavored Markdown, tables, task lists, and callouts directly in your browser",
      "Render LaTeX math equations and Mermaid flowcharts, sequence diagrams, and architecture graphs",
      "Export to Microsoft Word (.docx), Google Docs formatted clipboard, Print/PDF, standalone HTML, or rich text",
      "No account, sign-in, or server upload required — documents stay in your browser"
    ],
    "limitations": [
      { "boundary": "Google Docs cloud creation", "details": "Google Docs export uses formatted clipboard paste or a .docx download; it does not create a cloud Google Doc via OAuth.", "status": "handled-gracefully" },
      { "boundary": "PDF generation", "details": "PDF export prepares clean paged-media print styling and opens the browser Print / Save as PDF dialog.", "status": "supported" },
      { "boundary": "Local browser storage", "details": "Saved documents are stored locally in this browser and can be cleared if browser storage is reset.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Headings, lists & blockquotes", "targetBehavior": "Mapped to native Word styles, Google Docs headings, and semantic HTML", "status": "native", "evidence": "Compiler IR + destination planners" },
      { "feature": "GFM Tables", "targetBehavior": "Styled tables with column-limit fallback for wide tables", "status": "styled", "evidence": "Destination capability graph" },
      { "feature": "LaTeX Math (KaTeX / MathML)", "targetBehavior": "OMML/MathML for Word & Google Docs; SVG/CSS in HTML & PDF", "status": "native", "evidence": "Fidelity math suite" },
      { "feature": "Mermaid Diagrams", "targetBehavior": "Vector SVG in preview/HTML and rasterized PNG embed for DOCX/clipboard", "status": "styled", "evidence": "Mermaid renderer pipeline" }
    ],
    "faqs": [
      { "q": "Does MDToDocs upload my Markdown to a server?", "a": "No. Conversion runs client-side in your browser without mandatory sign-in. Only external resources you reference (such as remote images or web fonts) make network requests." },
      { "q": "Which Markdown features are supported?", "a": "CommonMark and GitHub Flavored Markdown (headings, tables, task lists, fenced code blocks), LaTeX math expressions, callouts, and Mermaid diagrams." },
      { "q": "How do I get Markdown into Google Docs?", "a": "Click Export and choose Copy for Google Docs to paste formatted content directly, or download a .docx file and open it in Google Drive." }
    ]
  },
  "/markdown-to-word": {
    "path": "/markdown-to-word",
    "destination": "word",
    "title": "Markdown to Word Converter (DOCX) Online | MDToDocs",
    "description": "Paste or import Markdown, inspect the preview, then export a Word document with the existing DOCX workflow.",
    "canonical": "https://mdtodocs.com/markdown-to-word/",
    "h1": "Convert Markdown to Microsoft Word (.docx)",
    "lead": "Paste or import Markdown, inspect the preview, then export a Word document with the existing DOCX workflow.",
    "badge": "Word .docx Specialist",
    "sampleFileName": "system-architecture.docx",
    "sampleMarkdown": "# Distributed System Architecture Spec\n\nA high-performance microservice topology specification with automated schema validation.\n\n## Service Registry & Communication\n\n| Service | Protocol | Port | Replicas | SLA |\n| :--- | :--- | :---: | :---: | :--- |\n| **api-gateway** | HTTP/2 + TLS 1.3 | 443 | 5 | 99.99% |\n| **auth-worker** | gRPC (Internal) | 50051 | 3 | 99.95% |\n| **event-bus** | Kafka v3.6 | 9092 | 6 | 99.99% |\n| **cache-layer** | Redis Cluster | 6379 | 4 | 99.90% |\n\n## Activation Energy & Latency Models\n\n$$\\mathcal{L}_{total} = \\sum_{i=1}^{N} \\left( \\tau_{proc}^{(i)} + \\frac{\\text{PayloadSize}}{\\text{Bandwidth}^{(i)}} \\right)$$\n\n:::note\nWord documents automatically repeat the table header row on multi-page overflows and prevent awkward row page splits with `cantSplit: true`.\n:::\n\n### Infrastructure Checklist\n- [x] Provision VPC peering connections\n- [x] Configure mutual TLS (mTLS) certificates\n- [ ] Run automated load stress benchmark\n",
    "featureBullets": [
      "Generates native .docx Word files directly in your browser using OOXML",
      "Repeats table header rows across page breaks and prevents awkward row splits",
      "Converts LaTeX equations to native Word OMML equations and Mermaid diagrams to high-DPI images",
      "Preserves headings, nested lists, blockquotes, and syntax-highlighted code blocks"
    ],
    "limitations": [
      { "boundary": "Table column cap", "details": "Microsoft Word supports up to 63 table columns; wider tables trigger a layout fallback warning.", "status": "handled-gracefully" },
      { "boundary": "Custom Word templates", "details": "Exports use MDToDocs document styling rather than arbitrary uploaded .dotx templates.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Headings (H1–H6)", "targetBehavior": "Mapped to native Word Heading 1–6 styles", "status": "native", "evidence": "DOCX renderer" },
      { "feature": "GFM Tables", "targetBehavior": "Repeating header rows with cantSplit row protection", "status": "native", "evidence": "DOCX table planner" },
      { "feature": "LaTeX Math", "targetBehavior": "Converted to editable Word OMML equations", "status": "native", "evidence": "MathML-to-OMML converter" },
      { "feature": "Mermaid Diagrams", "targetBehavior": "Rendered and embedded as crisp PNG figures", "status": "styled", "evidence": "Diagram rasterizer" }
    ],
    "faqs": [
      { "q": "Are exported .docx files editable in Microsoft Word and LibreOffice?", "a": "Yes. The output is a standard OOXML .docx archive with native Word headings, paragraphs, tables, and equations." },
      { "q": "Do I need Pandoc or Microsoft Word installed?", "a": "No. The .docx file is compiled entirely in your browser and downloads immediately." }
    ]
  },
  "/markdown-to-pdf": {
    "path": "/markdown-to-pdf",
    "destination": "pdf",
    "title": "Markdown to PDF Converter Online | MDToDocs",
    "description": "Preview your Markdown document and prepare it for the browser print dialog. Choose Save as PDF where your browser supports it.",
    "canonical": "https://mdtodocs.com/markdown-to-pdf/",
    "h1": "Convert Markdown to PDF",
    "lead": "Preview your Markdown document and prepare it for the browser print dialog. Choose Save as PDF where your browser supports it.",
    "badge": "Print & PDF Engine",
    "sampleFileName": "quarterly-report.pdf",
    "sampleMarkdown": "# Executive Research & Reliability Report\n\nA comprehensive quarterly audit of system stability, throughput, and product roadmap delivery.\n\n## Performance Benchmarks\n\n| Milestone | Latency (p95) | Throughput | Incident Count | Status |\n| :--- | :---: | :---: | :---: | :--- |\n| **Q1 Baseline** | 42ms | 12,000 req/s | 1 | Complete |\n| **Q2 Scaling** | 28ms | 24,000 req/s | 0 | Complete |\n| **Q3 Expansion** | 19ms | 45,000 req/s | 0 | Scheduled |\n\n## Data Transformation Pipeline\n\n```mermaid\ngraph LR\n    Raw[Raw Markdown] --> Core[mdtodocs AST]\n    Core --> Print[Paged Media Engine]\n    Print --> PDF[High-Fidelity PDF]\n```\n\n## Cost Optimization Model\n\n$$\\mathbb{E}[\\text{Cost}] = \\int_{0}^{T} \\lambda(t) \\cdot c(t) \\, dt + \\sigma_{\\text{surge}}$$\n\n:::tip\nPDF export uses clean print styling with `break-inside: avoid` to ensure tables and code snippets never split awkwardly across page breaks.\n:::\n",
    "featureBullets": [
      "Formats Markdown with clean paged-media CSS and print-safe margins",
      "Applies break-inside protections to keep code blocks, callouts, and diagrams intact",
      "Renders vector Mermaid diagrams and KaTeX math expressions sharply for print",
      "Uses your browser's native Save as PDF engine — no watermark and no server queue"
    ],
    "limitations": [
      { "boundary": "Browser print dialog", "details": "PDF output uses your browser's Print / Save as PDF flow; headers and footers depend on your browser print settings.", "status": "supported" },
      { "boundary": "Wide tables", "details": "Tables exceeding the printable page width trigger a layout warning so you can adjust before printing.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Page breaks & margins", "targetBehavior": "Print stylesheet hides app chrome and preserves clean document paper", "status": "styled", "evidence": "Print snapshot styles" },
      { "feature": "Mermaid Diagrams", "targetBehavior": "Crisp vector SVG output at print resolution", "status": "native", "evidence": "SVG diagram pipeline" },
      { "feature": "LaTeX Math", "targetBehavior": "Typeset with KaTeX for publication-grade print equations", "status": "native", "evidence": "KaTeX print styles" }
    ],
    "faqs": [
      { "q": "How do I save the PDF without browser URLs or dates in the margin?", "a": "In your browser's Print dialog, uncheck 'Headers and footers' and choose 'Save as PDF' as the destination." },
      { "q": "Does PDF export add watermarks or page limits?", "a": "No. There are no watermarks, page caps, or account gates." }
    ]
  },
  "/markdown-to-google-docs": {
    "path": "/markdown-to-google-docs",
    "destination": "google-docs",
    "title": "Markdown to Google Docs Converter | MDToDocs",
    "description": "Preview Markdown and copy formatted content to paste into Google Docs, or download a Word file for import. No Google account connection required.",
    "canonical": "https://mdtodocs.com/markdown-to-google-docs/",
    "h1": "Paste Markdown into Google Docs",
    "lead": "Preview Markdown and copy formatted content to paste into Google Docs, or download a Word file for import. No Google account connection required.",
    "badge": "Google Docs Clipboard Bridge",
    "sampleFileName": "product-requirement-doc.gdoc",
    "sampleMarkdown": "# Product Requirements Document: Realtime Sync\n\nA specification for multi-tab collaboration and client state synchronization.\n\n## Target User Stories\n\n- [x] Engineers can paste architecture docs directly into Google Docs\n- [x] Product managers can copy tables without cell boundary corruption\n- [ ] Design teams can inspect live Mermaid wireframes\n\n## Core Service Contracts\n\n| Method | Endpoint | Description | Auth Required |\n| :--- | :--- | :--- | :---: |\n| `POST` | `/v1/sync/handshake` | Initialize WebSocket connection | Yes |\n| `GET` | `/v1/sync/state` | Fetch differential snapshot | Yes |\n| `DELETE` | `/v1/sync/session` | Terminate active session | No |\n\n## Mathematical Equivalence Guarantee\n\n$$\\lim_{\\Delta t \\to 0} \\frac{S(t + \\Delta t) - S(t)}{\\Delta t} = \\nabla \\mathcal{H}(S)$$\n\n:::note\nGoogle Docs converts the embedded MathML XML directly into native Google Docs equation elements.\n:::\n",
    "featureBullets": [
      "Copies structured rich HTML to your clipboard tailored for Google Docs paste",
      "Preserves headings, bold/italic text, nested lists, code blocks, and clean tables",
      "Offers a fallback .docx export for complex documents with equations or diagrams",
      "Requires no Google account OAuth or Drive permissions"
    ],
    "limitations": [
      { "boundary": "No direct Drive API upload", "details": "Formatted copy does not create a cloud Doc automatically; paste into an open Google Doc or import the downloaded .docx.", "status": "handled-gracefully" },
      { "boundary": "Clipboard diagram fidelity", "details": "If a pasted diagram or equation looks off in Google Docs, use the Word (.docx) import handoff.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Headings & Lists", "targetBehavior": "Pasted as native Google Docs headings and bulleted/numbered lists", "status": "native", "evidence": "Google Docs clipboard planner" },
      { "feature": "Tables", "targetBehavior": "Clean HTML table structure without broken cell borders", "status": "styled", "evidence": "Clipboard HTML sanitizer" },
      { "feature": "Math & Mermaid", "targetBehavior": "MathML/image handoff; .docx fallback recommended for complex equations", "status": "fallback", "evidence": "Destination capability graph" }
    ],
    "faqs": [
      { "q": "Why doesn't MDToDocs ask for my Google Drive login?", "a": "Keeping conversion local via clipboard or .docx avoids OAuth scopes and keeps your drafts private." },
      { "q": "How is this different from Google Docs' built-in Paste from Markdown?", "a": "MDToDocs gives you a live preview, diagnostics for wide tables, Mermaid diagram rendering, and a .docx fallback in one place." }
    ]
  },
  "/markdown-to-html": {
    "path": "/markdown-to-html",
    "destination": "clipboard",
    "title": "Markdown to HTML Converter Online | MDToDocs",
    "description": "Paste Markdown, check the rendered document, and export standalone HTML for viewing in a browser.",
    "canonical": "https://mdtodocs.com/markdown-to-html/",
    "h1": "Convert Markdown to Standalone HTML",
    "lead": "Paste Markdown, check the rendered document, and export standalone HTML for viewing in a browser.",
    "badge": "Standalone HTML Generator",
    "sampleFileName": "developer-docs.html",
    "sampleMarkdown": "# API Specification: Identity & Token Exchange\n\nStandardized OAuth 2.0 and OpenID Connect authorization server endpoints.\n\n## Authentication Endpoints\n\n| Path | Method | Headers | Response Status |\n| :--- | :---: | :--- | :---: |\n| `/oauth/token` | `POST` | `Content-Type: application/x-www-form-urlencoded` | 200 OK |\n| `/oauth/revoke` | `POST` | `Authorization: Bearer <token>` | 204 No Content |\n| `/userinfo` | `GET` | `Accept: application/json` | 200 OK |\n\n## Exchange Protocol\n\n```mermaid\nsequenceDiagram\n    autonumber\n    Client->>AuthServer: POST /oauth/token (code_verifier)\n    AuthServer-->>Client: 200 OK (access_token, id_token)\n```\n\n## Token Payload Example\n\n```json\n{\n  \"sub\": \"usr_948291a8c0\",\n  \"aud\": \"https://api.mdtodocs.com\",\n  \"exp\": 1792880000,\n  \"scope\": \"read:documents write:documents\"\n}\n```\n",
    "featureBullets": [
      "Exports a self-contained standalone HTML file ready for browsers or static hosting",
      "Preserves semantic headings, tables, code blocks, and inline SVG Mermaid diagrams",
      "Includes clean document typography and responsive table styling"
    ],
    "limitations": [
      { "boundary": "External assets", "details": "Remote image URLs in your Markdown remain linked unless embedded; check offline viewing if needed.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Semantic HTML5", "targetBehavior": "Clean h1–h6, ul/ol, table, pre/code, and blockquote tags", "status": "native", "evidence": "HTML exporter" },
      { "feature": "Mermaid Diagrams", "targetBehavior": "Inline vector SVG diagrams", "status": "native", "evidence": "SVG diagram pipeline" }
    ],
    "faqs": [
      { "q": "Can I host the exported HTML file anywhere?", "a": "Yes. The exported .html file is standalone and opens in any modern browser." }
    ]
  },
  "/markdown-to-rich-text": {
    "path": "/markdown-to-rich-text",
    "destination": "clipboard",
    "title": "Markdown to Rich Text Converter | MDToDocs",
    "description": "Turn Markdown into formatted clipboard content. Preview headings, lists and tables before pasting into a rich text editor.",
    "canonical": "https://mdtodocs.com/markdown-to-rich-text/",
    "h1": "Convert Markdown to Rich Text",
    "lead": "Turn Markdown into formatted clipboard content. Preview headings, lists and tables before pasting into a rich text editor.",
    "badge": "Universal Rich Text Bridge",
    "sampleFileName": "weekly-sync.txt",
    "sampleMarkdown": "# Weekly Engineering Sync & Release Checklist\n\nSprint 42 deliverables, bug triage, and spreadsheet-ready release metrics.\n\n## Sprint Velocity & Status\n\n| Track | Objective | Owner | Progress |\n| :--- | :--- | :--- | :---: |\n| **Engine** | Rust/WASM Ondine upgrade | Systems | 100% |\n| **Design** | Dark mode contrast calibration | Product | 90% |\n| **Infra** | Automated CI fidelity harness | DevOps | 100% |\n\n## Action Items\n- [x] Verify production build artifact sizes\n- [x] Run 20 fidelity fixture benchmarks\n- [ ] Publish release notes to community channel\n\n```json\n{\n  \"release\": \"v2.0.4\",\n  \"status\": \"ready\",\n  \"checksum\": \"sha256:4b91...\"\n}\n```\n",
    "featureBullets": [
      "Copies formatted rich text to your clipboard for Notion, Confluence, Email, and Slack",
      "Strips raw Markdown syntax characters while keeping bold, links, lists, and tables",
      "Provides instant live preview before copying"
    ],
    "limitations": [
      { "boundary": "Receiving editor quirks", "details": "Each rich-text editor normalizes pasted HTML differently; verify tables and code blocks after pasting.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Inline formatting & links", "targetBehavior": "Standard rich-text clipboard HTML", "status": "native", "evidence": "Clipboard planner" },
      { "feature": "Tables & Code", "targetBehavior": "Formatted HTML tables and monospace blocks", "status": "styled", "evidence": "Rich-text serializer" }
    ],
    "faqs": [
      { "q": "Where can I paste the copied rich text?", "a": "Any rich-text editor that accepts formatted HTML from the clipboard, including Google Docs, Notion, Gmail, Outlook, and Confluence." }
    ]
  },
  "/mermaid-to-svg": {
    "path": "/mermaid-to-svg",
    "destination": "clipboard",
    "title": "Mermaid to SVG Converter Online | MDToDocs",
    "description": "Paste Mermaid source, inspect the diagram, and download an SVG image for documents and presentations.",
    "canonical": "https://mdtodocs.com/mermaid-to-svg/",
    "h1": "Mermaid to SVG",
    "lead": "Paste Mermaid source, inspect the diagram, and download an SVG image for documents and presentations.",
    "badge": "Vector Diagram Exporter",
    "sampleFileName": "system-architecture.mmd",
    "sampleMarkdown": "graph TD\n  Client[\"Web Browser (React SPA)\"] --> Gateway[\"API Gateway (Fastify)\"]\n  Gateway --> ServiceA[\"Auth & Session Service\"]\n  Gateway --> ServiceB[\"Document Compiler Engine (WASM)\"]\n  ServiceB --> Worker[\"Background Queue\"]\n  ServiceB --> Storage[(\"Encrypted Local Blob\")]\n",
    "featureBullets": [
      "Renders Mermaid flowcharts, sequence diagrams, ERDs, and class diagrams to clean vector SVG",
      "Instant syntax diagnostics and repair helpers for broken Mermaid code",
      "Download crisp resolution-independent .svg files for docs, slides, and Figma"
    ],
    "limitations": [
      { "boundary": "Font availability", "details": "Text inside SVG files relies on available system or web fonts when opened in external vector editors.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Flowcharts & Sequence Diagrams", "targetBehavior": "Vector SVG paths and text", "status": "native", "evidence": "Mermaid v12 renderer" },
      { "feature": "Transparent or themed background", "targetBehavior": "Clean SVG export ready for light or dark slides", "status": "styled", "evidence": "Diagram toolbar" }
    ],
    "faqs": [
      { "q": "Why export Mermaid as SVG instead of PNG?", "a": "SVG stays sharp at any zoom level and can be edited in vector tools like Figma or Illustrator." }
    ]
  },
  "/mermaid-to-png": {
    "path": "/mermaid-to-png",
    "destination": "pdf",
    "title": "Mermaid to PNG Converter Online | MDToDocs",
    "description": "Render Mermaid source and download a PNG diagram with a choice of scale and background. Inspect the result before sharing.",
    "canonical": "https://mdtodocs.com/mermaid-to-png/",
    "h1": "Mermaid to PNG",
    "lead": "Render Mermaid source and download a PNG diagram with a choice of scale and background. Inspect the result before sharing.",
    "badge": "Raster Diagram Exporter",
    "sampleFileName": "auth-sequence.mmd",
    "sampleMarkdown": "sequenceDiagram\n  autonumber\n  actor User as End User\n  participant App as Client Application\n  participant Auth as OAuth Provider\n  participant API as Backend Service\n\n  User->>App: Click \"Sign in with SSO\"\n  App->>Auth: Request authorization code\n  Auth-->>User: Prompt credentials\n  User->>Auth: Enter 2FA passcode\n  Auth-->>App: Redirect with auth code\n  App->>API: Exchange code for JWT session\n  API-->>App: Return secure HTTP-only token\n  App-->>User: Display authenticated workspace\n",
    "featureBullets": [
      "Converts Mermaid diagrams into high-resolution PNG images in your browser",
      "Supports selectable export scale and background options",
      "Ready to drop into GitHub READMEs, Jira, Slack, Notion, or Google Slides"
    ],
    "limitations": [
      { "boundary": "Very large diagrams", "details": "High export scales on huge diagrams use more browser canvas memory.", "status": "handled-gracefully" }
    ],
    "formatMatrix": [
      { "feature": "Raster PNG Output", "targetBehavior": "High-DPI PNG image with configurable scale", "status": "native", "evidence": "Canvas rasterizer" },
      { "feature": "Syntax Validation", "targetBehavior": "Live error highlighting and repair guidance", "status": "native", "evidence": "Mermaid repair assistant" }
    ],
    "faqs": [
      { "q": "When should I export Mermaid as PNG instead of SVG?", "a": "Use PNG when your destination platform (like Slack, Jira, or certain slide tools) blocks or strips inline SVG files." }
    ]
  }
};

export function getRouteSpec(pathname: string): RouteLandingSpec | null {
 const normalized = pathname.toLowerCase().replace(/\/$/, "") || "/";
 return LANDING_ROUTES[normalized as LandingRoutePath] || getUseCaseSpec(normalized) || null;
}

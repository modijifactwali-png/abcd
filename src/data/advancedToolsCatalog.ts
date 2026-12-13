import type { CategoryId, RawToolMeta, ToolSlug } from './toolsCatalog';

interface AdvancedToolSeed {
  slug: ToolSlug;
  name: string;
  path?: string;
  category: CategoryId;
  shortDescription: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  iconName: string;
  keywords: string[];
  popular?: boolean;
  recentlyAdded?: boolean;
  isAiTool?: boolean;
  howItWorks: string;
  instructions: string[];
  features: string[];
  useCases: string[];
  supportedAndLimitations: string[];
  relatedSlugs: ToolSlug[];
}

function defineAdvancedTool(seed: AdvancedToolSeed): RawToolMeta {
  const path = seed.path ?? `/${seed.slug}/`;
  return {
    slug: seed.slug,
    name: seed.name,
    path,
    category: seed.category,
    shortDescription: seed.shortDescription,
    intro: seed.intro,
    seoTitle: seed.seoTitle,
    seoDescription: seed.seoDescription,
    iconName: seed.iconName,
    keywords: seed.keywords,
    popular: seed.popular,
    recentlyAdded: seed.recentlyAdded ?? true,
    howItWorks: seed.howItWorks,
    instructions: seed.instructions,
    features: seed.features,
    useCases: seed.useCases,
    supportedAndLimitations: seed.supportedAndLimitations,
    faqs: [
      {
        question: `Is ${seed.name} free to use on Toolixoo?`,
        answer: `Yes. ${seed.name} is free to use in your browser with no account sign-up required.`,
      },
      {
        question: seed.isAiTool
          ? `How does ${seed.name} handle my text and document privacy?`
          : `Does ${seed.name} upload my files to a remote server?`,
        answer: seed.isAiTool
          ? `Document parsing and PDF exports run locally in your browser. Only the text prompt you submit is processed statelessly over HTTPS by our AI backend without storing your files.`
          : `No. ${seed.name} runs directly inside your browser so your files and data never leave your device.`,
      },
    ],
    relatedSlugs: seed.relatedSlugs,
  };
}

export const ADVANCED_TOOLS: RawToolMeta[] = [
  // ===================== CATEGORY A: AI PRODUCTIVITY TOOLS (6) =====================
  defineAdvancedTool({
    slug: 'chat-with-pdf',
    name: 'Chat with PDF',
    path: '/ai-tools/chat-with-pdf/',
    category: 'ai-tools',
    isAiTool: true,
    popular: true,
    shortDescription: 'Upload multi-page PDFs, ask questions, and get accurate AI answers with exact page references and summaries.',
    intro: 'Turn dense contracts, textbooks, financial reports, and research PDFs into an interactive Q&A workspace. Ask specific questions or generate an instant executive summary with [Page N] citations.',
    seoTitle: 'Chat with PDF Online Free — AI PDF Q&A with Page Citations | Toolixoo',
    seoDescription: 'Upload any PDF and chat with your document using AI. Get accurate answers with page numbers, multi-page support, and instant PDF summaries free on Toolixoo.',
    iconName: 'MessageSquare',
    keywords: ['chat with pdf', 'ai pdf reader', 'ask pdf questions', 'pdf summarizer ai', 'pdf qa'],
    howItWorks: 'Extracts text page-by-page locally via PDF.js and sends indexed page excerpts to our server-side Gemini AI engine to produce grounded answers with explicit [Page N] references.',
    instructions: [
      'Upload a text-based PDF document up to 50 MB.',
      'Click Summarize PDF for a full overview or type any specific question.',
      'Review cited page numbers and click suggested follow-up prompts.',
    ],
    features: [
      'Page-by-page indexing supporting up to 80 pages per session',
      'Explicit [Page N] source citations for verifiable answers',
      'One-click full document summary and smart follow-up prompts',
    ],
    useCases: [
      'Studying textbooks, academic papers, and lecture notes faster',
      'Reviewing legal contracts, vendor proposals, and financial statements',
    ],
    supportedAndLimitations: [
      'Works best on PDFs with selectable text. For scanned image-only PDFs, extract text first using our PDF OCR tool.',
    ],
    relatedSlugs: ['ai-text-summarizer', 'pdf-ocr', 'pdf-text-extractor'],
  }),
  defineAdvancedTool({
    slug: 'ai-resume-builder',
    name: 'AI Resume Builder',
    path: '/ai-tools/ai-resume-builder/',
    category: 'ai-tools',
    isAiTool: true,
    popular: true,
    shortDescription: 'Build ATS-friendly resumes with clean templates, AI bullet optimization, live preview, and instant PDF export.',
    intro: 'Create a recruiter-ready, ATS-parsable resume in minutes. Switch between Modern, Classic, and Minimal layouts, enhance your summary and achievements with AI, and download a crisp vector PDF.',
    seoTitle: 'AI Resume Builder Free — ATS Templates & Instant PDF Export | Toolixoo',
    seoDescription: 'Build an ATS-friendly resume with AI bullet optimization, editable experience and education sections, live preview, and free PDF export on Toolixoo.',
    iconName: 'FileText',
    keywords: ['ai resume builder', 'ats resume maker', 'free cv builder pdf', 'resume optimizer ai'],
    howItWorks: 'Combines an interactive live resume builder and vector pdf-lib exporter in your browser with server-side AI rewriting for stronger action verbs and ATS keywords.',
    instructions: [
      'Choose an ATS-safe template (Modern, Classic, or Minimal).',
      'Fill in your contact info, summary, experience, education, and skills.',
      'Click AI Optimize for ATS to strengthen bullets and click Export ATS PDF.',
    ],
    features: [
      'Three clean single-column ATS-friendly templates',
      'AI-powered summary rewrite, action-verb bullets, and skill keyword suggestions',
      'Instant selectable-text vector PDF export with zero watermarks',
    ],
    useCases: [
      'Tailoring resumes quickly for software, product, marketing, or finance roles',
      'Updating outdated CVs into clean ATS-compatible PDFs',
    ],
    supportedAndLimitations: [
      'Review AI-suggested wording carefully to ensure every metric and detail reflects your true experience.',
    ],
    relatedSlugs: ['ai-email-writer', 'ai-grammar-checker', 'pdf-merger'],
  }),
  defineAdvancedTool({
    slug: 'ai-email-writer',
    name: 'AI Email Writer',
    path: '/ai-tools/ai-email-writer/',
    category: 'ai-tools',
    isAiTool: true,
    popular: true,
    shortDescription: 'Draft professional emails and smart replies with tone control, subject line options, and short alternatives.',
    intro: 'Write clear, confident workplace emails in seconds. Compose from scratch or paste an incoming message to generate Formal, Friendly, Concise, or Persuasive replies with 3 subject line ideas.',
    seoTitle: 'AI Email Writer Free — Professional Emails, Replies & Subject Lines | Toolixoo',
    seoDescription: 'Generate polished business emails, quick replies, and high-open-rate subject lines in Formal, Friendly, or Concise tones free with Toolixoo AI Email Writer.',
    iconName: 'Sparkles',
    keywords: ['ai email writer', 'email reply generator', 'professional email generator', 'subject line writer'],
    howItWorks: 'Uses structured AI prompting with your selected tone, length, and key points to return 3 subject lines, a complete email draft, and a brief quick-reply option.',
    instructions: [
      'Pick Write New Email or Draft Smart Reply.',
      'Select your desired tone (Formal, Friendly, Concise, Persuasive) and length.',
      'Enter key points and click Generate Email to copy ready-to-send drafts.',
    ],
    features: [
      'Supports both new outbound emails and contextual replies',
      'Generates 3 subject line options plus a short quick-message variant',
      'One-click copy for subject lines and email body',
    ],
    useCases: [
      'Client follow-ups, sales outreach, and project status updates',
      'Job applications, interview thank-you notes, and polite scheduling replies',
    ],
    supportedAndLimitations: [
      'Always verify recipient names, dates, and attachments before sending.',
    ],
    relatedSlugs: ['ai-grammar-checker', 'ai-meeting-notes', 'ai-resume-builder'],
  }),
  defineAdvancedTool({
    slug: 'ai-meeting-notes',
    name: 'AI Meeting Notes Generator',
    path: '/ai-tools/ai-meeting-notes/',
    category: 'ai-tools',
    isAiTool: true,
    shortDescription: 'Convert raw meeting transcripts into structured summaries, decisions, and owner-assigned action items.',
    intro: 'Paste or upload any Zoom, Google Meet, or Microsoft Teams transcript to automatically extract an executive summary, key discussion points, decisions made, and an action-item checklist—exportable to Markdown or PDF.',
    seoTitle: 'AI Meeting Notes Generator — Transcript Summary & Action Items | Toolixoo',
    seoDescription: 'Turn meeting transcripts into structured summaries, key decisions, and assigned action items. Export meeting minutes to Markdown or PDF free on Toolixoo.',
    iconName: 'ListOrdered',
    keywords: ['ai meeting notes', 'meeting transcript summarizer', 'action items extractor', 'meeting minutes generator'],
    howItWorks: 'Parses up to 45,000 characters of transcript text through our structured AI endpoint to separate narrative discussion from concrete decisions and tasks.',
    instructions: [
      'Paste a transcript or load a .TXT, .VTT, or .SRT transcript file.',
      'Click Generate Meeting Notes to extract summary, decisions, and tasks.',
      'Copy Markdown or export clean PDF meeting minutes for your team.',
    ],
    features: [
      'Accepts pasted text or uploaded .txt/.vtt/.srt files',
      'Extracts structured Action Items table with Task, Owner, and Due date',
      'One-click export to Markdown (.md) or formatted PDF',
    ],
    useCases: [
      'Sharing post-call recaps with engineering, product, and client teams',
      'Tracking deliverables and unresolved follow-up questions automatically',
    ],
    supportedAndLimitations: [
      'Supports transcripts up to 45,000 characters per pass; split multi-hour recordings by agenda section for best accuracy.',
    ],
    relatedSlugs: ['ai-text-summarizer', 'ai-email-writer', 'time-zone-meeting-planner'],
  }),
  defineAdvancedTool({
    slug: 'ai-text-summarizer',
    name: 'AI Text Summarizer',
    path: '/ai-tools/ai-text-summarizer/',
    category: 'ai-tools',
    isAiTool: true,
    shortDescription: 'Condense long articles, essays, and reports into Short, Medium, or Detailed summaries and bullet takeaways.',
    intro: 'Distill long readings without losing critical metrics or conclusions. Choose Short, Medium, or Detailed depth and switch seamlessly between Bullet Points and Paragraph mode.',
    seoTitle: 'AI Text Summarizer Free — Short, Detailed & Bullet Summaries | Toolixoo',
    seoDescription: 'Summarize long articles, research notes, and documents into crisp bullet points or paragraphs with Short, Medium, and Detailed modes free on Toolixoo.',
    iconName: 'AlignLeft',
    keywords: ['ai text summarizer', 'article summarizer', 'bullet point summarizer', 'summarize text online'],
    howItWorks: 'Analyzes source text up to 50,000 characters and generates a headline key takeaway, structured bullet list, and prose summary while tracking word reduction.',
    instructions: [
      'Paste your article, report, or study material into the editor.',
      'Select Short, Medium, or Detailed mode and Bullet Points or Paragraph view.',
      'Click Summarize Text and copy the condensed result in one click.',
    ],
    features: [
      'Three depth presets: Short, Medium, and Detailed',
      'Instant toggle between Bullet Points and Paragraph output',
      'Word reduction stats and one-sentence Key Takeaway highlight',
    ],
    useCases: [
      'Digesting research articles, whitepapers, and industry reports',
      'Creating study flashcards and executive briefing notes',
    ],
    supportedAndLimitations: [
      'Supports up to 50,000 characters per summary request.',
    ],
    relatedSlugs: ['chat-with-pdf', 'ai-meeting-notes', 'word-counter'],
  }),
  defineAdvancedTool({
    slug: 'ai-grammar-checker',
    name: 'AI Grammar & Writing Assistant',
    path: '/ai-tools/ai-grammar-checker/',
    category: 'ai-tools',
    isAiTool: true,
    shortDescription: 'Fix grammar, spelling, and awkward phrasing with style rewrites and clear explanations for each edit.',
    intro: 'Polish emails, essays, documentation, and blog posts. Receive a minimal-edit grammar correction alongside a Professional, Academic, Friendly, or Concise rewrite and itemized explanations.',
    seoTitle: 'AI Grammar Checker & Writing Assistant Free | Toolixoo',
    seoDescription: 'Check grammar, fix spelling mistakes, rewrite sentences professionally, and see clear explanations for every correction free on Toolixoo.',
    iconName: 'CheckCircle2',
    keywords: ['ai grammar checker', 'writing assistant', 'sentence rewriter', 'proofreader online free'],
    howItWorks: 'Evaluates syntax, spelling, punctuation, and tone via our AI writing engine, returning both a clean corrected version and a full stylistic rewrite with edit rationales.',
    instructions: [
      'Paste your draft text into the input box.',
      'Choose a target rewrite style (Professional, Academic, Friendly, or Concise).',
      'Review the corrected text, polished rewrite, and itemized explanations.',
    ],
    features: [
      'Side-by-side Minimal Grammar Fix and Full Style Rewrite',
      'Explains each key grammar, spelling, or clarity correction',
      'Four tailored writing styles with one-click copy',
    ],
    useCases: [
      'Proofreading business proposals, client emails, and resumes',
      'Refining academic essays, blog drafts, and non-native English writing',
    ],
    supportedAndLimitations: [
      'Supports up to 20,000 characters per check.',
    ],
    relatedSlugs: ['ai-email-writer', 'ai-text-summarizer', 'word-counter'],
  }),

  // ===================== CATEGORY B: DOCUMENT & FILE TOOLS (6) =====================
  defineAdvancedTool({
    slug: 'pdf-ocr',
    name: 'PDF OCR (Scanned PDF to Text)',
    category: 'pdf-tools',
    popular: true,
    shortDescription: 'Extract selectable text from scanned image-based PDFs in multiple languages using local Tesseract OCR.',
    intro: 'Unlock text trapped inside scanned contracts, receipts, and book pages. Select your document language, run optical character recognition locally in your browser, and download clean .TXT text.',
    seoTitle: 'PDF OCR Online Free — Extract Text from Scanned PDFs | Toolixoo',
    seoDescription: 'Extract text from scanned PDF documents locally with Tesseract OCR. Multi-language support (English, Hindi, Spanish, French, German) and instant TXT download.',
    iconName: 'FileText',
    keywords: ['pdf ocr', 'scanned pdf to text', 'ocr pdf online free', 'extract text from scanned pdf'],
    howItWorks: 'Renders each PDF page to a high-DPI canvas via PDF.js and runs Tesseract.js WebAssembly OCR directly in your browser—no documents are uploaded.',
    instructions: [
      'Upload a scanned PDF document.',
      'Select the document language and number of pages to recognize.',
      'Click Extract Text and copy or download the extracted .TXT file.',
    ],
    features: [
      'Supports English, Hindi, Spanish, French, and German OCR models',
      'Preserves page order with clear page markers',
      '100% browser-local recognition for confidential scans',
    ],
    useCases: [
      'Digitizing scanned paper invoices, notes, and printed forms',
      'Preparing scanned PDFs for search, editing, or Chat with PDF',
    ],
    supportedAndLimitations: [
      'First run downloads the selected language traineddata file (~4–15 MB) into browser cache; complex handwriting may have lower accuracy than printed text.',
    ],
    relatedSlugs: ['image-to-text-ocr', 'pdf-text-extractor', 'chat-with-pdf'],
  }),
  defineAdvancedTool({
    slug: 'epub-converter',
    name: 'EPUB Converter (EPUB to PDF, TXT, HTML)',
    category: 'pdf-tools',
    shortDescription: 'Convert DRM-free EPUB eBooks into readable PDFs, plain TXT files, or clean standalone HTML pages.',
    intro: 'Read or print your EPUB eBooks anywhere. Unpack EPUB chapters in proper spine reading order right inside your browser and export clean PDF, TXT, or HTML documents.',
    seoTitle: 'EPUB Converter Free — Convert EPUB to PDF, TXT & HTML | Toolixoo',
    seoDescription: 'Convert EPUB eBooks to PDF, plain TXT, or clean HTML locally in your browser. Preserves chapter order and formatting with zero file uploads.',
    iconName: 'BookOpen',
    keywords: ['epub converter', 'epub to pdf', 'epub to txt', 'epub to html', 'ebook converter online'],
    howItWorks: 'Extracts the EPUB ZIP archive via JSZip, parses container.xml and OPF spine metadata to preserve exact chapter order, and builds PDF, TXT, or HTML locally.',
    instructions: [
      'Upload a DRM-free .epub eBook file.',
      'Preview detected chapters and choose PDF, TXT, or HTML output.',
      'Click Convert & Download to save the converted book.',
    ],
    features: [
      'Reads OPF metadata for book title, author, and accurate chapter spine order',
      'Exports paginated PDF, clean plain TXT, or responsive standalone HTML',
      '100% private local browser conversion',
    ],
    useCases: [
      'Printing DRM-free eBooks or reading them on PDF-only devices',
      'Extracting plain text from public-domain EPUBs for study or search',
    ],
    supportedAndLimitations: [
      'Works with standard DRM-free EPUB 2 and EPUB 3 files; DRM-encrypted store eBooks cannot be decrypted.',
    ],
    relatedSlugs: ['pdf-converter', 'pdf-viewer', 'markdown-to-docx'],
  }),
  defineAdvancedTool({
    slug: 'pdf-form-filler',
    name: 'PDF Sign & Form Filler',
    category: 'pdf-tools',
    popular: true,
    shortDescription: 'Fill PDF forms, stamp dates or checkmarks, draw your signature, and download a signed PDF locally.',
    intro: 'Complete applications, agreements, and forms without printing a single page. Click anywhere on the live PDF preview to place typed text, today’s date, checkmarks, or your handwritten signature.',
    seoTitle: 'PDF Sign & Form Filler Online Free — Fill & Sign PDFs | Toolixoo',
    seoDescription: 'Fill out PDF forms, add text, checkmarks, dates, and draw your electronic signature directly on live PDF pages. Free, private, and no login required.',
    iconName: 'Stamp',
    keywords: ['sign pdf online', 'pdf form filler', 'fill and sign pdf free', 'add signature to pdf'],
    howItWorks: 'Renders each PDF page live via PDF.js for interactive click-to-place positioning, then embeds your text and PNG signature cleanly into the PDF using pdf-lib.',
    instructions: [
      'Upload any PDF form or agreement.',
      'Pick Add Text, Stamp Date, Checkmark, or draw your signature in the pad.',
      'Click anywhere on the PDF page preview to place fields, then download the signed PDF.',
    ],
    features: [
      'Interactive click-to-place text, dates, checkmarks, and drawn signatures',
      'Multi-page navigation with custom font size and ink color',
      '100% private browser-local signing—sensitive contracts never upload',
    ],
    useCases: [
      'Signing NDAs, rental agreements, offer letters, and permission slips',
      'Filling non-interactive flat PDF application forms cleanly',
    ],
    supportedAndLimitations: [
      'Flattens placed annotations and signatures directly onto PDF pages; does not apply cryptographic X.509 digital certificates.',
    ],
    relatedSlugs: ['pdf-watermark-tool', 'pdf-merger', 'pdf-password-protection'],
  }),
  defineAdvancedTool({
    slug: 'markdown-to-docx',
    name: 'Markdown to Word (.DOCX) & HTML',
    category: 'pdf-tools',
    shortDescription: 'Convert Markdown (.md) notes and documentation into formatted Word (.docx) files or clean HTML.',
    intro: 'Turn README files, technical specs, and Markdown drafts into shareable Microsoft Word (.docx) documents or standalone HTML pages with a live formatted preview.',
    seoTitle: 'Markdown to Word (DOCX) & HTML Converter Free | Toolixoo',
    seoDescription: 'Convert Markdown (.md) text or files to editable Word DOCX documents and clean HTML pages with real-time preview—free and browser-local on Toolixoo.',
    iconName: 'FileType',
    keywords: ['markdown to docx', 'md to word', 'markdown to html', 'convert markdown to word'],
    howItWorks: 'Parses Markdown headings, bold emphasis, paragraphs, and bullet lists locally and builds a valid OpenXML .docx package using the docx library.',
    instructions: [
      'Paste Markdown text or upload a .md file.',
      'Review the formatted document in the live side-by-side preview.',
      'Download a clean .DOCX Word file or standalone .HTML webpage.',
    ],
    features: [
      'Real-time formatted document preview alongside Markdown editor',
      'Generates true Word .docx files with native heading levels and bullets',
      'Also exports clean styled standalone HTML',
    ],
    useCases: [
      'Converting GitHub READMEs and developer docs for non-technical stakeholders',
      'Exporting Obsidian or Notion Markdown drafts into Word format',
    ],
    supportedAndLimitations: [
      'Supports headings (H1–H3), bold spans, paragraphs, and bullet lists locally.',
    ],
    relatedSlugs: ['pdf-converter', 'epub-converter', 'word-counter'],
  }),
  defineAdvancedTool({
    slug: 'excel-to-csv-json',
    name: 'Excel to CSV & JSON Converter',
    category: 'pdf-tools',
    shortDescription: 'Convert multi-sheet Excel (.xlsx, .xls, .ods) spreadsheets into clean CSV, TSV, or JSON with live preview.',
    intro: 'Extract structured data from Excel workbooks in seconds. Pick any worksheet, preview table rows instantly, and export clean JSON arrays, CSV, or tab-separated TSV files locally.',
    seoTitle: 'Excel to CSV & JSON Converter Free — XLSX to JSON/CSV | Toolixoo',
    seoDescription: 'Convert Excel XLSX, XLS, and ODS spreadsheets to clean JSON, CSV, or TSV with sheet selection and instant table preview free in your browser.',
    iconName: 'FileCode',
    keywords: ['excel to json', 'xlsx to csv', 'excel to csv converter', 'spreadsheet to json'],
    howItWorks: 'Parses Excel binary and XML workbooks locally using SheetJS (xlsx) and serializes the selected worksheet to RFC-compliant CSV, TSV, or structured JSON.',
    instructions: [
      'Upload an .xlsx, .xls, or .ods spreadsheet.',
      'Choose the worksheet tab and select JSON, CSV, or TSV output.',
      'Preview the rows and copy or download the converted file.',
    ],
    features: [
      'Multi-sheet workbook selector with live tabular preview',
      'Exports structured JSON objects, standard CSV, or TSV',
      'Private local conversion for financial and business spreadsheets',
    ],
    useCases: [
      'Importing Excel datasets into web apps, databases, or Python scripts',
      'Exporting specific Excel tabs cleanly to UTF-8 CSV',
    ],
    supportedAndLimitations: [
      'Exports evaluated cell values from formulas; visual charts and macros are not included in CSV/JSON outputs.',
    ],
    relatedSlugs: ['csv-to-json', 'pdf-converter', 'json-formatter'],
  }),
  defineAdvancedTool({
    slug: 'pdf-compare',
    name: 'PDF Compare (Side-by-Side Diff)',
    category: 'pdf-tools',
    shortDescription: 'Compare two PDF versions visually side-by-side and highlight added or removed text page by page.',
    intro: 'Spot contract edits, policy updates, and document revisions quickly. Upload Version A and Version B to inspect rendered pages side-by-side alongside highlighted text additions and removals.',
    seoTitle: 'PDF Compare Online Free — Diff Two PDF Files Side-by-Side | Toolixoo',
    seoDescription: 'Compare two PDF documents visually and highlight added or removed text differences page by page. Private browser-local PDF diff tool on Toolixoo.',
    iconName: 'GitCompare',
    keywords: ['compare pdf', 'pdf diff tool', 'compare two pdf files', 'find differences in pdf'],
    howItWorks: 'Renders matching pages from both PDFs onto side-by-side canvases via PDF.js while running a sentence-level diff on extracted text to highlight additions and removals.',
    instructions: [
      'Upload the Original PDF (Version A) and Revised PDF (Version B).',
      'Step through pages to compare visual layout side-by-side.',
      'Review green additions and red removals or export the text diff report.',
    ],
    features: [
      'Side-by-side visual page comparison plus text-level diff highlighting',
      'Instant addition and removal counters per page',
      'Exportable plain-text diff report with zero server uploads',
    ],
    useCases: [
      'Reviewing redlined contracts, legal agreements, and updated proposals',
      'Verifying copy edits between report drafts',
    ],
    supportedAndLimitations: [
      'Compares up to 40 pages per session; text diff requires selectable text in both PDFs.',
    ],
    relatedSlugs: ['text-comparison-tool', 'pdf-viewer', 'pdf-text-extractor'],
  }),

  // ===================== CATEGORY C: IMAGE TOOLS (6) =====================
  defineAdvancedTool({
    slug: 'heic-to-jpg',
    name: 'HEIC to JPG Converter',
    category: 'image-tools',
    popular: true,
    shortDescription: 'Batch convert iPhone HEIC & HEIF photos to JPG or PNG with quality control and ZIP download.',
    intro: 'Make Apple HEIC/HEIF photos compatible with Windows, Android, websites, and upload portals. Batch convert up to 20 HEIC images at once right inside your browser.',
    seoTitle: 'HEIC to JPG Converter Free — Batch Convert iPhone HEIC Photos | Toolixoo',
    seoDescription: 'Convert Apple HEIC and HEIF images to JPG or PNG in batches with adjustable quality and instant ZIP download—100% private in your browser.',
    iconName: 'RefreshCw',
    keywords: ['heic to jpg', 'convert heic to jpeg', 'iphone heic converter', 'batch heic to jpg'],
    howItWorks: 'Decodes HEIC/HEIF streams locally via WebAssembly (heic2any) and encodes crisp JPG or PNG outputs with batch ZIP bundling via JSZip.',
    instructions: [
      'Drop one or up to 20 .heic/.heif photos.',
      'Choose JPG or PNG output and set JPEG quality.',
      'Click Convert and save individual images or download all as a ZIP.',
    ],
    features: [
      'Batch conversion for up to 20 HEIC/HEIF photos simultaneously',
      'Adjustable JPEG quality slider or lossless PNG output',
      'Instant thumbnail previews and one-click ZIP export',
    ],
    useCases: [
      'Converting iPhone photos for Windows PCs, job portals, and websites',
      'Sharing Apple camera rolls with apps that only accept JPG/PNG',
    ],
    supportedAndLimitations: [
      'Large batches of high-resolution 48MP HEIC photos may take a few seconds per file depending on device CPU.',
    ],
    relatedSlugs: ['image-converter', 'image-compressor', 'bulk-image-resizer'],
  }),
  defineAdvancedTool({
    slug: 'svg-to-png',
    name: 'SVG to PNG Converter',
    category: 'image-tools',
    shortDescription: 'Convert SVG vector files or code to high-resolution PNG images with custom dimensions and transparency.',
    intro: 'Export razor-sharp raster PNG assets from any SVG vector graphic. Set custom pixel dimensions up to 4096px, keep a transparent background or pick a solid backdrop, and preview live.',
    seoTitle: 'SVG to PNG Converter Free — Custom Size & Transparent PNG | Toolixoo',
    seoDescription: 'Convert SVG vector files or code to high-res PNG with custom width, height, and transparent background support—fast and free on Toolixoo.',
    iconName: 'FileImage',
    keywords: ['svg to png', 'convert svg to png transparent', 'vector to png', 'svg rasterizer'],
    howItWorks: 'Renders SVG XML onto an HTML5 Canvas at your exact target pixel width and height, preserving alpha transparency unless a solid background is selected.',
    instructions: [
      'Upload an .svg file or paste raw SVG markup directly.',
      'Set desired output width, height, and transparent or solid background.',
      'Inspect the live checkerboard preview and click Download PNG.',
    ],
    features: [
      'Accepts both uploaded .svg files and live-edited SVG code',
      'Custom resolution up to 4096×4096 pixels',
      'Transparent background preservation with checkerboard preview',
    ],
    useCases: [
      'Creating high-DPI PNG app icons, social banners, and slide graphics from SVG logos',
      'Exporting transparent PNGs for tools that do not accept SVG uploads',
    ],
    supportedAndLimitations: [
      'SVGs referencing external remote fonts or images may render with fallback fonts due to browser canvas security rules.',
    ],
    relatedSlugs: ['image-to-svg-converter', 'favicon-generator', 'image-converter'],
  }),
  defineAdvancedTool({
    slug: 'image-to-text-ocr',
    name: 'Image to Text (OCR)',
    category: 'image-tools',
    popular: true,
    shortDescription: 'Extract editable text from JPG, PNG, and WebP images, screenshots, and receipts locally via OCR.',
    intro: 'Copy text straight out of screenshots, photographed notes, book pages, and receipts without retyping. Supports multiple languages with confidence scoring and one-click .TXT download.',
    seoTitle: 'Image to Text Converter (OCR) Free — Extract Text from Photos | Toolixoo',
    seoDescription: 'Extract text from JPG, PNG, and WebP images using free browser-local OCR. Copy recognized text or download as TXT with multi-language support.',
    iconName: 'FileText',
    keywords: ['image to text', 'photo ocr online', 'extract text from image', 'screenshot to text'],
    howItWorks: 'Runs Tesseract.js optical character recognition directly inside your browser tab on your uploaded JPG, PNG, or WebP image.',
    instructions: [
      'Upload a JPG, PNG, or WebP image containing text.',
      'Select the text language and click Extract Text (OCR).',
      'Review, edit, copy, or download the recognized text as .TXT.',
    ],
    features: [
      'Supports English, Hindi, Spanish, French, and German',
      'Displays recognition confidence percentage and editable output',
      'Zero server uploads for sensitive screenshots and receipts',
    ],
    useCases: [
      'Copying text from screenshots, slides, infographics, and invoices',
      'Digitizing printed notes and book excerpts',
    ],
    supportedAndLimitations: [
      'Clear, well-lit printed text gives the highest accuracy; skewed or low-contrast photos may require cropping first.',
    ],
    relatedSlugs: ['pdf-ocr', 'image-cropper', 'word-counter'],
  }),
  defineAdvancedTool({
    slug: 'photo-collage-maker',
    name: 'Photo Collage Maker',
    category: 'image-tools',
    shortDescription: 'Combine 2 to 6 photos into customizable collage grids with spacing, corner radius, and HD export.',
    intro: 'Arrange your favorite pictures into polished grid collages for Instagram, presentations, or albums. Pick from 6 layout templates, customize aspect ratio, borders, rounded corners, and export HD PNG/JPG.',
    seoTitle: 'Photo Collage Maker Online Free — Custom Grid & HD Export | Toolixoo',
    seoDescription: 'Create clean photo collages with multiple grid layouts, adjustable spacing, corner radius, background colors, and high-res PNG/JPG export free on Toolixoo.',
    iconName: 'Layout',
    keywords: ['photo collage maker', 'picture grid maker', 'make photo collage online free', 'image collage'],
    howItWorks: 'Composites uploaded images onto a high-resolution HTML5 Canvas with automatic center-cover cropping, rounded clip paths, and custom background gutters.',
    instructions: [
      'Upload 2 to 6 photos from your device.',
      'Choose a layout template (2×2, Hero + 2, 3×2, Side-by-Side, etc.) and aspect ratio.',
      'Fine-tune spacing, corner radius, and background color, then download PNG or JPG.',
    ],
    features: [
      'Six clean grid templates and 4 social-ready aspect ratios (1:1, 4:3, 16:9, 4:5)',
      'Adjustable gutter spacing, rounded corners, and custom frame color',
      'High-resolution export up to 1920px with zero watermarks',
    ],
    useCases: [
      'Creating before-and-after comparisons and product showcases',
      'Designing multi-photo travel recaps and social media posts',
    ],
    supportedAndLimitations: [
      'Supports up to 6 photos per collage grid; automatic cover-cropping fills every slot without distortion.',
    ],
    relatedSlugs: ['image-editor', 'image-cropper', 'bulk-image-resizer'],
  }),
  defineAdvancedTool({
    slug: 'bulk-image-resizer',
    name: 'Bulk Image Resizer',
    category: 'image-tools',
    shortDescription: 'Resize up to 40 JPG, PNG, or WebP images simultaneously with aspect ratio lock and ZIP download.',
    intro: 'Save hours resizing product galleries, blog images, and photo folders. Set a max width, percentage scale, or exact pixel size once, batch process all images locally, and download a single ZIP.',
    seoTitle: 'Bulk Image Resizer Free — Batch Resize Multiple Photos & ZIP | Toolixoo',
    seoDescription: 'Resize multiple JPG, PNG, and WebP images at once with aspect ratio lock, format conversion, and one-click ZIP download—100% browser-local on Toolixoo.',
    iconName: 'Maximize2',
    keywords: ['bulk image resizer', 'batch resize images', 'resize multiple photos', 'zip image resizer'],
    howItWorks: 'Processes each uploaded image sequentially through HTML5 Canvas scaling with chosen format/quality settings and bundles all resized outputs into a ZIP archive via JSZip.',
    instructions: [
      'Upload multiple JPG, PNG, or WebP images (up to 40 at once).',
      'Choose Max Width, Percentage Scale, or Exact Dimensions and output format.',
      'Click Resize and download individual images or Download All as ZIP.',
    ],
    features: [
      'Batch resize up to 40 photos in one click',
      'Three resize modes plus JPG, WebP, and PNG format conversion',
      'Shows original vs resized file size for every image',
    ],
    useCases: [
      'Preparing consistent product photos for Shopify, Amazon, or WooCommerce',
      'Downscaling high-resolution camera batches for fast website uploads',
    ],
    supportedAndLimitations: [
      'Runs entirely in browser memory; keep batches under 40 images for smooth mobile performance.',
    ],
    relatedSlugs: ['image-resizer', 'image-compressor', 'heic-to-jpg'],
  }),
  defineAdvancedTool({
    slug: 'image-to-svg-converter',
    name: 'Image to SVG Vector Converter',
    category: 'image-tools',
    shortDescription: 'Trace logos, icons, and flat graphics from PNG/JPG into scalable SVG paths with adjustable detail.',
    intro: 'Convert clean raster icons, badges, and flat illustrations into scalable SVG path layers. Adjust vector resolution, color depth, and white-background removal with live side-by-side preview.',
    seoTitle: 'Image to SVG Vector Converter Free — Trace PNG/JPG to SVG | Toolixoo',
    seoDescription: 'Convert suitable PNG, JPG, and WebP logos or icons into SVG vector paths with adjustable color depth, detail controls, and live preview free on Toolixoo.',
    iconName: 'Wand2',
    keywords: ['image to svg', 'png to svg converter', 'jpg to svg vector', 'vectorize image online'],
    howItWorks: 'Quantizes image pixels into clean color bands and merges contiguous horizontal spans into compact SVG <path> layers directly in your browser.',
    instructions: [
      'Upload a logo, icon, or flat illustration (PNG, JPG, or WebP).',
      'Adjust Vector Detail and Color Depth sliders and optionally remove white background.',
      'Compare the live SVG preview against the original and download .SVG.',
    ],
    features: [
      'Adjustable detail resolution and color-layer quantization',
      'Optional automatic white background stripping',
      'Live side-by-side preview with path count and output size stats',
    ],
    useCases: [
      'Vectorizing simple logos, icons, pixel art, and monochrome stamps',
      'Generating lightweight SVG graphics for web projects',
    ],
    supportedAndLimitations: [
      'Works best on simple logos, icons, and flat illustrations. Complex photographs with continuous gradients will vectorize as stylized posterized layers rather than photorealistic artwork.',
    ],
    relatedSlugs: ['svg-to-png', 'image-background-remover', 'favicon-generator'],
  }),

  // ===================== CATEGORY D: VIDEO & AUDIO TOOLS (5) =====================
  defineAdvancedTool({
    slug: 'video-trimmer',
    name: 'Video Trimmer & Cutter',
    category: 'video-tools',
    popular: true,
    shortDescription: 'Cut and trim MP4, WebM, or MOV video clips to exact start and end timestamps locally in your browser.',
    intro: 'Remove unwanted intros, outros, or dead air from any video clip without uploading large files. Scrub to exact start and end points, preview the trimmed range, and export MP4, WebM, or MOV.',
    seoTitle: 'Video Trimmer Online Free — Cut & Trim MP4, WebM & MOV Clips | Toolixoo',
    seoDescription: 'Trim and cut MP4, WebM, and MOV videos to exact start and end timestamps locally in your browser. Preview before exporting with zero watermarks.',
    iconName: 'Scissors',
    keywords: ['video trimmer', 'cut video online', 'mp4 trimmer free', 'trim video clip'],
    howItWorks: 'Uses Toolixoo’s local browser video pipeline (MediaRecorder & FFmpeg.wasm fallback) to slice only the selected timestamp range directly on your device.',
    instructions: [
      'Upload an MP4, WebM, MOV, or MKV video file.',
      'Drag the Start and End sliders and click Preview Clip to verify timing.',
      'Choose MP4, WebM, or MOV and click Trim & Export Video.',
    ],
    features: [
      'Precision 0.1-second start and end range controls with live playback preview',
      'Exports MP4, WebM, or MOV with optional audio mute',
      '100% browser-local processing with no watermarks',
    ],
    useCases: [
      'Cutting highlights for YouTube Shorts, Instagram Reels, or LinkedIn posts',
      'Trimming screen recordings and demo clips before sharing',
    ],
    supportedAndLimitations: [
      'Supports clips up to 150 MB directly in browser memory.',
    ],
    relatedSlugs: ['video-compressor', 'video-converter', 'video-frame-extractor'],
  }),
  defineAdvancedTool({
    slug: 'audio-converter',
    name: 'Audio Converter (MP3, WAV, OGG, M4A)',
    category: 'video-tools',
    popular: true,
    shortDescription: 'Batch convert audio files between MP3, WAV, M4A/AAC, OGG, FLAC, and WebM with bitrate selection.',
    intro: 'Convert single tracks or whole folders of audio files cleanly in your browser. Choose your target format, adjust bitrate from 128 to 320 kbps, optionally downmix to Mono, and download individually or as ZIP.',
    seoTitle: 'Audio Converter Online Free — Batch MP3, WAV, OGG & M4A | Toolixoo',
    seoDescription: 'Batch convert audio files to MP3, WAV, M4A/AAC, OGG, or FLAC locally in your browser with custom bitrate settings and ZIP download.',
    iconName: 'Music',
    keywords: ['audio converter', 'wav to mp3', 'm4a to mp3', 'ogg converter', 'batch audio converter'],
    howItWorks: 'Decodes uploaded audio via the Web Audio API and encodes MP3 via LameJS, WAV/AIFF natively, or OGG/M4A/FLAC via local WebAssembly codecs.',
    instructions: [
      'Upload one or up to 15 audio files.',
      'Pick your target format (MP3, WAV, M4A, OGG, FLAC, WebM) and bitrate.',
      'Click Convert to preview and download individual tracks or a ZIP bundle.',
    ],
    features: [
      'Batch converts up to 15 audio tracks in one run',
      'Bitrate control (128, 192, 256, 320 kbps) plus Mono downmix option',
      'Built-in audio preview player and batch ZIP download',
    ],
    useCases: [
      'Converting uncompressed WAV recordings into compact MP3s for podcasts',
      'Standardizing voice memos and sound effects for video editors',
    ],
    supportedAndLimitations: [
      'Supports browser-decodable audio formats up to 150 MB per file.',
    ],
    relatedSlugs: ['audio-trimmer', 'audio-merger', 'extract-audio-from-video'],
  }),
  defineAdvancedTool({
    slug: 'audio-trimmer',
    name: 'Audio Trimmer & Cutter',
    category: 'video-tools',
    shortDescription: 'Trim MP3, WAV, OGG, and M4A tracks with a live interactive waveform, audio preview, and instant export.',
    intro: 'Cut ringtones, podcast intros, or sound bites with visual precision. Inspect the live rendered waveform, set exact start and end handles, preview just your selection, and export MP3, WAV, OGG, or M4A.',
    seoTitle: 'Audio Trimmer Online Free — Cut MP3 & WAV with Waveform | Toolixoo',
    seoDescription: 'Trim MP3, WAV, M4A, and OGG audio files online with an interactive waveform, instant playback preview, and private browser-local export.',
    iconName: 'Headphones',
    keywords: ['audio trimmer', 'mp3 cutter online', 'cut audio waveform', 'trim wav file'],
    howItWorks: 'Decodes audio into PCM samples via Web Audio API, draws a real-time peak waveform onto HTML5 Canvas, and slices only your chosen start-to-end sample range on export.',
    instructions: [
      'Upload an MP3, WAV, M4A, OGG, or FLAC audio track.',
      'Adjust Start and End sliders while watching the highlighted waveform.',
      'Click Preview to listen, choose an output format, and download.',
    ],
    features: [
      'Live visual Canvas waveform with highlighted active selection',
      'Instant playback preview of only the selected audio segment',
      'Lossless WAV or custom MP3/OGG/M4A export locally',
    ],
    useCases: [
      'Creating clean podcast soundbites, voiceover clips, and custom ringtones',
      'Removing silence at the beginning or end of audio recordings',
    ],
    supportedAndLimitations: [
      'All decoding and trimming happen in browser memory with zero server uploads.',
    ],
    relatedSlugs: ['audio-merger', 'audio-converter', 'extract-audio-from-video'],
  }),
  defineAdvancedTool({
    slug: 'video-frame-extractor',
    name: 'Video Frame Extractor',
    category: 'video-tools',
    shortDescription: 'Capture high-resolution PNG or JPG frames from any video at exact timestamps or fixed intervals + ZIP.',
    intro: 'Grab crisp thumbnails, storyboards, or exact screenshots from MP4, WebM, and MOV videos. Snap individual frames at any timestamp or batch-extract frames every N seconds and download a ZIP archive.',
    seoTitle: 'Video Frame Extractor Free — Video to JPG & PNG Images + ZIP | Toolixoo',
    seoDescription: 'Extract high-resolution JPG or PNG image frames from MP4, WebM, or MOV videos at custom timestamps or fixed intervals with instant ZIP download.',
    iconName: 'Film',
    keywords: ['video frame extractor', 'video to jpg frames', 'extract images from video', 'capture video frame'],
    howItWorks: 'Seeks the browser HTML5 video decoder to exact timestamps and draws native full-resolution frames onto an offscreen Canvas for lossless PNG or JPG export.',
    instructions: [
      'Upload a video clip.',
      'Pause on any moment and click Snap Frame, or set an interval (seconds) and click Batch.',
      'Download individual frames or click Download ZIP.',
    ],
    features: [
      'Captures at full native video resolution (1080p, 4K, etc.)',
      'Supports both manual timestamp snaps and automated interval batching',
      'Exports PNG or JPG with one-click ZIP packaging',
    ],
    useCases: [
      'Grabbing sharp YouTube thumbnails directly from video footage',
      'Creating visual storyboards, bug-report screenshots, or design references',
    ],
    supportedAndLimitations: [
      'Works with browser-playable video codecs (MP4 H.264, WebM VP8/VP9, MOV).',
    ],
    relatedSlugs: ['video-to-gif', 'video-trimmer', 'photo-collage-maker'],
  }),
  defineAdvancedTool({
    slug: 'audio-merger',
    name: 'Audio Merger & Joiner',
    category: 'video-tools',
    shortDescription: 'Combine multiple audio clips into one seamless track with drag-order controls, volume mix, and preview.',
    intro: 'Join podcast segments, voice recordings, or music loops effortlessly. Reorder uploaded tracks, fine-tune individual track volume, add an optional pause between clips, preview the mix, and export MP3 or WAV.',
    seoTitle: 'Audio Merger Online Free — Combine & Join MP3/WAV Tracks | Toolixoo',
    seoDescription: 'Merge multiple MP3, WAV, OGG, or M4A audio files into one track locally. Reorder clips, adjust volume per track, preview, and download free.',
    iconName: 'Music',
    keywords: ['audio merger', 'merge mp3 online', 'combine audio files', 'audio joiner free'],
    howItWorks: 'Renders all tracks sequentially through an OfflineAudioContext with per-track GainNodes and optional silence gaps, then encodes the combined mix to MP3, WAV, or OGG.',
    instructions: [
      'Upload 2 or more audio files.',
      'Reorder tracks with Up/Down controls and adjust per-track volume sliders.',
      'Click Merge Tracks, listen to the merged preview, and download.',
    ],
    features: [
      'Combine up to 15 audio clips in custom playback order',
      'Independent volume slider (10%–150%) per track plus optional gap seconds',
      'Live merged audio player preview before downloading',
    ],
    useCases: [
      'Joining podcast intro, interview, and outro recordings',
      'Stitching voice notes or language-learning audio chapters together',
    ],
    supportedAndLimitations: [
      'Outputs unified 44.1 kHz stereo audio in MP3, WAV, or OGG format locally.',
    ],
    relatedSlugs: ['audio-trimmer', 'audio-converter', 'extract-audio-from-video'],
  }),

  // ===================== CATEGORY E: DEVELOPER & DATA TOOLS (5) =====================
  defineAdvancedTool({
    slug: 'csv-to-json',
    name: 'CSV to JSON Converter',
    category: 'developer-tools',
    popular: true,
    shortDescription: 'Convert CSV or TSV datasets into validated pretty or minified JSON with automatic delimiter and type detection.',
    intro: 'Transform spreadsheet exports and raw CSV/TSV text into clean, API-ready JSON arrays. Automatically detects commas, semicolons, or tabs, handles quoted strings safely, and converts numbers and booleans.',
    seoTitle: 'CSV to JSON Converter Online Free — Auto-Detect & Validate | Toolixoo',
    seoDescription: 'Convert CSV and TSV files to valid JSON locally. Features auto-delimiter detection, header parsing, number/boolean typing, and instant JSON download.',
    iconName: 'Braces',
    keywords: ['csv to json', 'convert csv to json', 'tsv to json', 'csv parser online'],
    howItWorks: 'Runs a full RFC-4180 state-machine CSV parser in browser memory supporting multiline quoted values and escaped quotes, then validates and serializes the resulting JSON.',
    instructions: [
      'Paste CSV/TSV text or upload a .csv file.',
      'Adjust delimiter, header row, type-parsing, and minify toggles as needed.',
      'Copy the validated JSON or click Download .JSON.',
    ],
    features: [
      'RFC-4180 compliant parsing for quoted fields and embedded commas',
      'Auto-detects comma, semicolon, or tab delimiters',
      'Optional automatic conversion of numbers, booleans, and nulls',
    ],
    useCases: [
      'Converting exported analytics or CRM tables into JSON seed data',
      'Preparing quick mock payloads for frontend and REST API testing',
    ],
    supportedAndLimitations: [
      'Processes directly in browser memory for instant results and complete data privacy.',
    ],
    relatedSlugs: ['excel-to-csv-json', 'json-formatter', 'json-validator'],
  }),
  defineAdvancedTool({
    slug: 'xml-formatter',
    name: 'XML Formatter & Validator',
    category: 'developer-tools',
    shortDescription: 'Beautify, minify, and validate XML documents with exact syntax error detection and customizable indentation.',
    intro: 'Clean up unreadable minified XML feeds, sitemaps, SOAP payloads, and config files. Validate well-formedness with clear browser DOMParser error diagnostics and format with 2 spaces, 4 spaces, or tabs.',
    seoTitle: 'XML Formatter & Validator Online Free — Beautify & Minify XML | Toolixoo',
    seoDescription: 'Format, prettify, minify, and validate XML syntax instantly in your browser with clear error detection and downloadable XML output.',
    iconName: 'Code2',
    keywords: ['xml formatter', 'xml beautifier', 'xml validator', 'minify xml online'],
    howItWorks: 'Validates XML markup using the native browser DOMParser error checker and formats nested tag hierarchies cleanly with configurable indentation.',
    instructions: [
      'Paste raw or minified XML into the left editor.',
      'Check the live validation banner for any syntax errors.',
      'Click Format / Beautify or Minify and copy or download the .XML file.',
    ],
    features: [
      'Real-time well-formed XML validation with detailed error location text',
      'Supports 2-space, 4-space, and tab indentation plus 1-click Minify',
      'Copy or export formatted .xml files privately',
    ],
    useCases: [
      'Debugging XML sitemaps, RSS feeds, Android manifests, and Maven POMs',
      'Minifying XML payloads before sending over APIs',
    ],
    supportedAndLimitations: [
      'Checks XML syntax well-formedness rather than external XSD/DTD schema validation.',
    ],
    relatedSlugs: ['json-formatter', 'html-formatter', 'sql-formatter'],
  }),
  defineAdvancedTool({
    slug: 'sql-formatter',
    name: 'SQL Formatter & Beautifier',
    category: 'developer-tools',
    shortDescription: 'Beautify or minify SQL queries with keyword uppercasing, clean indentation, and syntax highlighting.',
    intro: 'Make complex multi-join SQL queries readable in one click. Format SELECT, JOIN, WHERE, GROUP BY, and ORDER BY clauses cleanly with syntax highlighting and customizable indentation.',
    seoTitle: 'SQL Formatter & Beautifier Online Free — Pretty Print SQL | Toolixoo',
    seoDescription: 'Format, beautify, and minify SQL queries with syntax highlighting, uppercase keywords, and custom indentation—fast and browser-local on Toolixoo.',
    iconName: 'FileCode',
    keywords: ['sql formatter', 'sql beautifier', 'format sql query', 'minify sql online'],
    howItWorks: 'Tokenizes SQL clauses and operators locally to insert structured line breaks and indentation, rendering syntax-highlighted output safely with React spans.',
    instructions: [
      'Paste any raw or one-line SQL query.',
      'Choose Beautify or Minify, indentation style, and UPPERCASE keywords toggle.',
      'Copy the formatted query or download as a .SQL file.',
    ],
    features: [
      'Instant Beautify and Minify modes with live syntax-highlighted preview',
      '2-space, 4-space, and tab indentation options',
      'Zero server uploads so proprietary database schemas stay confidential',
    ],
    useCases: [
      'Cleaning up ORM-generated queries from logs for debugging',
      'Standardizing SQL scripts before pull requests and documentation',
    ],
    supportedAndLimitations: [
      'Works cleanly across Standard SQL, PostgreSQL, MySQL, and SQLite SELECT/INSERT/UPDATE/DELETE queries.',
    ],
    relatedSlugs: ['json-formatter', 'xml-formatter', 'csv-to-json'],
  }),
  defineAdvancedTool({
    slug: 'cron-expression-generator',
    name: 'Cron Expression Generator',
    category: 'developer-tools',
    popular: true,
    shortDescription: 'Build 5-field cron schedules visually, read plain-English explanations, and verify the next 8 run times.',
    intro: 'Stop guessing cron syntax for Linux servers, GitHub Actions, or Kubernetes CronJobs. Build expressions visually or start from common presets and verify the exact upcoming execution timestamps.',
    seoTitle: 'Cron Expression Generator & Explainer Free — Next Run Preview | Toolixoo',
    seoDescription: 'Build and test 5-field cron expressions visually with plain-English schedule explanations, common presets, and exact next execution times.',
    iconName: 'Clock',
    keywords: ['cron expression generator', 'crontab generator', 'cron schedule explainer', 'cron next run calculator'],
    howItWorks: 'Evaluates standard 5-field UNIX cron syntax (minute, hour, day-of-month, month, day-of-week) locally to describe the schedule in English and compute the next 8 matching timestamps.',
    instructions: [
      'Edit the 5 cron fields or click a common preset (e.g., Weekdays at 9:00 AM).',
      'Verify the human-readable description and Next 8 Scheduled Executions list.',
      'Click Copy Cron to paste directly into crontab or CI/CD workflows.',
    ],
    features: [
      'Interactive 5-field builder supporting *, ranges (-), lists (,), and steps (/)',
      'Plain-English schedule translation and 6 one-click presets',
      'Computes the next 8 exact run timestamps in your local time zone',
    ],
    useCases: [
      'Scheduling GitHub Actions workflows, database backups, and Linux crontabs',
      'Double-checking complex cron expressions before deploying to production',
    ],
    supportedAndLimitations: [
      'Uses standard 5-field UNIX cron format (minute through day-of-week; 0 = Sunday).',
    ],
    relatedSlugs: ['unix-timestamp-converter', 'regex-tester', 'time-zone-meeting-planner'],
  }),
  defineAdvancedTool({
    slug: 'color-contrast-checker',
    name: 'Color Contrast Checker (WCAG AA/AAA)',
    category: 'developer-tools',
    shortDescription: 'Check foreground and background contrast ratios against WCAG 2.1 AA/AAA rules with accessible color fixes.',
    intro: 'Design readable websites, buttons, and dashboards that meet WCAG 2.1 accessibility standards. Test any foreground and background hex pair, check Normal/Large/UI pass badges, and apply one-click accessible suggestions.',
    seoTitle: 'Color Contrast Checker — WCAG 2.1 AA & AAA Ratio Calculator | Toolixoo',
    seoDescription: 'Calculate exact WCAG 2.1 color contrast ratios for foreground and background hex colors. Instant AA/AAA pass checks and accessible color suggestions.',
    iconName: 'Eye',
    keywords: ['color contrast checker', 'wcag contrast calculator', 'aa aaa contrast check', 'accessible color checker'],
    howItWorks: 'Computes WCAG 2.1 relative luminance for sRGB hex colors and evaluates (L1 + 0.05) / (L2 + 0.05) against AA (4.5:1 / 3.0:1) and AAA (7.0:1) thresholds.',
    instructions: [
      'Pick or enter Foreground (text) and Background hex colors.',
      'Review the exact contrast ratio, live typography preview, and WCAG AA/AAA badges.',
      'Click Swap Colors or pick a one-click accessible foreground suggestion.',
    ],
    features: [
      'Exact WCAG 2.1 contrast ratio for Normal Text, Large Text, and UI Components',
      'Live typography preview box with instant Swap Colors toggle',
      'Automatic WCAG-passing foreground suggestions for your chosen background',
    ],
    useCases: [
      'Auditing brand color systems and button states for ADA/WCAG compliance',
      'Checking light-mode and dark-mode text legibility during UI design',
    ],
    supportedAndLimitations: [
      'Evaluates solid hex colors; semi-transparent overlays should be tested using their composited hex values.',
    ],
    relatedSlugs: ['color-picker', 'color-palette-generator', 'css-formatter'],
  }),

  // ===================== CATEGORY F: BUSINESS & PRODUCTIVITY TOOLS (2) =====================
  defineAdvancedTool({
    slug: 'invoice-generator',
    name: 'Invoice Generator (PDF)',
    category: 'other-tools',
    popular: true,
    shortDescription: 'Create itemized client invoices with automatic tax/discount math, multi-currency support, and crisp PDF export.',
    intro: 'Generate clean, professional PDF invoices for freelance projects and small businesses in under a minute. Add line items, GST/VAT tax, discounts, payment terms, preview live, and download a watermark-free PDF.',
    seoTitle: 'Free Invoice Generator Online — Instant PDF Invoice Maker | Toolixoo',
    seoDescription: 'Create professional PDF invoices free with business/client info, itemized billing, automatic tax & discount calculations, and instant PDF download.',
    iconName: 'Receipt',
    keywords: ['invoice generator', 'free pdf invoice maker', 'freelance invoice template', 'gst invoice generator'],
    howItWorks: 'Calculates subtotals, discounts, taxes, and grand totals dynamically in React and renders a crisp vector A4 PDF directly in your browser using pdf-lib.',
    instructions: [
      'Enter your business details, client details, invoice number, currency, and dates.',
      'Add line items with quantity and unit rate plus optional Tax % and Discount %.',
      'Verify the live invoice preview and click Download Professional PDF Invoice.',
    ],
    features: [
      'Supports USD ($), INR (₹), EUR (€), and GBP (£) currencies',
      'Automatic subtotal, discount, GST/VAT tax, and grand total calculation',
      'Instant vector PDF download with zero watermarks and zero sign-up',
    ],
    useCases: [
      'Billing freelance design, engineering, consulting, or agency clients',
      'Generating clean tax-itemized invoices for small business orders',
    ],
    supportedAndLimitations: [
      'Runs 100% locally in your browser; invoice data is not saved on a server, so download your PDF before closing the tab.',
    ],
    relatedSlugs: ['gst-calculator', 'discount-calculator', 'pdf-form-filler'],
  }),
  defineAdvancedTool({
    slug: 'time-zone-meeting-planner',
    name: 'Time Zone Meeting Planner',
    category: 'other-tools',
    popular: true,
    shortDescription: 'Compare global cities side-by-side with automatic Daylight Saving Time handling and a 24-hour overlap grid.',
    intro: 'Schedule international team calls without math mistakes or DST surprises. Add cities worldwide, pick a date and hour on the visual working-hours overlap grid, and copy a clean multi-timezone invite summary.',
    seoTitle: 'Time Zone Meeting Planner — Global Time Overlap & DST Converter | Toolixoo',
    seoDescription: 'Plan international meetings across multiple time zones with automatic Daylight Saving Time (DST) accuracy and a visual 24-hour working-hours overlap grid.',
    iconName: 'Globe',
    keywords: ['time zone meeting planner', 'world meeting time converter', 'timezone overlap finder', 'dst meeting planner'],
    howItWorks: 'Uses the browser’s native IANA Intl.DateTimeFormat time zone database for your exact selected calendar date so summer/winter Daylight Saving Time offsets are always accurate.',
    instructions: [
      'Pick your meeting date and add participant cities or time zones.',
      'Click any hour column on the 24-hour overlap grid where green working hours align.',
      'Click Copy Meeting Summary to paste into Slack, email, or calendar invites.',
    ],
    features: [
      'Automatic IANA Daylight Saving Time (DST) calculation for any date',
      'Color-coded 24-hour overlap matrix (Working / Extended / Night hours)',
      'One-click copyable multi-timezone meeting summary',
    ],
    useCases: [
      'Coordinating remote standups across India, Europe, and US coasts',
      'Booking client calls across regions with different DST transition dates',
    ],
    supportedAndLimitations: [
      'Relies on up-to-date IANA time zone rules built into modern browsers.',
    ],
    relatedSlugs: ['world-clock', 'ai-meeting-notes', 'unix-timestamp-converter'],
  }),
];

import type { ToolSeoProfile } from './types';

function makeSeo(
  title: string,
  description: string,
  whatIs: string,
  whyUse: string,
  faqs: { question: string; answer: string }[]
): ToolSeoProfile {
  return { seoTitle: title, seoDescription: description, whatIs, whyUse, faqs };
}

export const ADVANCED_SEO = {
  'chat-with-pdf': makeSeo(
    'Chat with PDF Free — AI PDF Q&A & Summary | Toolixoo',
    'Upload multi-page PDFs and ask AI questions with exact [Page N] citations and instant summaries. Fast, clean, and no account required.',
    'Chat with PDF turns multi-page PDF documents into an interactive research assistant. After extracting text page-by-page locally in your browser, our AI analyzes your document and answers questions with explicit page citations.',
    'Instead of skimming 50-page reports or legal agreements manually, you can pinpoint deadlines, figures, and clauses in seconds and verify every fact using the cited page badges.',
    [
      { question: 'Does Chat with PDF include page numbers in answers?', answer: 'Yes. The document is indexed page-by-page so answers reference exact source pages like [Page 4].' },
      { question: 'Can I summarize an entire PDF in one click?', answer: 'Yes. Click Summarize PDF after uploading to receive a structured overview covering key sections and takeaways.' },
      { question: 'What if my PDF is a scanned image?', answer: 'Scanned PDFs contain images rather than selectable text. Run your file through our PDF OCR tool first to extract the text.' },
    ]
  ),
  'ai-resume-builder': makeSeo(
    'AI Resume Builder Free — ATS PDF Templates | Toolixoo',
    'Build an ATS-friendly resume with editable sections, AI achievement bullet optimization, live preview, and watermark-free PDF download.',
    'AI Resume Builder pairs clean single-column ATS resume templates with intelligent writing assistance. Edit your summary, experience, education, and skills side-by-side with a live preview and export a vector PDF.',
    'Applicant Tracking Systems often misread complex graphic resumes. Toolixoo outputs clean, selectable-text PDFs with strong action verbs and role-relevant keywords.',
    [
      { question: 'Are the exported PDF resumes ATS-friendly?', answer: 'Yes. Every template uses clean single-column hierarchy, standard PDF fonts, and real selectable text that ATS parsers read accurately.' },
      { question: 'Can I download my resume PDF without watermarks?', answer: 'Yes. Exported PDFs are completely watermark-free and require no account sign-up.' },
      { question: 'What does AI Optimize for ATS improve?', answer: 'It polishes your summary, strengthens experience bullets with impact verbs, and suggests relevant skills for your target role.' },
    ]
  ),
  'ai-email-writer': makeSeo(
    'AI Email Writer Free — Replies & Subject Lines | Toolixoo',
    'Draft polished emails and contextual replies in Formal, Friendly, Concise, or Persuasive tones with 3 subject line options free on Toolixoo.',
    'AI Email Writer helps you compose outbound business emails or craft clear replies to incoming messages. Choose tone and length to generate ready-to-send drafts plus 3 subject line variations.',
    'Save time staring at a blank compose window while ensuring your message strikes the right professional or approachable tone for clients, hiring managers, or colleagues.',
    [
      { question: 'Can AI Email Writer reply to an email I received?', answer: 'Yes. Switch to Draft Smart Reply, paste the incoming email, add your key points, and generate a tailored response.' },
      { question: 'Which writing tones are available?', answer: 'You can switch between Formal, Friendly, Concise, and Persuasive tones as well as Short, Medium, or Detailed lengths.' },
      { question: 'Does it generate subject lines too?', answer: 'Yes. Every generation includes 3 subject line options plus a brief quick-message alternative.' },
    ]
  ),
  'ai-meeting-notes': makeSeo(
    'AI Meeting Notes Generator — Action Items | Toolixoo',
    'Convert Zoom, Meet, or Teams transcripts into structured summaries, key decisions, and owner-assigned action items. Export to Markdown or PDF.',
    'AI Meeting Notes Generator transforms messy call transcripts into clean, shareable meeting minutes with an executive summary, key discussion points, logged decisions, and an action-item table.',
    'Manual note-taking distracts from the conversation. Paste or upload a .txt, .vtt, or .srt transcript after your call and share crisp action items in seconds.',
    [
      { question: 'What transcript formats can I upload?', answer: 'You can paste plain text directly or upload .TXT, .VTT, .SRT, or .MD transcript files.' },
      { question: 'Does it identify action-item owners and deadlines?', answer: 'Yes. The AI extracts tasks into a structured table listing Task, Owner, and Due Date wherever mentioned in the transcript.' },
      { question: 'How can I export my meeting notes?', answer: 'Copy formatted Markdown with one click, download a .MD file, or export a clean printable PDF.' },
    ]
  ),
  'ai-text-summarizer': makeSeo(
    'AI Text Summarizer Free — Bullet Summaries | Toolixoo',
    'Summarize long articles, research notes, and reports into Short, Medium, or Detailed summaries and bullet-point takeaways free on Toolixoo.',
    'AI Text Summarizer condenses lengthy articles, whitepapers, and study notes while preserving essential facts, numbers, and conclusions. Toggle instantly between Bullet Points and Paragraph views.',
    'Ideal for students, researchers, and busy teams who need accurate key takeaways from dense text without losing critical context or supporting figures.',
    [
      { question: 'What summary modes are supported?', answer: 'Choose Short (2–3 sentences), Medium (balanced overview), or Detailed depth, and display output as Bullet Points or a Paragraph.' },
      { question: 'How much text can I summarize at once?', answer: 'You can paste up to 50,000 characters in a single summarization pass.' },
      { question: 'Does it show how many words were reduced?', answer: 'Yes. It displays original word count versus summary word count along with a one-sentence Key Takeaway.' },
    ]
  ),
  'ai-grammar-checker': makeSeo(
    'AI Grammar Checker & Writing Assistant Free | Toolixoo',
    'Fix grammar, spelling, and punctuation errors, rewrite sentences in Professional or Concise styles, and see clear explanations for every edit.',
    'AI Grammar & Writing Assistant reviews your writing for grammar, spelling, punctuation, and clarity issues. It returns both a minimal-edit correction and a polished stylistic rewrite with itemized explanations.',
    'Learning why a sentence was improved helps you write more clearly over time while giving you copy-ready prose immediately for essays, emails, and reports.',
    [
      { question: 'What is the difference between Fixed Text and Rewrite?', answer: 'Grammar & Spelling Fixed makes minimal surgical corrections to preserve your exact voice, while the Rewrite polishes flow and tone for your chosen style.' },
      { question: 'Does it explain the corrections it makes?', answer: 'Yes. Important edits are itemized showing the original phrase, corrected phrase, category, and clear explanation.' },
      { question: 'Which rewrite styles can I pick?', answer: 'Choose Professional, Academic, Friendly, or Concise writing styles.' },
    ]
  ),
  'pdf-ocr': makeSeo(
    'PDF OCR Online Free — Scan to Text Locally | Toolixoo',
    'Extract text from scanned image-based PDF documents using browser-local Tesseract OCR. Multi-language support and instant TXT download.',
    'PDF OCR converts image-only scanned PDFs into copyable, editable plain text using optical character recognition directly inside your browser.',
    'Keep confidential scanned contracts, receipts, and IDs completely private—every page is rendered and recognized locally without uploading files.',
    [
      { question: 'Which OCR languages are supported?', answer: 'English, Hindi (Devanagari), Spanish, French, and German are built in.' },
      { question: 'Are my scanned PDFs uploaded to a server?', answer: 'No. PDF rendering and Tesseract.js recognition run entirely inside your browser.' },
      { question: 'Does it preserve page order?', answer: 'Yes. Pages are processed sequentially and labeled cleanly with page headers in the exported .TXT output.' },
    ]
  ),
  'epub-converter': makeSeo(
    'EPUB Converter Free — EPUB to PDF, TXT & HTML | Toolixoo',
    'Convert DRM-free EPUB eBooks into clean PDFs, plain TXT files, or standalone HTML pages locally in your browser with zero uploads.',
    'EPUB Converter unpacks standard EPUB eBook archives locally, follows the book’s OPF spine order so chapters stay in sequence, and exports readable PDF, TXT, or HTML documents.',
    'Read eBooks on any device, print study chapters as paginated PDFs, or extract clean plain text without installing desktop software.',
    [
      { question: 'What output formats does EPUB Converter support?', answer: 'You can convert EPUB files into paginated PDF, plain TXT, or clean standalone HTML.' },
      { question: 'Can it convert DRM-protected eBooks?', answer: 'No. Only DRM-free EPUB 2 and EPUB 3 files can be read and converted locally.' },
      { question: 'Does it preserve chapter order?', answer: 'Yes. It parses META-INF/container.xml and the OPF spine manifest to keep chapters in exact reading order.' },
    ]
  ),
  'pdf-form-filler': makeSeo(
    'Fill & Sign PDF Online Free — Form Filler | Toolixoo',
    'Fill PDF forms, place typed text, dates, checkmarks, and drawn signatures directly on live PDF page previews, and download a signed PDF locally.',
    'PDF Sign & Form Filler lets you complete flat PDF forms and sign agreements right inside your browser. Click directly on any rendered PDF page to place fields or your handwritten signature.',
    'No printing, scanning, or uploading private contracts to third-party cloud signers—everything stays 100% local on your device.',
    [
      { question: 'How do I add my signature to a PDF?', answer: 'Select Place Signature, draw your signature on the pad, then click anywhere on the PDF page preview to stamp it.' },
      { question: 'Can I fill multiple pages in one PDF?', answer: 'Yes. Use the Prev/Next page buttons to annotate any page before downloading the final signed PDF.' },
      { question: 'Does this upload my signed contract anywhere?', answer: 'Never. All rendering and PDF saving run locally in your browser via PDF.js and pdf-lib.' },
    ]
  ),
  'markdown-to-docx': makeSeo(
    'Markdown to Word (DOCX) & HTML Converter Free | Toolixoo',
    'Convert Markdown (.md) documents into formatted Microsoft Word (.docx) files or clean standalone HTML with real-time preview locally.',
    'Markdown to Word (.DOCX) & HTML lets writers and engineers turn Markdown drafts into clean, editable Word documents or standalone HTML pages in seconds.',
    'Ideal for sharing technical specs, READMEs, and Obsidian notes with teammates who prefer Microsoft Word formatting without manual copy-pasting.',
    [
      { question: 'Does it export real editable .docx files?', answer: 'Yes. It builds genuine OpenXML .docx packages with proper Word heading styles, bold spans, and bullet lists.' },
      { question: 'Can I upload an existing .md file?', answer: 'Yes. Click Upload .MD File or paste Markdown directly into the live split editor.' },
      { question: 'Can I also export HTML?', answer: 'Yes. Click Download .HTML for a clean, styled standalone webpage.' },
    ]
  ),
  'excel-to-csv-json': makeSeo(
    'Excel to CSV & JSON Converter Free — XLSX | Toolixoo',
    'Convert Excel XLSX, XLS, and ODS spreadsheets into clean JSON, CSV, or TSV with worksheet selection and instant table preview locally.',
    'Excel to CSV & JSON Converter parses multi-sheet spreadsheets directly in your browser so you can inspect rows and export clean JSON arrays, CSV, or TSV files.',
    'Perfect for developers and analysts migrating Excel tables into APIs, databases, or BI tools without uploading business data.',
    [
      { question: 'Can I pick a specific sheet from a multi-tab Excel workbook?', answer: 'Yes. All worksheets are listed in the Sheet dropdown so you can preview and convert any tab.' },
      { question: 'Which spreadsheet formats are supported?', answer: 'It reads .xlsx, .xls, .ods, and .csv files locally.' },
      { question: 'Is my spreadsheet data sent to a server?', answer: 'No. Parsing and conversion run entirely in browser memory.' },
    ]
  ),
  'pdf-compare': makeSeo(
    'Compare PDF Files Online Free — Visual Diff | Toolixoo',
    'Compare two PDF versions visually side-by-side and highlight added or removed text page by page—100% browser-local and private.',
    'PDF Compare renders two PDF versions side-by-side and performs a page-by-page text diff so you can spot every added or removed sentence immediately.',
    'Catch subtle contract edits, policy changes, or layout shifts between document drafts without uploading sensitive files to remote servers.',
    [
      { question: 'Does PDF Compare show both visual and text differences?', answer: 'Yes. You see rendered pages side-by-side along with color-coded green additions and red removals below.' },
      { question: 'Can I export the diff report?', answer: 'Yes. Click Export Diff to download a plain-text summary of changes on the active page.' },
      { question: 'Do my PDFs stay private?', answer: 'Yes. Both files are analyzed strictly inside your browser.' },
    ]
  ),
  'heic-to-jpg': makeSeo(
    'HEIC to JPG Converter Free — Batch iPhone | Toolixoo',
    'Batch convert Apple HEIC and HEIF images to JPG or PNG with quality control and one-click ZIP download—100% private in your browser.',
    'HEIC to JPG Converter decodes iPhone and macOS HEIC/HEIF photos locally and exports universally compatible JPG or PNG files.',
    'Convert up to 20 photos in one batch and download a single ZIP archive without uploading personal photos to any server.',
    [
      { question: 'Can I convert multiple HEIC files at once?', answer: 'Yes. Drop up to 20 HEIC/HEIF photos and download them individually or together in a ZIP file.' },
      { question: 'Can I control output JPG quality?', answer: 'Yes. Use the quality slider (50%–100%) or switch to lossless PNG output.' },
      { question: 'Do my iPhone photos leave my device?', answer: 'No. Conversion runs completely locally inside your browser.' },
    ]
  ),
  'svg-to-png': makeSeo(
    'SVG to PNG Converter Free — Transparent PNG | Toolixoo',
    'Convert vector SVG files or raw SVG markup to high-resolution PNG images with custom dimensions and transparent background support.',
    'SVG to PNG Converter renders crisp raster PNG graphics from uploaded SVG files or live-edited SVG code at any resolution up to 4096px.',
    'Preserves full alpha transparency with a live checkerboard preview so icons and logos export cleanly for apps, slides, and web pages.',
    [
      { question: 'Does SVG to PNG preserve transparent backgrounds?', answer: 'Yes. Keep Transparent checked for alpha-transparent PNGs, or uncheck it to apply a custom solid background color.' },
      { question: 'Can I paste SVG code directly?', answer: 'Yes. Paste or edit SVG code in the editor to see the rendered PNG update live.' },
      { question: 'What maximum resolution is supported?', answer: 'You can set custom width and height up to 4096 × 4096 pixels.' },
    ]
  ),
  'image-to-text-ocr': makeSeo(
    'Image to Text (OCR) Online Free — Photo OCR | Toolixoo',
    'Extract editable text from JPG, PNG, and WebP images, screenshots, and receipts using free browser-local OCR with multi-language support.',
    'Image to Text (OCR) reads printed text from screenshots, scanned handouts, receipts, book pages, and photos directly in your browser using Tesseract.js optical character recognition. Copy the extracted text in one click or save it as a plain .TXT file.',
    'Manually retyping screenshots, whiteboard notes, or printed invoices wastes time and introduces typos. Toolixoo runs multi-language OCR locally on your device so sensitive documents stay private while delivering fast, copy-ready text with confidence scoring.',
    [
      { question: 'Which image formats are supported?', answer: 'JPG, JPEG, PNG, WebP, and BMP images are supported.' },
      { question: 'Which languages can it recognize?', answer: 'English, Hindi, Spanish, French, and German OCR packs are supported.' },
      { question: 'Does it show OCR accuracy confidence?', answer: 'Yes. After recognition finishes, it displays the estimated confidence percentage alongside the editable text.' },
    ]
  ),
  'photo-collage-maker': makeSeo(
    'Photo Collage Maker Free — Grid & HD Export | Toolixoo',
    'Arrange 2 to 6 photos into customizable collage templates with adjustable spacing, rounded corners, background color, and HD PNG/JPG export.',
    'Photo Collage Maker combines multiple photos into crisp grid layouts right inside your browser with live preview and instant high-resolution downloads.',
    'Create clean product showcases, before-and-after comparisons, and social media grids with zero watermarks or sign-ups.',
    [
      { question: 'How many collage templates are included?', answer: 'Six layouts are available: 2 Side-by-Side, 2 Stacked, 2×2 Grid, 3 Columns, Hero + 2, and 3×2 Grid (6 photos).' },
      { question: 'Can I adjust spacing and corner radius?', answer: 'Yes. Dedicated sliders let you control gutter spacing, rounded corners, aspect ratio, and background color live.' },
      { question: 'What export formats are available?', answer: 'Download your finished collage in high-resolution PNG or JPG format.' },
    ]
  ),
  'bulk-image-resizer': makeSeo(
    'Bulk Image Resizer Free — Batch Resize & ZIP | Toolixoo',
    'Resize up to 40 JPG, PNG, or WebP images simultaneously with aspect ratio lock, format conversion, and one-click ZIP download.',
    'Bulk Image Resizer processes entire batches of images at once using Max Width, Percentage Scale, or Exact Dimensions—all locally inside your browser.',
    'Save repetitive manual work when preparing e-commerce catalogs, blog galleries, or compressed photo folders without uploading assets.',
    [
      { question: 'How many images can I resize in one batch?', answer: 'You can upload and resize up to 40 images simultaneously and download them all as one ZIP file.' },
      { question: 'Does it maintain aspect ratio automatically?', answer: 'Yes. Both Max Width and Percentage Scale modes preserve exact original proportions without stretching.' },
      { question: 'Can I change image format during resizing?', answer: 'Yes. Export resized batches as JPG, WebP, or PNG with custom quality.' },
    ]
  ),
  'image-to-svg-converter': makeSeo(
    'Image to SVG Converter Free — PNG/JPG Trace | Toolixoo',
    'Convert PNG, JPG, and WebP logos or flat icons into scalable SVG vector paths with adjustable detail, color depth, and live preview.',
    'Image to SVG Vector Converter traces raster logos, icons, and flat graphics into layered SVG vector paths directly inside your browser.',
    'Preview original versus vectorized output side-by-side and fine-tune color layers or remove white backgrounds before downloading.',
    [
      { question: 'What types of images vectorize best?', answer: 'Simple logos, icons, badges, typography, and flat illustrations produce the sharpest SVGs. Complex photographs vectorize as artistic posterized layers.' },
      { question: 'Can I remove a white background automatically?', answer: 'Yes. Enable Remove white background to drop near-white background pixels from the generated SVG.' },
      { question: 'Are the generated SVGs scalable?', answer: 'Yes. Output files use standard SVG viewBox coordinates and <path> layers.' },
    ]
  ),
  'video-trimmer': makeSeo(
    'Video Trimmer Online Free — Cut MP4 & MOV | Toolixoo',
    'Trim MP4, WebM, and MOV video clips on a visual filmstrip timeline locally in your browser with live clip preview and zero watermarks.',
    'Video Trimmer & Cutter lets you slice exact segments out of video recordings on a frame-accurate timeline without uploading huge files to remote servers.',
    'Drag start and end handles across thumbnail filmstrips and audio waveforms, preview your cut instantly, and download a clean MP4, WebM, or MOV clip.',
    [
      { question: 'Which video formats can I trim and export?', answer: 'Upload MP4, WebM, MOV, or MKV clips and export trimmed videos as MP4, WebM, or MOV.' },
      { question: 'Does Video Trimmer add a watermark?', answer: 'Never. All trimmed videos export cleanly with zero watermarks.' },
      { question: 'Are my videos uploaded to a server?', answer: 'No. Trimming runs completely locally inside your browser.' },
    ]
  ),
  'audio-converter': makeSeo(
    'Audio Converter Online Free — MP3, WAV & OGG | Toolixoo',
    'Batch convert audio files between MP3, WAV, M4A/AAC, OGG, FLAC, and WebM locally in your browser with bitrate selection and ZIP download.',
    'Audio Converter transcodes single or multiple audio files between popular compressed and lossless formats right in your browser.',
    'Pick exact MP3/OGG/M4A bitrates (128–320 kbps), downmix to Mono when needed, preview converted audio, and download as a ZIP.',
    [
      { question: 'Which audio formats are supported?', answer: 'Export to MP3, WAV, M4A (AAC), OGG, FLAC, AIFF, or WebM from standard browser-playable audio inputs.' },
      { question: 'Can I convert multiple audio files at once?', answer: 'Yes. Batch convert up to 15 audio files and download them all in one ZIP archive.' },
      { question: 'Can I choose the MP3 bitrate?', answer: 'Yes. Select 128, 192, 256, or 320 kbps.' },
    ]
  ),
  'audio-trimmer': makeSeo(
    'Audio Trimmer Online Free — Cut MP3 & WAV | Toolixoo',
    'Trim MP3, WAV, OGG, and M4A audio clips with a live visual waveform, instant selection playback preview, and private browser-local export.',
    'Audio Trimmer decodes MP3, WAV, OGG, and M4A tracks locally and renders a detailed visual waveform so you can isolate exact start and end timestamps, audition your cut immediately, and export a clean audio clip.',
    'Trim podcast intros, cut voice memos, extract song segments for ringtones, or clean up dead silence from recordings without installing heavy desktop audio editors or uploading private voice tracks to the cloud.',
    [
      { question: 'Can I preview my trimmed section before exporting?', answer: 'Yes. Click Preview to play only the highlighted start-to-end selection.' },
      { question: 'Which export formats does Audio Trimmer support?', answer: 'Download trimmed audio as MP3, lossless WAV, OGG, or M4A.' },
      { question: 'Is my audio uploaded anywhere?', answer: 'No. Waveform rendering and trimming run 100% locally in your browser.' },
    ]
  ),
  'video-frame-extractor': makeSeo(
    'Video Frame Extractor Free — Video to JPG/PNG | Toolixoo',
    'Extract full-resolution JPG or PNG frames from MP4, WebM, or MOV videos at custom timestamps or fixed intervals with one-click ZIP download.',
    'Video Frame Extractor captures crisp still images directly from your video clips—either manually at any paused frame or automatically every N seconds.',
    'Get lossless PNG or compact JPG thumbnails at your video’s true native resolution without screenshot quality loss.',
    [
      { question: 'Can I extract frames automatically every few seconds?', answer: 'Yes. Set your desired interval in seconds and max frame count, then click Batch to capture frames automatically.' },
      { question: 'Can I download all captured frames together?', answer: 'Yes. Click Download ZIP to save every extracted frame in one archive.' },
      { question: 'What image formats are supported?', answer: 'Choose lossless PNG or high-quality JPG output.' },
    ]
  ),
  'audio-merger': makeSeo(
    'Audio Merger Online Free — Join MP3 & WAV | Toolixoo',
    'Combine multiple MP3, WAV, OGG, or M4A tracks into one audio file. Reorder clips, adjust track volume, preview merged output, and export locally.',
    'Audio Merger concatenates up to 15 audio files inside your browser with track reordering, per-track volume adjustments, and optional silence gaps.',
    'Listen to the merged mix directly in your browser before exporting a unified MP3, WAV, or OGG track.',
    [
      { question: 'Can I reorder tracks before merging?', answer: 'Yes. Use the Up and Down buttons on each track to set the exact playback sequence.' },
      { question: 'Can I adjust volume for individual tracks?', answer: 'Yes. Every track includes its own volume slider from 10% to 150%.' },
      { question: 'Can I preview the merged audio before downloading?', answer: 'Yes. After clicking Merge Tracks, an embedded audio player lets you preview the full result.' },
    ]
  ),
  'csv-to-json': makeSeo(
    'CSV to JSON Converter Online Free — Fast Tool | Toolixoo',
    'Convert CSV and TSV datasets into validated JSON arrays with auto-delimiter detection, header parsing, type coercion, and instant download.',
    'CSV to JSON Converter parses RFC-4180 CSV and TSV data cleanly in your browser and outputs validated, pretty-printed or minified JSON.',
    'Handles quoted values, embedded commas, automatic number/boolean typing, and large local files without uploading data.',
    [
      { question: 'Does it automatically detect commas, semicolons, and tabs?', answer: 'Yes. Auto delimiter mode inspects the header row and selects comma, semicolon, or tab automatically.' },
      { question: 'Can it convert numeric and boolean strings to real JSON types?', answer: 'Yes. Enable Parse numbers/booleans to output native JSON numbers, booleans, and nulls.' },
      { question: 'Is the output JSON validated?', answer: 'Yes. The converter validates the serialized output before displaying or downloading.' },
    ]
  ),
  'xml-formatter': makeSeo(
    'XML Formatter & Validator Free — Beautify XML | Toolixoo',
    'Format, beautify, minify, and validate XML documents locally with exact syntax error diagnostics and 2-space, 4-space, or tab indentation.',
    'XML Formatter & Validator checks XML well-formedness in real time and formats nested tags cleanly—or minifies them for compact transport.',
    'Essential for inspecting sitemaps, SOAP responses, Android XML layouts, and RSS feeds without exposing private payloads.',
    [
      { question: 'Does XML Formatter validate XML syntax?', answer: 'Yes. It continuously checks XML well-formedness using DOMParser and highlights exact syntax error descriptions.' },
      { question: 'Can I minify XML as well as beautify it?', answer: 'Yes. Switch between Format / Beautify (2 spaces, 4 spaces, or tabs) and Minify in one click.' },
      { question: 'Does my XML stay private?', answer: 'Yes. All parsing and formatting happen strictly in your browser.' },
    ]
  ),
  'sql-formatter': makeSeo(
    'SQL Formatter & Beautifier Online Free | Toolixoo',
    'Beautify or minify SQL queries with syntax highlighting, uppercase keyword formatting, and custom indentation—fast and browser-local.',
    'SQL Formatter turns dense one-line SQL statements into cleanly indented, syntax-highlighted queries with structured clauses.',
    'Keep internal database table names and queries confidential—everything formats locally inside your browser.',
    [
      { question: 'Does SQL Formatter support syntax highlighting?', answer: 'Yes. SQL keywords, string literals, and numeric values are highlighted in the formatted output.' },
      { question: 'Can I toggle UPPERCASE SQL keywords?', answer: 'Yes. Toggle UPPERCASE keywords on or off and pick 2 spaces, 4 spaces, or tab indentation.' },
      { question: 'Can I also minify SQL queries?', answer: 'Yes. Click Minify to collapse whitespace into a single clean line.' },
    ]
  ),
  'cron-expression-generator': makeSeo(
    'Cron Expression Generator & Explainer Free | Toolixoo',
    'Build 5-field cron schedules visually, read plain-English explanations, apply common presets, and check the next 8 scheduled execution times.',
    'Cron Expression Generator lets developers construct, edit, and verify standard 5-field UNIX cron schedules visually with instant plain-English translations and live upcoming execution timestamps.',
    'One mistyped asterisk in a production crontab can fire a billing or backup script every minute instead of once a day. Testing your schedule locally with the next 8 run times prevents costly deployment errors in Linux crontab, GitHub Actions, AWS EventBridge, and Kubernetes CronJobs.',
    [
      { question: 'Does it show when my cron job will actually run?', answer: 'Yes. It computes and displays the next 8 exact scheduled execution timestamps in your local time zone.' },
      { question: 'Which cron format does it use?', answer: 'Standard 5-field UNIX cron syntax: Minute, Hour, Day of Month, Month, Day of Week.' },
      { question: 'Are common schedule presets included?', answer: 'Yes. One-click presets include Every 5 minutes, Hourly, Daily at midnight, Weekdays at 9 AM, Weekly, and Monthly.' },
    ]
  ),
  'color-contrast-checker': makeSeo(
    'WCAG Color Contrast Checker — AA & AAA Ratio | Toolixoo',
    'Calculate WCAG 2.1 contrast ratios for foreground and background colors, check AA/AAA compliance badges, and pick accessible color fixes.',
    'Color Contrast Checker measures exact WCAG 2.1 luminance contrast between text and background colors with live typography previews and pass/fail checks.',
    'Ensure your UI buttons, body text, and dark/light themes meet AA (4.5:1) and AAA (7.0:1) accessibility standards effortlessly.',
    [
      { question: 'What WCAG contrast ratios are required for AA and AAA?', answer: 'WCAG AA requires 4.5:1 for normal text and 3.0:1 for large text/UI components; WCAG AAA requires 7.0:1 for normal text.' },
      { question: 'Does it suggest accessible color alternatives?', answer: 'Yes. It lists WCAG-passing foreground hex options for your chosen background color that you can apply in one click.' },
      { question: 'Can I swap foreground and background colors quickly?', answer: 'Yes. Click Swap Colors to test the inverted pairing instantly.' },
    ]
  ),
  'invoice-generator': makeSeo(
    'Free Invoice Generator Online — PDF Maker | Toolixoo',
    'Create professional PDF invoices with business and client details, line items, automatic tax and discount calculations, and watermark-free PDF download.',
    'Invoice Generator lets freelancers and small businesses assemble clean, itemized invoices with real-time totals and export print-ready vector PDFs.',
    'Supports USD, INR, EUR, and GBP with automatic GST/VAT tax and discount math—completely free with no login.',
    [
      { question: 'Does Invoice Generator calculate tax and discounts automatically?', answer: 'Yes. Enter Tax/GST % and Discount % to update subtotal, deductions, tax amount, and grand total live.' },
      { question: 'Which currencies are supported?', answer: 'USD ($), INR (₹), EUR (€), and GBP (£) are built in.' },
      { question: 'Are exported invoice PDFs watermark-free?', answer: 'Yes. Your downloaded PDF is clean, vector-sharp, and completely watermark-free.' },
    ]
  ),
  'time-zone-meeting-planner': makeSeo(
    'Time Zone Meeting Planner — DST Overlap Grid | Toolixoo',
    'Compare multiple world time zones with automatic Daylight Saving Time (DST) handling, a visual 24-hour overlap grid, and copyable meeting summaries.',
    'Time Zone Meeting Planner helps distributed teams find overlapping working hours across cities worldwide with guaranteed Daylight Saving Time accuracy.',
    'Click any column on the color-coded 24-hour matrix to align schedules across the US, UK, Europe, India, and Asia-Pacific and copy an instant invite summary.',
    [
      { question: 'Does Time Zone Meeting Planner handle Daylight Saving Time (DST) correctly?', answer: 'Yes. It uses the native IANA Intl.DateTimeFormat engine for your exact chosen calendar date, automatically reflecting active EST/EDT, GMT/BST, CET/CEST, and other DST shifts.' },
      { question: 'How many cities can I compare at once?', answer: 'Add as many global time zones as needed from the built-in city selector.' },
      { question: 'Can I copy the meeting times for an email or calendar invite?', answer: 'Yes. Click Copy Meeting Summary to copy a clean bulleted list of local times for every selected region.' },
    ]
  ),
} satisfies Record<string, ToolSeoProfile>;

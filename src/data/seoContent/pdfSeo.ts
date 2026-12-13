import type { ToolSeoProfile } from './types';

export type PdfToolSlug =
  | 'image-to-pdf'
  | 'pdf-merger'
  | 'pdf-splitter'
  | 'pdf-to-jpg'
  | 'pdf-compressor'
  | 'pdf-page-extractor'
  | 'pdf-page-rotator'
  | 'pdf-page-reorder'
  | 'pdf-metadata-viewer'
  | 'pdf-password-protection'
  | 'pdf-unlocker'
  | 'pdf-watermark-tool'
  | 'pdf-page-numbering'
  | 'pdf-viewer'
  | 'pdf-text-extractor'
  | 'pdf-converter';

export const PDF_SEO: Record<PdfToolSlug, ToolSeoProfile> = {
  'image-to-pdf': {
    seoTitle: 'Image to PDF Converter Online Free — JPG to PDF | Toolixoo',
    seoDescription:
      'Convert JPG, PNG, and WebP images to PDF online free in seconds. Upload up to 999 photos, reorder pages, pick A4 or Letter, and download—no signup.',
    whatIs:
      'Image to PDF combines anywhere from a single receipt photo up to 999 JPG, PNG, or WebP images into a clean, multi-page PDF document. You can reorder images before exporting, choose A4, US Letter, or original image-fit pages, and adjust page margins and orientation locally.',
    whyUse:
      'Submitting scanned assignments, expense receipts, KYC paperwork, or design lookbooks as loose image files creates messy email threads and portal rejections. Building a single ordered PDF directly in your browser keeps sensitive paperwork completely private.',
    faqs: [
      {
        question: 'How many images can I combine into a single PDF?',
        answer:
          'The workspace supports batches up to 999 images per PDF. For very large batches of high-resolution phone photos, keeping individual photos reasonably sized helps your browser assemble the file faster.',
      },
      {
        question: 'Should I choose A4, US Letter, or Auto Fit page size?',
        answer:
          'Choose A4 for international and academic submissions, US Letter for North American office printing, or Auto Fit when you want each PDF page to match the exact aspect ratio of its photo with zero white borders.',
      },
      {
        question: 'Can I rearrange photo order before generating the PDF?',
        answer:
          'Yes. After dropping your photos into the queue, move individual items up or down or remove accidental selections before clicking Convert to PDF.',
      },
      {
        question: 'Are PNG screenshots and WebP images supported alongside JPG?',
        answer:
          'Yes. JPG and PNG files embed directly via pdf-lib, and WebP images are cleanly transcoded inside your browser canvas before embedding.',
      },
      {
        question: 'Will Toolixoo stamp a logo or watermark onto my finished PDF?',
        answer:
          'Never. Your downloaded PDF contains only your selected images and page formatting with zero watermarks or branding pages.',
      },
    ],
  },

  'pdf-merger': {
    seoTitle: 'Merge PDF Files Online Free — Up to 999 Pages | Toolixoo',
    seoDescription:
      'Combine multiple PDF files into one ordered document up to 999 pages directly in your browser. Reorder files, check page counts, and download cleanly.',
    whatIs:
      'PDF Merger joins two or more PDF documents into a single seamless file directly inside your browser using client-side pdf-lib. It displays each file’s verified page count and byte size so you can arrange documents in exact order before merging.',
    whyUse:
      'Office teams constantly combine cover letters with resumes, monthly invoices with receipts, or separate chapter drafts into one distributable packet. Merging locally eliminates the risk of uploading confidential HR, legal, or financial documents to unknown servers.',
    faqs: [
      {
        question: 'Does merging PDFs keep original text selectable and searchable?',
        answer:
          'Yes. Because pdf-lib copies native vector page objects rather than converting pages to images, all selectable text, crisp vector charts, and original page quality remain intact.',
      },
      {
        question: 'What is the maximum page count supported when merging PDFs?',
        answer:
          'You can combine multiple PDFs totaling up to 999 pages in one session, with live file size and page counters updating as you add or reorder files.',
      },
      {
        question: 'Can I merge PDFs that have mixed portrait and landscape pages?',
        answer:
          'Yes. Every page retains its own native dimensions and orientation inside the merged output document.',
      },
      {
        question: 'Why did one of my PDFs fail to load into the merger?',
        answer:
          'Password-protected or DRM-encrypted PDFs cannot be merged until unlocked. If you are authorized to edit the file, remove its password first with the PDF Unlocker tool.',
      },
    ],
  },

  'pdf-splitter': {
    seoTitle: 'Split PDF Online Free — Extract Custom Ranges | Toolixoo',
    seoDescription:
      'Split any PDF up to 999 pages into custom page ranges or separate single-page files locally. Fast browser-based PDF splitting with zero uploads.',
    whatIs:
      'PDF Splitter divides large PDF documents into smaller focused files inside your browser. Specify exact page ranges such as 1-3, 5, 8-12 to pull out targeted sections, or split every page into individual PDFs for separate distribution.',
    whyUse:
      'Sending a 60-page handbook when a colleague only needs a 3-page appendix wastes time and leaks unnecessary information. Splitting locally lets finance, legal, and operations teams isolate exact pages instantly without uploading internal files.',
    faqs: [
      {
        question: 'How do I format custom page ranges when splitting a PDF?',
        answer:
          'Enter comma-separated page numbers and hyphenated ranges such as 1-4, 7, 10-15. The workspace validates every range against the document’s actual page count before exporting.',
      },
      {
        question: 'Will splitting a PDF lower text sharpness or print quality?',
        answer:
          'No. Pages are copied structurally at native vector precision, keeping fonts, tables, and embedded images identical to the source document.',
      },
      {
        question: 'Can I split every page of a multi-page invoice batch into separate PDFs?',
        answer:
          'Yes. Switch to Split Every Page mode to generate individual single-page PDFs from your uploaded file.',
      },
      {
        question: 'Is there a page limit for splitting PDF documents?',
        answer:
          'PDF Splitter supports standard unencrypted documents up to 999 pages right inside browser memory.',
      },
    ],
  },

  'pdf-to-jpg': {
    seoTitle: 'PDF to JPG Converter Online Free — High Res | Toolixoo',
    seoDescription:
      'Convert PDF pages to sharp high-res JPG images free in your browser. Preview every page, choose DPI quality, and download as JPG or ZIP—no sign-up.',
    whatIs:
      'PDF to JPG renders pages from any PDF file into sharp JPEG images using Mozilla PDF.js locally inside your browser. You can inspect live page thumbnails, control output scale and JPEG quality, and save individual pages or a complete ZIP archive.',
    whyUse:
      'Presentations, messaging apps, CMS blog posts, and design reviews often accept image files where PDF embeds are awkward or unsupported. Rendering locally turns flyers, slides, and invoices into shareable JPGs with full privacy.',
    faqs: [
      {
        question: 'How do I get sharper text when converting PDF pages to JPG?',
        answer:
          'Select a higher render scale (such as 2x) and keep JPEG quality at 85% or higher before starting the conversion so small body text and spreadsheet numbers stay crisp.',
      },
      {
        question: 'Can I download all converted PDF pages at once?',
        answer:
          'Yes. After rendering finishes, you can download any single page image or click Download All as ZIP to bundle every converted page cleanly.',
      },
      {
        question: 'Does PDF to JPG work on scanned PDFs as well as digital ones?',
        answer:
          'Yes. Both text-based digital PDFs and image-scanned documents render faithfully through PDF.js onto high-resolution HTML5 canvases.',
      },
      {
        question: 'Why does rendering a 50-page PDF at high scale take a few seconds?',
        answer:
          'Each page is rasterized locally on your device CPU/GPU rather than on a remote server, protecting document privacy while scaling smoothly across modern laptops and phones.',
      },
    ],
  },

  'pdf-compressor': {
    seoTitle: 'Compress PDF to Smaller Size Online Free | Toolixoo',
    seoDescription:
      'Shrink large PDF files online free with Light lossless, Balanced, or Strong compression. See exact before/after size savings—instant, zero uploads.',
    whatIs:
      'PDF Compressor reduces bulky PDF file sizes directly inside your browser using three transparent tiers: Light lossless structural optimization, Balanced image recompression, and Strong maximum size reduction with clear before-and-after byte metrics.',
    whyUse:
      'Email gateways, tender portals, and university upload forms commonly enforce strict 2 MB, 5 MB, or 10 MB PDF ceilings. Choosing the right local compression tier lets you shrink scanned packets quickly without handing sensitive contracts to third-party servers.',
    faqs: [
      {
        question: 'What is the difference between Light, Balanced, and Strong PDF compression?',
        answer:
          'Light mode optimizes PDF object streams via pdf-lib while keeping all vector text selectable. Balanced and Strong modes rasterize pages with PDF.js and re-encode compressed JPEG pages to achieve dramatic byte reductions on image-heavy scans.',
      },
      {
        question: 'Will text remain selectable after compressing a PDF?',
        answer:
          'Text stays 100% selectable in Light mode. In Balanced and Strong modes, pages are flattened into optimized JPEG streams to maximize size reduction, which works best for scans and visual brochures.',
      },
      {
        question: 'Why did Light mode reduce my PDF by only a small percentage?',
        answer:
          'If a PDF was already exported cleanly with compressed object streams or consists mainly of high-resolution scanned photos, switch to Balanced or Strong mode for noticeably smaller output.',
      },
      {
        question: 'Can I inspect the exact file size savings before saving?',
        answer:
          'Yes. After processing completes, the workspace displays original size, compressed size, and percentage saved so you can compare modes before downloading.',
      },
    ],
  },

  'pdf-page-extractor': {
    seoTitle: 'Extract PDF Pages Online Free — Fast & Private | Toolixoo',
    seoDescription:
      'Visually select exact PDF pages or use All, Odd, and Even presets to export a new clean PDF. Fast client-side PDF page extraction with zero uploads.',
    whatIs:
      'PDF Page Extractor displays every page number in your uploaded PDF as an interactive selection grid so you can cherry-pick exact pages—or toggle All, Odd, and Even presets—and save them into a clean standalone PDF.',
    whyUse:
      'When preparing executive summaries, extracting signature pages from long leases, or pulling study sheets out of textbooks, visual click-to-select extraction is faster and less error-prone than manually typing range expressions.',
    faqs: [
      {
        question: 'How is PDF Page Extractor different from PDF Splitter?',
        answer:
          'PDF Page Extractor focuses on clicking individual page numbers or Odd/Even presets to build one concise PDF containing only your picked pages, whereas PDF Splitter excels at typing multi-range splits or breaking every page into separate files.',
      },
      {
        question: 'Can I extract only odd or even pages from a duplex scan?',
        answer:
          'Yes. Click the Odd or Even preset button above the page grid to highlight every alternating page instantly and export them together.',
      },
      {
        question: 'Does extracting pages alter hyperlinks, fonts, or vector diagrams?',
        answer:
          'No. Pages are copied intact with pdf-lib, preserving crisp typography, selectable text, and vector layouts.',
      },
      {
        question: 'Does my original PDF file get modified?',
        answer:
          'No. Your source file stays untouched on your device and Toolixoo downloads a brand-new PDF containing only your chosen pages.',
      },
    ],
  },

  'pdf-page-rotator': {
    seoTitle: 'Rotate PDF Pages Online Free — 90°, 180° | Toolixoo',
    seoDescription:
      'Fix sideways or upside-down PDF pages permanently in your browser. Rotate all pages together or adjust individual pages by 90, 180, or 270 degrees.',
    whatIs:
      'PDF Page Rotator permanently updates the orientation metadata of any page—or every page at once—inside a PDF document. Rotate sideways tables or upside-down scans in 90-degree increments and save a properly aligned PDF locally.',
    whyUse:
      'Viewing a sideways scan in a PDF reader only turns it temporarily; when you email it to a client or manager, it opens sideways again. Permanently saving the rotation fixes the document once for every viewer and printer.',
    faqs: [
      {
        question: 'Will the rotated pages stay upright in Adobe Acrobat and Chrome?',
        answer:
          'Yes. The tool writes standard rotation angles directly into each page’s PDF dictionary so every PDF viewer, browser, and office printer displays the corrected orientation permanently.',
      },
      {
        question: 'Can I rotate just one landscape chart without rotating the rest of the report?',
        answer:
          'Yes. Use the per-page rotation controls to turn individual pages independently, or use the batch toolbar to rotate every page together.',
      },
      {
        question: 'Does rotating a PDF reduce image quality or file clarity?',
        answer:
          'Not at all. Structural PDF rotation changes only page angle flags without re-encoding images or rasterizing text.',
      },
      {
        question: 'What if I accidentally rotate a page too far?',
        answer:
          'Keep clicking to step around 90°, 180°, 270°, and back to 0°, or click Reset before saving to restore original page angles.',
      },
    ],
  },

  'pdf-page-reorder': {
    seoTitle: 'Reorder & Organize PDF Pages Online Free | Toolixoo',
    seoDescription:
      'Rearrange PDF pages, reverse page order, or delete blank pages free in your browser. Instant lossless PDF export with zero uploads and no sign-up.',
    whatIs:
      'PDF Page Reorder gives you full control over your document’s page sequence without rebuilding the original source file. Move pages up or down, reverse back-to-front scanner stacks, delete unwanted blank divider sheets, and export the reorganized PDF locally.',
    whyUse:
      'Automatic document feeders often scan sheets in reverse order or insert blank back pages. Reordering and deleting pages in your browser turns chaotic scans into client-ready packets in under a minute.',
    faqs: [
      {
        question: 'How do I fix a PDF that was scanned back-to-front?',
        answer:
          'Upload the document and click Reverse Order once to flip the entire page sequence from last-to-first into proper reading order, then export.',
      },
      {
        question: 'Can I delete blank pages while rearranging the rest?',
        answer:
          'Yes. Click the remove control on any blank or duplicate page row before exporting your reorganized PDF.',
      },
      {
        question: 'What happens if I make a mistake while reordering pages?',
        answer:
          'Click Reset to immediately restore every original page in its initial sequence without needing to re-upload your PDF.',
      },
      {
        question: 'Does reordering pages change file size or text searchability?',
        answer:
          'No. Pages are transferred structurally via pdf-lib, preserving original text searchability, fonts, and layout dimensions.',
      },
    ],
  },

  'pdf-metadata-viewer': {
    seoTitle: 'PDF Metadata Viewer & Editor Online Free | Toolixoo',
    seoDescription:
      'View, edit, or strip hidden PDF Title, Author, Subject, Keywords, and Creator metadata free in your browser. Protect document privacy—no uploads.',
    whatIs:
      'PDF Metadata Viewer reads the internal Info dictionary of any PDF file—displaying Title, Author, Subject, Keywords, Creator, Producer, and creation dates—and lets you update fields for SEO or clear all metadata completely before distributing the file.',
    whyUse:
      'PDFs exported from Word, Google Docs, or Canva frequently carry personal usernames, internal template names, or outdated titles that show up in browser tabs and search results. Scrubbing or polishing metadata locally keeps published reports professional and private.',
    faqs: [
      {
        question: 'Why does a PDF open with the wrong title in browser tabs?',
        answer:
          'Browsers display the internal PDF Title metadata field rather than the filename. Updating the Title field here fixes how your PDF appears in tabs, bookmarks, and search results.',
      },
      {
        question: 'How do I remove my personal name from a PDF Author field?',
        answer:
          'Upload the PDF, clear the Author field (or click Clear All Metadata to wipe every property), and click Save Updated PDF.',
      },
      {
        question: 'Does editing PDF metadata alter page formatting or visual content?',
        answer:
          'No. Only the PDF Info dictionary properties are modified; every page, image, and font inside the document remains untouched.',
      },
      {
        question: 'Why are some metadata dates shown as blank?',
        answer:
          'Not all PDF generators populate every optional property. Blank fields simply mean the original authoring tool omitted that tag.',
      },
    ],
  },

  'pdf-password-protection': {
    seoTitle: 'Password Protect PDF Online Free — Encrypt PDF | Toolixoo',
    seoDescription:
      'Lock and password-protect PDF files free in your browser with RC4-128 encryption. Secure invoices, IDs, and statements privately with zero uploads.',
    whatIs:
      'PDF Password Protection encrypts unencrypted PDF documents directly in browser memory using RC4-128 PDF security, requiring a user-defined password before anyone can open and view the file.',
    whyUse:
      'Emailing payroll summaries, tax filings, bank statements, or signed agreements without a password exposes sensitive records if forwarded accidentally. Encrypting PDFs locally ensures neither your document nor your password is ever transmitted over the internet.',
    faqs: [
      {
        question: 'Is my chosen PDF password sent to Toolixoo servers?',
        answer:
          'Never. Both the PDF file and the password you type stay strictly inside your local browser tab during encryption.',
      },
      {
        question: 'Will standard PDF readers ask for the password after encrypting?',
        answer:
          'Yes. Adobe Acrobat, Chrome, Edge, Safari, and macOS Preview will all prompt for the exact password before rendering the document.',
      },
      {
        question: 'Can Toolixoo recover my PDF if I forget the password?',
        answer:
          'No. Because encryption runs locally and nothing is stored anywhere, keep a safe copy of your password in a password manager or retain your original unencrypted backup.',
      },
      {
        question: 'What makes a strong password for sensitive financial PDFs?',
        answer:
          'Use at least 12 characters combining uppercase letters, lowercase letters, numbers, and symbols—or generate one locally with our Password Generator.',
      },
    ],
  },

  'pdf-unlocker': {
    seoTitle: 'Unlock PDF Online Free — Authorized Files Only | Toolixoo',
    seoDescription:
      'Remove password prompts from PDF files you own or are authorized to edit by entering your password. Fast, free, and 100% browser-local—no uploads.',
    whatIs:
      'PDF Unlocker strips password prompts from encrypted PDF documents when you provide the authorized password. Once decrypted locally in browser memory, it exports a clean unlocked copy that can be merged, printed, or archived without repeated password entry.',
    whyUse:
      'Monthly bank statements, utility bills, and vendor invoices often arrive password-locked, preventing accountants and individuals from merging them into tax folders or uploading them to expense portals. Unlocking authorized files locally saves tedious manual work safely.',
    faqs: [
      {
        question: 'Can this tool crack or bypass an unknown PDF password?',
        answer:
          'No. PDF Unlocker only decrypts files when you supply the valid authorized password. It does not brute-force or circumvent unauthorized access controls.',
      },
      {
        question: 'Why would I unlock a PDF if I already know its password?',
        answer:
          'Many archiving systems, accounting platforms, and PDF merger tools reject password-protected PDFs. Removing the prompt lets you combine statements or store them in an already-encrypted team drive.',
      },
      {
        question: 'Are my confidential bank statements uploaded during unlocking?',
        answer:
          'No. Both the encrypted PDF and the password you enter are processed solely inside your local browser session.',
      },
      {
        question: 'Will the unlocked PDF keep its original layout and text?',
        answer:
          'Yes. The unlocked copy preserves your document pages cleanly so you can view, archive, or print without re-entering the password.',
      },
    ],
  },

  'pdf-watermark-tool': {
    seoTitle: 'Add Watermark to PDF Online Free — Stamp Pages | Toolixoo',
    seoDescription:
      'Stamp diagonal or centered text watermarks on every PDF page free in your browser. Customize text, size, opacity, angle, and color—zero uploads.',
    whatIs:
      'PDF Watermark Tool draws crisp vector text stamps—such as CONFIDENTIAL, DRAFT, SAMPLE, or your company name—across every page of a PDF document directly inside your browser using pdf-lib.',
    whyUse:
      'Sharing pre-release proposals, sample contracts, or internal drafts without clear status stamps invites confusion and unauthorized redistribution. Vector PDF watermarking adds sharp, unpixelated stamps across multi-page files in seconds.',
    faqs: [
      {
        question: 'Does the watermark appear on every page of a multi-page PDF?',
        answer:
          'Yes. The stamp is automatically positioned relative to each page’s dimensions so mixed portrait and landscape pages stay balanced throughout the entire document.',
      },
      {
        question: 'Will adding a text watermark blur the underlying PDF text?',
        answer:
          'No. The watermark is embedded as native vector text at your chosen opacity rather than rasterizing the page, keeping all original text crisp and selectable.',
      },
      {
        question: 'What opacity and angle work best for "CONFIDENTIAL" or "DRAFT" stamps?',
        answer:
          'A 45-degree diagonal angle at 20% to 35% opacity in slate gray or muted red signals document status unmistakably without obstructing tables or paragraphs underneath.',
      },
      {
        question: 'Can I customize the watermark color and font size?',
        answer:
          'Yes. Adjust text wording, font size, color, rotation angle, and transparency before clicking Apply Watermark to download your stamped PDF.',
      },
    ],
  },

  'pdf-page-numbering': {
    seoTitle: 'Add Page Numbers to PDF Online Free — Custom | Toolixoo',
    seoDescription:
      'Insert clean header or footer page numbers (1, 1 / N, Page 1 of N) onto every PDF page in your browser. Choose left, center, or right alignment locally.',
    whatIs:
      'PDF Page Numbering stamps clean, vector-sharp page numbers into the top or bottom margin of every page in a PDF. Pick from formats like "1", "1 / 12", or "Page 1 of 12", choose left, center, or right alignment, and optionally start numbering from a custom offset.',
    whyUse:
      'When you merge reports, invoices, and appendices from different departments into one PDF packet, page numbers are either missing or mismatched. Adding uniform running numbers right before distribution makes printed handouts and digital reviews easy to reference.',
    faqs: [
      {
        question: 'Which page numbering formats are available?',
        answer:
          'You can stamp bare numerals (1, 2, 3), compact slash notation (1 / 10), or formal full labels (Page 1 of 10) in clean readable typography.',
      },
      {
        question: 'Can I skip numbering a cover page or start from a custom page number?',
        answer:
          'Yes. Adjust the starting number or skip-first-page option when your document begins with a title sheet or continues from an earlier section.',
      },
      {
        question: 'Where on the page can I place the page numbers?',
        answer:
          'Choose any of six standard publishing positions: top-left, top-center, top-right, bottom-left, bottom-center, or bottom-right.',
      },
      {
        question: 'Does adding page numbers increase the PDF file size significantly?',
        answer:
          'Barely at all. Because page numbers are drawn with built-in standard PDF vector fonts, they add only a few kilobytes while staying razor sharp at any zoom level.',
      },
    ],
  },

  'pdf-viewer': {
    seoTitle: 'Online PDF Viewer — Fast Local Document Reader | Toolixoo',
    seoDescription:
      'Open, zoom, and read local PDF files directly in your browser without installing software. Crisp PDF.js page rendering with zero file uploads.',
    whatIs:
      'PDF Viewer is a lightweight, distraction-free browser reader powered by Mozilla PDF.js. Open any local PDF to inspect page count, navigate pages with previous/next controls, and zoom in or out smoothly without leaving your workspace.',
    whyUse:
      'Quickly verifying a newly merged packet, checking print margins on a shared computer, or reading a downloaded manual should not require launching heavy desktop PDF suites or uploading private files to cloud document viewers.',
    faqs: [
      {
        question: 'Does the PDF Viewer upload my file to display it?',
        answer:
          'No. The document is read directly from your device into local browser memory and rendered canvas-by-canvas using Mozilla PDF.js.',
      },
      {
        question: 'Can I zoom in to inspect small invoice figures or blueprints?',
        answer:
          'Yes. Use the zoom controls in the viewer toolbar to scale pages up or down smoothly while keeping text and lines sharp.',
      },
      {
        question: 'What happens if I open a multi-page PDF with 100+ pages?',
        answer:
          'Pages render on demand as you navigate so even large manuals stay responsive without freezing your browser tab.',
      },
      {
        question: 'Can I view password-protected PDFs here?',
        answer:
          'Standard unencrypted PDFs open immediately. If a file is password-locked and you have authorization, unlock it first using the PDF Unlocker tool.',
      },
    ],
  },

  'pdf-text-extractor': {
    seoTitle: 'Extract Text from PDF Online Free — PDF to TXT | Toolixoo',
    seoDescription:
      'Extract selectable text page-by-page from any PDF locally in your browser. Copy clean text or download a .txt file with zero uploads or sign-up.',
    whatIs:
      'PDF Text Extractor pulls embedded text streams page-by-page out of digital PDF documents using Mozilla PDF.js right inside your browser. Inspect extracted content with page separators, copy it in one click, or save a clean plain-text `.txt` file.',
    whyUse:
      'Copying multi-page text manually from a PDF reader often breaks across page boundaries and grabs unwanted formatting. Extracting raw text locally gives researchers, writers, and analysts clean content ready for editing, quoting, or data parsing.',
    faqs: [
      {
        question: 'Will PDF Text Extractor read text from scanned image-only PDFs?',
        answer:
          'It extracts embedded digital text layers present in standard PDFs. Pure camera scans without an embedded OCR text layer contain pixel images rather than text characters, so they will return empty pages.',
      },
      {
        question: 'Can I download the extracted text as a .txt file?',
        answer:
          'Yes. After extraction finishes, copy the full text to your clipboard or click Download .TXT to save a clean UTF-8 text file immediately.',
      },
      {
        question: 'Does it label which page each block of text came from?',
        answer:
          'Yes. Extracted pages are separated clearly so you can trace quotes, figures, and citations back to their exact source page.',
      },
      {
        question: 'Is there any limit on how many times I can extract text?',
        answer:
          'No. Because extraction runs locally inside your browser, you can process as many unencrypted PDFs as you need with zero daily quotas.',
      },
    ],
  },

  'pdf-converter': {
    seoTitle: 'All-in-One PDF Converter — Word, Excel, PPT & PNG | Toolixoo',
    seoDescription:
      'Convert Word (DOCX/DOC), Excel (XLSX/CSV), PowerPoint (PPTX), HTML, Text, and PNG to or from PDF online free in one browser-local tool with zero uploads.',
    whatIs:
      'Toolixoo PDF Converter combines 8 essential document format converters inside one fast, browser-local workspace: Word to PDF, PDF to Word (DOCX/DOC), Excel/CSV to PDF, PDF to Excel (XLSX/CSV), PowerPoint (PPTX) to PDF, PDF to PowerPoint, PDF to lossless HD PNG, and HTML/Markdown/Text to PDF.',
    whyUse:
      'Instead of hopping across separate ad-heavy websites that upload confidential resumes, invoices, and reports to remote servers, Toolixoo lets you switch between every major document format in one click—completely locally and watermark-free.',
    faqs: [
      {
        question: 'Which file formats can I convert to and from PDF here?',
        answer:
          'You can convert Word (.docx, .doc, .rtf, .txt), Excel (.xlsx, .xls, .csv, .ods), PowerPoint (.pptx), and HTML/Markdown files into PDF, and convert PDFs back into editable Word (.docx/.doc), Excel (.xlsx/.csv), PowerPoint (.pptx), or lossless HD PNG images.',
      },
      {
        question: 'Does PDF Converter support Hindi and non-English Unicode text?',
        answer:
          'Yes. Whenever Devanagari/Hindi or other non-Latin Unicode scripts are detected during document-to-PDF conversion, Toolixoo automatically uses high-DPI full-Unicode rendering so every character displays accurately.',
      },
      {
        question: 'Are my documents uploaded to a cloud server?',
        answer:
          'No. Every conversion runs locally inside your browser tab using client-side document libraries so sensitive resumes, statements, and presentations stay on your device.',
      },
      {
        question: 'Can I convert scanned PDFs to Word or PowerPoint?',
        answer:
          'Yes. In PDF to Word you can select Layout Visual + Text Mode to preserve scanned pages cleanly, and PDF to PowerPoint / PDF to PNG render every page at crisp HD resolution.',
      },
    ],
  },
};

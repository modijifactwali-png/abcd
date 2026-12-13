import type { CategoryId, ToolFAQ, ToolSlug } from './toolsCatalog';
import type { ExamPhotoPresetId } from '../tools/image/PassportPhotoMakerTool';
import type { ExamFolderId } from '../tools/calculators/NegativeMarkingCalculatorTool';

export type PresetEngineConfig =
  | {
      kind: 'image-kb';
      targetKb: number;
      presetLabel: string;
    }
  | {
      kind: 'exam-photo';
      initialPresetId: ExamPhotoPresetId;
      allowedPresetIds?: ExamPhotoPresetId[];
    }
  | {
      kind: 'pdf-kb';
      targetKb: number;
      initialLevel: 'balanced' | 'strong';
    }
  | {
      kind: 'exam-score';
      initialFolder: ExamFolderId;
      initialPresetId: string;
    };

export interface PresetPageDef {
  slug: string;
  path: string;
  name: string;
  shortLabel: string;
  badge: string;
  group: 'image-size' | 'exam-photo' | 'pdf-size' | 'exam-score';
  category: CategoryId;
  parentToolSlug: ToolSlug;
  seoTitle: string; // <= 60 chars
  seoDescription: string; // 120-160 chars
  h1: string;
  intro: string;
  quickSpecs: Array<{ label: string; value: string }>;
  instructions: string[];
  features: string[];
  faqs: ToolFAQ[];
  relatedPresetSlugs: string[];
  engine: PresetEngineConfig;
}

export const PRESET_PAGES: PresetPageDef[] = [
  // =========================================================================
  // 1. IMAGE TARGET-SIZE PRESETS (20KB, 50KB, 100KB, 200KB)
  // =========================================================================
  {
    slug: 'compress-image-to-20kb',
    path: '/compress-image-to-20kb/',
    name: 'Compress Image to 20KB',
    shortLabel: 'Image to 20KB',
    badge: 'Signatures & Forms',
    group: 'image-size',
    category: 'image-tools',
    parentToolSlug: 'image-compressor',
    seoTitle: 'Compress Image to 20KB Online Free (JPG/PNG) | Toolixoo',
    seoDescription:
      'Compress signature or passport photo to 20KB online for SSC, UPSC, RRB & Indian exam forms. Exact target-KB browser compression with zero uploads.',
    h1: 'Compress Image to 20KB Online Free',
    intro:
      'Reduce scanned signatures, thumb impressions, and small portal images under 20KB in seconds. Pre-configured to 20KB JPEG target mode with binary-search quality tuning—100% browser-local.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 20 KB' },
      { label: 'Best For', value: 'SSC / IBPS / RRB Signatures' },
      { label: 'Output Format', value: 'JPG (.jpg) / WebP' },
      { label: 'Privacy', value: 'Zero Server Uploads' },
    ],
    instructions: [
      'Drop or choose your JPG, PNG, or WebP signature or photo in the upload box above.',
      'Toolixoo automatically runs binary-search compression to bring the file cleanly at or under 20KB.',
      'Inspect the before-and-after preview and verify the compressed size in KB.',
      'Click Download Compressed Image and upload directly to your exam or portal form.',
    ],
    features: [
      'Pre-set to 20KB Target File Size mode—no manual trial-and-error.',
      'Preserves legible dark ink strokes on scanned white-paper signatures.',
      'Proportionally scales down huge smartphone photos only if required to stay below 20KB.',
      'Works completely offline inside your browser once loaded.',
    ],
    faqs: [
      {
        question: 'How do I compress my signature between 10KB and 20KB for SSC or IBPS forms?',
        answer:
          'Upload your cropped signature image here. Because Target File Size is pre-set to 20KB, Toolixoo searches for the highest JPEG quality under 20KB—typically producing a crisp 14KB–19KB JPG that passes SSC, IBPS, and RRB portals on the first try.',
      },
      {
        question: 'Why did my 3MB phone photo still fit under 20KB?',
        answer:
          'Toolixoo first optimizes JPEG quality and then steps down oversized pixel dimensions proportionally so even a 12-megapixel camera image compresses smoothly under 20KB without heavy blur.',
      },
      {
        question: 'Are my signature or ID photos uploaded to any server?',
        answer:
          'No. All compression happens locally in your browser memory via HTML5 Canvas—your personal documents never leave your phone or laptop.',
      },
    ],
    relatedPresetSlugs: ['compress-image-to-50kb', 'ssc-photo-signature-resizer', 'compress-image-to-100kb'],
    engine: { kind: 'image-kb', targetKb: 20, presetLabel: '20KB Signature & Portal Preset' },
  },
  {
    slug: 'compress-image-to-50kb',
    path: '/compress-image-to-50kb/',
    name: 'Compress Image to 50KB',
    shortLabel: 'Image to 50KB',
    badge: 'SSC & UPSC Photo',
    group: 'image-size',
    category: 'image-tools',
    parentToolSlug: 'image-compressor',
    seoTitle: 'Compress Image to 50KB Online Free (JPG/PNG) | Toolixoo',
    seoDescription:
      'Compress passport photo to 50KB online free for SSC CGL, CHSL, GD, UPSC & banking exam portals. Instant browser-local JPG compression with zero upload.',
    h1: 'Compress Image to 50KB Online Free',
    intro:
      'Meet the strict 20KB–50KB photograph upload requirement used by SSC, UPSC, SBI, IBPS, and state recruitment portals. Opens pre-locked to 50KB Target File Size mode for crisp, rejection-free JPG exports.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 50 KB' },
      { label: 'Best For', value: 'SSC / UPSC / Banking Photos' },
      { label: 'Output Format', value: 'JPG (.jpg) / WebP' },
      { label: 'Processing', value: '100% On-Device' },
    ],
    instructions: [
      'Upload your passport photograph (JPG, PNG, or WebP) into the workspace.',
      'Toolixoo automatically targets 50KB using binary-search JPEG quality optimization.',
      'Preview sharpness and confirm the exact output size is between 20KB and 50KB.',
      'Download the ready-to-upload JPG or chain directly into Image Resizer or Image to PDF.',
    ],
    features: [
      'Pre-configured for Indian government exam photo limits (20KB–50KB).',
      'Maximizes facial sharpness at the highest quality that fits under 50KB.',
      'Supports instant switching to 20KB, 100KB, or custom KB limits.',
      'Zero watermarks, zero login, and completely private browser execution.',
    ],
    faqs: [
      {
        question: 'Does this keep my photo between 20KB and 50KB for SSC portals?',
        answer:
          'Yes. Because binary search finds the highest quality that fits at or below 50KB, photos typically land in the sweet spot of 38KB–49KB—safely above the 20KB minimum and below the 50KB maximum.',
      },
      {
        question: 'Should I use JPG or WebP for government exam forms?',
        answer:
          'Always use JPG (.jpg) for SSC, UPSC, NTA, and banking forms. Toolixoo pre-selects JPG automatically on this preset page.',
      },
      {
        question: 'Need exact 3.5 × 4.5 cm dimensions too?',
        answer:
          'Use our dedicated SSC Photo & Signature Resizer preset to crop to exact 3.5 × 4.5 cm pixels and compress under 50KB in a single step.',
      },
    ],
    relatedPresetSlugs: ['ssc-photo-signature-resizer', 'compress-image-to-20kb', 'compress-image-to-100kb'],
    engine: { kind: 'image-kb', targetKb: 50, presetLabel: '50KB Exam Photo Preset' },
  },
  {
    slug: 'compress-image-to-100kb',
    path: '/compress-image-to-100kb/',
    name: 'Compress Image to 100KB',
    shortLabel: 'Image to 100KB',
    badge: 'Most Popular',
    group: 'image-size',
    category: 'image-tools',
    parentToolSlug: 'image-compressor',
    seoTitle: 'Compress Image to 100KB Online Free (JPG/PNG) | Toolixoo',
    seoDescription:
      'Compress any JPG, PNG, or WebP image to 100KB online free without losing sharpness. Exact binary-search KB compression directly in your browser.',
    h1: 'Compress Image to 100KB Online Free',
    intro:
      'Shrink high-resolution photos, certificates, and ID scans to under 100KB without muddy compression artifacts. Pre-configured to exact 100KB target mode for college portals, visa uploads, and job applications.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 100 KB' },
      { label: 'Best For', value: 'NTA / Visa / Portal Uploads' },
      { label: 'Algorithm', value: 'Binary-Search Quality' },
      { label: 'Max Input', value: 'Up to 25 MB' },
    ],
    instructions: [
      'Drop or pick any JPG, PNG, or WebP image up to 25 MB.',
      'Toolixoo automatically searches for the highest visual quality at or under 100KB.',
      'Compare original vs compressed size and dimensions side-by-side.',
      'Download your compressed file or send it directly to Image to PDF with one click.',
    ],
    features: [
      'Instant 100KB target mode ready on page load—zero extra clicks.',
      'Side-by-side live visual comparison before you download.',
      'Switch between JPG (universal portal compatibility) and WebP (smallest web file).',
      'One-click Next Step handoff to Image to PDF, Resizer, or Watermark.',
    ],
    faqs: [
      {
        question: 'How does Toolixoo hit 100KB without ruining photo sharpness?',
        answer:
          'Instead of guessing a low quality number, Toolixoo runs a 7-step binary search over JPEG/WebP quality levels at your native resolution first, only scaling dimensions down if the source photo is huge.',
      },
      {
        question: 'Can I compress a PNG screenshot to under 100KB?',
        answer:
          'Yes. Upload any PNG screenshot and Toolixoo automatically converts and encodes it into a crisp JPG (or WebP) cleanly under 100KB.',
      },
      {
        question: 'Is there any daily limit on how many images I can compress?',
        answer:
          'No. Because compression runs locally on your device, there are no server queues, account walls, or daily file limits.',
      },
    ],
    relatedPresetSlugs: ['compress-image-to-50kb', 'compress-image-to-200kb', 'passport-size-photo-maker'],
    engine: { kind: 'image-kb', targetKb: 100, presetLabel: '100KB Portal & Document Preset' },
  },
  {
    slug: 'compress-image-to-200kb',
    path: '/compress-image-to-200kb/',
    name: 'Compress Image to 200KB',
    shortLabel: 'Image to 200KB',
    badge: 'Docs & Marks Sheets',
    group: 'image-size',
    category: 'image-tools',
    parentToolSlug: 'image-compressor',
    seoTitle: 'Compress Image to 200KB Online Free (JPG/PNG) | Toolixoo',
    seoDescription:
      'Compress scanned documents, Aadhaar, marksheets, and photos to 200KB online free. High-clarity browser-local JPG compression with zero server upload.',
    h1: 'Compress Image to 200KB Online Free',
    intro:
      'Keep fine text on marksheets, ID proofs, caste/income certificates, and passport photos razor-sharp while staying safely under strict 200KB portal upload limits.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 200 KB' },
      { label: 'Best For', value: 'Marksheets, IDs & Certificates' },
      { label: 'Text Clarity', value: 'High-Detail JPEG' },
      { label: 'Privacy', value: '100% Browser-Local' },
    ],
    instructions: [
      'Drop your scanned document, certificate, or photo above.',
      'Toolixoo automatically targets 200KB while keeping native resolution as high as possible for readable text.',
      'Check the output preview to ensure dates, roll numbers, and seals remain sharp.',
      'Download the JPG or continue directly to Image to PDF.',
    ],
    features: [
      'Ideal balance of readable document text and compact 200KB file size.',
      'Handles large 5MB–25MB smartphone document scans smoothly.',
      'Never uploads Aadhaar, PAN, or academic certificates to external servers.',
      'One-click conversion to PDF right after compression.',
    ],
    faqs: [
      {
        question: 'Will text on my scanned 10th/12th marksheet stay readable at 200KB?',
        answer:
          'Yes. 200KB gives plenty of budget for crisp monochrome or color document scans. Toolixoo preserves maximum resolution before lowering quality so printed text remains easy to verify.',
      },
      {
        question: 'Can I turn my compressed 200KB image straight into a PDF?',
        answer:
          'Yes. After compression finishes, click "Convert to PDF" in the Next Step bar below the preview to open your compressed file directly in Image to PDF without re-uploading.',
      },
      {
        question: 'Are my identity documents safe here?',
        answer:
          'Completely safe. Toolixoo performs all Canvas encoding locally inside your browser tab—no image bytes are ever sent over the internet.',
      },
    ],
    relatedPresetSlugs: ['compress-image-to-100kb', 'compress-pdf-to-200kb', 'pan-card-photo-signature-resizer'],
    engine: { kind: 'image-kb', targetKb: 200, presetLabel: '200KB Document & Certificate Preset' },
  },

  // =========================================================================
  // 2. INDIAN EXAM & OFFICIAL PHOTO RESIZERS (SSC, PAN, PASSPORT)
  // =========================================================================
  {
    slug: 'ssc-photo-signature-resizer',
    path: '/ssc-photo-signature-resizer/',
    name: 'SSC Photo & Signature Resizer',
    shortLabel: 'SSC Photo & Sign',
    badge: '3.5×4.5cm · 20-50KB',
    group: 'exam-photo',
    category: 'image-tools',
    parentToolSlug: 'image-resizer',
    seoTitle: 'SSC Photo & Signature Resizer (20-50KB / 10-20KB) | Toolixoo',
    seoDescription:
      'Resize SSC CGL, CHSL, MTS, GD & CPO photo (3.5×4.5 cm, 20–50KB) and signature (4×2 cm, 10–20KB) online free. Instant browser framing, zero uploads.',
    h1: 'SSC Photo & Signature Resizer (CGL, CHSL, GD, MTS)',
    intro:
      'Format your SSC application photograph to exact 3.5 × 4.5 cm (20–50 KB) and signature to 4.0 × 2.0 cm (10–20 KB) in one screen—with live zoom/pan framing and automatic KB compliance.',
    quickSpecs: [
      { label: 'SSC Photo Size', value: '3.5 × 4.5 cm · 20–50 KB' },
      { label: 'SSC Signature', value: '4.0 × 2.0 cm · 10–20 KB' },
      { label: 'Format', value: 'JPG (.jpg)' },
      { label: 'Exams Covered', value: 'CGL, CHSL, GD, MTS, CPO' },
    ],
    instructions: [
      'Choose either SSC Photo (3.5×4.5 cm) or SSC Signature (4×2 cm) at the top.',
      'Upload your photo or cropped white-paper signature.',
      'Use Zoom and Shift sliders to center your face or signature cleanly inside the frame.',
      'Download the exact-spec JPG guaranteed under SSC KB limits.',
    ],
    features: [
      'One-click switch between SSC Photo (276×354px, ≤50KB) and SSC Signature (315×157px, ≤20KB).',
      'Live zoom and horizontal/vertical pan controls so nothing gets cut off.',
      'Automatic binary-search JPEG sizing guarantees portal acceptance.',
      'Also exports printable A4 and 4×6 studio sheets for exam-day admit card photos.',
    ],
    faqs: [
      {
        question: 'What are the official SSC photo and signature size requirements?',
        answer:
          'SSC recruitment portals require a color passport photograph of 3.5 cm (width) × 4.5 cm (height) in JPEG format between 20 KB and 50 KB, and a scanned signature of 4.0 cm × 2.0 cm in JPEG format between 10 KB and 20 KB.',
      },
      {
        question: 'Can I use this for SSC GD, CHSL, MTS, CPO, and Stenographer too?',
        answer:
          'Yes. All Staff Selection Commission (ssc.gov.in) examinations share the same 3.5×4.5 cm photo and 4×2 cm signature upload specifications.',
      },
      {
        question: 'Why does the signature preset default to "Fit Full"?',
        answer:
          'Fit Full ensures the entire width of your handwritten signature fits cleanly on a pure white background without clipping the start or end letters.',
      },
    ],
    relatedPresetSlugs: ['ssc-cgl-score-calculator', 'compress-image-to-50kb', 'compress-image-to-20kb'],
    engine: {
      kind: 'exam-photo',
      initialPresetId: 'ssc-photo',
      allowedPresetIds: ['ssc-photo', 'ssc-sign', 'passport-in'],
    },
  },
  {
    slug: 'pan-card-photo-signature-resizer',
    path: '/pan-card-photo-signature-resizer/',
    name: 'PAN Card Photo & Signature Resizer',
    shortLabel: 'PAN Photo & Sign',
    badge: '213×213px · ≤50KB',
    group: 'exam-photo',
    category: 'image-tools',
    parentToolSlug: 'image-resizer',
    seoTitle: 'PAN Card Photo & Signature Resizer (213×213px) | Toolixoo',
    seoDescription:
      'Resize PAN card photo to exact 213×213 px (200 DPI, under 50KB) and signature for NSDL & UTIITSL portals free online. Private browser-local processing.',
    h1: 'PAN Card Photo & Signature Resizer (NSDL / UTIITSL)',
    intro:
      'Generate exact 213 × 213 px PAN card photos (≤ 50 KB) and NSDL/UTIITSL-ready signatures without Photoshop. Frame your portrait cleanly on a white background and download instantly.',
    quickSpecs: [
      { label: 'PAN Photo', value: '213 × 213 px · ≤ 50 KB' },
      { label: 'PAN Signature', value: '400 × 200 px · ≤ 50 KB' },
      { label: 'Portals', value: 'NSDL (Protean) & UTIITSL' },
      { label: 'File Format', value: 'JPG (.jpg)' },
    ],
    instructions: [
      'Select PAN Card Photo (213×213px) or PAN Card Signature.',
      'Upload your passport photograph or white-paper signature.',
      'Adjust Zoom and Vertical Shift so your head and shoulders are centered.',
      'Click Download Single Photo to save a portal-compliant JPG under 50KB.',
    ],
    features: [
      'Exact 213 × 213 pixel square output required by UTIITSL and NSDL portals.',
      'Automatic under-50KB JPEG compression with crisp portrait clarity.',
      'Dedicated PAN Signature mode with clean white backdrop padding.',
      '100% browser-local so your personal identity photo stays private.',
    ],
    faqs: [
      {
        question: 'What photo dimensions do NSDL and UTIITSL require for PAN card applications?',
        answer:
          'UTIITSL requires a 213 × 213 pixel color JPG photo at 300/200 DPI under 30–50 KB, while NSDL accepts 3.5 × 2.5 cm JPG photos under 50 KB. You can fine-tune the exact KB cap (e.g., 30 KB or 48 KB) directly in the Max File Size field.',
      },
      {
        question: 'Can I lower the limit to 30 KB for UTIITSL PAN uploads?',
        answer:
          'Yes! Simply type 30 into the Max File Size Limit (KB) box and Toolixoo instantly re-encodes your 213 × 213 px photo cleanly under 30 KB.',
      },
      {
        question: 'Does Toolixoo store my PAN photo or signature?',
        answer:
          'Never. Every pixel crop and JPEG compression step runs locally inside your browser—nothing is ever uploaded.',
      },
    ],
    relatedPresetSlugs: ['passport-size-photo-maker', 'ssc-photo-signature-resizer', 'compress-image-to-50kb'],
    engine: {
      kind: 'exam-photo',
      initialPresetId: 'pan-photo',
      allowedPresetIds: ['pan-photo', 'pan-sign', 'passport-in'],
    },
  },
  {
    slug: 'passport-size-photo-maker',
    path: '/passport-size-photo-maker/',
    name: 'Passport Size Photo Maker',
    shortLabel: 'Passport Photo + A4',
    badge: '35×45mm + A4 Sheet',
    group: 'exam-photo',
    category: 'image-tools',
    parentToolSlug: 'image-resizer',
    seoTitle: 'Passport Size Photo Maker + Printable A4 Sheet | Toolixoo',
    seoDescription:
      'Create Indian 35×45mm or US 2×2in passport photos online free with printable A4 & 4×6 multi-photo sheets at 300 DPI. Private browser tool, zero upload.',
    h1: 'Passport Size Photo Maker & Printable A4 Sheet',
    intro:
      'Turn any portrait photo into a studio-ready 35 × 45 mm Indian passport photo, 2 × 2 inch US/Visa photo, or printable 300 DPI A4 / 4×6 sheet with dashed cut guides—completely free in your browser.',
    quickSpecs: [
      { label: 'Indian Passport', value: '35 × 45 mm (413×531px)' },
      { label: 'US / Visa Photo', value: '2 × 2 in (600×600px)' },
      { label: 'Print Sheets', value: 'A4 Sheet & 4×6 Studio Sheet' },
      { label: 'Print Quality', value: '300 DPI + Cut Guides' },
    ],
    instructions: [
      'Choose Indian Passport (35×45 mm), US/Visa (2×2 in), SSC, or PAN preset.',
      'Drop your clear front-facing photo and adjust Zoom and Shift to align your face.',
      'Pick a clean White or Light Blue backdrop and optional thin border.',
      'Download the single digital JPG or a ready-to-print A4 / 4×6 sheet with cutlines.',
    ],
    features: [
      'Generates true 300 DPI printable A4 multi-photo sheets and 4×6 studio sheets.',
      'Includes dashed scissor cut lines around every photo on the printable sheet.',
      'Supports Indian Passport (35×45mm), US/Visa (2×2in), SSC, and PAN presets.',
      'Runs 100% locally in your browser with zero watermarks or registration.',
    ],
    faqs: [
      {
        question: 'How many passport photos fit on the printable A4 and 4×6 sheets?',
        answer:
          'Our 300 DPI generator automatically lays out clean, evenly spaced rows—putting up to 20 Indian 35×45 mm passport photos on an A4 sheet or 6 copies on a standard 4×6 inch photo paper sheet.',
      },
      {
        question: 'Can I print the A4 sheet at a local print shop or home color printer?',
        answer:
          'Yes. Download the A4 Print Sheet JPG and print it at "100% / Actual Size" on glossy A4 photo paper—each copy prints at exact 35 × 45 mm dimensions.',
      },
      {
        question: 'Can I also use the single photo for online Passport Seva uploads?',
        answer:
          'Yes. Click "Download Single Photo" to get a crisp 413 × 531 px JPG automatically compressed under 100 KB for online portal uploads.',
      },
    ],
    relatedPresetSlugs: ['ssc-photo-signature-resizer', 'pan-card-photo-signature-resizer', 'compress-image-to-100kb'],
    engine: { kind: 'exam-photo', initialPresetId: 'passport-in' },
  },

  // =========================================================================
  // 3. PDF TARGET-SIZE PRESETS (100KB, 200KB, 500KB)
  // =========================================================================
  {
    slug: 'compress-pdf-to-100kb',
    path: '/compress-pdf-to-100kb/',
    name: 'Compress PDF to 100KB',
    shortLabel: 'PDF to 100KB',
    badge: 'Strong Compression',
    group: 'pdf-size',
    category: 'pdf-tools',
    parentToolSlug: 'pdf-compressor',
    seoTitle: 'Compress PDF to 100KB Online Free (No Upload) | Toolixoo',
    seoDescription:
      'Compress PDF under 100KB online free for government forms, scholarship portals & resumes. Strong browser-local PDF compression with zero server uploads.',
    h1: 'Compress PDF to 100KB Online Free',
    intro:
      'Shrink scanned single-page certificates, resumes, and application PDFs to meet strict 100KB portal upload limits. Pre-selected to Strong compression mode and runs privately on your own device.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 100 KB' },
      { label: 'Pre-Selected Mode', value: 'Strong (Smallest)' },
      { label: 'Max Input Size', value: 'Up to 50 MB' },
      { label: 'Privacy', value: '100% Browser-Local' },
    ],
    instructions: [
      'Drop your PDF file (up to 50 MB) into the compressor above.',
      'Strong (Smallest) compression is already pre-selected to maximize byte reduction.',
      'Click Compress PDF and monitor the live before-vs-after KB comparison bar.',
      'Download your compressed PDF or chain directly into Watermark or Protect PDF.',
    ],
    features: [
      'Pre-tuned to Strong compression for strict 100KB Indian portal limits.',
      'Live target indicator confirms immediately if your output is under 100KB.',
      'Automatically falls back to lossless optimization if your PDF is already compact text.',
      'Zero server uploads—safe for Aadhaar, income certificates, and bank statements.',
    ],
    faqs: [
      {
        question: 'Can every multi-page PDF be compressed below 100KB?',
        answer:
          'Single-page and 2-page scanned documents usually fit cleanly under 100KB in Strong mode. For 10+ page image-heavy PDFs, consider splitting only the required pages first using our PDF Splitter or targeting 200KB–500KB.',
      },
      {
        question: 'Does Strong compression keep document text readable?',
        answer:
          'Yes. Strong mode re-encodes scanned pages cleanly at optimized JPEG settings designed to preserve dark printed text while stripping unnecessary megabytes.',
      },
      {
        question: 'Are my confidential PDF documents uploaded anywhere?',
        answer:
          'No. PDF.js and pdf-lib process your document entirely inside your browser tab with zero server transmission.',
      },
    ],
    relatedPresetSlugs: ['compress-pdf-to-200kb', 'compress-pdf-to-500kb', 'compress-image-to-100kb'],
    engine: { kind: 'pdf-kb', targetKb: 100, initialLevel: 'strong' },
  },
  {
    slug: 'compress-pdf-to-200kb',
    path: '/compress-pdf-to-200kb/',
    name: 'Compress PDF to 200KB',
    shortLabel: 'PDF to 200KB',
    badge: 'Govt & Job Portals',
    group: 'pdf-size',
    category: 'pdf-tools',
    parentToolSlug: 'pdf-compressor',
    seoTitle: 'Compress PDF to 200KB Online Free (Fast & Safe) | Toolixoo',
    seoDescription:
      'Compress PDF to 200KB online free for NTA, university admissions, DigiLocker & job portals. Private browser-local PDF compressor with zero watermarks.',
    h1: 'Compress PDF to 200KB Online Free',
    intro:
      'Reduce scanned marksheets, caste certificates, and multi-page application PDFs under 200KB quickly. Opens pre-configured for strong reduction while showing live before/after file size savings.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 200 KB' },
      { label: 'Best For', value: 'Admissions & Scholarship PDFs' },
      { label: 'Modes', value: 'Light / Balanced / Strong' },
      { label: 'Watermarks', value: 'Zero Watermarks' },
    ],
    instructions: [
      'Drop your PDF document into the workspace above.',
      'Run Strong compression (pre-selected) or try Balanced for extra sharpness on short PDFs.',
      'Check the instant 200KB badge and visual size reduction bar.',
      'Download your ready-to-upload PDF with one click.',
    ],
    features: [
      'Live 200KB compliance badge verifies your output size instantly.',
      'Three selectable compression engines: Lossless, Balanced, and Strong.',
      'Zero file upload wait—processes large PDFs locally at full device speed.',
      'One-click continuation into PDF Watermark, Page Numbers, or Password Protection.',
    ],
    faqs: [
      {
        question: 'Which portals commonly ask for PDFs under 200KB?',
        answer:
          'NTA (NEET, JEE, CUET), EPFO, state scholarship portals, passport/visa renewals, and university admission forms frequently enforce a 200KB or 300KB maximum PDF upload size.',
      },
      {
        question: 'What if Balanced mode produces a 240KB file?',
        answer:
          'Simply click the "Strong (Smallest)" card and press Re-Compress PDF—it re-encodes immediately without needing to upload your file again.',
      },
      {
        question: 'Does Toolixoo add any logo or watermark to compressed PDFs?',
        answer:
          'Never. Your exported PDF is completely clean and free of watermarks.',
      },
    ],
    relatedPresetSlugs: ['compress-pdf-to-100kb', 'compress-pdf-to-500kb', 'compress-image-to-200kb'],
    engine: { kind: 'pdf-kb', targetKb: 200, initialLevel: 'strong' },
  },
  {
    slug: 'compress-pdf-to-500kb',
    path: '/compress-pdf-to-500kb/',
    name: 'Compress PDF to 500KB',
    shortLabel: 'PDF to 500KB',
    badge: 'Balanced Quality',
    group: 'pdf-size',
    category: 'pdf-tools',
    parentToolSlug: 'pdf-compressor',
    seoTitle: 'Compress PDF to 500KB Online Free (Balanced) | Toolixoo',
    seoDescription:
      'Compress large PDFs under 500KB online free while keeping crisp readability. Ideal for resumes, KYC sets, and email attachments—100% browser-local.',
    h1: 'Compress PDF to 500KB Online Free',
    intro:
      'Bring multi-page portfolios, KYC document sets, resumes, and bank PDFs cleanly under 500KB without sacrificing readability. Opens pre-set to Balanced mode for sharp pages and strong savings.',
    quickSpecs: [
      { label: 'Target Limit', value: '≤ 500 KB' },
      { label: 'Pre-Selected Mode', value: 'Balanced (Sharp)' },
      { label: 'Best For', value: 'Multi-Page Resumes & KYC' },
      { label: 'Privacy', value: 'Zero Cloud Uploads' },
    ],
    instructions: [
      'Drop your PDF file (up to 50 MB) in the dropzone above.',
      'Balanced compression is pre-selected to keep sharp text and photos while shrinking under 500KB.',
      'Click Compress PDF and verify the green Under 500 KB badge.',
      'Download immediately or protect your PDF with a password in one click.',
    ],
    features: [
      'Balanced preset retains high visual sharpness for multi-page documents.',
      'Instant switch to Light (Lossless) for selectable-text resumes or Strong for heavy scans.',
      'Supports up to 999 pages locally in your browser.',
      'Includes Next Step shortcuts to watermark, protect, or convert pages to JPG.',
    ],
    faqs: [
      {
        question: 'Should I use Light or Balanced mode for a Word-exported resume PDF?',
        answer:
          'For pure text resumes exported from Word or Google Docs, try Light (Lossless) first to keep selectable ATS-friendly text. For scanned certificates or image-heavy portfolios, Balanced mode delivers far bigger savings.',
      },
      {
        question: 'Can I password-protect my compressed 500KB PDF right after?',
        answer:
          'Yes! Click "Protect with Password" in the Next Step bar right below the download button to lock your compressed PDF locally without re-uploading.',
      },
      {
        question: 'Does this work offline on mobile phones?',
        answer:
          'Yes. You can install Toolixoo as an app on Android or iOS and compress PDFs completely offline.',
      },
    ],
    relatedPresetSlugs: ['compress-pdf-to-200kb', 'compress-pdf-to-100kb', 'compress-image-to-200kb'],
    engine: { kind: 'pdf-kb', targetKb: 500, initialLevel: 'balanced' },
  },

  // =========================================================================
  // 4. EXAM-SPECIFIC NEGATIVE MARKING & SCORE CALCULATORS
  // =========================================================================
  {
    slug: 'ssc-cgl-score-calculator',
    path: '/ssc-cgl-score-calculator/',
    name: 'SSC CGL Score Calculator',
    shortLabel: 'SSC CGL Marks',
    badge: 'Tier 1 (-0.5) & Tier 2',
    group: 'exam-score',
    category: 'calculators',
    parentToolSlug: 'negative-marking-calculator',
    seoTitle: 'SSC CGL Negative Marking & Score Calculator | Toolixoo',
    seoDescription:
      'Calculate SSC CGL Tier-1 (200 marks, -0.50 penalty) & Tier-2 (390 marks, -1 penalty) score, accuracy & downloadable PNG/PDF score card free.',
    h1: 'SSC CGL Negative Marking & Score Calculator',
    intro:
      'Pre-loaded with the official SSC CGL Tier-1 marking scheme (100 questions, 200 marks, +2 right, -0.50 wrong) plus 1-click switch to Tier-2 (390 marks, -1 wrong) and downloadable PNG/PDF score cards.',
    quickSpecs: [
      { label: 'Tier-1 Pattern', value: '100 Q · 200 Marks' },
      { label: 'Correct / Wrong', value: '+2.0 / -0.50 (-1/4)' },
      { label: 'Tier-2 Included', value: '130 Q · 390 M (-1/3)' },
      { label: 'Export', value: 'PNG & PDF Score Sheet' },
    ],
    instructions: [
      'SSC CGL Tier-1 (100 Q, 200 M, -1/4 penalty) is pre-loaded—or click SSC CGL Tier-2 in the SSC folder.',
      'Enter your Attempted Questions and Wrong Answers from your answer key or mock test.',
      'Review your exact Net Score, Positive Marks, Negative Deduction, and Accuracy %.',
      'Download a crisp PNG/PDF Score Card or share directly to WhatsApp/Telegram study groups.',
    ],
    features: [
      'Exact SSC CGL Tier-1 (+2 / -0.50) and Tier-2 (+3 / -1.00) negative marking formulas.',
      'Visual Donut Chart & Marks Bar Graph showing marks lost to negative marking.',
      'Exportable 1200×1560 high-res PNG Score Card and A4 PDF report with your name.',
      'Includes 10 SSC presets (CGL, CHSL, GD, MTS, CPO, Steno, JE, Selection Post).',
    ],
    faqs: [
      {
        question: 'How is negative marking calculated in SSC CGL Tier-1?',
        answer:
          'Each question in SSC CGL Tier-1 carries 2 marks, and each wrong answer deducts 0.50 marks (1/4th of 2). Final Score = (Correct × 2) − (Wrong × 0.50).',
      },
      {
        question: 'What is the negative marking in SSC CGL Tier-2 Paper-1?',
        answer:
          'In SSC CGL Tier-2 Paper-1, each question carries 3 marks and every wrong answer deducts 1 full mark (1/3rd negative marking). Click the "SSC CGL Tier-2 (Paper-1)" chip above to switch instantly.',
      },
      {
        question: 'Are unattempted questions penalized in SSC CGL?',
        answer:
          'No. Unattempted questions carry 0 marks with zero negative deduction.',
      },
    ],
    relatedPresetSlugs: ['upsc-prelims-score-calculator', 'ssc-photo-signature-resizer', 'neet-score-calculator'],
    engine: { kind: 'exam-score', initialFolder: 'ssc', initialPresetId: 'ssc-cgl-t1' },
  },
  {
    slug: 'neet-score-calculator',
    path: '/neet-score-calculator/',
    name: 'NEET UG Score Calculator',
    shortLabel: 'NEET UG Marks',
    badge: '720 Marks · +4 / -1',
    group: 'exam-score',
    category: 'calculators',
    parentToolSlug: 'negative-marking-calculator',
    seoTitle: 'NEET UG Marks & Negative Marking Calculator (720) | Toolixoo',
    seoDescription:
      'Calculate your exact NEET UG score out of 720 (+4 correct, -1 wrong), accuracy percentage, and download a shareable PNG/PDF NEET score card free.',
    h1: 'NEET UG Score & Negative Marking Calculator (720 Marks)',
    intro:
      'Calculate your NEET UG score out of 720 using the official NTA +4 / -1 marking scheme. Enter your attempted and wrong counts to see net marks, accuracy, and export a shareable score card.',
    quickSpecs: [
      { label: 'Total Paper', value: '180 Q · 720 Marks' },
      { label: 'Correct Answer', value: '+4 Marks' },
      { label: 'Wrong Answer', value: '-1 Mark (-1/4)' },
      { label: 'Score Card', value: 'PNG / PDF / WhatsApp' },
    ],
    instructions: [
      'NEET UG (180 questions, 720 max marks, +4 / -1) is already selected.',
      'Enter your total Attempted Questions and Wrong Answers based on the NTA answer key.',
      'Check your exact final score out of 720, accuracy %, and marks lost to negative marking.',
      'Download your visual PNG/PDF Score Card or share with friends on WhatsApp.',
    ],
    features: [
      'Pre-configured to exact NTA NEET UG rules (180 Q, 720 Marks, +4 / -1).',
      'Instant breakdown of positive marks earned vs negative marks deducted.',
      'High-resolution downloadable PNG & PDF Score Sheet with accuracy charts.',
      '100% private browser calculation—zero login or phone number required.',
    ],
    faqs: [
      {
        question: 'What is the formula for calculating NEET UG marks out of 720?',
        answer:
          'NEET UG uses the formula: Total Marks = (Number of Correct Answers × 4) − (Number of Wrong Answers × 1). Unattempted questions receive 0 marks.',
      },
      {
        question: 'If I attempt 170 questions and get 15 wrong in NEET, what is my score?',
        answer:
          'With 170 attempted and 15 wrong, you have 155 correct answers: (155 × 4) − (15 × 1) = 620 − 15 = 605 out of 720 (84.03%).',
      },
      {
        question: 'Can I download and share my NEET mock test score card?',
        answer:
          'Yes! Enter your optional name and click "Download PNG Score Sheet" or "WhatsApp" to share a clean visual score card with charts.',
      },
    ],
    relatedPresetSlugs: ['jee-main-score-calculator', 'ssc-cgl-score-calculator', 'compress-image-to-100kb'],
    engine: { kind: 'exam-score', initialFolder: 'engmed', initialPresetId: 'neet-ug' },
  },
  {
    slug: 'jee-main-score-calculator',
    path: '/jee-main-score-calculator/',
    name: 'JEE Main Score Calculator',
    shortLabel: 'JEE Main Marks',
    badge: '300 Marks · +4 / -1',
    group: 'exam-score',
    category: 'calculators',
    parentToolSlug: 'negative-marking-calculator',
    seoTitle: 'JEE Main Score & Negative Marking Calculator (300) | Toolixoo',
    seoDescription:
      'Calculate JEE Main B.E./B.Tech score out of 300 (+4 right, -1 wrong) with exact negative marking breakdown, accuracy charts & PNG/PDF score card.',
    h1: 'JEE Main Score & Negative Marking Calculator (300 Marks)',
    intro:
      'Pre-loaded with the official NTA JEE Main Paper-1 marking scheme (75 questions, 300 marks, +4 correct, -1 wrong). Instantly compute your net marks, accuracy rate, and visual score sheet.',
    quickSpecs: [
      { label: 'Total Paper', value: '75 Q · 300 Marks' },
      { label: 'Correct Answer', value: '+4 Marks' },
      { label: 'Wrong Answer', value: '-1 Mark (-1/4)' },
      { label: 'Subjects', value: 'Physics, Chem, Maths' },
    ],
    instructions: [
      'JEE Main (75 questions, 300 max marks, +4 / -1) is pre-loaded automatically.',
      'Enter your total Attempted Questions and Wrong Answers from your response sheet.',
      'View your exact net score out of 300, negative deduction, and accuracy percentage.',
      'Export a downloadable PNG or PDF score report to track mock test progress.',
    ],
    features: [
      'Exact NTA JEE Main Paper-1 formula (+4 for correct, -1 for wrong).',
      'Shows exact accuracy % and total marks surrendered to wrong guesses.',
      'Works for full 75-question mocks or single-subject 25-question (100-mark) checks.',
      'No signup, no spam—runs instantly in your browser.',
    ],
    faqs: [
      {
        question: 'How is JEE Main Paper-1 score calculated out of 300?',
        answer:
          'Every correct answer awards +4 marks and every incorrect answer deducts 1 mark: Net Score = (Correct × 4) − (Wrong × 1). Unattempted questions score 0.',
      },
      {
        question: 'Can I calculate a single subject score (e.g., Physics out of 100)?',
        answer:
          'Yes! Simply change Total Questions to 25 and Maximum Marks to 100 while keeping the 1/4 negative ratio to check Physics, Chemistry, or Mathematics separately.',
      },
      {
        question: 'Does JEE Main have negative marking on numerical value questions too?',
        answer:
          'Yes, under NTA JEE Main rules both MCQs and Section B numerical questions carry +4 for correct and -1 for incorrect responses.',
      },
    ],
    relatedPresetSlugs: ['neet-score-calculator', 'upsc-prelims-score-calculator', 'ssc-cgl-score-calculator'],
    engine: { kind: 'exam-score', initialFolder: 'engmed', initialPresetId: 'jee-main' },
  },
  {
    slug: 'upsc-prelims-score-calculator',
    path: '/upsc-prelims-score-calculator/',
    name: 'UPSC Prelims Score Calculator',
    shortLabel: 'UPSC Prelims Marks',
    badge: 'GS-1 (-0.66) & CSAT',
    group: 'exam-score',
    category: 'calculators',
    parentToolSlug: 'negative-marking-calculator',
    seoTitle: 'UPSC Prelims Negative Marking & Score Calculator | Toolixoo',
    seoDescription:
      'Calculate UPSC CSE Prelims GS Paper-1 (+2 / -0.66) & CSAT (+2.5 / -0.83) marks with exact 1/3rd negative marking, accuracy & PNG/PDF score card.',
    h1: 'UPSC CSE Prelims Negative Marking & Score Calculator',
    intro:
      'Compute your exact UPSC Civil Services Prelims GS Paper-1 score (100 Q, 200 marks, +2 / -0.667) or switch in one click to CSAT Paper-2 (80 Q, 200 marks, +2.5 / -0.833, 33% qualifying cutoff).',
    quickSpecs: [
      { label: 'GS Paper-1', value: '100 Q · 200 M (+2 / -0.667)' },
      { label: 'CSAT Paper-2', value: '80 Q · 200 M (+2.5 / -0.833)' },
      { label: 'Penalty Ratio', value: '1/3rd (0.3333)' },
      { label: 'CSAT Qualifying', value: '33% (66 Marks)' },
    ],
    instructions: [
      'UPSC CSE Prelims (GS-1) is pre-loaded with exact 1/3rd negative marking (-0.667 per wrong).',
      'Click "UPSC CSAT (GS-2)" inside the UPSC folder to check your CSAT 33% qualifying status.',
      'Enter your Attempted and Wrong counts from coaching or official answer keys.',
      'Review your exact decimal score, accuracy %, and download your PNG/PDF score sheet.',
    ],
    features: [
      'Uses exact 1/3rd floating precision (not rounded 0.66) so your UPSC score is accurate.',
      '1-click switch between GS Paper-1, CSAT Paper-2, NDA, CDS, AFCAT, and CAPF.',
      'Instant Pass / Qualifying status check (33% = 66 marks for CSAT).',
      'Shareable PNG & PDF Score Sheets with breakdown charts.',
    ],
    faqs: [
      {
        question: 'How much mark is deducted per wrong answer in UPSC Prelims GS Paper-1?',
        answer:
          'Each GS-1 question carries 2 marks and 1/3rd is deducted for each wrong answer, which equals 0.6667 marks (2 marks lost for every 3 wrong answers).',
      },
      {
        question: 'How many marks are needed to qualify UPSC CSAT Paper-2?',
        answer:
          'UPSC CSAT Paper-2 has 80 questions for 200 marks (+2.5 correct, -0.8333 wrong). You must score at least 33% (66 marks) to qualify.',
      },
      {
        question: 'Why does Toolixoo use 0.3333333333 instead of 0.33?',
        answer:
          'Using full 1/3rd fraction precision ensures 3 wrong answers in GS-1 deduct exactly 2.00 marks (not 1.98), matching UPSC official evaluation.',
      },
    ],
    relatedPresetSlugs: ['ssc-cgl-score-calculator', 'neet-score-calculator', 'compress-image-to-50kb'],
    engine: { kind: 'exam-score', initialFolder: 'upsc', initialPresetId: 'upsc-gs' },
  },
];

export const PRESET_PAGE_MAP: Record<string, PresetPageDef> = Object.fromEntries(
  PRESET_PAGES.map((p) => [p.slug, p])
);

export const PRESET_PATH_MAP: Map<string, PresetPageDef> = new Map(
  PRESET_PAGES.map((p) => [p.path, p])
);

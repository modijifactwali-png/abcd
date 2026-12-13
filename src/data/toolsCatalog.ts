import { EXTRA_TOOLS } from './extraToolsCatalog';

export type CategoryId =
  | 'ai-tools'
  | 'image-tools'
  | 'pdf-tools'
  | 'video-tools'
  | 'calculators'
  | 'developer-tools'
  | 'text-tools'
  | 'other-tools'
  | 'social-media-tools';

export type ToolSlug =
  | 'image-compressor'
  | 'image-editor'
  | 'image-background-remover'
  | 'image-resizer'
  | 'image-converter'
  | 'image-cropper'
  | 'image-metadata-viewer'
  | 'image-watermark-tool'
  | 'image-to-pdf'
  | 'video-upscaler'
  | 'video-subtitle-remover'
  | 'video-converter'
  | 'video-to-gif'
  | 'extract-audio-from-video'
  | 'video-compressor'
  | 'mute-video'
  | 'video-watermark'
  | 'change-video-speed'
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
  | 'pdf-converter'
  | 'negative-marking-calculator'
  | 'percentage-calculator'
  | 'age-calculator'
  | 'discount-calculator'
  | 'bmi-calculator'
  | 'loan-emi-calculator'
  | 'sip-calculator'
  | 'compound-interest-calculator'
  | 'gst-calculator'
  | 'salary-calculator'
  | 'tax-calculator'
  | 'profit-margin-calculator'
  | 'sales-tax-calculator'
  | 'date-difference-calculator'
  | 'time-calculator'
  | 'average-calculator'
  | 'word-counter'
  | 'case-converter'
  | 'text-repeater'
  | 'character-counter'
  | 'remove-duplicate-lines'
  | 'remove-extra-spaces'
  | 'text-sorter'
  | 'reverse-text-generator'
  | 'find-and-replace'
  | 'text-to-slug-converter'
  | 'lorem-ipsum-generator'
  | 'random-text-generator'
  | 'text-comparison-tool'
  | 'line-counter'
  | 'reading-time-calculator'
  | 'json-formatter'
  | 'base64-encoder-decoder'
  | 'json-validator'
  | 'json-minifier'
  | 'html-formatter'
  | 'css-formatter'
  | 'javascript-minifier'
  | 'html-entity-encoder'
  | 'uuid-generator'
  | 'hash-generator'
  | 'unix-timestamp-converter'
  | 'regex-tester'
  | 'jwt-decoder'
  | 'html-preview-editor'
  | 'qr-code-generator'
  | 'password-generator'
  | 'unit-converter'
  | 'color-picker'
  | 'url-encoder-decoder'
  | 'color-palette-generator'
  | 'favicon-generator'
  | 'random-number-generator'
  | 'random-name-generator'
  | 'typing-speed-test'
  | 'stopwatch'
  | 'countdown-timer'
  | 'world-clock'
  | 'binary-converter'
  | 'roman-numeral-converter'
  | 'youtube-description-generator'
  | 'youtube-hashtag-generator'
  | 'instagram-bio-generator'
  | 'instagram-caption-generator'
  | 'hashtag-generator'
  | 'social-media-character-counter'
  | 'youtube-rpm-calculator'
  | 'instagram-engagement-rate-calculator'
  // AI Productivity Tools (6)
  | 'chat-with-pdf'
  | 'ai-resume-builder'
  | 'ai-email-writer'
  | 'ai-meeting-notes'
  | 'ai-text-summarizer'
  | 'ai-grammar-checker'
  // Advanced Document & File Tools (6)
  | 'pdf-ocr'
  | 'epub-converter'
  | 'pdf-form-filler'
  | 'markdown-to-docx'
  | 'excel-to-csv-json'
  | 'pdf-compare'
  // Advanced Image Tools (6)
  | 'heic-to-jpg'
  | 'svg-to-png'
  | 'image-to-text-ocr'
  | 'photo-collage-maker'
  | 'bulk-image-resizer'
  | 'image-to-svg-converter'
  // Advanced Video & Audio Tools (5)
  | 'video-trimmer'
  | 'audio-converter'
  | 'audio-trimmer'
  | 'video-frame-extractor'
  | 'audio-merger'
  // Advanced Developer & Data Tools (5)
  | 'csv-to-json'
  | 'xml-formatter'
  | 'sql-formatter'
  | 'cron-expression-generator'
  | 'color-contrast-checker'
  // Business & Productivity Tools (2)
  | 'invoice-generator'
  | 'time-zone-meeting-planner';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  path: string;
  shortDescription: string;
  longDescription: string;
  seoTitle: string;
  seoDescription: string;
  iconName: string;
}

export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface RawToolMeta {
  slug: ToolSlug;
  name: string;
  path: string;
  category: CategoryId;
  shortDescription: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  iconName: string;
  keywords: string[];
  popular?: boolean;
  recentlyAdded?: boolean;
  howItWorks: string;
  instructions: string[];
  features: string[];
  useCases: string[];
  supportedAndLimitations: string[];
  faqs: ToolFAQ[];
  relatedSlugs: ToolSlug[];
}

export interface ToolMeta extends RawToolMeta {
  whatIs?: string;
  whyUse?: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'ai-tools',
    name: 'AI Tools Hub',
    path: '/ai-tools/',
    shortDescription: 'Chat with multi-page PDFs, build ATS resumes, draft emails, summarize text, extract meeting notes, and check grammar with AI.',
    longDescription:
      'Accelerate writing, document analysis, and daily workflows with Toolixoo AI Tools. Local PDF parsing meets focused AI assistance with no sign-up walls or document storage.',
    seoTitle: 'AI Tools Hub — Free AI PDF Chat, Resume Builder & Writer | Toolixoo',
    seoDescription:
      'Use Toolixoo AI Tools Hub for Chat with PDF, AI Resume Builder, AI Email Writer, AI Meeting Notes, AI Text Summarizer, and AI Grammar Assistant free online.',
    iconName: 'Sparkles',
  },
  {
    id: 'image-tools',
    name: 'Image Tools',
    path: '/image-tools/',
    shortDescription: 'Compress images to 100KB, resize without losing quality, convert formats, and crop privately in your browser.',
    longDescription:
      'Prepare website graphics, product photography, form uploads, and email attachments without sending files to a remote server. Every image utility runs locally in your browser using the HTML5 Canvas API.',
    seoTitle: 'Free Online Image Tools — Compress & Edit Photos | Toolixoo',
    seoDescription:
      'Compress images to 100KB, remove backgrounds, edit, resize, crop, convert JPG/PNG/WebP, and add watermarks free in your browser—fast, no login.',
    iconName: 'Image',
  },
  {
    id: 'pdf-tools',
    name: 'PDF Tools',
    path: '/pdf-tools/',
    shortDescription: 'Convert images to PDF (up to 999 pages), merge PDFs, split page ranges, compress large PDFs, and convert PDF to JPG locally.',
    longDescription:
      'Organize reports, scanned photos, invoices, contracts, and study packets directly inside your browser. Convert up to 999 images to PDF or merge, split, compress, and render pages locally for complete document privacy.',
    seoTitle: 'Free Online PDF Tools — Merge, Split & Compress | Toolixoo',
    seoDescription:
      'Convert up to 999 images to PDF, merge, split, compress, rotate, watermark, or convert PDF to JPG free in your browser—instant access, zero uploads.',
    iconName: 'FileText',
  },
  {
    id: 'video-tools',
    name: 'Video Tools',
    path: '/video-tools/',
    shortDescription: 'Convert videos, make animated GIFs, extract audio, compress clips, mute sound, add watermarks, and change playback speed locally.',
    longDescription:
      'Edit and optimize MP4, WebM, and MOV videos right inside your browser with zero file uploads. Convert formats, export looping GIFs, extract lossless WAV audio, shrink video size, strip audio, burn text or logo watermarks, and adjust speed from 0.25x to 4x.',
    seoTitle: 'Free Online Video Tools — Upscale, Convert & GIF | Toolixoo',
    seoDescription:
      'Upscale video to 4K, remove hardcoded subtitles, compress, convert MP4/WebM, make GIFs, extract WAV audio, or change speed free in your browser—no login.',
    iconName: 'Video',
  },
  {
    id: 'calculators',
    name: 'Calculators',
    path: '/calculators/',
    shortDescription: 'Calculate monthly loan EMI, percentages, GST, exact age, compound interest, and discounts clearly.',
    longDescription:
      'Fast, transparent calculators designed for everyday finance, loans, tax breakdowns, shopping comparisons, and date planning—complete with visible formulas so you can verify every figure.',
    seoTitle: 'Free Online Calculators — Negative Marking & EMI | Toolixoo',
    seoDescription:
      'Calculate SSC exam negative marking, monthly loan EMI, SIP returns, GST, percentages, salary, age, and discounts with clear formulas—free, instant, fast.',
    iconName: 'Calculator',
  },
  {
    id: 'social-media-tools',
    name: 'Social Media Tools',
    path: '/social-media-tools/',
    shortDescription: 'Build YouTube descriptions, hashtags, Instagram bios, captions, character checks, and creator analytics.',
    longDescription:
      'Creator-ready utilities for YouTube, Instagram, TikTok, LinkedIn, and X—including description formatters, bio and caption builders, multi-platform character counters, RPM estimators, and engagement calculators.',
    seoTitle: 'Free Social Media Tools — YouTube & IG Utilities | Toolixoo',
    seoDescription:
      'Generate YouTube descriptions, hashtags, Instagram bios, and captions, check character limits, and estimate RPM or engagement free—instant, no sign-up.',
    iconName: 'Share2',
  },
  {
    id: 'other-tools',
    name: 'Utility Tools',
    path: '/other-tools/',
    shortDescription: 'Generate QR codes and strong passwords, convert units, pick colors, build palettes, and time tasks.',
    longDescription:
      'Everyday digital utilities built for reliability—including Web Crypto API password generation, multi-category unit conversions, color palettes, favicons, world clocks, and custom QR codes.',
    seoTitle: 'Free Online Utility Tools — QR, Password & Units | Toolixoo',
    seoDescription:
      'Generate static PNG QR codes, strong Web Crypto passwords, color palettes, favicons, convert units, and run timers free in your browser—no login.',
    iconName: 'Wrench',
  },
  {
    id: 'text-tools',
    name: 'Text Tools',
    path: '/text-tools/',
    shortDescription: 'Count words and characters, convert letter cases, remove duplicate lines, sort, and compare text.',
    longDescription:
      'Clean, inspect, and transform drafts for essays, articles, marketing copy, and spreadsheets without installing desktop software.',
    seoTitle: 'Free Online Text Tools — Word Counter & Cleaner | Toolixoo',
    seoDescription:
      'Count words and characters live, convert letter cases, remove duplicate lines or extra spaces, sort lists, and compare text diffs free—instant, local.',
    iconName: 'Type',
  },
  {
    id: 'developer-tools',
    name: 'Developer Tools',
    path: '/developer-tools/',
    shortDescription: 'Format and validate JSON, convert Base64 to text, generate UUIDs, test regex, and decode JWTs.',
    longDescription:
      'Inspect API responses, pinpoint JSON syntax errors by line and column, decode UTF-8 Base64 strings, generate RFC 4122 UUIDs, and test regular expressions locally without sending payloads to third-party servers.',
    seoTitle: 'Free Developer Tools — JSON, Base64, JWT & Regex | Toolixoo',
    seoDescription:
      'Format and validate JSON, encode Base64, minify HTML/CSS/JS, generate UUIDs and hashes, test regex, and decode JWTs free in your browser—no sign-up.',
    iconName: 'Code2',
  },
];

const CORE_TOOLS: RawToolMeta[] = [
  // ===================== IMAGE TOOLS =====================
  {
    slug: 'image-compressor',
    name: 'Image Compressor',
    path: '/image-compressor/',
    category: 'image-tools',
    shortDescription: 'Compress JPG, PNG, and WebP images by quality slider or target file size (50KB, 100KB, 200KB) in your browser.',
    intro:
      'Compress images to 100KB or any custom file size online without uploading your photos to a server. Switch between Quality Slider mode and Target Size (KB) mode, compare before-and-after previews side by side, and download lighter images immediately.',
    seoTitle: 'Compress Image to 100KB Online Free — JPG, PNG & WebP Compressor | Toolixoo',
    seoDescription:
      'Compress image to 100KB online for free in your browser. Reduce JPG, PNG, and WebP file sizes by exact KB target or quality slider with zero server uploads.',
    iconName: 'Minimize2',
    keywords: [
      'compress image to 100kb online',
      'compress image',
      'reduce image size to 100kb',
      'reduce photo size',
      'jpg optimizer',
      'webp compressor',
    ],
    popular: true,
    howItWorks:
      'When you drop or select an image, Toolixoo decodes it into an in-memory HTML5 Canvas locally. In Quality mode, it preserves your exact native pixel dimensions and re-encodes at your chosen quality. In Target Size (KB) mode, it uses fast binary search across JPEG/WebP quality levels—and gentle proportional scaling only if required—to hit your target size such as 100KB cleanly.',
    instructions: [
      'Upload a JPG, JPEG, PNG, or WebP file by clicking the upload zone or dragging and dropping it in.',
      'Choose Quality Slider mode or switch to Target File Size (KB) and pick 50KB, 100KB, 200KB, 500KB, or any custom KB limit.',
      'Review the before-and-after image previews, compressed file size, and percentage reduction.',
      'Click Download Compressed Image to save the optimized file, or press Reset to start with a new image.',
    ],
    features: [
      'Client-side Canvas compression with zero external file uploads',
      'Dedicated Target File Size mode with one-click 50KB, 100KB, 200KB, and 500KB presets',
      'Live quality slider from 10% to 100% with real-time byte savings',
      'Side-by-side original vs. compressed preview with exact dimensions and format stats',
    ],
    useCases: [
      'Compressing passport photos, application forms, and ID scans under strict 100KB or 200KB upload limits',
      'Improving website Core Web Vitals and Largest Contentful Paint (LCP) by trimming hero image payloads',
      'Preparing fast-loading product thumbnails for e-commerce listings and blog posts',
    ],
    supportedAndLimitations: [
      'Supported input formats: JPG, JPEG, PNG, and WebP up to 25 MB per file.',
      'Target Size (KB) mode automatically encodes as JPEG or WebP because PNG is lossless and ignores lossy quality targets.',
      'If an already-small source file is below your KB target, Toolixoo preserves maximum quality rather than degrading it.',
    ],
    faqs: [
      {
        question: 'How do I compress an image to 100KB online without losing clarity?',
        answer:
          'Upload your photo, switch to Target Size (KB) mode, and click the 100KB preset. Toolixoo searches for the highest possible JPEG or WebP quality that fits cleanly at or under 100KB.',
      },
      {
        question: 'Are my photos uploaded to Toolixoo servers during compression?',
        answer:
          'No. Compression runs entirely inside your web browser using the HTML5 Canvas API, so your images never leave your device.',
      },
      {
        question: 'Why did compressing a PNG as PNG barely reduce the file size?',
        answer:
          'PNG uses lossless compression, so browsers ignore the quality slider when exporting PNG. Switching the output format to WebP or JPEG allows lossy compression and dramatically smaller sizes.',
      },
    ],
    relatedSlugs: ['image-editor', 'image-resizer', 'image-background-remover'],
  },
  {
    slug: 'image-editor',
    name: 'Image Editor',
    path: '/image-editor/',
    category: 'image-tools',
    shortDescription: 'Edit photos online with 10 studio tools: Filter, Resize, Crop, Draw, Text, Shapes, Stickers, Frame, Corners, and Merge.',
    intro:
      'Edit photos in a clean, full-featured studio right inside your browser with zero uploads or watermarks. Apply color filters, resize exact pixels, crop and rotate, draw freehand, add stylish text, vector shapes, promo stickers, photo frames, rounded corners, and merge two images seamlessly.',
    seoTitle: 'Online Image Editor Free — Filter, Crop, Resize, Draw, Text & Merge | Toolixoo',
    seoDescription:
      'Free online Image Editor with 10 studio tools: Filter, Resize, Crop, Draw, Text, Shapes, Stickers, Frame, Rounded Corners, and Merge. 100% browser-local with PNG, JPG & WebP export.',
    iconName: 'SlidersHorizontal',
    keywords: [
      'image editor',
      'photo editor online free',
      'edit image online',
      'add text to photo',
      'crop and filter image',
      'draw on image',
      'merge images online',
      'rounded corners image',
    ],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Toolixoo renders your photo onto an interactive HTML5 Canvas studio with live non-destructive layers for filters, drawings, text, vector shapes, stickers, photo frames, rounded corners, and multi-image merges—exporting at full original resolution locally on your device.',
    instructions: [
      'Upload or drop any JPG, PNG, or WebP photo into the Image Editor workspace.',
      'Select any of the 10 studio tools in the bottom dock: Filter, Resize, Crop, Draw, Text, Shapes, Stickers, Frame, Corners, or Merge.',
      'Drag text, shapes, stickers, or overlay photos directly on the canvas, and use Undo/Redo or Compare Original anytime.',
      'Pick PNG, JPG, or WebP output format and click Download Edited Image.',
    ],
    features: [
      '10 complete editing tools in one dock: Filter, Resize, Crop, Draw, Text, Shapes, Stickers, Frame, Corners & Merge',
      'Direct on-canvas dragging for crop box, freehand drawing, text, shapes, stickers, and PiP overlays',
      'Full Undo/Redo history stack, Hold-to-Compare original view, and Zoom controls',
      'Full-resolution PNG (with transparent corners), JPG, and WebP export with zero watermarks',
    ],
    useCases: [
      'Creating polished social media posts, thumbnails, and promo banners with badges and text',
      'Cropping, straightening, color-grading, and framing portraits or product photos locally',
      'Annotating screenshots with arrows, highlighters, shapes, and side-by-side image comparisons',
    ],
    supportedAndLimitations: [
      'Supports JPG, JPEG, PNG, and WebP images up to 25 MB directly in your browser.',
      'To preserve transparent rounded corners from the Corners tool, export as PNG or WebP.',
    ],
    faqs: [
      {
        question: 'Does the online Image Editor upload my photos to a server?',
        answer:
          'No. Every filter, crop, drawing, text layer, frame, and merge renders locally inside your browser using HTML5 Canvas so your images stay 100% private.',
      },
      {
        question: 'What tools are included in Toolixoo Image Editor?',
        answer:
          'You get all 10 essential photo studio tools: Filter, Resize, Crop (with Rotate & Flip), Draw, Text, Shapes, Stickers, Frame, Rounded Corners, and Merge (Overlay, Side-by-Side, and Top & Bottom).',
      },
      {
        question: 'Can I undo edits or compare against my original photo?',
        answer:
          'Yes. Use the Undo and Redo buttons in the top studio bar anytime, or press and hold Compare to preview your untouched original image.',
      },
    ],
    relatedSlugs: ['image-compressor', 'image-background-remover', 'image-cropper'],
  },
  {
    slug: 'image-background-remover',
    name: 'Image Background Remover',
    path: '/image-background-remover/',
    category: 'image-tools',
    shortDescription: 'Remove image backgrounds online with Smart Auto cutout, Magic Wand, Erase/Restore brushes, and transparent PNG export.',
    intro:
      'Remove backgrounds from photos, product images, and logos right inside your browser with zero uploads. Use Smart Auto border detection, click interior areas with Magic Wand, polish edges with Erase/Restore brushes, and export crisp transparent PNG or solid-backdrop images.',
    seoTitle: 'Image Background Remover Online Free — Transparent PNG Cutout | Toolixoo',
    seoDescription:
      'Remove image backgrounds online for free directly in your browser. Smart Auto cutout, Magic Wand, touch-up brush, and instant transparent PNG export on Toolixoo.',
    iconName: 'Wand2',
    keywords: [
      'image background remover',
      'remove background from image',
      'transparent background maker',
      'bg remover online free',
      'png cutout tool',
    ],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Toolixoo samples perimeter backdrop colors and runs edge-aware perceptual flood-fill segmentation locally on HTML5 Canvas—keeping foreground subjects intact while letting you click interior pockets with Magic Wand or refine fine edges with Erase and Restore brushes.',
    instructions: [
      'Drop or upload a JPG, PNG, or WebP photo or logo (up to 25 MB).',
      'Smart Auto immediately removes the outer background; adjust Color Sensitivity and Edge Smoothness sliders for crisp edges.',
      'Use Magic Wand to click enclosed pockets (like inside letters or handles) or switch to Erase/Restore Brush for fine manual touch-ups.',
      'Keep Transparent background or pick a solid color fill, then click Download Cutout Image.',
    ],
    features: [
      'Instant Smart Auto border flood-fill with perceptual color matching and edge smoothing',
      'Interactive Magic Wand to clear enclosed background pockets in one click',
      'Precision Erase & Restore touch-up brushes with adjustable brush size and Undo',
      'Export transparent PNG/WebP or place cutouts onto White, Dark, Blue, or custom backgrounds',
    ],
    useCases: [
      'Preparing clean white or transparent product photos for e-commerce stores and catalogs',
      'Creating transparent company logos and icons for slide decks and websites',
      'Isolating headshots and profile avatars onto custom solid studio backdrops',
    ],
    supportedAndLimitations: [
      'Supports JPG, PNG, and WebP files up to 25 MB processed 100% locally in your browser.',
      'Works fastest and cleanest on studio, solid, white, green-screen, or high-contrast backgrounds; busy multi-color scenes can be refined easily with the Erase and Restore brushes.',
    ],
    faqs: [
      {
        question: 'Does Image Background Remover upload my photo to any server?',
        answer:
          'No. Every pixel is segmented and rendered locally inside your browser tab via HTML5 Canvas so private portraits and product images never leave your device.',
      },
      {
        question: 'How do I remove background inside enclosed areas like the letter O or between arms?',
        answer:
          'Select Magic Wand and click inside the enclosed area, or check "Also clear enclosed interior background holes" for uniform backdrops.',
      },
      {
        question: 'Can I put a pure white background behind my cutout for passport or product photos?',
        answer:
          'Yes. Click "White" under Background Fill and download as PNG, WebP, or JPG.',
      },
    ],
    relatedSlugs: ['image-compressor', 'image-editor', 'image-cropper'],
  },
  {
    slug: 'image-resizer',
    name: 'Image Resizer',
    path: '/image-resizer/',
    category: 'image-tools',
    shortDescription: 'Resize images without losing quality to exact pixel dimensions or presets while locking aspect ratio.',
    intro:
      'Resize images without losing quality or stretching proportions directly in your browser. Lock aspect ratios automatically, choose common web and social presets, and export crisp resized JPG, PNG, or WebP files immediately.',
    seoTitle: 'Resize Image Without Losing Quality Online Free — Pixel Resizer | Toolixoo',
    seoDescription:
      'Resize image without losing quality online for free. Change JPG, PNG, and WebP pixel dimensions with aspect-ratio lock and high-precision browser rendering.',
    iconName: 'Maximize2',
    keywords: [
      'resize image without losing quality',
      'resize image',
      'change photo dimensions',
      'pixel resizer',
      'scale image',
      'aspect ratio',
    ],
    popular: true,
    howItWorks:
      'The Image Resizer draws your uploaded graphic onto a high-smoothing HTML5 Canvas configured to your target width and height, preserving transparency for PNG and WebP exports.',
    instructions: [
      'Upload any JPG, PNG, or WebP image from your device.',
      'Enter your target width and height in pixels, or click a quick preset such as HD (1280×720), Full HD (1920×1080), Square (1080×1080), or Open Graph (1200×630).',
      'Keep the Lock Aspect Ratio toggle enabled to prevent distortion, or turn it off for exact custom dimensions.',
      'Click Resize Image, verify the preview and output size, and click Download Resized Image.',
    ],
    features: [
      'Exact pixel width and height inputs with live aspect-ratio locking',
      'One-click presets for social graphics, thumbnails, and standard screen sizes',
      'High-quality browser interpolation with format selection (PNG, JPG, WebP)',
      'Clear warning when scaling above original dimensions',
    ],
    useCases: [
      'Sizing blog featured images to 1200×630 for clean social share cards',
      'Creating uniform square product photos for marketplaces and catalogs',
      'Downscaling 4000px camera photos to web-friendly 1200px or 1920px widths',
    ],
    supportedAndLimitations: [
      'Supports JPG, JPEG, PNG, and WebP files up to 25 MB.',
      'Maximum output dimension is capped at 8,000 × 8,000 pixels to keep browser memory responsive.',
      'When exporting transparent images as JPEG, transparent areas are filled cleanly with white.',
    ],
    faqs: [
      {
        question: 'How do I resize an image without stretching it?',
        answer:
          'Leave "Maintain aspect ratio" enabled. Whenever you type a new width, Toolixoo automatically calculates the matching proportional height (and vice versa).',
      },
      {
        question: 'Can I make an image larger than its original resolution?',
        answer:
          'Yes, up to 8000px per side, though upscaling raster images cannot add new detail and may soften sharpness. Toolixoo shows a notice if your target exceeds the original size.',
      },
      {
        question: 'Which format should I pick for the resized download?',
        answer:
          'Choose WebP for modern web performance, JPEG for photographs, or PNG when you need crisp sharp graphics or transparent backgrounds.',
      },
    ],
    relatedSlugs: ['image-compressor', 'image-editor', 'image-background-remover'],
  },
  {
    slug: 'image-converter',
    name: 'Image Converter',
    path: '/image-converter/',
    category: 'image-tools',
    shortDescription: 'Convert images between JPG, PNG, and WebP formats with clean transparency handling.',
    intro:
      'Switch image file formats effortlessly right in your browser. Convert WebP downloads to universally accepted JPG or PNG, or modernize PNG assets into lightweight WebP files.',
    seoTitle: 'Image Converter Online Free — Convert JPG, PNG & WebP | Toolixoo',
    seoDescription:
      'Convert images between JPG, PNG, and WebP online for free in your browser. Handles transparency cleanly when converting PNG or WebP to JPG.',
    iconName: 'RefreshCw',
    keywords: ['image converter', 'webp to jpg', 'png to jpg', 'jpg to webp', 'convert image format'],
    recentlyAdded: true,
    howItWorks:
      'Toolixoo loads your source image locally and renders it onto a Canvas targeting your selected MIME type (`image/jpeg`, `image/png`, or `image/webp`). When converting to JPEG—which does not support alpha transparency—the tool fills transparent pixels with your selected matte background color instead of turning them black.',
    instructions: [
      'Drop or choose a JPG, PNG, or WebP image to convert.',
      'Pick your target output format: JPG, PNG, or WebP.',
      'If converting to JPG from a transparent image, choose a background matte color (defaults to crisp white) and adjust quality if desired.',
      'Click Convert Image, inspect the converted preview and file size, and click Download.',
    ],
    features: [
      'Converts seamlessly between JPG, PNG, and WebP formats',
      'Smart background matte fill when converting transparent PNG/WebP to JPG',
      'Adjustable quality setting for JPG and WebP exports',
      'Instant side-by-side size comparison and one-click download',
    ],
    useCases: [
      'Converting modern WebP images downloaded from the web into JPG or PNG for older editors and documents',
      'Converting heavy PNG screenshots into WebP to speed up documentation and websites',
      'Exporting transparent logos onto a clean white JPEG canvas for print or forms',
    ],
    supportedAndLimitations: [
      'Accepts JPG, JPEG, PNG, and WebP files up to 25 MB.',
      'Animated WebP files are converted as a static single frame (first frame) because the HTML5 Canvas renders a single bitmap.',
      'Metadata such as EXIF GPS tags is stripped during Canvas re-encoding, which also helps protect photo privacy.',
    ],
    faqs: [
      {
        question: 'What happens to transparent backgrounds when converting PNG to JPG?',
        answer:
          'Because JPG does not support transparency, Toolixoo paints a customizable solid background color (white by default) behind transparent pixels so logos and icons never turn black.',
      },
      {
        question: 'Does converting JPG to PNG improve photo quality?',
        answer:
          'Converting a JPG to PNG prevents additional compression artifacts during future edits, though it cannot restore detail that was already discarded in the original JPG.',
      },
      {
        question: 'Is WebP supported across modern browsers?',
        answer:
          'Yes. Chrome, Safari, Firefox, and Edge all support encoding and viewing WebP images natively.',
      },
    ],
    relatedSlugs: ['image-compressor', 'image-resizer', 'image-cropper'],
  },
  {
    slug: 'image-cropper',
    name: 'Image Cropper',
    path: '/image-cropper/',
    category: 'image-tools',
    shortDescription: 'Crop, rotate, and flip images interactively with square, landscape, portrait, and freeform ratios.',
    intro:
      'Frame your images with precision. Drag to select any crop region, lock to popular aspect ratios, rotate 90 degrees, or flip horizontally and vertically—all directly inside your browser.',
    seoTitle: 'Image Cropper Online Free — Crop, Rotate & Flip Photos | Toolixoo',
    seoDescription:
      'Crop images online for free with interactive drag handles, aspect ratio presets, 90-degree rotation, and horizontal or vertical flip in your browser.',
    iconName: 'Crop',
    keywords: ['crop image', 'photo cropper', 'rotate image', 'flip image', 'square crop'],
    howItWorks:
      'Toolixoo first applies any rotation or horizontal/vertical flip onto an offscreen source canvas, then maps your interactive crop rectangle onto exact pixel coordinates to export a sharp cropped bitmap.',
    instructions: [
      'Upload a JPG, PNG, or WebP image.',
      'Choose an aspect ratio preset (Freeform, 1:1 Square, 16:9 Landscape, 4:3, or 3:4 Portrait) and drag inside the canvas or adjust the corner handles to position your crop.',
      'Use Rotate Left, Rotate Right, Flip Horizontal, or Flip Vertical to orient your photo.',
      'Click Apply Crop Preview to inspect the final result, then download in PNG, JPG, or WebP.',
    ],
    features: [
      'Interactive pointer and touch-friendly crop box with corner resize handles',
      'Aspect ratio presets: Free, 1:1 Square, 16:9 Landscape, 4:3 Classic, and 3:4 Portrait',
      'Non-destructive 90° clockwise/counter-clockwise rotation and horizontal/vertical flip',
      'Live pixel readout of the cropped output dimensions and instant download',
    ],
    useCases: [
      'Framing profile headshots into crisp 1:1 square avatars',
      'Trimming distracting borders from screenshots before adding them to guides',
      'Correcting sideways smartphone images and matching 16:9 presentation slides',
    ],
    supportedAndLimitations: [
      'Supports JPG, JPEG, PNG, and WebP images up to 25 MB.',
      'Supports both mouse dragging on desktop and touch dragging on tablets and mobile phones.',
      'Minimum crop area is 16×16 pixels to prevent empty exports.',
    ],
    faqs: [
      {
        question: 'Can I rotate or flip an image and crop it at the same time?',
        answer:
          'Yes. Every rotation or flip updates the live workspace immediately, and your crop selection applies cleanly to the transformed orientation.',
      },
      {
        question: 'Does cropping reduce the sharpness of the kept region?',
        answer:
          'No. The cropper extracts pixels at 1:1 resolution from the original image inside your selected region without downscaling.',
      },
      {
        question: 'How do I make an exact square crop for a profile picture?',
        answer:
          'Select the 1:1 Square aspect ratio button, drag the crop frame over the subject, and click Download Cropped Image.',
      },
    ],
    relatedSlugs: ['image-resizer', 'image-compressor', 'image-converter'],
  },

  // ===================== PDF TOOLS =====================
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    path: '/image-to-pdf/',
    category: 'pdf-tools',
    shortDescription: 'Combine up to 999 JPG, PNG, and WebP photos into a clean, ordered multi-page PDF document in your browser.',
    intro:
      'Turn photos, scanned receipts, study notes, or presentation graphics into a single polished PDF file—supporting up to 999 pages locally. Arrange page order, select A4, US Letter, or exact image fit, and download privately with zero watermarks.',
    seoTitle: 'Image to PDF Converter Online Free — Up to 999 Pages | Toolixoo',
    seoDescription:
      'Convert JPG, PNG, and WebP images to PDF online for free directly in your browser. Combine up to 999 pages, reorder images, set A4 or US Letter margins, and download instantly.',
    iconName: 'FileText',
    keywords: ['image to pdf', 'jpg to pdf', 'png to pdf', 'photos to pdf', 'combine images into pdf'],
    popular: true,
    howItWorks:
      'Toolixoo embeds JPG and PNG files directly into a client-side PDF document with pdf-lib (and converts WebP images locally via Canvas before embedding), scaling each photo proportionally to fit your chosen page size and margins without distorting aspect ratios.',
    instructions: [
      'Click or drag and drop one or more JPG, PNG, or WebP images into the upload area (up to 999 pages).',
      'Choose your PDF page size (A4, US Letter, or Fit Page to Each Image), orientation, and page margin.',
      'Use the Up and Down buttons to arrange the exact page sequence, or remove any unneeded image.',
      'Click Convert to PDF and download your finished multi-page PDF immediately.',
    ],
    features: [
      'Converts up to 999 JPG, PNG, and WebP images into one ordered PDF locally',
      'Supports A4, US Letter, and Fit-to-Image page sizes with Auto, Portrait, or Landscape orientation',
      'Customizable page margins (None, Small, Standard) with automatic proportional scaling',
      'Live page counter, batch size readout, page reordering, and zero server uploads',
    ],
    useCases: [
      'Combining photographed receipts, ID copies, or handwritten notes into one PDF for email or portal upload',
      'Packaging design mockups, catalogs, or product photos into a clean multi-page review document',
      'Converting multi-page textbook scans or homework sheets into a standard A4 or Letter PDF',
    ],
    supportedAndLimitations: [
      'Supports up to 999 JPG, JPEG, PNG, or WebP images per PDF (maximum 25 MB per individual image).',
      'Each image is placed on its own page centered within the selected margin without stretching.',
      'All processing runs locally inside browser memory; batches over 60 high-resolution images display a helpful memory note and take slightly longer depending on device RAM.',
    ],
    faqs: [
      {
        question: 'How many images or pages can I combine into a single PDF?',
        answer:
          'You can combine up to 999 JPG, PNG, and WebP images into a single multi-page PDF directly inside your browser. For very large high-resolution batches, keep this tab open while Toolixoo embeds each page locally.',
      },
      {
        question: 'Will my photos be cropped or stretched to fit A4 or Letter pages?',
        answer:
          'No. Toolixoo scales each image proportionally to fit inside the printable margin area and centers it cleanly so nothing is cut off or distorted.',
      },
      {
        question: 'Are my photos uploaded to a server during conversion?',
        answer:
          'No. The entire PDF is assembled directly inside your browser using pdf-lib, keeping personal scans and receipts strictly on your device.',
      },
    ],
    relatedSlugs: ['pdf-merger', 'pdf-compressor', 'pdf-to-jpg'],
  },
  {
    slug: 'pdf-merger',
    name: 'PDF Merger',
    path: '/pdf-merger/',
    category: 'pdf-tools',
    shortDescription: 'Merge PDF files online free into one ordered document (up to 999 pages) right inside your browser.',
    intro:
      'Merge PDF files online for free with zero watermarks or server uploads. Join invoices, reports, scanned forms, and study notes (up to 999 combined pages) into a single PDF document, reorder files in your exact sequence, and download privately on your device.',
    seoTitle: 'Merge PDF Files Online Free — Combine PDFs Privately | Toolixoo',
    seoDescription:
      'Merge PDF files online free directly in your browser. Reorder documents, verify page counts up to 999 pages, and combine PDFs securely with zero server uploads on Toolixoo.',
    iconName: 'Files',
    keywords: ['merge pdf files online free', 'merge pdf', 'combine pdf', 'join pdf files', 'pdf combiner'],
    popular: true,
    howItWorks:
      'Powered by pdf-lib running inside your browser, the PDF Merger reads the binary bytes of each selected PDF locally, copies every page into a fresh PDF container in your chosen order, and generates a downloadable Blob with zero server transfers.',
    instructions: [
      'Click to select or drag and drop two or more PDF files into the upload area.',
      'Review each filename, file size, and detected page count in the queue.',
      'Use the Move Up and Move Down controls to arrange the exact document order, or remove any file you no longer need.',
      'Click Merge PDFs and download your combined document immediately.',
    ],
    features: [
      '100% browser-based PDF merging via pdf-lib—sensitive documents stay private',
      'Supports up to 999 combined pages across multiple queued PDFs',
      'Displays filename, file size, and exact page count for every queued PDF',
      'Validates file types and reports encrypted or corrupted PDFs clearly',
    ],
    useCases: [
      'Combining a cover letter, resume, and portfolio sheets into one job application PDF',
      'Assembling monthly receipts and expense reports for accounting submissions',
      'Bundling multi-part class handouts and slide decks into a single study packet',
    ],
    supportedAndLimitations: [
      'Supports standard unencrypted PDF files up to 50 MB per file and up to 999 total combined pages.',
      'Password-protected or DRM-encrypted PDFs cannot be merged until unlocked.',
      'Very large high-resolution scanned PDFs depend on available device memory.',
    ],
    faqs: [
      {
        question: 'Is it safe to merge confidential contracts or tax documents here?',
        answer:
          'Yes. Toolixoo merges your PDF files exclusively inside your browser using JavaScript; no file bytes are transmitted to or stored on an external server.',
      },
      {
        question: 'Is there a watermark added to the merged PDF?',
        answer:
          'Never. Your merged PDF contains only your original pages with no watermarks, branding banners, or trial locks.',
      },
      {
        question: 'Why did one of my PDFs show an encryption error?',
        answer:
          'PDF files locked with an owner or user password restrict programmatic page copying. Remove password protection from that file first, then add it again.',
      },
    ],
    relatedSlugs: ['image-to-pdf', 'pdf-splitter', 'pdf-compressor'],
  },
  {
    slug: 'pdf-splitter',
    name: 'PDF Splitter',
    path: '/pdf-splitter/',
    category: 'pdf-tools',
    shortDescription: 'Extract custom page ranges or split every page of a PDF (up to 999 pages) into downloadable files.',
    intro:
      'Pull out only the pages you need from a long PDF document. Extract a custom page range like "1-3, 5, 8-10" into a focused file or split up to 999 pages individually with optional ZIP download.',
    seoTitle: 'PDF Splitter Online Free — Extract & Split PDF Pages | Toolixoo',
    seoDescription:
      'Split PDF documents by custom page ranges or extract individual pages into separate PDF files online for free in your browser.',
    iconName: 'Scissors',
    keywords: ['split pdf', 'extract pdf pages', 'pdf page extractor', 'separate pdf', 'cut pdf'],
    howItWorks:
      'Toolixoo loads your PDF locally with pdf-lib to inspect total page count, parses and validates your requested page ranges, and builds clean standalone PDF files containing only the pages you selected.',
    instructions: [
      'Upload a PDF document to view its total page count.',
      'Choose a split mode: Extract Selected Ranges into one PDF, Split Ranges into Separate PDFs, or Extract Every Page Individually.',
      'Enter valid page numbers or ranges (for example: 1-3, 5, 7-9) when using custom ranges.',
      'Click Split PDF to generate results, then download individual files or grab all split PDFs together as a ZIP archive.',
    ],
    features: [
      'Instant page count detection upon file selection',
      'Flexible range parser supporting single pages and dash ranges (e.g., 1-4, 6, 9-12)',
      'Supports combined extraction, per-range files, or every-page splitting up to 999 pages',
      'Individual file downloads plus convenient one-click ZIP export for multi-file results',
    ],
    useCases: [
      'Extracting only the signature pages from a lengthy real estate or legal contract',
      'Separating individual student worksheets or invoices from a combined batch scan',
      'Removing cover pages or appendices before sharing a concise report',
    ],
    supportedAndLimitations: [
      'Accepts unencrypted PDF documents up to 50 MB and up to 999 pages.',
      'Page numbers must fall between 1 and the document total page count; invalid or reversed ranges trigger clear validation messages.',
      'Splitting a very large PDF into hundreds of individual files may take several seconds in browser memory.',
    ],
    faqs: [
      {
        question: 'How should I format page ranges?',
        answer:
          'Separate pages or ranges with commas, such as "1-3, 5, 8-10". Spaces are ignored, and Toolixoo validates every range against the document page count before splitting.',
      },
      {
        question: 'Can I download all split pages at once instead of clicking each one?',
        answer:
          'Yes. Whenever a split produces two or more PDF files, a "Download All as ZIP" button appears alongside individual file downloads.',
      },
      {
        question: 'Does splitting alter the text searchability or quality of my PDF?',
        answer:
          'No. Pages are copied structurally without rasterizing them, so selectable text, vector graphics, and links stay crisp.',
      },
    ],
    relatedSlugs: ['image-to-pdf', 'pdf-merger', 'pdf-to-jpg'],
  },
  {
    slug: 'pdf-to-jpg',
    name: 'PDF to JPG',
    path: '/pdf-to-jpg/',
    category: 'pdf-tools',
    shortDescription: 'Render PDF pages into high-resolution JPG images with live previews and ZIP download.',
    intro:
      'Turn PDF pages into shareable JPG images directly inside your browser. Convert a single page, a custom range, or every page at your chosen resolution and download individually or as a ZIP bundle.',
    seoTitle: 'PDF to JPG Converter Online Free — Render PDF Pages to Images | Toolixoo',
    seoDescription:
      'Convert PDF pages to crisp JPG images online for free using PDF.js in your browser. Preview pages, choose resolution, and download individually or as ZIP.',
    iconName: 'FileImage',
    keywords: ['pdf to jpg', 'convert pdf to image', 'pdf page to jpeg', 'render pdf', 'pdf extractor'],
    recentlyAdded: true,
    howItWorks:
      'Using Mozilla PDF.js locally in your browser, Toolixoo renders each selected PDF page onto a high-DPI HTML5 Canvas and encodes it as a clean JPEG image at your chosen scale and quality.',
    instructions: [
      'Upload a PDF file to inspect its page count.',
      'Choose whether to convert All Pages or enter Specific Pages / Ranges (e.g., 1, 3-5).',
      'Select your output render quality (Standard 1.5x or Crisp 2.0x) and JPEG quality percentage.',
      'Click Convert to JPG, preview every rendered page, and download single images or click Download All as ZIP.',
    ],
    features: [
      'Accurate client-side page rendering powered by PDF.js',
      'Convert all pages or only chosen page ranges (up to 999 pages)',
      'Adjustable resolution scale and JPEG compression quality',
      'Thumbnail preview gallery with individual JPG downloads and bundled ZIP export',
    ],
    useCases: [
      'Sharing specific pages of a brochure, flyer, or slide deck on social media or messaging apps',
      'Embedding visual previews of PDF reports inside presentations or documentation',
      'Archiving form receipts as standard photo images for mobile galleries',
    ],
    supportedAndLimitations: [
      'Supports standard unencrypted PDF files up to 50 MB and up to 999 pages.',
      'For documents over 40 pages, converting specific page ranges in segments keeps memory usage smooth on mobile devices.',
      'Rendering speed depends on page complexity (dense vector maps or scanned pages take slightly longer).',
    ],
    faqs: [
      {
        question: 'Does PDF to JPG upload my document to an external converter?',
        answer:
          'No. PDF.js decodes and renders every page locally in your browser, keeping private PDFs on your own computer or phone.',
      },
      {
        question: 'How do I get sharper text in the converted JPG?',
        answer:
          'Select the High (2.0x) render scale and keep JPEG quality at 90% or higher before clicking Convert to JPG.',
      },
      {
        question: 'Can I convert only page 1 as a cover thumbnail?',
        answer:
          'Yes. Switch to "Specific Pages", enter "1", and convert just the first page in under a second.',
      },
    ],
    relatedSlugs: ['image-to-pdf', 'pdf-splitter', 'pdf-merger'],
  },

  // ===================== CALCULATORS =====================
  {
    slug: 'negative-marking-calculator',
    name: 'Negative Marking Calculator',
    path: '/negative-marking-calculator/',
    category: 'calculators',
    shortDescription: 'Calculate exam marks, negative marking deductions, percentage, accuracy, and Pass/Fail status with a visual breakdown.',
    intro:
      'Calculate your exact competitive exam score and percentage with negative marking in seconds. Enter Total Questions, Maximum Marks, Attempted Questions, Wrong Answers, and Negative Marking Ratio (1/4, 1/3, 1/2, or custom)—or pick presets for UPSC, JEE Main, NEET, SSC CGL, IBPS PO, and RRB.',
    seoTitle: 'Negative Marking Calculator Online Free — Exam Marks & Percentage | Toolixoo',
    seoDescription:
      'Calculate exam final score, negative marking deductions, percentage, accuracy, and Pass/Fail status online for free. Supports 1/4, 1/3, 1/2, and custom ratios for UPSC, JEE, NEET, SSC & banking exams.',
    iconName: 'Calculator',
    keywords: [
      'negative marking calculator',
      'exam marks calculator',
      'exam percentage calculator',
      '1/4 negative marking calculator',
      '1/3 negative marking calculator',
      'upsc marks calculator',
      'neet jee ssc score calculator',
    ],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Toolixoo automatically computes marks per question (Maximum Marks ÷ Total Questions), derives Correct Answers (Attempted − Wrong), deducts the chosen negative ratio per wrong answer, and plots your exact Final Score, Percentage, Accuracy %, and visual pie chart locally in your browser.',
    instructions: [
      'Enter Total Questions and Maximum Marks—or tap a 1-click preset like UPSC Prelims, JEE Main, NEET UG, SSC CGL, IBPS PO, or RRB NTPC.',
      'Enter your Attempted Questions and Wrong Answers.',
      'Select your exam’s Negative Marking Ratio (1/4, 1/3, 1/2, 1/5, No Negative, or Custom marks per wrong answer) and optional Passing Percentage.',
      'Click Calculate (or view live results instantly) to inspect Final Score, Percentage, Pass/Fail status, Accuracy %, and the visual chart.',
    ],
    features: [
      'Instant Final Score, Percentage, Accuracy %, and Pass/Fail evaluation',
      'Supports 1/4, 1/3, 1/2, 1/5, 1/6, 2/3, 1/1, No Negative, and Custom penalty schemes',
      'One-click presets for UPSC Prelims, JEE Main, NEET UG, SSC CGL, IBPS/SBI PO, and RRB NTPC',
      'Interactive visual breakdown chart (Correct vs. Wrong vs. Unattempted) and visible step-by-step formula',
    ],
    useCases: [
      'Checking mock test and answer-key scores for UPSC, SSC, JEE, NEET, GATE, and banking exams',
      'Testing how guessing extra questions impacts your final percentage under 1/4 or 1/3 negative marking',
      'Quickly sharing a clean copied score summary with mentors or study groups',
    ],
    supportedAndLimitations: [
      'Runs 100% locally in your browser with instant validation so Wrong Answers never exceed Attempted Questions.',
      'Supports decimal maximum marks and fractional negative penalties cleanly rounded to two decimal places.',
    ],
    faqs: [
      {
        question: 'How is 1/4 negative marking calculated?',
        answer:
          'Under 1/4 negative marking, each wrong answer deducts 25% of the marks allotted to one question. For example, if each question carries 5 marks (500 marks ÷ 100 questions), every wrong answer deducts 1.25 marks.',
      },
      {
        question: 'What happens to unattempted questions?',
        answer:
          'Unattempted questions earn 0 marks and incur 0 negative penalty. Toolixoo automatically calculates Unattempted = Total Questions − Attempted Questions.',
      },
      {
        question: 'Can I use custom negative marks like -0.5 or -1 per wrong answer?',
        answer:
          'Yes. Select "Custom Deduction (marks/wrong)" in the Negative Marking Ratio dropdown and type any exact deduction value.',
      },
    ],
    relatedSlugs: ['percentage-calculator', 'average-calculator', 'age-calculator'],
  },
  {
    slug: 'percentage-calculator',
    name: 'Percentage Calculator',
    path: '/percentage-calculator/',
    category: 'calculators',
    shortDescription: 'Calculate percentages online—including increase, decrease, and difference—with step-by-step formulas.',
    intro:
      'Calculate percentages online accurately without second-guessing the math. Switch between five dedicated calculation modes and review the exact formula and step-by-step breakdown for every answer.',
    seoTitle: 'Calculate Percentage Online Free — Increase, Decrease & Difference | Toolixoo',
    seoDescription:
      'Calculate percentage online for free: find X% of Y, percentage of total, percentage increase, decrease, and percentage difference with step-by-step formulas.',
    iconName: 'Percent',
    keywords: ['calculate percentage online', 'percentage calculator', 'percent increase', 'percent decrease', 'percentage difference'],
    popular: true,
    howItWorks:
      'Each mode applies standard arithmetic formulas immediately as you type, formats values with clean tabular precision, and displays both the algebraic equation and substituted calculation steps.',
    instructions: [
      'Select one of the five calculation modes: "What is X% of Y?", "X is what % of Y?", Percentage Increase, Percentage Decrease, or Percentage Difference.',
      'Type your numbers into the two input fields (decimals and negative numbers where mathematically valid are supported).',
      'Read the live result along with the exact formula and step-by-step calculation.',
      'Use Copy Result to copy the computed value or Reset to clear the inputs.',
    ],
    features: [
      'Five core percentage modes in one clean tabbed workspace',
      'Transparent formula display and step-by-step arithmetic explanation',
      'Handles decimals, large values, and division-by-zero validation cleanly',
      'One-click copy for results and instant recalculation as you type',
    ],
    useCases: [
      'Calculating sales tax, restaurant tips, commission splits, and freelance markups',
      'Measuring month-over-month revenue growth, traffic changes, or exam score improvements',
      'Comparing two prices or benchmark figures using symmetric percentage difference',
    ],
    supportedAndLimitations: [
      'Supports standard IEEE 754 floating-point precision up to 12 significant digits and rounds display values cleanly to avoid trailing binary noise.',
      'Division by zero (such as finding percentage increase from 0) displays a clear mathematical explanation instead of an undefined output.',
    ],
    faqs: [
      {
        question: 'What is the difference between percentage change and percentage difference?',
        answer:
          'Percentage increase or decrease measures directional change from an original starting value to a new value. Percentage difference compares two values symmetrically using their average as the denominator.',
      },
      {
        question: 'How do I calculate what percentage X is of Y?',
        answer:
          'Divide X by Y and multiply by 100. For example, 45 out of 60 equals (45 / 60) × 100 = 75%.',
      },
      {
        question: 'Can I enter decimal percentages like 7.25%?',
        answer:
          'Yes. All fields accept decimals so you can accurately compute sales tax rates, interest figures, and statistical margins.',
      },
    ],
    relatedSlugs: ['discount-calculator', 'age-calculator', 'unit-converter'],
  },
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    path: '/age-calculator/',
    category: 'calculators',
    shortDescription: 'Find your exact age in years, months, days, total days lived, and countdown to your next birthday.',
    intro:
      'Calculate exact chronological age down to the day. Check years, months, and days lived, total weeks and hours, day of the week born, and exact days remaining until the next birthday.',
    seoTitle: 'Age Calculator Online Free — Exact Age in Years, Months & Days | Toolixoo',
    seoDescription:
      'Calculate your exact age from date of birth in years, months, days, and total days lived. Handles leap years and calculates next birthday countdown.',
    iconName: 'CalendarDays',
    keywords: ['age calculator', 'date of birth calculator', 'days lived', 'next birthday countdown', 'exact age'],
    howItWorks:
      'The Age Calculator uses calendar-aware UTC date arithmetic that respects variable month lengths (28, 29, 30, and 31 days) and leap years (including February 29 birthdays) so results never drift across daylight saving time changes.',
    instructions: [
      'Pick your Date of Birth using the date input.',
      'Optionally change the "Calculate Age As Of" target date (defaults to today).',
      'View your exact breakdown in years, months, and days, plus total days lived and your upcoming birthday countdown.',
      'Click Copy Summary to save the full breakdown or Reset to return to today.',
    ],
    features: [
      'Exact years, months, and days calendar calculation',
      'Total days, weeks, and approximate hours lived',
      'Next birthday date, day of the week, and days-remaining countdown',
      'Accurate leap-year handling including February 29 birth dates',
    ],
    useCases: [
      'Verifying exact age eligibility for school enrollment, insurance forms, or travel bookings',
      'Tracking baby and toddler milestones in exact months and days',
      'Planning milestone birthdays and calculating age on a past or future reference date',
    ],
    supportedAndLimitations: [
      'Validates that the date of birth is not after the target reference date.',
      'For individuals born on February 29, non-leap-year next birthdays are displayed on February 28 with a clear leap-year note.',
    ],
    faqs: [
      {
        question: 'How does the calculator handle leap years and February 29?',
        answer:
          'Total days lived counts every actual February 29 leap day between your birth date and the target date. Month borrowing uses the true day count of the preceding calendar month.',
      },
      {
        question: 'Can I calculate how old I will be on a future date?',
        answer:
          'Yes. Change the "Age as of date" field to any future date to see your exact age on that day.',
      },
      {
        question: 'Does timezone or daylight saving time affect the day count?',
        answer:
          'No. All calculations normalize dates to UTC midnight so daylight saving transitions never add or drop a day.',
      },
    ],
    relatedSlugs: ['percentage-calculator', 'discount-calculator', 'unit-converter'],
  },
  {
    slug: 'discount-calculator',
    name: 'Discount Calculator',
    path: '/discount-calculator/',
    category: 'calculators',
    shortDescription: 'Calculate final sale prices, dollar savings, optional tax, and stacked extra discounts instantly.',
    intro:
      'Know what you will actually pay before reaching checkout. Enter an original price and discount percentage—plus optional stacked coupon discounts or sales tax—to see your exact final price and total savings.',
    seoTitle: 'Discount Calculator Online Free — Sale Price & Savings | Toolixoo',
    seoDescription:
      'Calculate final sale price, total amount saved, stacked multiple discounts, and optional sales tax instantly with Toolixoo free Discount Calculator.',
    iconName: 'Tag',
    keywords: ['discount calculator', 'sale price calculator', 'percent off', 'stacked discount', 'savings calculator'],
    howItWorks:
      'Toolixoo applies your primary percentage discount to the original price, optionally chains one or more extra percentage-off coupons sequentially (just like retail registers), and computes the effective combined discount percentage and exact savings.',
    instructions: [
      'Enter the Original Price of the item.',
      'Enter the primary Discount Percentage (or click a quick preset such as 15%, 20%, 25%, or 50%).',
      'Optionally add extra stacked discounts (e.g., an extra 10% coupon on top of a 30% sale) or include an optional sales tax rate.',
      'Review the Final Price, Total Amount Saved, and Effective Discount Rate immediately.',
    ],
    features: [
      'Instant final price and total savings calculation',
      'Supports multiple stacked percentage discounts in sequence',
      'Optional sales tax calculation with clear pre-tax and after-tax breakdown',
      'Quick discount percentage presets and one-click summary copy',
    ],
    useCases: [
      'Checking real checkout totals during holiday sales with stacked promo codes',
      'Comparing whether "30% off + extra 15% off" beats a flat "40% off" promotion',
      'Pricing clearance items and calculating promotional margins for small businesses',
    ],
    supportedAndLimitations: [
      'Discount percentages must be between 0% and 100%, and original prices must be zero or positive.',
      'Stacked discounts apply sequentially to the remaining balance, which reflects standard retail POS math (e.g., 20% off followed by 10% off equals 28% total off, not 30%).',
    ],
    faqs: [
      {
        question: 'Why is 20% off plus an extra 10% off equal to 28% instead of 30%?',
        answer:
          'Because the second 10% discount applies to the already reduced 80% price rather than the original sticker price: 100 × 0.80 × 0.90 = 72, which is a 28% total reduction.',
      },
      {
        question: 'Does the calculator work with any currency?',
        answer:
          'Yes. You can switch the currency symbol ($, £, €, A$, C$) or calculate using pure numeric amounts—the percentage math is identical across currencies.',
      },
      {
        question: 'How is optional sales tax applied?',
        answer:
          'Sales tax is applied to the discounted subtotal after all promotional discounts are deducted, matching standard retail checkout rules.',
      },
    ],
    relatedSlugs: ['percentage-calculator', 'age-calculator', 'unit-converter'],
  },

  // ===================== TEXT TOOLS =====================
  {
    slug: 'word-counter',
    name: 'Word Counter',
    path: '/word-counter/',
    category: 'text-tools',
    shortDescription: 'Count words, characters, sentences, paragraphs, reading time, and speaking time live as you type.',
    intro:
      'Analyze essays, blog posts, product copy, and speeches in real time. Paste or type text to see instant word counts, character totals with and without spaces, sentence and paragraph counts, and estimated reading and speaking durations.',
    seoTitle: 'Word Counter Online Free — Words, Characters & Reading Time | Toolixoo',
    seoDescription:
      'Count words, characters with and without spaces, sentences, paragraphs, and estimated reading or speaking time live in your browser on Toolixoo.',
    iconName: 'AlignLeft',
    keywords: ['word counter', 'character counter', 'reading time calculator', 'sentence counter', 'essay word count'],
    popular: true,
    howItWorks:
      'Every keystroke updates live statistics locally in JavaScript. Words are tokenized across Unicode whitespace boundaries, sentences are segmented by terminal punctuation, and reading/speaking estimates use standard rates of 200 words per minute (reading) and 130 words per minute (speaking).',
    instructions: [
      'Type directly into the editor or paste your draft text.',
      'Monitor the live metrics bar above the editor for words, characters (with and without spaces), sentences, paragraphs, reading time, and speaking time.',
      'Click Copy Stats to copy a formatted summary, Copy Text to copy your draft, or Clear to reset the editor.',
    ],
    features: [
      'Instant live updates with zero button clicks required',
      'Tracks words, characters with spaces, characters without spaces, sentences, and paragraphs',
      'Estimates reading time (200 WPM) and speaking time (130 WPM)',
      'Clean distraction-free writing area with top keyword frequency insights',
    ],
    useCases: [
      'Meeting strict academic essay word limits or scholarship application character caps',
      'Checking SEO title tags (50–60 chars), meta descriptions (120–160 chars), and social post lengths',
      'Timing presentations, video scripts, and podcast introductions accurately',
    ],
    supportedAndLimitations: [
      'Handles large articles and chapters smoothly up to 500,000 characters in browser memory.',
      'Reading and speaking times are practical averages; technical material or deliberate pauses may take slightly longer.',
    ],
    faqs: [
      {
        question: 'Is the text I paste into the Word Counter saved anywhere?',
        answer:
          'No. Everything stays inside your browser tab and is discarded when you clear the field or close the page.',
      },
      {
        question: 'How are reading time and speaking time calculated?',
        answer:
          'Reading time is based on an average adult silent reading pace of 200 words per minute, and speaking time uses a comfortable presentation pace of 130 words per minute.',
      },
      {
        question: 'Does hyphenated text count as one word?',
        answer:
          'Yes. Standard whitespace tokenization treats hyphenated compounds such as "well-known" as one word, matching most word processors.',
      },
    ],
    relatedSlugs: ['case-converter', 'text-repeater'],
  },
  {
    slug: 'case-converter',
    name: 'Case Converter',
    path: '/case-converter/',
    category: 'text-tools',
    shortDescription: 'Transform text instantly between UPPERCASE, lowercase, Title Case, Sentence case, and Capitalized Case.',
    intro:
      'Fix accidental Caps Lock paragraphs, format blog headlines cleanly, or normalize spreadsheet labels in one click. Preview live conversions and copy your formatted text immediately.',
    seoTitle: 'Case Converter Online Free — Uppercase, Lowercase & Title Case | Toolixoo',
    seoDescription:
      'Convert text between UPPERCASE, lowercase, Title Case, Sentence case, and Capitalized Case live in your browser with Toolixoo free Case Converter.',
    iconName: 'CaseSensitive',
    keywords: ['case converter', 'uppercase to lowercase', 'title case converter', 'sentence case', 'capitalize text'],
    howItWorks:
      'Toolixoo applies clean linguistic casing rules directly to your input text—including English minor-word awareness for Title Case (keeping short words like "and", "of", and "the" lowercase unless first or last) and sentence-boundary detection for Sentence case.',
    instructions: [
      'Paste or type your source text into the input editor.',
      'Click your desired case mode: UPPERCASE, lowercase, Title Case, Sentence case, or Capitalized Case.',
      'Inspect the live transformed output immediately.',
      'Click Copy Output to copy the converted text, or Apply to Input to continue editing.',
    ],
    features: [
      'Supports UPPERCASE, lowercase, Title Case, Sentence case, and Capitalized Case',
      'Smart Title Case respects common English minor words while capitalizing opening and closing words',
      'Live instant conversion as you edit or switch modes',
      'One-click Copy and Clear controls with character count readout',
    ],
    useCases: [
      'Repairing paragraphs accidentally typed with Caps Lock enabled',
      'Formatting article headings, video titles, and email subject lines into proper Title Case',
      'Standardizing inconsistent customer names or category labels before importing spreadsheets',
    ],
    supportedAndLimitations: [
      'Preserves line breaks and paragraph structure across all five casing modes.',
      'Acronyms (like NASA or HTML) inside Sentence case or Title Case may need manual review after conversion because automated casing treats all words uniformly.',
    ],
    faqs: [
      {
        question: 'What is the difference between Title Case and Capitalized Case?',
        answer:
          'Capitalized Case capitalizes the first letter of every single word, whereas Title Case leaves short English articles, conjunctions, and prepositions (such as "a", "the", "of", "in") lowercase unless they begin or end a line.',
      },
      {
        question: 'How does Sentence case detect new sentences?',
        answer:
          'It capitalizes the first letter of each paragraph and the first letter following terminal punctuation such as periods, exclamation marks, or question marks.',
      },
      {
        question: 'Does the converter work with accented international characters?',
        answer:
          'Yes. JavaScript Unicode case transformations handle accented Latin characters such as é, ñ, ü, and ç cleanly.',
      },
    ],
    relatedSlugs: ['word-counter', 'text-repeater'],
  },
  {
    slug: 'text-repeater',
    name: 'Text Repeater',
    path: '/text-repeater/',
    category: 'text-tools',
    shortDescription: 'Repeat any word, line, or snippet with custom separators and built-in browser safety limits.',
    intro:
      'Generate repeated text strings for UI stress testing, list templates, mock data, or formatting tasks. Choose line breaks, spaces, commas, or custom separators with built-in safeguards so your browser never freezes.',
    seoTitle: 'Text Repeater Online Free — Repeat Text with Custom Separators | Toolixoo',
    seoDescription:
      'Repeat words, phrases, or lines up to thousands of times with newline, space, comma, or custom separators. Fast, safe browser-based Text Repeater.',
    iconName: 'Repeat',
    keywords: ['text repeater', 'repeat string', 'duplicate lines', 'word multiplier', 'copy repeated text'],
    howItWorks:
      'The Text Repeater validates both your repetition count and total projected character output before assembling the string in memory, ensuring instant generation while preventing out-of-memory browser crashes.',
    instructions: [
      'Enter the word, phrase, or multi-line snippet you want to repeat.',
      'Set the Repetition Count (from 1 up to 10,000, subject to total output length safety limits).',
      'Choose a separator: New Line, Space, Comma + Space, None, or your own Custom Separator (plus optional numbering).',
      'Click Repeat Text to generate the preview, then click Copy Result or Download TXT.',
    ],
    features: [
      'Supports newline, space, comma, empty, and custom separators',
      'Optional automatic line numbering for structured lists',
      'Hard browser-protection cap (1,000,000 characters max) prevents tab freezes',
      'Instant character/line count summary with Copy and Clear actions',
    ],
    useCases: [
      'Creating long placeholder strings to test form validation and text truncation in web interfaces',
      'Generating repetitive markdown checklist templates or CSV scaffolding lines',
      'Building bulk test records quickly without writing a throwaway script',
    ],
    supportedAndLimitations: [
      'Maximum 10,000 repetitions and 1,000,000 total output characters per run to keep browser rendering responsive.',
      'Outputs over 100,000 characters are summarized in the preview box while still allowing full copy or download.',
    ],
    faqs: [
      {
        question: 'Why is there a maximum character limit on repeated output?',
        answer:
          'Allowing unrestricted multi-gigabyte text generation can freeze or crash a browser tab. Capping output at 1,000,000 characters covers real testing and formatting needs while keeping the page instant.',
      },
      {
        question: 'Can I add numbers in front of each repeated item?',
        answer:
          'Yes. Toggle "Add sequential numbering" to prefix every repetition cleanly (1., 2., 3., and so on).',
      },
      {
        question: 'Does the repeater preserve line breaks inside my input text?',
        answer:
          'Yes. Multi-line blocks are preserved intact and separated by whichever separator you choose.',
      },
    ],
    relatedSlugs: ['case-converter', 'word-counter'],
  },

  // ===================== DEVELOPER TOOLS =====================
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    path: '/json-formatter/',
    category: 'developer-tools',
    shortDescription: 'Format JSON online, minify payloads, and validate syntax with exact line and column diagnostics.',
    intro:
      'Format JSON online into cleanly indented, human-readable data—or minify formatted JSON for compact API requests. Validate syntax instantly with precise error messages and line/column pointers inside your browser.',
    seoTitle: 'Format JSON Online Free — Pretty Print, Validate & Minify JSON | Toolixoo',
    seoDescription:
      'Format JSON online for free in your browser. Beautify, minify, and validate JSON payloads with line and column syntax error diagnostics on Toolixoo.',
    iconName: 'Braces',
    keywords: ['format json online', 'json formatter', 'json validator', 'json beautifier', 'minify json', 'pretty print json'],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Toolixoo parses your JSON string locally using the native ECMAScript `JSON.parse` engine, computes exact line and column coordinates when a syntax error occurs, and serializes valid structures with your chosen indentation (2 spaces, 4 spaces, or tabs) or compact single-line output.',
    instructions: [
      'Paste raw JSON into the editor, or click Load Sample JSON to explore with an example.',
      'Choose your indentation preference (2 Spaces, 4 Spaces, or Tab).',
      'Click Format JSON to beautify, Minify JSON to strip whitespace, or Validate to verify structure without changing formatting.',
      'If invalid syntax is detected, check the error banner for the exact message, line, and column number, then copy the clean result once valid.',
    ],
    features: [
      'Beautify JSON with 2-space, 4-space, or tab indentation',
      'One-click Minify mode for compact payload transmission',
      'Clear syntax validation with line and column diagnostics',
      'Displays parsed structure stats (root type, keys/items count, byte size)',
    ],
    useCases: [
      'Inspecting dense API responses from REST endpoints and webhooks',
      'Validating configuration files (`package.json`, `tsconfig.json`, theme schemas) before committing code',
      'Minifying JSON payloads before embedding them in environment variables or HTTP test clients',
    ],
    supportedAndLimitations: [
      'Follows strict RFC 8259 JSON specification: double-quoted keys, no trailing commas, and no JavaScript comments.',
      'All payloads stay inside your browser—API keys or private responses pasted here are never sent across the network.',
    ],
    faqs: [
      {
        question: 'Why does the validator reject single quotes or trailing commas?',
        answer:
          'Standard JSON (RFC 8259) requires double quotes around all object keys and string values and prohibits trailing commas after the last item in an object or array.',
      },
      {
        question: 'Can I paste sensitive API responses safely?',
        answer:
          'Yes. Formatting and validation happen strictly inside your local browser session with zero backend API requests.',
      },
      {
        question: 'What does Minify JSON do?',
        answer:
          'Minification removes all unnecessary spaces, tabs, and line breaks while preserving every string value and data structure identically.',
      },
    ],
    relatedSlugs: ['base64-encoder-decoder', 'uuid-generator', 'json-validator'],
  },
  {
    slug: 'base64-encoder-decoder',
    name: 'Base64 Encoder / Decoder',
    path: '/base64-encoder-decoder/',
    category: 'developer-tools',
    shortDescription: 'Convert Base64 to text or encode UTF-8 strings to Base64 with full Unicode and URL-safe support.',
    intro:
      'Convert Base64 to readable text or encode plain text, JSON snippets, and international UTF-8 strings to Base64 without character corruption. Validates malformed input gracefully and runs entirely in your browser.',
    seoTitle: 'Convert Base64 to Text & Encode Online Free — UTF-8 Base64 Tool | Toolixoo',
    seoDescription:
      'Convert Base64 to text or encode UTF-8 text to Base64 online for free. Supports Unicode, URL-safe Base64, and instant browser-local processing on Toolixoo.',
    iconName: 'Binary',
    keywords: ['convert base64 to text', 'base64 decode', 'base64 encode', 'utf8 base64', 'text to base64'],
    popular: true,
    howItWorks:
      'Unlike naive `btoa`/`atob` tools that crash on emojis or non-ASCII text, Toolixoo uses `TextEncoder` and `TextDecoder` to convert UTF-8 byte streams cleanly into Base64 (supporting both standard and URL-safe variants) and back.',
    instructions: [
      'Select Encode to Base64 or Decode from Base64 mode.',
      'Paste or type your input text or Base64 string into the input box.',
      'Optionally toggle URL-safe Base64 (replaces `+` and `/` with `-` and `_`) when encoding for URLs or JWT segments.',
      'Click Encode/Decode (or enable Live Mode), then copy the output with one click.',
    ],
    features: [
      'Full UTF-8 / Unicode support including accented letters, CJK scripts, and emojis',
      'Supports standard RFC 4648 Base64 and URL-safe Base64 variants',
      'Graceful validation and clear error reporting for malformed Base64 strings',
      'Quick Swap Input/Output button for rapid round-trip testing',
    ],
    useCases: [
      'Inspecting Base64-encoded headers, configuration blocks, or webhook signatures',
      'Encoding HTTP Basic Authentication credentials during local API debugging',
      'Safely embedding short text or SVG snippets inside data URIs',
    ],
    supportedAndLimitations: [
      'Base64 is an encoding scheme, not encryption—anyone can decode a Base64 string without a secret key.',
      'Supports strings up to 2,000,000 characters in browser memory.',
    ],
    faqs: [
      {
        question: 'Does Base64 encrypt my data?',
        answer:
          'No. Base64 only represents binary data using ASCII characters for safe transport. Never rely on Base64 alone to hide secrets or passwords.',
      },
      {
        question: 'Why does this tool support emojis and non-English characters when btoa() fails?',
        answer:
          'Browser `btoa()` only handles single-byte Latin-1 characters. Toolixoo first encodes text into UTF-8 bytes via `TextEncoder` before converting to Base64.',
      },
      {
        question: 'Can it decode Base64 strings that omit trailing "=" padding?',
        answer:
          'Yes. The decoder automatically normalizes URL-safe characters (`-`, `_`) and restores missing `=` padding before decoding.',
      },
    ],
    relatedSlugs: ['url-encoder-decoder', 'json-formatter'],
  },

  // ===================== OTHER TOOLS =====================
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    path: '/qr-code-generator/',
    category: 'other-tools',
    shortDescription: 'Create scannable PNG QR codes for URLs, text, Wi-Fi, email, phone numbers, and vCard contacts.',
    intro:
      'Generate crisp, high-contrast QR codes in seconds. Choose from six dedicated payload templates, customize foreground and background colors, pick your export pixel size, and download a clean PNG immediately.',
    seoTitle: 'QR Code Generator Online Free — URL, Wi-Fi, Email & Contact PNG | Toolixoo',
    seoDescription:
      'Generate free custom QR codes for URLs, text, Wi-Fi networks, email, phone numbers, and vCard contacts. Customize colors and download PNG on Toolixoo.',
    iconName: 'QrCode',
    keywords: ['qr code generator', 'wifi qr code', 'vcard qr', 'free qr maker', 'download png qr'],
    popular: true,
    howItWorks:
      'Toolixoo builds standard-compliant payloads (plain text, URLs, `WIFI:` strings, `mailto:`, `tel:`, and vCard 3.0 contact cards) and renders crisp QR matrices onto an HTML5 Canvas locally—creating permanent static QR codes that never expire.',
    instructions: [
      'Choose a QR type tab: URL, Text, Wi-Fi, Email, Phone, or Contact (vCard).',
      'Fill in the required fields (for example, your website link or Wi-Fi network name and password).',
      'Customize the foreground color, background color, error correction level, and output pixel size (256px to 1024px).',
      'Verify the live QR preview with your phone camera if desired, then click Download PNG.',
    ],
    features: [
      'Six structured QR templates: URL, Plain Text, Wi-Fi, Email, Phone, and Contact (vCard)',
      'Custom foreground and background color pickers with contrast warning',
      'Selectable PNG sizes (256px, 512px, 768px, 1024px) and error correction levels',
      'Static client-side QR codes with no tracking redirects and no expiration dates',
    ],
    useCases: [
      'Printing guest Wi-Fi QR cards for offices, rental homes, and cafes',
      'Adding scannable contact vCards or website links onto business cards and flyers',
      'Linking event posters and packaging directly to product guides or menus',
    ],
    supportedAndLimitations: [
      'Always keep dark foreground colors on light backgrounds for reliable scanning across phone cameras.',
      'QR codes hold up to ~2,000 alphanumeric characters, though shorter payloads produce cleaner, faster-scanning modules.',
    ],
    faqs: [
      {
        question: 'Do QR codes created on Toolixoo expire?',
        answer:
          'No. Every QR code encodes your exact data directly into the matrix with no intermediary redirect server, so it will keep working indefinitely.',
      },
      {
        question: 'Is it safe to generate a Wi-Fi QR code with my network password?',
        answer:
          'Yes. The Wi-Fi string and QR image are rendered exclusively inside your browser and are never transmitted over the internet.',
      },
      {
        question: 'Why does the tool warn about low color contrast?',
        answer:
          'Phone cameras rely on strong luminance contrast between dark modules and a light background. Inverted or pale color pairs may fail to scan in dim lighting.',
      },
    ],
    relatedSlugs: ['url-encoder-decoder', 'color-picker', 'password-generator'],
  },
  {
    slug: 'password-generator',
    name: 'Password Generator',
    path: '/password-generator/',
    category: 'other-tools',
    shortDescription: 'Generate cryptographically strong random passwords locally using the browser Web Crypto API.',
    intro:
      'Create unpredictable passwords tailored to any account policy. Adjust length, character sets, and ambiguous character exclusion—powered strictly by `window.crypto.getRandomValues()` rather than `Math.random()`.',
    seoTitle: 'Password Generator Online Free — Secure Web Crypto Passwords | Toolixoo',
    seoDescription:
      'Generate strong, random passwords privately in your browser using the Web Crypto API. Customize length, symbols, and strength check on Toolixoo.',
    iconName: 'KeyRound',
    keywords: ['password generator', 'strong password', 'random password', 'web crypto password', 'secure password'],
    popular: true,
    howItWorks:
      'Every character is chosen using rejection-sampled cryptographic randomness from the browser `window.crypto.getRandomValues()` CSPRNG, eliminating modulo bias and guaranteeing at least one character from every selected character class.',
    instructions: [
      'Set your desired password length using the slider (from 8 up to 64 characters; 16+ is recommended for important accounts).',
      'Select which character types to include: Uppercase (A–Z), Lowercase (a–z), Numbers (0–9), and Symbols (!@#$...).',
      'Optionally enable "Exclude ambiguous characters" to omit look-alike glyphs such as `l`, `1`, `I`, `0`, and `O`.',
      'Click Generate New Password, inspect the entropy strength indicator, and click Copy Password.',
    ],
    features: [
      'Cryptographically secure generation using Web Crypto API with rejection sampling',
      'Configurable length (8–64) and granular character set toggles',
      'Optional exclusion of visually ambiguous characters (0, O, 1, l, I)',
      'Real-time entropy calculation in bits plus batch generation of 5 alternatives',
    ],
    useCases: [
      'Securing banking, email, cloud hosting, and password manager master accounts',
      'Generating strong Wi-Fi passphrases and database credentials during project setup',
      'Replacing reused credentials with unique, high-entropy passwords per service',
    ],
    supportedAndLimitations: [
      'Requires at least one character set to be checked.',
      'Passwords are generated purely in browser memory and are never logged, transmitted, or stored by Toolixoo.',
    ],
    faqs: [
      {
        question: 'Why does Toolixoo use the Web Crypto API instead of Math.random()?',
        answer:
          '`Math.random()` is a non-cryptographic pseudorandom generator whose output can be predictable. `crypto.getRandomValues()` draws entropy from your operating system cryptographic source.',
      },
      {
        question: 'How long should a strong password be?',
        answer:
          'At least 16 characters mixing uppercase, lowercase, numbers, and symbols provides over 100 bits of entropy, which is widely recommended for sensitive accounts.',
      },
      {
        question: 'Does Toolixoo store any generated passwords?',
        answer:
          'No. Generation occurs strictly in temporary client memory and disappears as soon as you leave or refresh the page.',
      },
    ],
    relatedSlugs: ['qr-code-generator', 'base64-encoder-decoder'],
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    path: '/unit-converter/',
    category: 'other-tools',
    shortDescription: 'Convert accurately across Length, Weight, Temperature, Speed, Area, Volume, Time, and Digital Storage.',
    intro:
      'Switch effortlessly between imperial, metric, and digital measurements. Pick any of eight measurement categories, enter a value, swap units in one click, and view both the primary result and a quick comparison table.',
    seoTitle: 'Unit Converter Online Free — Length, Weight, Temp & Storage | Toolixoo',
    seoDescription:
      'Convert units accurately across Length, Weight, Temperature, Speed, Area, Volume, Time, and Digital Storage with instant formulas on Toolixoo.',
    iconName: 'ArrowLeftRight',
    keywords: ['unit converter', 'metric to imperial', 'cm to inches', 'kg to lbs', 'celsius to fahrenheit'],
    recentlyAdded: true,
    howItWorks:
      'Linear unit categories convert through high-precision SI base units (meters, kilograms, square meters, liters, seconds, bytes) while Temperature applies exact offset conversions between Celsius, Fahrenheit, and Kelvin.',
    instructions: [
      'Select one of the eight measurement categories: Length, Weight, Temperature, Speed, Area, Volume, Time, or Digital Storage.',
      'Choose your "From" unit and "To" unit from the dropdown menus.',
      'Type any numeric value to see the instant converted result and conversion formula.',
      'Click Swap to reverse the direction, Copy to grab the value, or inspect the all-units reference table below.',
    ],
    features: [
      'Covers 8 essential categories with 60+ metric, imperial, US customary, and digital units',
      'Instant bidirectional conversion with one-click Swap Units button',
      'Displays exact unit-to-unit conversion factor and multi-unit reference breakdown',
      'Clean tabular formatting for scientific and everyday readability',
    ],
    useCases: [
      'Converting recipes, luggage weights, and weather forecasts between US and international standards',
      'Calculating room floor area in square feet vs. square meters during renovations',
      'Translating storage sizes between megabytes, gigabytes, and terabytes',
    ],
    supportedAndLimitations: [
      'Digital storage uses standard binary-IEC / decimal clarity (clearly labeled as 1,024-based binary GiB/MB engineering units or decimal bytes—this tool uses 1024-based computer storage units for KB/MB/GB/TB).',
      'Volume uses US liquid gallons, quarts, pints, cups, and fluid ounces alongside metric liters and milliliters.',
    ],
    faqs: [
      {
        question: 'Does Volume use US gallons or UK Imperial gallons?',
        answer:
          'Standard gallons, quarts, pints, and cups use US customary liquid measurements, and UK Imperial Gallon is also provided explicitly so international users never have to guess.',
      },
      {
        question: 'Can temperature go below zero?',
        answer:
          'Yes. Negative temperatures such as -40°C (= -40°F) are supported accurately, with a validation notice if a value drops below absolute zero (-273.15°C / 0 K).',
      },
      {
        question: 'How accurate are the conversion factors?',
        answer:
          'All factors follow exact NIST and international SI definitions (such as 1 inch = 0.0254 meters exact and 1 pound = 0.45359237 kilograms exact).',
      },
    ],
    relatedSlugs: ['percentage-calculator', 'discount-calculator', 'age-calculator'],
  },
  {
    slug: 'color-picker',
    name: 'Color Picker',
    path: '/color-picker/',
    category: 'other-tools',
    shortDescription: 'Pick colors and inspect live HEX, RGB, and HSL codes with contrast ratios, palettes, and history.',
    intro:
      'Select, tweak, and convert colors for web design, branding, and UI development. Inspect live HEX, RGB, and HSL values, check WCAG text contrast on white and dark slate, generate random shades, and revisit recent colors.',
    seoTitle: 'Color Picker Online Free — HEX, RGB & HSL Converter | Toolixoo',
    seoDescription:
      'Pick colors interactively and convert between HEX, RGB, and HSL formats with one-click copy, WCAG contrast check, and color history on Toolixoo.',
    iconName: 'Palette',
    keywords: ['color picker', 'hex to rgb', 'hsl converter', 'web color tool', 'contrast checker'],
    howItWorks:
      'Toolixoo synchronizes your native color selector, manual HEX entry, and fine-grained RGB/HSL sliders in real time, computing WCAG 2.1 relative luminance contrast ratios against light and dark text simultaneously.',
    instructions: [
      'Click the color swatch to open your browser native color picker, type a HEX code (like #2563EB), or drag the HSL sliders.',
      'Copy the synchronized HEX, RGB, or HSL CSS strings with a single click.',
      'Check the readability preview on white and dark backgrounds to verify accessible text contrast.',
      'Click Random Color for fresh inspiration or click any swatch in Color History to jump back.',
    ],
    features: [
      'Synchronized native color picker, manual HEX input, and live HSL sliders',
      'One-click Copy buttons for HEX, RGB, and HSL CSS values',
      'Live WCAG contrast ratio readout against white (#FFFFFF) and dark navy (#0F172A)',
      'Automatic tint/shade scale plus clickable recent Color History',
    ],
    useCases: [
      'Converting brand HEX codes into RGB or HSL values for CSS stylesheets and design systems',
      'Testing whether a button color achieves WCAG AA 4.5:1 contrast with white label text',
      'Exploring lighter tints and darker hover shades for a chosen primary accent color',
    ],
    supportedAndLimitations: [
      'Accepts both 3-digit (#25F) and 6-digit (#2563EB) hexadecimal color codes with or without the leading `#`.',
      'Color history is kept locally in your browser session (up to 16 recent swatches) and can be cleared anytime.',
    ],
    faqs: [
      {
        question: 'What is the difference between HEX, RGB, and HSL?',
        answer:
          'HEX and RGB describe color by red, green, and blue channel intensities (0–255), while HSL describes Hue (angle 0–360°), Saturation (%), and Lightness (%), making it much easier to create lighter or darker UI shades.',
      },
      {
        question: 'What WCAG contrast ratio should I aim for?',
        answer:
          'WCAG AA recommends at least 4.5:1 for normal body text and 3:1 for large headings or UI icons.',
      },
      {
        question: 'Can I paste a 3-digit shorthand HEX code like #0F8?',
        answer:
          'Yes. Entering `#0F8` automatically expands to `#00FF88` and updates the RGB, HSL, and preview panels.',
      },
    ],
    relatedSlugs: ['qr-code-generator', 'image-converter'],
  },
  {
    slug: 'url-encoder-decoder',
    name: 'URL Encoder / Decoder',
    path: '/url-encoder-decoder/',
    category: 'other-tools',
    shortDescription: 'Safely percent-encode or decode URL query parameters and Unicode strings in your browser.',
    intro:
      'Prepare query parameters, redirect links, and international Unicode strings for web URLs without breaking links. Decode percent-encoded URLs back into human-readable text and catch malformed sequences cleanly.',
    seoTitle: 'URL Encoder & Decoder Online Free — Percent-Encoding Tool | Toolixoo',
    seoDescription:
      'Encode and decode URL components and query strings safely with full Unicode support and malformed-input validation in your browser on Toolixoo.',
    iconName: 'Link2',
    keywords: ['url encoder', 'url decoder', 'percent encoding', 'encodeURIComponent', 'query string encoder'],
    howItWorks:
      'Toolixoo uses standard browser `encodeURIComponent` / `decodeURIComponent` (plus optional full-URI `encodeURI` mode and `+` space handling for form query strings) so reserved symbols like `?`, `&`, `=`, `#`, and Unicode characters encode according to RFC 3986.',
    instructions: [
      'Choose Encode URL or Decode URL mode.',
      'Select Component Mode (recommended for query parameter values) or Full URL Mode (keeps `https://`, `/`, `?`, and `=` intact).',
      'Paste your string into the input box and click Encode/Decode (or use Live Mode).',
      'Copy the encoded or decoded output, or swap input and output to double-check round-trip accuracy.',
    ],
    features: [
      'Supports both Component encoding (`encodeURIComponent`) and Full URL encoding (`encodeURI`)',
      'Optional `+` as space decoding for HTML form query strings',
      'Full UTF-8 / Unicode character support',
      'Graceful error reporting when malformed `%` escape sequences are detected',
    ],
    useCases: [
      'Encoding UTM campaign parameters, redirect URLs, and search terms containing spaces or `&` symbols',
      'Decoding messy analytics links or copied browser address-bar strings into readable text',
      'Preparing API query parameters containing dates, emails, or international characters',
    ],
    supportedAndLimitations: [
      'Malformed percent escapes (such as `%ZZ` or a lone trailing `%`) trigger a clear validation message instead of crashing.',
      'Processes strings locally in your browser with zero external requests.',
    ],
    faqs: [
      {
        question: 'When should I use Component mode vs. Full URL mode?',
        answer:
          'Use Component mode when encoding a single query parameter value (for example, a redirect URL or search phrase) because it encodes `/`, `?`, `&`, and `=`. Use Full URL mode when encoding spaces or Unicode inside a complete `https://...` address.',
      },
      {
        question: 'Why do some URLs represent spaces as "+" instead of "%20"?',
        answer:
          'HTML form submissions (`application/x-www-form-urlencoded`) encode spaces as `+`, whereas RFC 3986 path and standard URI encoding uses `%20`. Enable the "+ as space" toggle when decoding form query strings.',
      },
      {
        question: 'Does this tool handle non-Latin languages like Japanese, Arabic, or Greek?',
        answer:
          'Yes. International characters are encoded into standard UTF-8 percent-escaped byte sequences and decoded cleanly back to readable Unicode.',
      },
    ],
    relatedSlugs: ['base64-encoder-decoder', 'qr-code-generator', 'json-formatter'],
  },

  // ===================== VIDEO TOOLS (9) =====================
  {
    slug: 'video-upscaler',
    name: 'Video Quality Upscaler',
    path: '/video-upscaler/',
    category: 'video-tools',
    shortDescription: 'Upscale low-res videos to 1080p, 2K, or 4K UHD with GPU Contrast-Adaptive Sharpening, smart denoise, and live split preview.',
    intro:
      'Enhance blurry or compressed videos locally in your browser. Upscale resolution to 1080p Full HD, 2K QHD, 4K UHD, or 2× native scale with real-time GPU detail sharpening, edge-preserving denoise, micro-contrast clarity, color vibrance, and a live Before/After split slider.',
    seoTitle: 'Video Quality Upscaler Online Free — Enhance Video to 1080p, 2K & 4K | Toolixoo',
    seoDescription:
      'Upscale and enhance video quality online for free in your browser. Boost resolution up to 4K, sharpen details, reduce noise, preview Before/After live, and export clean watermark-free MP4 or WebM videos.',
    iconName: 'Sparkles',
    keywords: [
      'video quality upscaler',
      'video upscaler online',
      'video quality enhancer',
      'upscale video to 4k',
      'upscale video to 1080p',
      'sharpen blurry video',
      'enhance video quality free',
    ],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Uses a hardware-accelerated WebGL GPU fragment shader directly inside your browser to perform bilateral edge-preserving denoising, Contrast-Adaptive Sharpening (CAS), micro-contrast clarity, and high-bitrate upscaling with zero cloud uploads.',
    instructions: [
      'Upload any browser-playable MP4, WebM, MOV, or OGG clip (up to 150 MB).',
      'Select your target upscale resolution (1080p HD, 2K QHD, 4K UHD, or 2× Scale) and pick a studio preset or fine-tune Sharpness, Denoise, Clarity, and Vibrance.',
      'Drag the live Before / After split divider across the playing preview to verify sharpness and detail.',
      'Choose your export format (MP4, WebM, MOV, MKV, AVI, or FLV), bitrate, and FPS, then click Upscale & Enhance Video.',
    ],
    features: [
      'Upscale video resolution up to 1080p Full HD, 2K QHD (1440p), 4K UHD (2160p), or 2× Scale',
      'Real-time WebGL GPU Contrast-Adaptive Sharpening (CAS) and edge-preserving noise reduction',
      'Interactive live Before / After split slider while playing or scrubbing your video',
      'One-click presets (HD Crisp, 4K Ultra, Low-Light Fix, Anime/Screen, Cinema Pop) with audio preservation',
    ],
    useCases: [
      'Restoring clarity and sharpness in old 480p or 720p mobile videos before uploading to YouTube or Reels',
      'Cleaning up grainy low-light footage and boosting micro-contrast locally without desktop software',
      'Upscaling screen recordings, tutorials, and animations cleanly with zero watermarks',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG files up to 150 MB.',
      'Processing runs locally using your device GPU and MediaRecorder; higher 4K resolutions and 60 FPS exports take slightly longer on older hardware.',
    ],
    faqs: [
      {
        question: 'Does the Video Quality Upscaler upload my video to a server?',
        answer:
          'No. Every frame is upscaled and sharpened right on your device GPU using WebGL and HTML5 MediaRecorder. Your video never leaves your browser.',
      },
      {
        question: 'Can I preview the quality improvement before exporting?',
        answer:
          'Yes. The interactive Before / After split slider lets you play your video and drag the divider left or right to compare the original frame with the sharpened output in real time.',
      },
      {
        question: 'Does upscaling keep the original video audio?',
        answer:
          'Yes. Keep Original Audio is enabled by default so your upscaled MP4, WebM, or MOV export retains full sound.',
      },
    ],
    relatedSlugs: ['video-subtitle-remover', 'video-converter', 'video-compressor'],
  },
  {
    slug: 'video-subtitle-remover',
    name: 'Video Subtitle Remover',
    path: '/video-subtitle-remover/',
    category: 'video-tools',
    shortDescription: 'Remove burned-in subtitles and text from videos using Manual Box/Brush masking or AI Auto Subtitle Detection.',
    intro:
      'Erase hardcoded subtitles, captions, watermarks, or text banners cleanly right in your browser. Use Manual Mode (draggable subtitle boxes, freehand paint brush, and eraser) or click AI Auto Detect to scan video frames automatically, then export clean audio-preserved video.',
    seoTitle: 'Video Subtitle Remover Online Free — Manual & AI Auto Detect | Toolixoo',
    seoDescription:
      'Remove hardcoded subtitles and captions from videos online for free. Supports both Manual Box/Brush masking and AI Auto Subtitle Detection with smart inpainting and zero uploads.',
    iconName: 'Eraser',
    keywords: [
      'video subtitle remover',
      'remove subtitles from video',
      'remove hardcoded subtitles',
      'ai subtitle remover',
      'erase captions from video',
      'remove text from video online',
    ],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Scans video keyframes locally for high-contrast caption stroke energy in AI Auto Detect mode, or uses your manual boxes and brush masks, then synthesizes surrounding background pixels inward with directional edge-aware inpainting on every exported frame.',
    instructions: [
      'Drop any MP4, WebM, MOV, or OGG video (up to 150 MB) onto the studio canvas.',
      'In Manual Mode, draw or resize subtitle boxes (or paint directly with the Brush tool). Or switch to AI Auto Detect and click Auto Detect Subtitles Now to scan frames automatically.',
      'Choose Basic (Fast) or Pro Smooth inpainting and preview the live subtitle-free video while scrubbing.',
      'Pick your export format (MP4, WebM, MOV, MKV, AVI, or FLV) and click Remove Subtitles & Export.',
    ],
    features: [
      'Dual workflow: Manual Box + Freehand Paint Brush + Mask Eraser AND AI Multi-Frame Auto Subtitle Detection',
      'Live real-time preview lets you inspect cleaned frames before exporting the full video',
      'Basic (Fast) and Pro Smooth multi-pass edge-feathered inpainting models',
      'Supports multiple subtitle regions, keyboard Delete removal, Undo history, and audio-preserved multi-format export',
    ],
    useCases: [
      'Removing burned-in captions before translating and re-subtitling clips into another language',
      'Cleaning up text banners, lower-third tickers, or date stamps from recorded footage',
      'Preparing clean video clips for social media edits without cropping away the bottom of the frame',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG videos up to 150 MB.',
      'Works best when subtitles sit over relatively consistent backgrounds; fast complex motion behind large captions may show slight smoothing.',
    ],
    faqs: [
      {
        question: 'How does AI Auto Detect find subtitles locally?',
        answer:
          'Toolixoo samples multiple keyframes across your video timeline in your browser, analyzes high-contrast text-stroke edges and caption luminance bands, and automatically places tight bounding boxes over detected subtitle regions.',
      },
      {
        question: 'Can I combine AI detection with manual brush or box tweaks?',
        answer:
          'Yes. After running AI Auto Detect, you can drag, resize, add, or delete any box (press Delete/Backspace), or switch to the Manual Brush to touch up extra text.',
      },
      {
        question: 'Are my videos uploaded anywhere when removing subtitles?',
        answer:
          'Never. Both subtitle detection and frame-by-frame inpainting run 100% locally inside your browser tab with zero server uploads.',
      },
    ],
    relatedSlugs: ['video-upscaler', 'video-watermark', 'video-converter'],
  },
  {
    slug: 'video-converter',
    name: 'Video Converter',
    path: '/video-converter/',
    category: 'video-tools',
    shortDescription: 'Convert MP4, WebM, MOV, and OGG videos into clean WebM (VP9/VP8) or MP4 files right inside your browser.',
    intro:
      'Convert video formats privately on your own device with zero server uploads. Pick WebM (VP9), WebM (VP8), or MP4 (H.264) where supported, tune resolution, bitrate quality, FPS, and audio, and download a clean watermark-free file.',
    seoTitle: 'Online Video Converter Free — Convert MP4, WebM & MOV | Toolixoo',
    seoDescription:
      'Convert MP4, WebM, MOV, and OGG videos locally in your browser with resolution, quality, FPS, and audio controls on Toolixoo.',
    iconName: 'Video',
    keywords: ['video converter', 'convert mp4 to webm', 'mov to mp4', 'online video converter', 'webm converter'],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Decodes your video locally and re-encodes frames via HTML5 Canvas, Web Audio, and MediaRecorder using native browser codecs (VP9, VP8, or H.264) without sending files over the network.',
    instructions: [
      'Upload an MP4, MOV, WebM, or OGG clip (up to 150 MB).',
      'Select your target Output Format, Resolution, Encoding Quality, FPS, and Audio option.',
      'Click Convert Video and keep the tab open while frames encode cleanly.',
      'Preview the converted clip and click Download Converted Video.',
    ],
    features: [
      'Auto-detects natively supported WebM (VP9/VP8) and MP4 codecs in your browser',
      'Optional downscaling to 1080p, 720p, or 480p during conversion',
      'High, Balanced, and Compact bitrate presets with 24/30/60 FPS selection',
      '100% browser-local conversion with zero watermarks or uploads',
    ],
    useCases: [
      'Converting heavy MOV screen captures into lightweight WebM clips for web pages',
      'Standardizing video containers and resolutions before sharing in documentation or chat',
      'Re-encoding browser-playable clips while stripping or keeping original sound',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG clips up to 150 MB.',
      'Available output containers depend on codecs supported by your browser’s MediaRecorder engine.',
    ],
    faqs: [
      {
        question: 'Are my videos uploaded to a server during conversion?',
        answer:
          'No. All conversion runs inside your local browser memory using HTML5 Canvas and MediaRecorder.',
      },
      {
        question: 'Which format offers the smallest file size?',
        answer:
          'WebM (VP9) delivers excellent visual sharpness at significantly smaller file sizes than older codecs.',
      },
      {
        question: 'Is there any watermark added to converted videos?',
        answer:
          'Never. Exported videos are completely clean and free to use anywhere.',
      },
    ],
    relatedSlugs: ['video-compressor', 'video-to-gif', 'extract-audio-from-video'],
  },
  {
    slug: 'video-to-gif',
    name: 'Video to GIF',
    path: '/video-to-gif/',
    category: 'video-tools',
    shortDescription: 'Convert MP4, WebM, and MOV clips into smooth looping animated GIFs with exact trim, width, and FPS controls.',
    intro:
      'Turn highlights, UI screen recordings, and short clips into crisp animated GIF89a files right in your browser. Choose exact start and end timestamps (up to 15 seconds), pick output width and FPS, toggle smooth dithering, and download immediately.',
    seoTitle: 'Video to GIF Converter Online Free — MP4 to GIF Maker | Toolixoo',
    seoDescription:
      'Convert MP4, WebM, and MOV videos to animated GIF online for free in your browser. Trim start/end, set FPS and width, and download clean watermark-free GIFs.',
    iconName: 'Film',
    keywords: ['video to gif', 'mp4 to gif', 'convert video to gif', 'gif maker online', 'animated gif from video'],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Seeks through your selected start-to-end range frame by frame on an HTML5 Canvas, quantizes colors cleanly with optional smooth error diffusion, and encodes a standard binary GIF89a file with LZW compression locally in TypeScript.',
    instructions: [
      'Drop or upload an MP4, WebM, or MOV video file (up to 150 MB).',
      'Set your Start Time and End Time (up to a 15-second clip) and pick GIF Width (320px–640px) and FPS (8–15 FPS).',
      'Choose infinite looping and smooth dithering, then click Convert to GIF.',
      'Preview the live animated GIF and click Download Animated GIF.',
    ],
    features: [
      'Pure browser-local GIF89a LZW encoder—no server upload or external queue',
      'Precise start and end second trimming with frame count readout',
      'Selectable 320px, 480px, and 640px widths plus 8 to 15 FPS smoothness presets',
      'Infinite loop toggle and smooth color dithering for cleaner gradients',
    ],
    useCases: [
      'Creating lightweight auto-playing UI demos for GitHub PRs, docs, and bug tickets',
      'Turning short reaction clips or tutorial steps into shareable social GIFs',
      'Embedding animated product previews in emails and slide decks',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG clips up to 150 MB.',
      'Clip duration is capped at 15 seconds (up to 180 frames) to keep GIF file sizes practical and browser encoding snappy.',
    ],
    faqs: [
      {
        question: 'What width and FPS make the sharpest yet lightweight GIF?',
        answer:
          '480px width at 10–12 FPS balances crisp readability and smooth motion while keeping file size small.',
      },
      {
        question: 'Can I trim a 5-second section from a longer video?',
        answer:
          'Yes. Enter exact Start Time and End Time seconds to turn only that highlight into an animated GIF.',
      },
      {
        question: 'Are watermarks added to exported GIFs?',
        answer:
          'No. Every animated GIF is 100% watermark-free.',
      },
    ],
    relatedSlugs: ['video-compressor', 'video-converter', 'change-video-speed'],
  },
  {
    slug: 'extract-audio-from-video',
    name: 'Extract Audio from Video',
    path: '/extract-audio-from-video/',
    category: 'video-tools',
    shortDescription: 'Extract clean lossless WAV audio tracks from MP4, WebM, and MOV videos with waveform preview and trimming.',
    intro:
      'Pull crystal-clear audio out of any local video file in seconds. Powered by the browser Web Audio API, Toolixoo decodes the audio track directly in memory, previews the waveform, lets you trim exact start/end times, and exports lossless 16-bit WAV.',
    seoTitle: 'Extract Audio from Video Online Free — Video to WAV | Toolixoo',
    seoDescription:
      'Extract audio from MP4, WebM, and MOV videos online for free in your browser. Fast Web Audio decoding, trim controls, waveform preview, and lossless WAV export.',
    iconName: 'Music',
    keywords: ['extract audio from video', 'video to audio', 'mp4 to wav', 'rip audio from video', 'strip audio track'],
    recentlyAdded: true,
    howItWorks:
      'Uses the browser Web Audio API (`decodeAudioData`) to decode the audio stream directly from your video buffer in memory—much faster than real-time playback—and packs the selected segment into a standard 16-bit PCM WAV file.',
    instructions: [
      'Upload an MP4, WebM, or MOV video file (up to 150 MB).',
      'Optionally adjust Trim Start and Trim End seconds, or enable Downmix to Mono for 50% smaller files.',
      'Click Extract Audio (WAV) to decode and visualize the waveform.',
      'Listen in the built-in audio player and click Download Extracted Audio (.WAV).',
    ],
    features: [
      'Fast in-memory Web Audio API decoding—no real-time playback waiting',
      'Lossless 16-bit PCM WAV export compatible with all editors and players',
      'Start/end timestamp trimming and Mono downmix option for voice recordings',
      'Visual waveform bar preview and built-in audio player before download',
    ],
    useCases: [
      'Extracting spoken narration, interviews, or lectures from screen and camera recordings',
      'Saving sound effects or music clips from project videos for editing in DAWs',
      'Preparing clean WAV audio for transcription workflows privately on your device',
    ],
    supportedAndLimitations: [
      'Accepts browser-decodable MP4, WebM, MOV, and OGG files up to 150 MB.',
      'Videos with no audio track or unsupported proprietary codecs will display a clear error notice.',
    ],
    faqs: [
      {
        question: 'Why does the tool output WAV format?',
        answer:
          '16-bit PCM WAV preserves lossless audio clarity, plays universally on every device and editor, and encodes almost instantaneously inside the browser.',
      },
      {
        question: 'How can I reduce the size of the extracted audio file?',
        answer:
          'Enable "Downmix to Mono" before extracting to cut WAV size in half—ideal for speech, podcasts, and lectures.',
      },
      {
        question: 'Does Toolixoo upload my video to extract the audio?',
        answer:
          'No. Audio extraction happens strictly inside your browser tab.',
      },
    ],
    relatedSlugs: ['mute-video', 'video-converter', 'video-compressor'],
  },
  {
    slug: 'video-compressor',
    name: 'Video Compressor',
    path: '/video-compressor/',
    category: 'video-tools',
    shortDescription: 'Compress MP4, WebM, and MOV videos in your browser by adjusting resolution, bitrate, frame rate, and audio.',
    intro:
      'Reduce oversized video files for messaging apps, email attachments, and faster web sharing—without uploading private footage to remote servers. Adjust target resolution, bitrate, and frame rate, compare original and compressed playback side by side, and download instantly.',
    seoTitle: 'Video Compressor Online Free — Shrink MP4 & WebM Videos | Toolixoo',
    seoDescription:
      'Compress MP4, WebM, and MOV videos online for free in your browser. Reduce file size with custom resolution, bitrate, and frame rate controls on Toolixoo.',
    iconName: 'Minimize2',
    keywords: ['video compressor', 'compress mp4', 'reduce video size', 'shrink video online', 'webm compressor'],
    popular: true,
    recentlyAdded: true,
    howItWorks:
      'Toolixoo decodes your video locally and re-encodes frames through an HTML5 Canvas and the browser MediaRecorder API at your selected resolution, frame rate, and target bitrate—optionally preserving the audio track via the Web Audio API without uploading a single byte.',
    instructions: [
      'Click or drag and drop an MP4, WebM, or MOV video file (up to 150 MB) into the upload zone.',
      'Choose your Max Resolution (e.g. 720p or 480p), adjust the Video Bitrate slider, pick a Frame Rate, and decide whether to keep or strip audio.',
      'Click Compress Video and keep the tab open while your browser encodes the clip in real time.',
      'Compare the before-and-after file sizes and video previews, then click Download Compressed Video.',
    ],
    features: [
      '100% browser-based compression—personal videos stay privately on your device',
      'Resolution scaling (Original, 1080p, 720p, 480p, 360p) that never upscales source footage',
      'Adjustable target bitrate (300 kbps to 4.0 Mbps), frame rate (15/24/30 FPS), and audio toggle',
      'Real-time progress bar with cancel support and side-by-side playback comparison',
    ],
    useCases: [
      'Shrinking screen recordings and smartphone clips to fit beneath chat or email attachment limits',
      'Preparing lightweight product demo loops for documentation, bug reports, and landing pages',
      'Removing unneeded background audio and downscaling 4K clips to 720p for faster mobile sharing',
    ],
    supportedAndLimitations: [
      'Accepts browser-playable MP4, WebM, MOV, and OGG clips up to 150 MB.',
      'Because native MediaRecorder re-encodes at playback speed, a 30-second video takes roughly 30 seconds to compress; keep the browser tab active during encoding.',
      'Output format uses the best codec supported by your browser (typically WebM VP9/VP8 or MP4).',
    ],
    faqs: [
      {
        question: 'Does Toolixoo upload my video to a cloud server to compress it?',
        answer:
          'No. Compression runs entirely inside your web browser using the Canvas, Web Audio, and MediaRecorder APIs, so your video files never leave your computer or phone.',
      },
      {
        question: 'Why does compressing a video take as long as the clip duration?',
        answer:
          'Browser-native MediaRecorder captures and encodes frames in real time without requiring heavy server uploads or special server headers, so a 20-second clip encodes in about 20 seconds.',
      },
      {
        question: 'How do I get the smallest possible video file size?',
        answer:
          'Lower Max Resolution to 480p or 360p, drag the Video Bitrate slider below 1.0 Mbps, choose 24 FPS, and uncheck Keep Original Audio if sound is not needed.',
      },
    ],
    relatedSlugs: ['video-converter', 'mute-video', 'video-to-gif'],
  },
  {
    slug: 'mute-video',
    name: 'Mute Video',
    path: '/mute-video/',
    category: 'video-tools',
    shortDescription: 'Permanently remove sound and background noise from MP4, WebM, and MOV videos right inside your browser.',
    intro:
      'Strip unwanted background noise, chatter, or room audio from any video clip privately on your own device. Export a clean video-only file with zero audio tracks and compare before-and-after playback side by side.',
    seoTitle: 'Mute Video Online Free — Remove Audio from Video | Toolixoo',
    seoDescription:
      'Mute MP4, WebM, and MOV videos online for free in your browser. Permanently strip audio tracks with zero server uploads and side-by-side preview on Toolixoo.',
    iconName: 'VolumeX',
    keywords: ['mute video', 'remove audio from video', 'delete sound from video', 'silent video maker', 'strip video audio'],
    recentlyAdded: true,
    howItWorks:
      'Captures only the visual frames through an HTML5 Canvas stream with no audio tracks attached and encodes a crisp silent video locally via MediaRecorder.',
    instructions: [
      'Drop or choose an MP4, WebM, or MOV video file (up to 150 MB).',
      'Choose Output Resolution (Original, 1080p, or 720p) and Video Quality Bitrate.',
      'Click Remove Audio & Mute Video and wait while frames encode locally.',
      'Verify silence in the side-by-side player and click Download Muted Video.',
    ],
    features: [
      'Permanently strips the audio track—exports a pure silent video stream',
      'Preserves original resolution and adjustable high-bitrate picture clarity',
      'Side-by-side original vs. muted comparison players before download',
      '100% browser-local processing with zero file uploads or watermarks',
    ],
    useCases: [
      'Removing distracting office chatter or wind noise from smartphone recordings',
      'Preparing silent auto-playing background video loops for websites and slides',
      'Stripping accidental microphone audio from software screen captures',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG clips up to 150 MB.',
      'Encoding runs at real-time playback speed; keep the tab active while processing.',
    ],
    faqs: [
      {
        question: 'Does Mute Video permanently delete the audio track?',
        answer:
          'Yes. The output file contains only the video track with no audio stream at all.',
      },
      {
        question: 'Does muting reduce video file size slightly?',
        answer:
          'Removing the audio stream eliminates audio bitrate overhead, and you can also tune output resolution or bitrate if you want an even smaller clip.',
      },
      {
        question: 'Are my videos uploaded to external servers?',
        answer:
          'No. Everything runs locally inside your browser.',
      },
    ],
    relatedSlugs: ['extract-audio-from-video', 'video-compressor', 'video-watermark'],
  },
  {
    slug: 'video-watermark',
    name: 'Video Watermark',
    path: '/video-watermark/',
    category: 'video-tools',
    shortDescription: 'Add custom text or transparent PNG logo watermarks to videos with live preview and corner or tiled placement.',
    intro:
      'Brand your videos or protect client review cuts right inside your browser. Overlay crisp custom text or a transparent PNG logo in any corner, center, or diagonal tiled grid—inspect placement live on your actual video frame, then render and download.',
    seoTitle: 'Video Watermark Online Free — Add Text or Logo to Video | Toolixoo',
    seoDescription:
      'Add custom text or PNG logo watermarks to MP4, WebM, and MOV videos right in your browser. Live placement preview, tiled mode, and audio preservation on Toolixoo.',
    iconName: 'Stamp',
    keywords: ['video watermark', 'add watermark to video', 'add logo to video', 'stamp text on video', 'brand video online'],
    recentlyAdded: true,
    howItWorks:
      'Renders each video frame onto an HTML5 Canvas and composites your styled text or transparent PNG logo cleanly at your selected coordinates, opacity, and mode while preserving original audio through Web Audio.',
    instructions: [
      'Upload an MP4, WebM, or MOV video file (up to 150 MB).',
      'Choose Text Watermark (enter brand text, size, color, optional dark backdrop) or Logo Image (upload a transparent PNG).',
      'Pick a placement preset (Bottom Right, Top Left, Center, or Diagonal Tiled) and adjust Opacity while checking the Live Preview.',
      'Click Apply Watermark to Video and download your branded video.',
    ],
    features: [
      'Supports both styled text watermarks and transparent PNG/WebP brand logos',
      'Live video frame preview updates immediately as you tune placement and opacity',
      '8 placement presets including all corners, center, and Diagonal Tiled protection',
      'Optional original audio preservation with zero server uploads',
    ],
    useCases: [
      'Adding subtle brand handles or logos to social media reels and tutorials',
      'Stamping diagonal "DRAFT" watermarks on client preview cuts',
      'Branding product demos and course videos locally without heavy editors',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG clips up to 150 MB.',
      'Transparent PNG or WebP logos deliver the cleanest overlay edges.',
    ],
    faqs: [
      {
        question: 'Can I upload my transparent PNG company logo?',
        answer:
          'Yes. Switch to Logo Image mode, pick your PNG/WebP file, and adjust scale and opacity with live preview.',
      },
      {
        question: 'Will my video keep its sound after watermarking?',
        answer:
          'Yes. Leave "Keep original audio track" checked to preserve sound in the exported clip.',
      },
      {
        question: 'Are my videos uploaded anywhere?',
        answer:
          'No. Rendering runs locally on your own device via HTML5 Canvas and MediaRecorder.',
      },
    ],
    relatedSlugs: ['video-converter', 'video-compressor', 'image-watermark-tool'],
  },
  {
    slug: 'change-video-speed',
    name: 'Change Video Speed',
    path: '/change-video-speed/',
    category: 'video-tools',
    shortDescription: 'Speed up videos up to 4x or create 0.25x slow-motion clips with live playback preview and browser export.',
    intro:
      'Adjust video pacing from silky 0.25x slow motion up to snappy 4x time-lapse right inside your browser. Test any speed live in the player, see the exact new duration instantly, and export your speed-adjusted clip with zero uploads.',
    seoTitle: 'Change Video Speed Online Free — Slow Motion & Speed Up | Toolixoo',
    seoDescription:
      'Speed up videos up to 4x or slow down to 0.25x online for free in your browser. Instant live speed preview, duration calculator, and clean export on Toolixoo.',
    iconName: 'Gauge',
    keywords: ['change video speed', 'speed up video', 'slow motion video maker', 'video speed controller', 'timelapse maker'],
    recentlyAdded: true,
    howItWorks:
      'Plays your video internally at your chosen playback rate (0.25x–4.0x) with pitch preservation where supported, captures frames onto HTML5 Canvas, and exports the newly paced video locally via MediaRecorder.',
    instructions: [
      'Upload an MP4, WebM, or MOV video file (up to 150 MB).',
      'Click a speed preset (0.25x, 0.5x, 0.75x, 1.25x, 1.5x, 2x, 3x, 4x) or drag the Playback Speed slider.',
      'Watch the Live Preview player to confirm the new pacing and updated duration.',
      'Click Export Video at selected speed and download your finished clip.',
    ],
    features: [
      'Full 0.25x slow-motion to 4.0x fast-forward speed range with 8 quick presets',
      'Live speed preview directly inside the video player before rendering',
      'Real-time Original → New Duration calculator',
      'Optional pitch-adjusted audio (0.5x–4x) and clean browser-local export',
    ],
    useCases: [
      'Speeding up screen tutorials, coding walkthroughs, or cooking clips to 1.5x–2x',
      'Creating 3x–4x time-lapses from drawing, craft, or travel footage',
      'Slowing down sports action or product transitions to 0.5x slow motion',
    ],
    supportedAndLimitations: [
      'Supports browser-playable MP4, WebM, MOV, and OGG clips up to 150 MB.',
      'Audio is automatically muted below 0.5x extreme slow motion to prevent distortion.',
    ],
    faqs: [
      {
        question: 'Can I preview how 2x or 0.5x looks before exporting?',
        answer:
          'Yes. The player updates its playback rate immediately whenever you change the slider or click a preset.',
      },
      {
        question: 'How fast does exporting a 2x sped-up clip finish?',
        answer:
          'Encoding runs at the target playback speed, so a 40-second video sped up to 2x exports in about 20 seconds.',
      },
      {
        question: 'Does Change Video Speed add any watermark?',
        answer:
          'No. Exported videos are 100% clean and watermark-free.',
      },
    ],
    relatedSlugs: ['video-to-gif', 'video-compressor', 'mute-video'],
  },
];

const ALL_RAW_TOOLS: ToolMeta[] = [...CORE_TOOLS, ...EXTRA_TOOLS];
const typingSpeedTool = ALL_RAW_TOOLS.find((t) => t.slug === 'typing-speed-test');
const otherRawTools = ALL_RAW_TOOLS.filter((t) => t.slug !== 'typing-speed-test');
const firstTextIndex = otherRawTools.findIndex((t) => t.category === 'text-tools');

export const TOOLS: ToolMeta[] =
  typingSpeedTool && firstTextIndex >= 0
    ? [
        ...otherRawTools.slice(0, firstTextIndex),
        typingSpeedTool,
        ...otherRawTools.slice(firstTextIndex),
      ]
    : ALL_RAW_TOOLS;

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export const TOOL_MAP: Record<ToolSlug, ToolMeta> = TOOLS.reduce(
  (acc, tool) => {
    acc[tool.slug] = tool;
    return acc;
  },
  {} as Record<ToolSlug, ToolMeta>
);

export function getToolsByCategory(categoryId: CategoryId): ToolMeta[] {
  return TOOLS.filter((tool) => tool.category === categoryId);
}

export function getPopularTools(): ToolMeta[] {
  return TOOLS.filter((tool) => tool.popular);
}

export function getRecentlyAddedTools(): ToolMeta[] {
  return TOOLS.filter((tool) => tool.recentlyAdded);
}

export function searchTools(query: string): ToolMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLS;
  const terms = q.split(/\s+/).filter(Boolean);
  return TOOLS.filter((tool) => {
    const categoryName = CATEGORY_MAP[tool.category].name.toLowerCase();
    const haystack = [
      tool.name,
      tool.shortDescription,
      categoryName,
      tool.slug.replace(/-/g, ' '),
      ...tool.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

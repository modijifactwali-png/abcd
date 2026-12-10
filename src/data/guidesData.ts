import type { ToolSlug } from './toolsCatalog';

export type GuideCategory =
  | 'Exams & Career'
  | 'Images & Forms'
  | 'PDF & Documents'
  | 'Video & Media'
  | 'Finance & Math'
  | 'Privacy & Dev';

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    title: string;
    body: string;
  };
}

export interface GuideArticle {
  slug: string;
  path: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  category: GuideCategory;
  readMinutes: number;
  publishedDate: string;
  updatedDate: string;
  author: string;
  keyTakeaways: string[];
  sections: GuideSection[];
  faqs: Array<{ question: string; answer: string }>;
  relatedTools: ToolSlug[];
}

export const GUIDE_CATEGORIES: GuideCategory[] = [
  'Exams & Career',
  'Images & Forms',
  'PDF & Documents',
  'Video & Media',
  'Finance & Math',
  'Privacy & Dev',
];

export const GUIDES: GuideArticle[] = [
  {
    slug: 'ssc-negative-marking-calculation-guide',
    path: '/guides/ssc-negative-marking-calculation-guide/',
    title: 'Complete Guide to SSC & Competitive Exam Negative Marking (CGL, CHSL, GD, RRB & UPSC)',
    seoTitle: 'SSC & Competitive Exam Negative Marking Guide (Formulas & Examples) | Toolixoo',
    seoDescription:
      'Learn exact negative marking formulas for SSC CGL, CHSL, MTS, GD Constable, RRB NTPC, IBPS, JEE, and NEET with worked score examples and safe attempt strategy.',
    excerpt:
      'Master how 1/3, 1/4, and 1/8 negative marking deductions change your net score, percentage, and accuracy across major Indian competitive examinations.',
    category: 'Exams & Career',
    readMinutes: 7,
    publishedDate: '2026-01-12',
    updatedDate: '2026-03-18',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Net Exam Score = (Correct Answers × Marks per Question) − (Wrong Answers × Penalty per Wrong Answer).',
      'SSC CGL Tier-1 and CHSL Tier-1 award +2 and deduct 0.50 (1/4), whereas SSC GD Constable deducts 0.25 (1/8 of 2 marks).',
      'Unattempted questions carry zero penalty—skipping pure guesses consistently raises normalized percentile.',
    ],
    sections: [
      {
        id: 'how-negative-marking-works',
        heading: 'How Negative Marking Actually Works in Competitive Exams',
        paragraphs: [
          'Negative marking is designed by examination boards such as SSC, UPSC, RRB, IBPS, and NTA to discourage blind guessing on objective multiple-choice papers. Instead of simply awarding zero for a wrong option, the examiner subtracts a fixed fraction of a question’s marks from your earned total.',
          'The standard formula used across almost all Indian competitive tests is straightforward: First compute your positive marks (Correct Answers × Marks per Question). Next compute your penalty marks (Wrong Answers × Marks per Question × Negative Ratio). Subtracting penalty marks from positive marks gives your raw net score.',
        ],
        callout: {
          title: 'Universal Net Score Formula',
          body: 'Final Score = (Correct × M) − (Wrong × M × Penalty Ratio). For example, in SSC CGL Tier-1 (M = 2, Ratio = 1/4), each wrong answer costs 0.50 marks on top of the 2 marks you missed—a net swing of 2.50 marks.',
        },
      },
      {
        id: 'ssc-exam-marking-table',
        heading: 'Marking Schemes Across Major SSC & Government Exams',
        paragraphs: [
          'A frequent mistake candidates make when checking mock tests or official answer keys is applying a single generic 0.25 deduction to every exam. In reality, each exam—and even different tiers of the same exam—uses distinct positive marks and penalty ratios:',
        ],
        bullets: [
          'SSC CGL Tier-1 & CHSL Tier-1: 100 questions, 200 maximum marks (+2 per correct, −0.50 per wrong → 1/4 ratio).',
          'SSC CGL Tier-2 (Paper-I): 150 questions, 450 maximum marks (+3 per correct, −1.00 per wrong → 1/3 ratio).',
          'SSC GD Constable: 80 questions, 160 maximum marks (+2 per correct, −0.25 per wrong → 1/8 ratio, one of the mildest penalties in SSC).',
          'SSC MTS Session-II (General Awareness & English): 50 questions, 150 marks (+3 per correct, −1 per wrong → 1/3 ratio; Session-I has no negative marking).',
          'UPSC CSE Prelims GS Paper-I: 100 questions, 200 marks (+2 per correct, −0.6667 per wrong → 1/3 ratio).',
          'RRB NTPC & Group D: +1 per correct, −0.3333 per wrong (1/3 ratio).',
          'IBPS PO / Clerk & SBI Prelims: +1 per correct, −0.25 per wrong (1/4 ratio).',
          'NEET UG & JEE Main: +4 per correct, −1 per wrong (1/4 ratio).',
        ],
      },
      {
        id: 'worked-score-example',
        heading: 'Worked Example: Checking an SSC CGL Tier-1 Answer Key',
        paragraphs: [
          'Suppose you appeared in SSC CGL Tier-1 (100 questions, 200 max marks, +2 / −0.50). You attempted 84 questions, out of which 72 are correct and 12 are wrong, leaving 16 questions unattempted.',
          'Your positive score is 72 × 2 = 144.00 marks. Your negative deduction is 12 × 0.50 = 6.00 marks. Subtracting 6.00 from 144.00 gives a final raw score of 138.00 out of 200, which equals 69.00% with an attempt accuracy of 85.71% (72 ÷ 84).',
        ],
      },
      {
        id: 'smart-guessing-threshold',
        heading: 'When Is Eliminating Options Mathematically Worth a Guess?',
        paragraphs: [
          'Probability theory gives a clear rule for deciding whether to mark an uncertain question. In a 4-option exam with 1/4 negative marking, random guessing among 4 choices has an expected value of zero, while narrowing down to 2 options (50/50) yields a positive expected value (+0.375 of a question’s marks).',
          'In 1/3 negative marking exams like UPSC Prelims, RRB NTPC, or SSC CGL Tier-2, random 4-option guesses have a negative expected return (−0.083 per question). You should only mark uncertain items when you have reliably eliminated at least two distractors.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does skipping a question reduce my marks in SSC or UPSC exams?',
        answer:
          'No. Unattempted questions always carry zero marks and zero negative penalty across SSC, UPSC, RRB, Banking, JEE, and NEET exams.',
      },
      {
        question: 'Why does SSC GD Constable use a 1/8 negative marking ratio?',
        answer:
          'In SSC GD Constable, each correct answer awards 2 marks while each wrong answer deducts 0.25 marks. Because 0.25 ÷ 2 = 0.125 (1/8), the penalty ratio is 1/8 of a question’s weight.',
      },
    ],
    relatedTools: ['negative-marking-calculator', 'percentage-calculator', 'average-calculator'],
  },
  {
    slug: 'compress-image-to-100kb-for-government-forms',
    path: '/guides/compress-image-to-100kb-for-government-forms/',
    title: 'How to Compress Passport Photos & Signatures to 20KB, 50KB, or 100KB for Online Forms',
    seoTitle: 'Compress Photo & Signature to 20KB, 50KB or 100KB Without Blur | Toolixoo',
    seoDescription:
      'Step-by-step guide to hitting exact 20KB, 50KB, and 100KB file size limits for SSC, UPSC, passport, and scholarship portals while keeping facial details sharp.',
    excerpt:
      'Avoid rejected exam applications and blurry photo uploads by matching exact pixel dimensions before applying precision JPEG compression.',
    category: 'Images & Forms',
    readMinutes: 6,
    publishedDate: '2026-01-19',
    updatedDate: '2026-03-20',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Resize huge 4000×3000 smartphone photos down to portal pixel dimensions first—then compress quality gently.',
      'JPEG is almost universally required by exam and government portals; PNG files are 4×–8× larger for photographs.',
      'Process sensitive passport photos and signatures locally inside your browser so personal ID photos are never uploaded to third-party servers.',
    ],
    sections: [
      {
        id: 'why-portals-reject-photos',
        heading: 'Why Online Portals Reject Modern Smartphone Photos',
        paragraphs: [
          'A typical smartphone selfie or document photo is captured at 12 megapixels (4000 × 3000 pixels) and weighs between 2.5 MB and 6 MB. Meanwhile, government recruitment portals (SSC, UPSC, IBPS, RRB), university admission forms, and passport portals strictly enforce tiny windows such as 20 KB–50 KB for passport photos and 10 KB–20 KB for handwritten signatures.',
          'If you try to crush a 4000px-wide image straight down to 40 KB purely by dropping JPEG quality to 5%, the resulting file looks blocky and fails automated face-clarity checks. The secret is a two-step workflow: resize dimensions first, then binary-search JPEG quality.',
        ],
      },
      {
        id: 'common-form-dimensions',
        heading: 'Standard Dimensions & File Size Limits for Popular Portals',
        paragraphs: [
          'Always read the exact notification PDF for your specific exam, as boards occasionally adjust limits. However, these dimensions cover the vast majority of Indian and international portals:',
        ],
        bullets: [
          'Passport Photo (SSC / IBPS / RRB): 200 × 230 px or 3.5 cm × 4.5 cm (approx. 413 × 531 px at 300 DPI), JPEG format, 20 KB to 50 KB.',
          'Handwritten Signature: 140 × 60 px to 300 × 120 px (4 cm × 2 cm), white paper with dark black/blue ink, JPEG format, 10 KB to 20 KB.',
          'Scanned Marksheets & ID Proof (JPG/PDF): 100 KB to 300 KB, readable at 1000–1400 px width.',
          'Passport Seva / Visa Portals: 2 × 2 inch square (600 × 600 px), plain white background, under 100 KB–240 KB.',
        ],
      },
      {
        id: 'dpi-myth-explained',
        heading: 'Understanding the "200 DPI / 300 DPI" Requirement',
        paragraphs: [
          'Many form instructions mention "3.5 cm × 4.5 cm at 200 DPI." DPI (dots per inch) only matters for physical printing; web servers actually validate the pixel width and pixel height of the uploaded JPEG. To convert centimeters to pixels at 200 DPI, divide centimeters by 2.54 and multiply by 200 (so 3.5 cm × 4.5 cm equals roughly 276 × 354 pixels).',
          'When your photo is resized cleanly to ~300–450 pixels wide, even an 85% high-quality JPEG naturally lands around 25 KB–45 KB with crystal-clear facial features and sharp eyes.',
        ],
      },
      {
        id: 'signature-clarity-tips',
        heading: 'Making Handwritten Signatures Crisp Under 20KB',
        paragraphs: [
          'Sign with a dark black gel pen on unruled plain white paper in bright even daylight so no hand shadow falls across the ink. Crop tightly around the signature using an image cropper so excess blank paper does not waste pixels, then compress to JPEG targeting 15 KB. Because signatures have mostly white background, JPEG encodes them cleanly under 15 KB while keeping strokes dark and legible.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should I save my exam passport photo as PNG or JPG?',
        answer:
          'Always choose JPG (JPEG) unless a portal explicitly asks for PNG. PNG uses lossless compression designed for logos and screenshots, making photographs several times heavier than JPEG.',
      },
      {
        question: 'Is it safe to compress my passport photo and signature online?',
        answer:
          'Only if the tool runs locally in your browser. Toolixoo Image Compressor and Image Resizer run 100% locally via HTML5 Canvas so your photo and signature never leave your phone or computer.',
      },
    ],
    relatedTools: ['image-compressor', 'image-resizer', 'image-cropper', 'image-background-remover'],
  },
  {
    slug: 'merge-and-compress-pdf-documents-securely',
    path: '/guides/merge-and-compress-pdf-documents-securely/',
    title: 'How to Merge, Split & Compress PDF Documents Safely Without Cloud Uploads',
    seoTitle: 'Merge, Split & Compress PDFs Safely in Your Browser | Toolixoo',
    seoDescription:
      'Learn how to combine multiple PDF files, reorder pages, and shrink oversized scanned PDFs under portal size limits while keeping bank statements and IDs private.',
    excerpt:
      'Discover why uploading sensitive financial PDFs to random cloud servers is risky and how local browser PDF tools shrink files without losing legibility.',
    category: 'PDF & Documents',
    readMinutes: 6,
    publishedDate: '2026-01-25',
    updatedDate: '2026-03-19',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Never upload bank statements, tax returns, salary slips, or identity proofs to unknown remote PDF servers.',
      'Lossless PDF stream optimization shrinks text-based PDFs cleanly; balanced image downsampling shrinks heavy scanned PDFs.',
      'Check page order and orientation before merging so multi-page application packets look clean and professional.',
    ],
    sections: [
      {
        id: 'privacy-risk-of-cloud-pdfs',
        heading: 'Why Local Processing Matters for Personal & Office PDFs',
        paragraphs: [
          'PDF files routinely contain the most sensitive information you own: Aadhaar and PAN cards, tax returns, signed employment offers, medical bills, and company invoices. Traditional free online PDF sites transmit your entire file to remote servers, process it in a cloud queue, and store temporary copies that may remain on disks or backups for hours.',
          'Modern web browsers are powerful enough to handle full PDF manipulation directly inside your own RAM using client-side libraries such as pdf-lib and Mozilla PDF.js. When you merge, split, rotate, watermark, or compress a PDF on Toolixoo, zero bytes of your document are sent over the network.',
        ],
      },
      {
        id: 'lossless-vs-strong-compression',
        heading: 'Light Lossless vs. Balanced vs. Strong PDF Compression',
        paragraphs: [
          'Understanding why a PDF is large helps you pick the right compression mode without ruining text sharpness:',
        ],
        bullets: [
          'Light (Lossless Optimization): Strips redundant object streams, unused fonts, and duplicate metadata while keeping 100% selectable vector text. Best for Word-to-PDF exports and resumes.',
          'Balanced Compression: Re-renders oversized high-DPI scanned pages at clean 150 DPI JPEG quality. Ideal for scanned certificates, rental agreements, and multi-page job packets that need to fit under 1 MB or 2 MB.',
          'Strong Compression: Targets maximum byte reduction (~100–120 DPI) for strict email or portal caps when small file size matters most.',
        ],
      },
      {
        id: 'clean-application-packet-workflow',
        heading: 'Building a Clean Multi-Document PDF Packet in 4 Steps',
        paragraphs: [
          'When submitting university transcripts, visa paperwork, or onboarding documents, follow a consistent order: cover letter or application form first, identity proof second, and chronological certificates last. If any page was scanned sideways, fix its orientation first with PDF Page Rotator, reorder pages cleanly, and run a final check in a PDF viewer before uploading.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I convert multiple JPG photos of my documents into one PDF?',
        answer:
          'Yes. Use Toolixoo Image to PDF to add up to hundreds of JPG, PNG, or WebP photos, drag them into the exact order you need, choose A4 page margins, and download a single clean PDF.',
      },
      {
        question: 'Will merging PDFs degrade text quality?',
        answer:
          'No. Client-side PDF merging copies original vector page trees directly without re-rasterizing text, so merged files remain 100% sharp and searchable.',
      },
    ],
    relatedTools: ['pdf-merger', 'pdf-compressor', 'pdf-splitter', 'image-to-pdf'],
  },
  {
    slug: 'how-browser-local-file-processing-protects-privacy',
    path: '/guides/how-browser-local-file-processing-protects-privacy/',
    title: 'Why Browser-Local File Processing Is Safer Than Cloud Converters',
    seoTitle: 'Browser-Local vs Cloud File Converters: Privacy & Speed Guide | Toolixoo',
    seoDescription:
      'Understand how HTML5 Canvas, WebGL, Web Audio, pdf-lib, and Web Crypto process files directly on your device—and how to verify any website’s privacy claims yourself.',
    excerpt:
      'A plain-English look under the hood of client-side web applications—and a 10-second browser test anyone can run to verify zero file uploads.',
    category: 'Privacy & Dev',
    readMinutes: 5,
    publishedDate: '2026-02-02',
    updatedDate: '2026-03-22',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Client-side tools read files into local browser memory via the File API—your bytes never touch a remote server.',
      'You can verify any browser-local tool in 10 seconds by loading the page, turning on Airplane Mode, and processing a test file.',
      'Local execution also eliminates upload/download queues, server rate limits, and paid conversion credits.',
    ],
    sections: [
      {
        id: 'cloud-vs-local-architecture',
        heading: 'Cloud Converters vs. Browser-Local Web Apps',
        paragraphs: [
          'For over a decade, online utility websites followed one model: your browser uploaded a file via HTTP POST to a remote data center, a backend server ran ImageMagick or FFmpeg, and your browser downloaded the finished file back. That architecture forced site operators to pay steep bandwidth and CPU bills—which they recouped through file-count limits, paid subscriptions, or aggressive pop-ups.',
          'Today’s browsers ship with hardware-accelerated APIs directly inside Chrome, Safari, Edge, and Firefox. HTML5 Canvas encodes JPEG/WebP/PNG images in milliseconds; WebGL runs real-time GPU video shaders; Web Audio decodes WAV/MP3 streams; and Web Crypto generates cryptographically secure passwords directly from your operating system’s entropy pool.',
        ],
      },
      {
        id: 'how-to-verify-zero-uploads',
        heading: 'How to Verify Zero-Upload Claims Yourself in 10 Seconds',
        paragraphs: [
          'You never have to take any website’s privacy promise on blind faith. Every modern desktop browser includes a built-in Network Inspector:',
        ],
        bullets: [
          'Open any tool page on Toolixoo (for example, Image Compressor or PDF Merger).',
          'Press F12 (or Ctrl+Shift+I) and click the Network tab, then clear the log.',
          'Drop a test image or PDF and click Compress or Merge.',
          'Observe the Network log: zero POST requests and zero kilobytes of your file are transmitted anywhere. Even turning off your Wi-Fi after loading the page lets the tool keep working.',
        ],
      },
      {
        id: 'when-device-memory-matters',
        heading: 'Honest Trade-Offs of Browser-Local Processing',
        paragraphs: [
          'Transparency means acknowledging limitations too. Because local tools use your own device CPU, GPU, and RAM, processing a 10 MB PDF or a 2-minute 1080p video runs fastest on a modern laptop or phone, whereas multi-gigabyte 4K cinema movies are still better handled by dedicated desktop software. For 99% of everyday work—images, forms, PDFs, short clips, calculators, and developer payloads—browser-local execution offers the best balance of instant speed and ironclad privacy.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does Toolixoo store any copy of my files after I close the tab?',
        answer:
          'No. Files live strictly in temporary browser object URLs inside your device’s RAM and are automatically freed as soon as you leave or refresh the page.',
      },
    ],
    relatedTools: ['password-generator', 'image-metadata-viewer', 'pdf-metadata-viewer'],
  },
  {
    slug: 'home-loan-emi-calculation-and-prepayment-guide',
    path: '/guides/home-loan-emi-calculation-and-prepayment-guide/',
    title: 'Home Loan & Personal Loan EMI Formula Explained: How Prepayments Save Lakhs',
    seoTitle: 'Loan EMI Formula & Prepayment Savings Guide (With Example) | Toolixoo',
    seoDescription:
      'Learn the exact reducing-balance EMI formula used by banks, why early EMIs go mostly to interest, and how making one extra EMI per year cuts years off your loan.',
    excerpt:
      'Decode bank amortization schedules, compare 15-year vs 20-year tenures, and see how small early part-prepayments slash total interest outflow.',
    category: 'Finance & Math',
    readMinutes: 7,
    publishedDate: '2026-02-08',
    updatedDate: '2026-03-21',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Banks calculate monthly EMI using the standard reducing-balance formula: EMI = P × r × (1+r)^n ÷ [(1+r)^n − 1].',
      'During the first 5 years of a 20-year home loan, over 70% of each EMI pays interest rather than principal.',
      'Even a single extra EMI prepaid each year in the early years can cut 3 to 4 years off a 20-year home loan.',
    ],
    sections: [
      {
        id: 'standard-emi-formula',
        heading: 'The Exact Reducing-Balance EMI Formula',
        paragraphs: [
          'An Equated Monthly Installment (EMI) combines two components every month: interest charged on your remaining unpaid principal, and a principal repayment slice that gradually brings your balance to zero by the end of the tenure.',
          'To compute EMI manually, convert your annual interest rate into a monthly decimal rate r = (Annual Rate ÷ 12 ÷ 100), and express tenure in total months n = Years × 12. Plugging P (Principal), r, and n into P × r × (1 + r)^n ÷ [(1 + r)^n − 1] gives the exact rupee or dollar EMI charged by lenders.',
        ],
        callout: {
          title: 'Worked Example: ₹40 Lakh Home Loan at 8.5% for 20 Years',
          body: 'P = ₹40,00,000, r = 0.085 ÷ 12 = 0.007083, n = 240 months. Monthly EMI = ₹34,713. Over 20 years, total payment = ₹83,31,103 — meaning ₹43,31,103 goes purely toward interest (more than the loan amount itself!).',
        },
      },
      {
        id: 'tenure-vs-interest-cost',
        heading: 'Why Stretching Tenure Costs Much More Than Expected',
        paragraphs: [
          'Borrowers often pick a 25-year or 30-year tenure to keep the monthly EMI slightly lower. In the example above, reducing the tenure from 20 years to 15 years raises the monthly EMI from ₹34,713 to ₹39,390 (an extra ₹4,677/month), yet drops total interest from ₹43.31 lakh to ₹30.90 lakh—saving over ₹12.40 lakh!',
        ],
      },
      {
        id: 'prepayment-strategy',
        heading: 'Smart Prepayment Strategy: Reduce Tenure, Not EMI',
        paragraphs: [
          'Whenever you receive an annual bonus or raise and make a lump-sum part-prepayment on a floating-rate home loan, banks ask whether you want to lower your monthly EMI or shorten your remaining tenure. Choosing to keep your EMI steady and shorten the tenure saves dramatically more interest because your balance shrinks faster every single month afterward.',
        ],
        bullets: [
          'Prioritize prepayments during the first half of the loan when interest accounts for the highest share of every EMI.',
          'Compare your after-tax loan interest rate against expected SIP equity/debt returns before deciding whether to prepay or invest surplus cash.',
          'Always verify whether your lender charges any prepayment fee (floating-rate individual home loans in India carry zero prepayment penalty under RBI guidelines).',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does a small 0.5% difference in interest rate really matter?',
        answer:
          'Yes. On a ₹40 lakh, 20-year home loan, dropping the rate from 9.0% to 8.5% saves over ₹3.06 lakh in total interest across the tenure.',
      },
    ],
    relatedTools: ['loan-emi-calculator', 'sip-calculator', 'compound-interest-calculator'],
  },
  {
    slug: 'video-formats-explained-mp4-webm-mov-mkv',
    path: '/guides/video-formats-explained-mp4-webm-mov-mkv/',
    title: 'MP4 vs WebM vs MOV vs MKV: Which Video Format Should You Export?',
    seoTitle: 'MP4 vs WebM vs MOV vs MKV — Video Format Comparison Guide | Toolixoo',
    seoDescription:
      'Compare MP4, WebM, MOV, MKV, AVI, and animated GIF formats—plus MP3 vs WAV audio extraction—so you always export the smallest, most compatible video file.',
    excerpt:
      'Stop guessing video container formats. Learn which container works best for WhatsApp, YouTube, Apple devices, web embeds, and high-quality archiving.',
    category: 'Video & Media',
    readMinutes: 6,
    publishedDate: '2026-02-14',
    updatedDate: '2026-03-23',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'MP4 (H.264 + AAC) is the universal champion for WhatsApp, Instagram, YouTube, Android, iPhone, Windows, and smart TVs.',
      'WebM (VP9 + Opus) delivers smaller file sizes at equal visual sharpness for modern web pages and Chrome/Firefox playback.',
      'Extract WAV for lossless audio editing in DAWs, or MP3/OGG for lightweight podcast and mobile sharing.',
    ],
    sections: [
      {
        id: 'container-vs-codec',
        heading: 'Container vs. Codec: Why Two .MP4 Files Can Behave Differently',
        paragraphs: [
          'A file extension like .MP4, .MOV, or .MKV is actually a "container"—a wrapper box that holds a compressed video stream, one or more audio streams, and optional subtitle tracks. Inside that container sits the codec (such as H.264, H.265/HEVC, VP9, or AV1) that does the actual compression math.',
          'When a phone or messaging app refuses to play a video, the issue is usually an unsupported codec inside the container rather than the extension itself. Exporting to standard H.264 MP4 guarantees smooth playback across virtually every screen made in the last 15 years.',
        ],
      },
      {
        id: 'format-by-use-case',
        heading: 'Choosing the Right Export Format for Every Job',
        paragraphs: [
          'Pick your target format based on where the clip will be viewed:',
        ],
        bullets: [
          'MP4: Best default for WhatsApp, Instagram Reels, YouTube, PowerPoint decks, Android, and iOS sharing.',
          'WebM: Built specifically for HTML5 web embeds—typically 20%–35% smaller than H.264 MP4 at the same visual sharpness.',
          'MOV: Apple QuickTime standard favored by macOS, iMovie, and Final Cut Pro workflows.',
          'MKV: Flexible open-source container popular for desktop archives and multi-track playback in VLC.',
          'Animated GIF: Ideal for 3–10 second silent product loops, UI bug reports, and documentation demos where auto-play without a video player is essential.',
        ],
      },
      {
        id: 'audio-extraction-formats',
        heading: 'Extracting Audio From Video: WAV vs. MP3 vs. OGG',
        paragraphs: [
          'When pulling voiceovers, lecture recordings, or background tracks out of a video clip, choose WAV if you plan to edit the audio further in Audacity, Premiere, or GarageBand—WAV is uncompressed PCM with zero generational quality loss. Choose MP3 or M4A/OGG when you want a compact file ready for email, messaging, or phone playback.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How can I make a large phone video small enough for WhatsApp or email?',
        answer:
          'Lower the resolution from 4K to 720p or 1080p and choose a balanced bitrate (2–4 Mbps) in Toolixoo Video Compressor—this typically reduces file size by 60%–80% while keeping faces and text clear.',
      },
    ],
    relatedTools: ['video-converter', 'video-compressor', 'extract-audio-from-video', 'video-to-gif'],
  },
  {
    slug: 'clean-subtitles-and-upscale-video-quality-guide',
    path: '/guides/clean-subtitles-and-upscale-video-quality-guide/',
    title: 'How to Clean Burned-In Captions and Enhance Low-Resolution Video Clips',
    seoTitle: 'Clean Hardcoded Video Subtitles & Upscale Video Quality Guide | Toolixoo',
    seoDescription:
      'Practical workflow for cleaning old hardcoded subtitles or date stamps from your own video recordings and sharpening soft 480p/720p clips to crisp 1080p or 4K.',
    excerpt:
      'Get cleaner, sharper re-exports of your archived screen recordings, tutorials, and camera footage with GPU sharpening and smooth edge-blended inpainting.',
    category: 'Video & Media',
    readMinutes: 6,
    publishedDate: '2026-02-20',
    updatedDate: '2026-03-25',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Tight selection boxes around hardcoded captions produce far cleaner background fills than oversized rectangles.',
      'Pair subtle denoise with Contrast-Adaptive Sharpening (CAS) so upscaling enhances real edges without amplifying compression blocks.',
      'Always keep original master project files so you can re-export subtitles cleanly whenever re-editing your own content.',
    ],
    sections: [
      {
        id: 'hardcoded-vs-soft-subtitles',
        heading: 'Hardcoded (Burned-In) vs. Soft Subtitle Tracks',
        paragraphs: [
          'Soft subtitles live in a separate text file (.SRT or .VTT) and can be toggled on or off in any player. Burned-in (hardcoded) subtitles, on the other hand, are baked directly into the video pixels—common in older social exports, camera date/time stamps, or archived tutorial clips where the original editing timeline has been lost.',
          'When repurposing your own older footage for a new language or clean presentation, cropping the bottom of the frame destroys your aspect ratio. Smart spatial inpainting solves this by reconstructing the masked region smoothly from surrounding clean pixels while preserving your original framing and audio.',
        ],
      },
      {
        id: 'tips-for-invisible-subtitle-removal',
        heading: '4 Practical Tips for Seamless Subtitle Removal',
        paragraphs: [
          'The biggest factor in achieving an almost invisible result is mask precision:',
        ],
        bullets: [
          'Keep your box tight: Cover the letters plus their thin shadow outline—avoid covering extra background details unnecessarily.',
          'Use Start and End timestamps: If a caption only appears from 0:04 to 0:09, set the box timing so unaffected frames stay 100% untouched.',
          'Tune Edge Halo Guard (2px default): A 2-pixel halo expansion absorbs faint JPEG compression ringing around bright white subtitle letters.',
          'Inspect in Live Clean Preview: Scrub to 2–3 different scenes (bright, dark, moving) before exporting your final MP4.',
        ],
      },
      {
        id: 'smart-video-upscaling',
        heading: 'Enhancing Soft 480p or 720p Footage Without Oversharpening',
        paragraphs: [
          'Simply stretching a 480p clip to 1080p looks muddy unless you restore edge acutance carefully. Start with light Denoise (15%–30%) to calm compression mosquito noise, then apply Contrast-Adaptive Sharpening (CAS) around 45%–65% and a touch of Micro-Contrast. Use the live Before/After split divider to verify skin tones and foliage stay natural without white edge halos.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does browser-based video upscaling or subtitle cleaning add any watermark?',
        answer:
          'Never. All video tools on Toolixoo run 100% locally in your browser and export completely clean, watermark-free files with audio preserved.',
      },
    ],
    relatedTools: ['video-subtitle-remover', 'video-upscaler', 'video-compressor', 'video-watermark'],
  },
  {
    slug: 'json-formatting-validation-and-debugging-guide',
    path: '/guides/json-formatting-validation-and-debugging-guide/',
    title: 'JSON Syntax Rules & Debugging Guide for Developers (Common Errors Fixed)',
    seoTitle: 'JSON Syntax Rules, Validation & Common Debugging Fixes | Toolixoo',
    seoDescription:
      'Fix the 6 most common JSON parsing errors (trailing commas, single quotes, unescaped newlines, comments) and understand when to pretty-print vs minify payloads.',
    excerpt:
      'Stop hunting for broken brackets in 1,000-line API responses. Master strict RFC 8259 JSON syntax rules and fast browser-local debugging habits.',
    category: 'Privacy & Dev',
    readMinutes: 6,
    publishedDate: '2026-02-26',
    updatedDate: '2026-03-22',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Strict JSON (RFC 8259) forbids trailing commas, single-quoted strings, comments, and undefined values.',
      'Pretty-print JSON with 2-space indentation during debugging, and minify before transmitting or embedding in config environment variables.',
      'Never paste production API keys, JWTs, or customer records into cloud formatters—always validate locally in your browser.',
    ],
    sections: [
      {
        id: 'six-common-json-bugs',
        heading: 'The 6 Most Common JSON Syntax Errors (and Quick Fixes)',
        paragraphs: [
          'JavaScript object literals are far more forgiving than strict JSON. Most "Unexpected token" parser crashes happen when developers paste JS objects into JSON config files or REST payloads:',
        ],
        bullets: [
          'Trailing Commas: `[1, 2, 3,]` is valid JavaScript, but invalid JSON. Always remove the comma after the final property or array item.',
          'Single Quotes: Keys and string values must use double quotes (`"name": "Ada"`), never single quotes (`\'name\'`).',
          'Unquoted Keys: Every object property name must be wrapped in double quotes.',
          'Comments: JSON does not support `//` or `/* */` comments (unless using a JSONC tool like VS Code settings).',
          'Unescaped Control Characters: Raw line breaks inside string values must be escaped as `\\n` and literal backslashes as `\\\\`.',
          'Invalid Numbers: Leading zeros (`042`), `NaN`, and `Infinity` are rejected by strict JSON parsers.',
        ],
      },
      {
        id: 'pretty-print-vs-minify',
        heading: 'Pretty-Printing vs. Minifying JSON in Production',
        paragraphs: [
          'Human-readable 2-space formatted JSON makes nested API payloads, webhook bodies, and package manifests easy to diff in code reviews. When storing JSON inside environment variables, URL parameters, or bandwidth-sensitive payloads, minifying strips all unnecessary whitespace and line breaks without changing a single data value.',
        ],
      },
      {
        id: 'base64-and-jwt-debugging',
        heading: 'Debugging Base64 & JWT Payloads Safely',
        paragraphs: [
          'Modern APIs frequently transport binary icons, webhook signatures, or JSON Web Tokens (JWT) encoded in UTF-8 Base64 or URL-safe Base64 (`-` and `_` instead of `+` and `/`). Decoding these tokens locally in your browser lets you inspect expiration timestamps (`exp`) and claims immediately without ever exposing bearer tokens to external logging servers.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is it safe to paste sensitive API responses into Toolixoo JSON Formatter?',
        answer:
          'Yes. JSON formatting, validation, minification, Base64 decoding, and JWT inspection run 100% inside local browser JavaScript with zero server transmission.',
      },
    ],
    relatedTools: ['json-formatter', 'json-validator', 'base64-encoder-decoder', 'jwt-decoder'],
  },
  {
    slug: 'create-strong-passwords-and-safe-qr-codes',
    path: '/guides/create-strong-passwords-and-safe-qr-codes/',
    title: 'Password Entropy & Static QR Codes: Practical Digital Security Habits',
    seoTitle: 'Password Entropy & Static vs Dynamic QR Codes Security Guide | Toolixoo',
    seoDescription:
      'Learn why password length beats tricky substitutions, how Web Crypto eliminates predictability, and why static QR codes never expire or redirect through trackers.',
    excerpt:
      'Upgrade your everyday account security and print marketing materials with mathematically strong passwords and permanent, tracker-free static QR codes.',
    category: 'Privacy & Dev',
    readMinutes: 5,
    publishedDate: '2026-03-03',
    updatedDate: '2026-03-24',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Password length is your strongest defense: a random 16-character password carries over 100 bits of entropy.',
      'Cryptographic randomness (`window.crypto.getRandomValues`) is far stronger than human-invented patterns like `P@ssw0rd2026`.',
      'Static QR codes encode your destination URL or Wi-Fi credentials directly in the squares—they work forever with zero subscription renewals.',
    ],
    sections: [
      {
        id: 'why-entropy-beats-tricks',
        heading: 'Why Length and True Randomness Beat Human Tricks',
        paragraphs: [
          'Many people create passwords by taking a favorite word, swapping `a` for `@` and `s` for `$`, and appending the current year. Modern GPU cracking dictionaries test millions of these predictable "leet-speak" mutations in seconds.',
          'Instead, combine length (14–20 characters) with genuine cryptographic randomness drawn from uppercase, lowercase, digits, and symbols—and use a unique password for every single website stored in a trusted password manager.',
        ],
      },
      {
        id: 'static-vs-dynamic-qr-codes',
        heading: 'Static vs. Dynamic QR Codes: Avoid Printed Link Traps',
        paragraphs: [
          'Many commercial QR code websites quietly wrap your URL inside a paid "dynamic redirect" link. Two weeks after you print 1,000 restaurant menus, wedding cards, or business cards, the QR code suddenly stops working and demands a monthly subscription to reactivate.',
          'A 100% static QR code encodes your exact URL, vCard contact, or Wi-Fi network credentials directly into the black-and-white matrix pattern. It never expires, requires no third-party redirect server, and works forever even offline (for Wi-Fi or plain text).',
        ],
      },
      {
        id: 'qr-print-best-practices',
        heading: 'Print Checklist for Scannable QR Codes',
        paragraphs: [
          'Before sending a poster, invoice, or packaging label to the printer, keep three simple rules in mind: maintain strong dark-on-light contrast (never light yellow on white), leave a clean white quiet-zone border around all four sides, and test-scan the printed proof with both an Android phone and an iPhone from normal arm’s length.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do QR codes created on Toolixoo ever expire or show ads before opening my link?',
        answer:
          'Never. Toolixoo generates 100% static QR codes directly in your browser—scanning them opens your exact link or Wi-Fi network directly forever.',
      },
    ],
    relatedTools: ['password-generator', 'qr-code-generator', 'hash-generator', 'uuid-generator'],
  },
  {
    slug: 'gst-and-percentage-calculations-for-small-business',
    path: '/guides/gst-and-percentage-calculations-for-small-business/',
    title: 'GST Inclusive vs Exclusive Calculation & Profit Margin Formulas for Small Businesses',
    seoTitle: 'GST Inclusive/Exclusive & Profit Margin Formula Guide | Toolixoo',
    seoDescription:
      'Avoid costly invoicing errors by mastering GST inclusive vs exclusive reverse formulas, CGST/SGST splits, markup vs profit margin differences, and stacked discounts.',
    excerpt:
      'A clear desk reference for shop owners, freelancers, and e-commerce sellers to price products accurately without miscalculating tax or profit margins.',
    category: 'Finance & Math',
    readMinutes: 6,
    publishedDate: '2026-03-09',
    updatedDate: '2026-03-25',
    author: 'Toolixoo Editorial Team',
    keyTakeaways: [
      'Removing 18% GST from an inclusive price is NOT multiplying by 0.82—you must divide by 1.18.',
      'A 50% markup on cost equals only a 33.33% gross profit margin on selling price.',
      'Stacked discounts (e.g., 20% off + extra 10% off) multiply sequentially (28% total), never add straight to 30%.',
    ],
    sections: [
      {
        id: 'gst-exclusive-vs-inclusive',
        heading: 'GST Exclusive vs. GST Inclusive (Reverse Calculation)',
        paragraphs: [
          'When quoting a B2B client "₹10,000 + 18% GST" (GST Exclusive), calculating tax is easy: GST = ₹10,000 × 0.18 = ₹1,800 (split into ₹900 CGST + ₹900 SGST for intra-state sales, or ₹1,800 IGST for inter-state sales), giving a grand total of ₹11,800.',
          'The classic mistake occurs in retail or e-commerce when an item’s MRP is already ₹1,180 inclusive of 18% GST and you need the taxable base value. Subtracting 18% of ₹1,180 gives ₹967.60—which is wrong! The correct reverse formula divides by `(1 + Rate/100)`: Base Value = ₹1,180 ÷ 1.18 = ₹1,000, and GST = ₹180.',
        ],
        callout: {
          title: 'Quick GST Reverse Formula',
          body: 'Original Base Price = Inclusive Price ÷ (1 + GST% ÷ 100). GST Amount = Inclusive Price − Original Base Price.',
        },
      },
      {
        id: 'markup-vs-profit-margin',
        heading: 'Markup vs. Profit Margin: Why Mixing Them Hurts Cash Flow',
        paragraphs: [
          'Suppose you purchase inventory for ₹400 and sell it for ₹500 (₹100 gross profit). Your Markup on cost is ₹100 ÷ ₹400 = 25%. However, your Profit Margin on revenue is ₹100 ÷ ₹500 = 20%.',
          'If a marketplace charges a 22% commission on the selling price and you mistakenly thought your 25% markup gave you a 25% margin, you actually lose 2% on every single order! Always calculate platform fees, shipping, and ad spend against Profit Margin (Revenue), never Markup (Cost).',
        ],
      },
      {
        id: 'stacked-discounts',
        heading: 'How Sequential "Extra 10% Off" Sale Discounts Work',
        paragraphs: [
          'Retailers frequently run promotions like "20% off + extra 10% coupon at checkout." The second discount applies to the already discounted price—not the original MRP. On a ₹1,000 item, 20% off brings it to ₹800, and an extra 10% off ₹800 saves ₹80, leaving ₹720 (a 28% combined discount rather than 30%).',
        ],
      },
    ],
    faqs: [
      {
        question: 'What are the standard GST tax slabs in India?',
        answer:
          'Standard GST slabs are 0% (essential goods), 5%, 12%, 18% (most services and electronics), and 28% (luxury goods), split equally into CGST and SGST for intra-state invoices.',
      },
    ],
    relatedTools: ['gst-calculator', 'profit-margin-calculator', 'percentage-calculator', 'discount-calculator'],
  },
];

export const GUIDE_MAP: Record<string, GuideArticle> = Object.fromEntries(
  GUIDES.map((g) => [g.slug, g])
);

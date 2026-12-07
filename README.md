# TOOLORA — All-in-One Online Tools Platform

**Tagline:** Everything You Need, All in One Place.

TOOLORA is a production-ready, privacy-conscious web platform offering 20 functional browser-based tools across six categories: Image Tools, PDF Tools, Calculators, Text Tools, Developer Tools, and Other Utilities. Every file operation and calculation executes locally in the user's browser without server uploads or user registration.

---

## Included Tools (20 Working Utilities)

### Image Tools (`/image-tools/`)
1. **Image Compressor** (`/image-compressor/`) — HTML5 Canvas compression for JPG, PNG, and WebP with quality slider, format selection, before/after comparison, and byte savings.
2. **Image Resizer** (`/image-resizer/`) — Exact pixel width/height resizing, aspect ratio lock, quick presets, and format export.
3. **Image Converter** (`/image-converter/`) — Convert between JPG, PNG, and WebP with customizable matte background fill for transparent images converted to JPG.
4. **Image Cropper** (`/image-cropper/`) — Interactive drag/resize crop box, aspect ratio presets, 90° rotation, and horizontal/vertical flips.

### PDF Tools (`/pdf-tools/`)
5. **PDF Merger** (`/pdf-merger/`) — Combine multiple PDFs locally using `pdf-lib` with page counts, reordering, and file validation.
6. **PDF Splitter** (`/pdf-splitter/`) — Extract custom page ranges, split ranges separately, or burst every page with individual or ZIP downloads.
7. **PDF to JPG** (`/pdf-to-jpg/`) — Render PDF pages locally with Mozilla `pdfjs-dist`, preview thumbnails, and download individual JPGs or a ZIP archive.

### Calculators (`/calculators/`)
8. **Percentage Calculator** (`/percentage-calculator/`) — Five calculation modes with transparent formulas and step-by-step explanations.
9. **Age Calculator** (`/age-calculator/`) — Leap-year-accurate age in years/months/days, total days lived, and next birthday countdown.
10. **Discount Calculator** (`/discount-calculator/`) — Primary discounts, sequentially stacked extra coupons, optional sales tax, and currency switcher.

### Text Tools (`/text-tools/`)
11. **Word Counter** (`/word-counter/`) — Instant words, characters (with/without spaces), sentences, paragraphs, reading time, and speaking time.
12. **Case Converter** (`/case-converter/`) — Live UPPERCASE, lowercase, Title Case, Sentence case, and Capitalized Case conversion.
13. **Text Repeater** (`/text-repeater/`) — Custom separators, sequential numbering, and built-in browser memory safety limits.

### Developer Tools (`/developer-tools/`)
14. **JSON Formatter** (`/json-formatter/`) — Format (2/4 spaces or tab), minify, validate, and pinpoint syntax errors with line and column numbers.
15. **Base64 Encoder / Decoder** (`/base64-encoder-decoder/`) — Full UTF-8 / Unicode support plus URL-safe Base64 handling.

### Other Tools (`/other-tools/`)
16. **QR Code Generator** (`/qr-code-generator/`) — Static PNG QR codes for URL, Text, Wi-Fi, Email, Phone, and vCard Contact with custom colors and contrast checks.
17. **Password Generator** (`/password-generator/`) — Cryptographically secure generation strictly using `window.crypto.getRandomValues()` with rejection sampling and entropy estimation.
18. **Unit Converter** (`/unit-converter/`) — Eight categories (Length, Weight, Temperature, Speed, Area, Volume, Time, Digital Storage) with instant swap and reference table.
19. **Color Picker** (`/color-picker/`) — Synchronized native picker, HEX/RGB/HSL converters, WCAG contrast ratios, tints/shades, and color history.
20. **URL Encoder / Decoder** (`/url-encoder-decoder/`) — Component (`encodeURIComponent`) and Full URL modes with `+` space option and malformed-escape validation.

---

## Local Installation & Development

```bash
# 1. Install dependencies
npm install

# 2. Start local Vite development server (port 3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build optimized static production bundle into dist/
npm run build

# 5. Preview the production bundle locally
npm run preview
```

---

## Static Hosting & Deployment Instructions

Running `npm run build` produces a static `dist/` folder deployable to any static or shared web host. Configure URL rewrites so clean routes (e.g., `/image-compressor/`, `/pdf-tools/`, `/about/`) serve `index.html` while preserving real static files (`/robots.txt`, `/sitemap.xml`, `/assets/*`).

### Netlify (`public/_redirects`)
```text
/* /index.html 200
```

### Vercel (`vercel.json`)
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### Apache / cPanel (`.htaccess` in `public_html/`)
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

### Nginx
```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

Before deploying to your live domain:
1. Update `SITE_CONFIG.productionUrl` and `SITE_CONFIG.contactEmail` in `src/config/siteConfig.ts`.
2. Replace `https://toolora.app` inside `index.html`, `public/robots.txt`, and `public/sitemap.xml` with your live HTTPS domain.

---

## Google AdSense Integration (Disabled by Default)

TOOLORA ships with `SITE_CONFIG.ads.enabled = false` and **zero** fake ad units or unauthorized AdSense scripts. Reserved placement slots (`homepageContent`, `categoryContent`, `toolAfterMain`, `longContent`) stay completely hidden until configured.

To enable after your domain receives official Google AdSense approval:
1. Add your approved AdSense `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-YOUR_ID" crossorigin="anonymous"></script>` tag to `index.html`.
2. Open `src/config/siteConfig.ts`:
   - Set `ads.enabled = true`.
   - Set `ads.publisherId = 'ca-pub-YOUR_APPROVED_ID'`.
   - Populate `ads.slots` with your real approved Ad Unit Slot IDs.
3. Ensure an applicable Consent Management Platform (CMP) is configured for EEA/UK/US privacy compliance.

---

## Google Search Console, GA4 & PageSpeed Insights

- **Google Search Console:** Add your domain property, verify via DNS TXT record or meta tag (`SITE_CONFIG.analytics.searchConsoleVerification`), and submit `https://yourdomain.com/sitemap.xml`.
- **Google Analytics 4 (GA4):** Insert your real measurement ID into `SITE_CONFIG.analytics.ga4MeasurementId` and load gtag only after obtaining required user consent.
- **Google PageSpeed Insights:** Test `/` and individual tool pages (such as `/image-compressor/` and `/pdf-merger/`) at `https://pagespeed.web.dev/` on both Mobile and Desktop profiles. All 20 tool modules are code-split via `React.lazy()` so initial load stays lean.

---

## Pre-Launch Testing Checklist

- [ ] **Image Tools:** Upload valid JPG/PNG/WebP, test unsupported file rejection, verify quality/resize/convert/crop outputs download properly, test Reset.
- [ ] **PDF Tools:** Merge 2+ PDFs and reorder queue; split valid & invalid page ranges; render PDF to JPG and test individual + ZIP downloads.
- [ ] **Calculators:** Verify all 5 Percentage modes (including division-by-zero handling), leap-year dates in Age Calculator (Feb 29), and stacked discounts in Discount Calculator.
- [ ] **Text Tools:** Verify live counts in Word Counter, all 5 modes in Case Converter, and safety cap enforcement in Text Repeater.
- [ ] **Developer Tools:** Test valid & malformed JSON with line/column diagnostics; test UTF-8 Unicode (emojis/accents) round-trip in Base64.
- [ ] **Other Tools:** Generate & scan QR codes across all 6 templates; confirm Password Generator entropy & copy; test all 8 Unit Converter categories; verify Color Picker HEX/RGB/HSL sync; validate malformed `%` errors in URL Decoder.
- [ ] **Navigation & Search:** Test header links, mobile hamburger menu, `Ctrl/Cmd+K` global search modal, empty search states, breadcrumbs, and 404 route.
- [ ] **Responsive Check:** Verify zero horizontal overflow across `320px`, `375px`, `768px`, `1024px`, and `1440px` viewports.

import type { ToolSeoProfile } from './types';

export type UtilityToolSlug =
  | 'qr-code-generator'
  | 'password-generator'
  | 'unit-converter'
  | 'color-picker'
  | 'url-encoder-decoder'
  | 'video-compressor'
  | 'color-palette-generator'
  | 'favicon-generator'
  | 'random-number-generator'
  | 'random-name-generator'
  | 'typing-speed-test'
  | 'stopwatch'
  | 'countdown-timer'
  | 'world-clock'
  | 'binary-converter'
  | 'roman-numeral-converter';

export const UTILITY_SEO: Record<UtilityToolSlug, ToolSeoProfile> = {
  'qr-code-generator': {
    seoTitle: 'Free Static QR Code Generator — PNG Download | Toolixoo',
    seoDescription:
      'Create scannable static PNG QR codes for URLs, Wi-Fi networks, vCard contacts, email, and phone numbers locally. Never expires, zero tracking links.',
    whatIs:
      'QR Code Generator builds crisp, scannable static QR codes right inside your browser for website URLs, plain text, guest Wi-Fi credentials, vCard business cards, email links, and phone numbers—complete with customizable colors, sizes, and high-resolution PNG export.',
    whyUse:
      'Many "free" QR sites wrap your link inside paid redirect trackers that expire after a trial period, breaking printed flyers and menus. Static QR codes generated locally encode your exact destination permanently with zero subscriptions or scan limits.',
    faqs: [
      {
        question: 'Do QR codes created on Toolixoo ever expire?',
        answer:
          'Never. Every QR code encodes your exact URL, Wi-Fi credentials, or contact text directly into the pixel matrix without any intermediary redirect server.',
      },
      {
        question: 'How do I make a guest Wi-Fi QR code that phones scan to join?',
        answer:
          'Switch to the Wi-Fi tab, enter your network SSID, password, and encryption type (usually WPA/WPA2), and print or save the PNG—iOS and Android cameras join automatically on scan.',
      },
      {
        question: 'What contrast rules keep custom-colored QR codes easy to scan?',
        answer:
          'Always keep a dark foreground color on a bright light background (avoid light-on-dark inverted codes) and preserve the quiet white border around the square.',
      },
      {
        question: 'Are my Wi-Fi passwords or vCard phone numbers uploaded anywhere?',
        answer:
          'No. The QR matrix is drawn locally on your browser canvas so private network passwords and personal contact details stay strictly on your device.',
      },
    ],
  },

  'password-generator': {
    seoTitle: 'Strong Random Password Generator — Web Crypto | Toolixoo',
    seoDescription:
      'Generate cryptographically secure random passwords locally using the browser Web Crypto API. Customize length, symbols, and exclude look-alike characters.',
    whatIs:
      'Password Generator creates high-entropy random passwords directly inside browser memory using `window.crypto.getRandomValues()` with unbiased rejection sampling, letting you customize length, character classes, and exclusion of ambiguous characters (`0/O`, `1/l/I`).',
    whyUse:
      'Reusing predictable passwords across banking, cloud dashboards, and email accounts is the leading cause of credential-stuffing breaches. Generating strong unique passwords locally gives you OS-grade randomness without touching any remote API.',
    faqs: [
      {
        question: 'Why does Web Crypto matter instead of standard Math.random()?',
        answer:
          'Standard Math.random() is a predictable pseudo-random sequence unsuitable for security. `window.crypto.getRandomValues()` draws entropy directly from your operating system’s cryptographic random generator.',
      },
      {
        question: 'What password length is recommended for important accounts?',
        answer:
          'Security experts recommend at least 16 characters mixing uppercase, lowercase, numbers, and symbols for email, banking, and admin accounts—stored safely inside a password manager.',
      },
      {
        question: 'What does "Exclude Ambiguous Characters" remove?',
        answer:
          'It omits visually confusing characters like `0`, `O`, `1`, `l`, and `I` so passwords remain easy to type accurately onto TVs, phones, or paper recovery sheets.',
      },
      {
        question: 'Are generated passwords ever logged or saved by Toolixoo?',
        answer:
          'Never. Passwords exist strictly inside temporary page memory and vanish as soon as you refresh or close the browser tab.',
      },
    ],
  },

  'unit-converter': {
    seoTitle: 'Online Unit Converter — Length, Weight & Temp | Toolixoo',
    seoDescription:
      'Convert accurately across Length, Weight, Temperature, Speed, Area, Volume, Time, and Digital Storage units with instant bidirectional browser math.',
    whatIs:
      'Unit Converter handles real-time conversions across eight core measurement categories—Length, Weight/Mass, Temperature, Speed, Area, Volume, Time, and Digital Storage—with instant unit swapping and clean precision formatting.',
    whyUse:
      'International shipping specs, cooking recipes, engineering tolerances, and cloud storage quotas mix Metric and Imperial units constantly. Switching categories inside one uncluttered workspace beats searching individual conversion queries.',
    faqs: [
      {
        question: 'Does Digital Storage use decimal (1000) or binary (1024) units?',
        answer:
          'The converter clearly labels exact conversion factors so you can compare kilobytes, megabytes, gigabytes, and terabytes cleanly for storage planning.',
      },
      {
        question: 'How accurately are Fahrenheit, Celsius, and Kelvin converted?',
        answer:
          'Temperature conversions apply exact affine formulas—°F = (°C × 9/5) + 32 and K = °C + 273.15—supporting negative sub-zero temperatures accurately.',
      },
      {
        question: 'Can I reverse From and To units in a single click?',
        answer:
          'Yes. Click the Swap button between unit selectors to flip conversion direction instantaneously without retyping your input value.',
      },
      {
        question: 'Does it work offline once the page is loaded?',
        answer:
          'Yes. All unit conversion ratios are built into local JavaScript with zero server round-trips.',
      },
    ],
  },

  'color-picker': {
    seoTitle: 'Online Color Picker — HEX, RGB, HSL & Contrast | Toolixoo',
    seoDescription:
      'Pick exact colors and copy live HEX, RGB, and HSL codes with WCAG contrast ratios, harmonious shades, and recent swatch history in your browser.',
    whatIs:
      'Color Picker lets designers and frontend engineers select or enter any color and immediately inspect synchronized HEX, RGB, and HSL formats alongside WCAG contrast ratios against white and dark slate backgrounds plus recent color history.',
    whyUse:
      'Checking brand hex codes, converting RGB design specs to CSS HSL variables, and confirming WCAG AA text contrast in one place eliminates jumping between separate design utilities.',
    faqs: [
      {
        question: 'What WCAG contrast ratio is required for readable body text?',
        answer:
          'WCAG 2.1 Level AA requires at least a 4.5:1 contrast ratio for normal body text and 3:1 for large headings (18pt+ or 14pt bold). Level AAA targets 7:1.',
      },
      {
        question: 'Can I paste a HEX code like #2563EB to get its RGB and HSL equivalents?',
        answer:
          'Yes. Type or paste any valid 3- or 6-digit HEX code and the RGB, HSL, and contrast readouts update immediately.',
      },
      {
        question: 'When is HSL more useful than HEX in CSS?',
        answer:
          'HSL (Hue, Saturation, Lightness) makes it intuitive to build hover states and subtle tinted surfaces by shifting only the Lightness percentage while keeping the brand Hue constant.',
      },
      {
        question: 'Does the Color Picker remember colors I recently picked?',
        answer:
          'Yes. Recent swatches appear in your session history strip so you can compare brand tones side by side.',
      },
    ],
  },

  'url-encoder-decoder': {
    seoTitle: 'URL Encoder & Decoder — Percent Encoding | Toolixoo',
    seoDescription:
      'Safely percent-encode query parameters, special symbols, and Unicode text or decode messy %20 URLs right inside your browser with clear modes.',
    whatIs:
      'URL Encoder / Decoder converts spaces, reserved query symbols (`&`, `=`, `?`, `#`), and Unicode text into valid RFC 3986 percent-encoded strings (`%20`, `%26`), and decodes encoded tracking links or API queries back into human-readable form.',
    whyUse:
      'Unencoded `&` or `?` characters inside UTM parameters, webhook callbacks, or `mailto:` links silently break routing. Encoding query values cleanly before publishing prevents malformed links.',
    faqs: [
      {
        question: 'What is the difference between encodeURIComponent and encodeURI?',
        answer:
          'Component encoding escapes reserved separators (`?`, `&`, `=`, `/`) so a value fits safely inside a query parameter, whereas full-URL encoding preserves `https://` and path slashes while encoding spaces and Unicode.',
      },
      {
        question: 'Why do spaces sometimes appear as %20 and sometimes as +?',
        answer:
          'RFC 3986 URL paths and modern query APIs encode spaces as `%20`, while legacy HTML form submissions (`application/x-www-form-urlencoded`) substitute `+`. Decoding handles both cleanly.',
      },
      {
        question: 'What happens if I paste a broken or incomplete % sequence?',
        answer:
          'Instead of failing silently, the decoder reports a clear inline URI format error so you can spot truncated links immediately.',
      },
      {
        question: 'Can I decode long UTM or OAuth redirect URLs to inspect their parameters?',
        answer:
          'Yes. Paste any percent-encoded link and click Decode to reveal readable query values privately in your browser.',
      },
    ],
  },

  'video-compressor': {
    seoTitle: 'Online Video Compressor — Shrink MP4 & WebM | Toolixoo',
    seoDescription:
      'Compress MP4, WebM, and MOV videos directly inside your browser by tuning resolution, bitrate, frame rate, and audio—with zero cloud uploads.',
    whatIs:
      'Video Compressor shrinks local MP4, WebM, and MOV clips directly inside your browser using HTML5 Video, Canvas, Web Audio, and MediaRecorder—giving you direct control over maximum resolution (1080p down to 360p), video bitrate, frame rate, and audio retention.',
    whyUse:
      'Email clients, Slack workspaces, Discord servers, and support ticket portals impose tight attachment limits on screen recordings and phone clips. Compressing locally avoids waiting for slow gigabyte cloud uploads and keeps private recordings on your device.',
    faqs: [
      {
        question: 'Why does browser video compression run at roughly real-time speed?',
        answer:
          'Because MediaRecorder encodes frames live as the video plays internally inside your browser without uploading to remote servers, a 30-second clip compresses in about 30 seconds.',
      },
      {
        question: 'Which settings cut video file size the fastest?',
        answer:
          'Stepping resolution down to 720p or 480p, lowering video bitrate to 0.8–1.5 Mbps, setting 24 FPS, and muting unneeded background audio typically cuts clip weight dramatically.',
      },
      {
        question: 'What format does the compressed video download in?',
        answer:
          'Your browser exports the best natively supported compressed container (WebM VP9/VP8 or MP4 depending on browser codec support) with exact before/after size comparison.',
      },
      {
        question: 'Does Toolixoo upload my screen recordings to compress them?',
        answer:
          'Never. Every video frame is decoded and re-encoded inside your local browser session so private product demos and personal videos stay on your machine.',
      },
    ],
  },

  'color-palette-generator': {
    seoTitle: 'Color Palette Generator — Harmonious CSS Swatches | Toolixoo',
    seoDescription:
      'Generate balanced 5-color palettes (Analogous, Complementary, Triadic, Monochromatic) from any seed color. Lock swatches and export ready CSS variables.',
    whatIs:
      'Color Palette Generator creates cohesive 5-color design schemes from any starting HEX color using classic color-theory harmonies—Analogous, Complementary, Split-Complementary, Triadic, and Monochromatic—with swatch locking and one-click CSS custom property export.',
    whyUse:
      'Picking balanced primary, accent, and neutral tones for slide decks, dashboards, or brand refreshes takes minutes instead of guesswork when swatches follow proven color-wheel relationships.',
    faqs: [
      {
        question: 'Which color harmony works best for clean SaaS and office UI?',
        answer:
          'Monochromatic and Analogous palettes create calm, cohesive interfaces with one primary brand hue and subtle tonal steps, whereas Complementary palettes highlight high-contrast call-to-action buttons.',
      },
      {
        question: 'Can I lock my brand’s primary color while regenerating the rest?',
        answer:
          'Yes. Click the lock toggle on any swatch to keep it fixed while exploring fresh companion shades for the remaining slots.',
      },
      {
        question: 'How do I copy the palette directly into a stylesheet?',
        answer:
          'Use the Export CSS Variables button to copy clean `:root { --color-1: ... }` declarations straight into Tailwind or CSS files.',
      },
      {
        question: 'Can I click any individual swatch to copy its HEX code?',
        answer:
          'Yes. Click any color column to copy its exact uppercase HEX value to your clipboard immediately.',
      },
    ],
  },

  'favicon-generator': {
    seoTitle: 'Favicon Generator — Multi-Size ICO & PNG Pack | Toolixoo',
    seoDescription:
      'Create crisp favicon.ico and multi-size PNG app icons (16px to 512px) from any logo or custom monogram in your browser, complete with copy-ready HTML tags.',
    whatIs:
      'Favicon Generator converts any uploaded square logo—or a custom typography monogram with your brand colors—into a complete browser icon package (16×16, 32×32, 48×48, 180×180 Apple Touch Icon, 192×192, and 512×512 PNGs plus `favicon.ico`) along with ready-to-paste `<head>` HTML tags.',
    whyUse:
      'Modern browsers, iOS home screens, Android PWAs, and bookmarks all expect specific icon sizes. Generating every size and exact `<link>` markup in one local pass ensures sharp brand icons everywhere.',
    faqs: [
      {
        question: 'Which favicon sizes do modern websites actually need?',
        answer:
          'At minimum include `favicon.ico` (16×16 and 32×32) for desktop tabs, a 180×180 `apple-touch-icon.png` for iOS bookmarks, and 192×192 plus 512×512 PNGs for web manifests.',
      },
      {
        question: 'Can I create a clean monogram favicon if I do not have a logo image yet?',
        answer:
          'Yes. Switch to Monogram mode, type 1–2 initials, pick background/text colors and corner radius, and export the full icon pack immediately.',
      },
      {
        question: 'Does uploading a transparent PNG logo keep transparency in the favicon?',
        answer:
          'Yes. PNG exports preserve crisp alpha transparency when you leave the canvas background transparent.',
      },
      {
        question: 'Where do I paste the generated HTML icon tags?',
        answer:
          'Place the exported files in your website’s `/public` or root folder and paste the generated `<link>` lines inside your HTML `<head>` section.',
      },
    ],
  },

  'random-number-generator': {
    seoTitle: 'Random Number Generator — Web Crypto RNG | Toolixoo',
    seoDescription:
      'Generate cryptographically unbiased random integers or decimals between any min and max range. Supports bulk lists, no-duplicate draws, and sorting.',
    whatIs:
      'Random Number Generator produces unbiased random integers or decimal numbers within any custom minimum and maximum range using the browser Web Crypto API, supporting bulk draws, unique no-repeat mode, and optional ascending sorting.',
    whyUse:
      'Running fair classroom raffles, selecting random QA sample rows, picking giveaway winners, or simulating dice rolls requires provably unbiased randomness rather than guesswork.',
    faqs: [
      {
        question: 'Are generated numbers truly unbiased across the entire min–max range?',
        answer:
          'Yes. Both endpoints (minimum and maximum) are inclusive and generated using Web Crypto entropy with uniform distribution.',
      },
      {
        question: 'How do I draw 5 unique lottery or raffle numbers without repeats?',
        answer:
          'Set your range, set Quantity to 5, enable No Duplicates (Unique), and optionally toggle Sort Results to display winners cleanly.',
      },
      {
        question: 'Can I generate random decimal numbers for statistical modeling?',
        answer:
          'Yes. Switch to Decimal mode and select your desired decimal precision places.',
      },
      {
        question: 'Does it work with negative ranges such as -50 to +50?',
        answer:
          'Yes. Enter any negative or positive bounds as long as Minimum is less than or equal to Maximum.',
      },
    ],
  },

  'random-name-generator': {
    seoTitle: 'Random Name Generator — People, Brands & Handles | Toolixoo',
    seoDescription:
      'Generate diverse realistic full names, first names, startup project names, or clean usernames in bulk inside your browser for UX mockups and QA data.',
    whatIs:
      'Random Name Generator creates realistic full names, first names, startup/project codenames, or clean social/app usernames in single or bulk lists right inside your browser.',
    whyUse:
      'Populating CRM demos, UI design prototypes, tabletop characters, or QA test accounts with believable, varied names looks far more professional than repeating "John Doe" or "Test User 1".',
    faqs: [
      {
        question: 'What categories of names can I generate?',
        answer:
          'Switch between Full People Names, First Names, Brand/Project Names, and Username Handles depending on whether you are seeding a user table, naming a sprint, or testing signup forms.',
      },
      {
        question: 'Can I copy 20 generated names at once into a spreadsheet?',
        answer:
          'Yes. Choose your batch size and click Copy All to paste a clean newline-separated list directly into Google Sheets, Excel, or Figma.',
      },
      {
        question: 'Are generated brand names checked for trademark registration?',
        answer:
          'No. Brand and project name ideas are purely creative brainstorming prompts—always run official trademark and domain availability searches before launching a business.',
      },
      {
        question: 'Can I click individual names to save or copy just my favorites?',
        answer:
          'Yes. Copy individual picks directly or regenerate fresh batches instantaneously.',
      },
    ],
  },

  'typing-speed-test': {
    seoTitle: 'Typing Speed Test — Live WPM & Accuracy % | Toolixoo',
    seoDescription:
      'Measure your real typing speed in Words Per Minute (WPM), keystroke accuracy %, and error count across 30s, 60s, or 120s timed passages locally.',
    whatIs:
      'Typing Speed Test measures your real-time typing velocity in net Words Per Minute (WPM), raw keystrokes, and character accuracy percentage across selectable 30-second, 60-second, and 120-second passages with instant color-coded character feedback.',
    whyUse:
      'Students preparing for clerical exams, office professionals practicing touch typing, and engineers testing new mechanical keyboards get clean, distraction-free WPM benchmarks without intrusive popups or sign-ups.',
    faqs: [
      {
        question: 'How is standard Words Per Minute (WPM) calculated?',
        answer:
          'Following standard typing-test methodology, every 5 correctly typed characters (including spaces) counts as 1 standardized word, divided by elapsed minutes so long and short words score fairly.',
      },
      {
        question: 'What is considered an average vs. fast office typing speed?',
        answer:
          'Average office typing speed sits around 40–50 WPM. Reaching 65–80+ WPM with 96%+ accuracy is considered fast and efficient for daily writing and coding.',
      },
      {
        question: 'Does the countdown timer start immediately when the page opens?',
        answer:
          'No. The timer waits calmly until you type your very first character into the passage, so you can read the opening line first.',
      },
      {
        question: 'Can I restart with a fresh passage anytime?',
        answer:
          'Yes. Click New Passage / Reset or switch between 30s, 60s, and 120s durations to run back-to-back practice rounds.',
      },
    ],
  },

  'stopwatch': {
    seoTitle: 'Online Stopwatch — Centiseconds & Lap Splits | Toolixoo',
    seoDescription:
      'High-precision online stopwatch with tabular centisecond display, unlimited lap split tracking, fastest/slowest lap highlights, and one-click CSV export.',
    whatIs:
      'Stopwatch is a drift-free browser timer powered by high-resolution timestamps (`performance.now()`), featuring crisp tabular centisecond numerals, unlimited lap split recording, fastest/slowest lap tracking, and one-click lap export.',
    whyUse:
      'Timing presentation rehearsals, sprint drills, cooking steps, or workflow benchmarks requires accurate split times that never drift even if your browser briefly throttles background frames.',
    faqs: [
      {
        question: 'Why does the stopwatch stay accurate even if I switch browser tabs?',
        answer:
          'Instead of counting ticks with `setInterval` (which drifts in background tabs), it calculates elapsed time directly from monotonic system timestamps so elapsed duration stays exact.',
      },
      {
        question: 'Can I record multiple lap splits and export them?',
        answer:
          'Yes. Press Lap at each checkpoint to log both split duration and cumulative elapsed time, then copy or export your lap table in one click.',
      },
      {
        question: 'Why do the timer digits use tabular numerals?',
        answer:
          'Tabular (`tabular-nums`) monospace numerals keep every digit the exact same horizontal width so the clock never jitters sideways while counting centiseconds.',
      },
      {
        question: 'Can I pause and resume without losing recorded laps?',
        answer:
          'Yes. Pause freezes elapsed time cleanly and Resume continues from the exact millisecond; laps clear only when you explicitly click Reset.',
      },
    ],
  },

  'countdown-timer': {
    seoTitle: 'Online Countdown Timer — Custom & Pomodoro | Toolixoo',
    seoDescription:
      'Set a custom hours, minutes, and seconds countdown or launch 1-click Pomodoro focus presets with live progress bar and a gentle browser chime.',
    whatIs:
      'Countdown Timer tracks custom hours, minutes, and seconds—or quick 5m, 15m, 25m Pomodoro, and 45m focus presets—with a clean live progress indicator and a gentle Web Audio chime when time reaches zero.',
    whyUse:
      'Deep-work sprints, timed quizzes, team standups, and break reminders stay focused when the timer sits cleanly in a pinned browser tab without noisy ads or account prompts.',
    faqs: [
      {
        question: 'Does the completion chime work without downloading audio files?',
        answer:
          'Yes. When the countdown reaches zero, a soft synthesized tone plays using the browser Web Audio API (with a mute toggle if you prefer silent visual completion).',
      },
      {
        question: 'Can I launch a 25-minute Pomodoro session in one click?',
        answer:
          'Yes. Click the built-in 25 min Pomodoro preset (or 5 min short break) to load and start immediately.',
      },
      {
        question: 'Will the timer still finish accurately if I work in another tab?',
        answer:
          'Yes. Remaining time is calculated from an exact target end timestamp rather than rough frame counting.',
      },
      {
        question: 'Can I pause or reset a running countdown?',
        answer:
          'Yes. Pause freezes the remaining seconds cleanly, Resume picks right back up, and Reset returns to your configured starting time.',
      },
    ],
  },

  'world-clock': {
    seoTitle: 'World Clock — Live International Time Zones | Toolixoo',
    seoDescription:
      'Check live local time across major global business cities with UTC offsets, 12-hour/24-hour toggle, and customizable city pinning in your browser.',
    whatIs:
      'World Clock displays synchronized live clocks across major international business hubs—including New York, London, Tokyo, Sydney, Dubai, Singapore, and New Delhi—using your browser’s built-in IANA time-zone database with automatic Daylight Saving Time handling.',
    whyUse:
      'Remote teams scheduling cross-border client calls, global freelancers hitting international deadlines, and travelers tracking arrival times avoid costly DST and offset errors.',
    faqs: [
      {
        question: 'Does World Clock automatically adjust for Daylight Saving Time (DST)?',
        answer:
          'Yes. Formatting relies on the browser’s `Intl.DateTimeFormat` IANA time-zone rules, so spring-forward and fall-back transitions update automatically for every city.',
      },
      {
        question: 'Can I switch between 12-hour (AM/PM) and 24-hour military time?',
        answer:
          'Yes. Toggle the 12h / 24h switch at the top of the workspace to update all displayed clocks simultaneously.',
      },
      {
        question: 'Can I add or remove cities to match my own remote team?',
        answer:
          'Yes. Add additional global time zones from the city selector or remove cities you do not need to keep your dashboard focused.',
      },
      {
        question: 'Does it clearly show when a city is on tomorrow’s or yesterday’s date?',
        answer:
          'Yes. Each city card displays both the live local time and its exact weekday/date so international date-line differences are unmistakable.',
      },
    ],
  },

  'binary-converter': {
    seoTitle: 'Binary Converter — Text, Hex, Octal & Decimal | Toolixoo',
    seoDescription:
      'Convert UTF-8 text to binary and back, or translate integers simultaneously across Binary (Base 2), Octal (Base 8), Decimal (Base 10), and Hex (Base 16).',
    whatIs:
      'Binary Converter operates in two clean modes: translating UTF-8 text into 8-bit space-separated binary bytes (and decoding binary back into text), and converting integers live across Binary, Octal, Decimal, and Hexadecimal number bases.',
    whyUse:
      'Computer science students studying numeral systems, embedded engineers reading register bitmasks, and developers inspecting byte encodings get instant multi-base verification in one screen.',
    faqs: [
      {
        question: 'How does Text-to-Binary represent accented letters or emojis?',
        answer:
          'Text is encoded via UTF-8 `TextEncoder`, producing exact 8-bit binary bytes for both standard ASCII letters (1 byte each) and multi-byte UTF-8 characters.',
      },
      {
        question: 'Can I paste binary strings with or without spaces between bytes?',
        answer:
          'Yes. Both space-separated 8-bit groups (`01001000 01101001`) and continuous bit streams cleanly decode when byte length is valid.',
      },
      {
        question: 'Why are Hexadecimal and Binary often used together in programming?',
        answer:
          'Each single Hex digit (0–F) maps cleanly to exactly 4 binary bits (a nibble), making hex a compact human-readable shorthand for raw binary data.',
      },
      {
        question: 'What happens if I type an invalid digit like "2" in Binary mode?',
        answer:
          'Input validation immediately warns you which digits are legal for the selected base (0–1 for binary, 0–7 for octal, 0–9 and A–F for hex).',
      },
    ],
  },

  'roman-numeral-converter': {
    seoTitle: 'Roman Numeral Converter — Numbers 1 to 3999 | Toolixoo',
    seoDescription:
      'Convert standard integers (1–3999) into canonical Roman numerals or decode and validate Roman numerals like MCMXCIX live with rule explanations.',
    whatIs:
      'Roman Numeral Converter translates standard Arabic integers between 1 and 3999 into canonical Roman numerals (e.g., `2026` → `MMXXVI`), and strictly validates and decodes Roman strings back into numbers while explaining subtractive notation.',
    whyUse:
      'Checking copyright years on websites, formatting book chapters, reading historical dates on monuments, or verifying outlines takes one second without tripping over subtractive rules like `XL` or `CM`.',
    faqs: [
      {
        question: 'Why does standard Roman numeral conversion range from 1 to 3999?',
        answer:
          'Classical additive/subtractive notation repeats `M` (1000) at most three times (`MMM` = 3000), capping standard ASCII Roman numerals at `MMMCMXCIX` (3999). Roman numerals also have no symbol for zero.',
      },
      {
        question: 'Does the decoder reject invalid strings like "IIII" or "IC"?',
        answer:
          'Yes. Strict canonical validation flags non-standard combinations and explains why canonical subtractive pairs only allow `IV`, `IX`, `XL`, `XC`, `CD`, and `CM`.',
      },
      {
        question: 'How do you write current years like 2025 or 2026 in Roman numerals?',
        answer:
          '2025 is `MMXXV` (2000 + 20 + 5) and 2026 is `MMXXVI` (2000 + 20 + 6). Type any year to verify instantly.',
      },
      {
        question: 'Is lowercase Roman input like "xiv" accepted?',
        answer:
          'Yes. Lowercase numerals normalize automatically to uppercase and convert seamlessly.',
      },
    ],
  },
};

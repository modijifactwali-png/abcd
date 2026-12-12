import type { ToolSeoProfile } from './types';

export type DeveloperToolSlug =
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
  | 'html-preview-editor';

export const DEVELOPER_SEO: Record<DeveloperToolSlug, ToolSeoProfile> = {
  'json-formatter': {
    seoTitle: 'Format JSON Online — Beautify, Minify & Check | Toolixoo',
    seoDescription:
      'Format JSON online with 2- or 4-space indentation, minify compact payloads, and spot syntax errors with exact line and column diagnostics locally.',
    whatIs:
      'JSON Formatter beautifies minified API responses and config files into readable indented JSON, compresses payloads into single-line JSON, and reports exact line and column diagnostics whenever malformed quotes, trailing commas, or missing braces break parsing.',
    whyUse:
      'Debugging production webhooks, REST responses, or cloud configuration files often involves sensitive API payloads containing internal IDs or customer records. Formatting locally inside your browser guarantees those payloads never touch external logging servers.',
    faqs: [
      {
        question: 'Can I choose between 2-space and 4-space JSON indentation?',
        answer:
          'Yes. Switch indentation width between 2 spaces, 4 spaces, or minified single-line output to match your team’s coding style before copying or downloading.',
      },
      {
        question: 'How does the formatter locate syntax errors in large JSON files?',
        answer:
          'When JSON.parse fails, the workspace extracts the exact error position and computes the human-readable line and column number so you can fix trailing commas or missing quotes immediately.',
      },
      {
        question: 'Does formatting JSON alter key order or numeric precision?',
        answer:
          'Standard keys and nested structures stay intact, though extremely large 64-bit integers beyond JavaScript’s Number.MAX_SAFE_INTEGER should be kept as quoted strings in JSON APIs.',
      },
      {
        question: 'Why does valid JavaScript object syntax sometimes fail JSON validation?',
        answer:
          'RFC 8259 JSON strictly requires double quotes around property names and strings and forbids trailing commas or inline comments, unlike looser JavaScript object literals.',
      },
    ],
  },

  'base64-encoder-decoder': {
    seoTitle: 'Base64 Encoder & Decoder Online Free — UTF-8 | Toolixoo',
    seoDescription:
      'Convert Base64 to text or encode UTF-8 strings to Base64 locally in your browser. Supports Unicode emojis, URL-safe Base64, and instant error checks.',
    whatIs:
      'Base64 Encoder / Decoder translates plain UTF-8 text (including international scripts and emojis) into standard or URL-safe Base64 strings, and decodes Base64 tokens cleanly back into readable text with strict validation.',
    whyUse:
      'Developers inspect HTTP Basic Auth headers, Kubernetes secrets, webhook payloads, and embedded SVG/data URIs daily. Running Base64 conversion locally prevents accidentally pasting private credentials or config secrets onto remote servers.',
    faqs: [
      {
        question: 'What is the difference between standard Base64 and URL-safe Base64?',
        answer:
          'URL-safe Base64 replaces `+` with `-` and `/` with `_` (and often omits trailing `=` padding) so encoded strings can sit safely inside URLs, query parameters, and JWT segments without percent-encoding.',
      },
      {
        question: 'Why do native browser atob/btoa functions break on emojis or non-English text?',
        answer:
          'Raw atob/btoa operate only on 8-bit Latin-1 strings. Toolixoo uses TextEncoder and TextDecoder over UTF-8 byte arrays so Hindi, Arabic, Chinese, accented characters, and emojis encode and decode cleanly.',
      },
      {
        question: 'Is Base64 encoding a form of encryption?',
        answer:
          'No. Base64 is a reversible text-encoding scheme meant for safe transport across text protocols—anyone can decode it instantly. Never rely on Base64 alone to hide confidential secrets.',
      },
      {
        question: 'What causes a "Malformed Base64" validation error?',
        answer:
          'Missing characters, unexpected symbols outside the Base64 alphabet, or truncated copy-paste strings trigger a clear inline error so you know the input is incomplete.',
      },
    ],
  },

  'json-validator': {
    seoTitle: 'JSON Validator Online — RFC 8259 Syntax Check | Toolixoo',
    seoDescription:
      'Validate JSON payloads strictly against RFC 8259 inside your browser. Pinpoint exact error line and column numbers plus key, depth, and byte stats.',
    whatIs:
      'JSON Validator checks any JSON document against RFC 8259 grammar rules, highlighting exact line and column syntax failures and summarizing valid payload metrics including root type, total keys, nesting depth, and byte weight.',
    whyUse:
      'A single stray comma inside `package.json`, an IAM policy, or an API fixture can halt deployments. Validating locally catches subtle syntax bugs before you commit code or push production config updates.',
    faqs: [
      {
        question: 'What structural stats does JSON Validator report on valid payloads?',
        answer:
          'Once a payload passes RFC 8259 validation, the panel displays root type (Object or Array), total key count, maximum nesting depth, and UTF-8 byte size.',
      },
      {
        question: 'What are the most common reasons a JSON payload fails validation?',
        answer:
          'Typical mistakes include single-quoted strings instead of double quotes, trailing commas after the last property, unescaped line breaks inside strings, and JavaScript `//` comments.',
      },
      {
        question: 'Can I validate sensitive webhook or Kubernetes JSON configs privately?',
        answer:
          'Yes. Validation executes 100% locally in your browser without transmitting or logging any pasted content.',
      },
      {
        question: 'Does the validator automatically format valid JSON too?',
        answer:
          'Yes. After confirming validity, you can inspect or copy clean formatted output directly from the workspace.',
      },
    ],
  },

  'json-minifier': {
    seoTitle: 'JSON Minifier Online — Compress JSON & Save | Toolixoo',
    seoDescription:
      'Minify formatted JSON into compact single-line output locally. View exact byte savings, validate syntax automatically, and download a clean .json file.',
    whatIs:
      'JSON Minifier strips all unnecessary indentation, spaces, and line breaks from valid JSON documents to produce the smallest legal single-line payload, displaying exact before-and-after byte savings with one-click copy or `.json` download.',
    whyUse:
      'Removing redundant whitespace cuts API response payloads, shrinks environment variable JSON strings, and speeds up static config delivery without altering a single data value.',
    faqs: [
      {
        question: 'Will minifying JSON remove spaces inside my quoted string values?',
        answer:
          'Never. Only structural whitespace outside quotes is stripped; spaces, punctuation, and escape sequences inside string values stay 100% identical.',
      },
      {
        question: 'How much smaller does JSON become after minification?',
        answer:
          'Heavily indented 4-space JSON files typically shrink by 15% to 40% in raw byte size before transport gzip/Brotli compression.',
      },
      {
        question: 'What happens if I try to minify broken JSON?',
        answer:
          'The tool validates syntax first and alerts you to the exact error rather than outputting a corrupted string.',
      },
      {
        question: 'Can I download the minified output directly as a .json file?',
        answer:
          'Yes. Click Download .JSON to save the compact single-line file straight to your machine.',
      },
    ],
  },

  'html-formatter': {
    seoTitle: 'HTML Formatter & Minifier Online Free — Clean | Toolixoo',
    seoDescription:
      'Beautify messy HTML with neat 2- or 4-space indentation or minify markup into compact output right in your browser. Ideal for emails and templates.',
    whatIs:
      'HTML Formatter restructures tangled or minified HTML templates into cleanly nested, consistently indented markup (2-space or 4-space), and also offers a minify mode to strip redundant whitespace for compact production snippets.',
    whyUse:
      'Inspecting email newsletter templates, copied CMS embeds, or compressed page source becomes effortless when tags align neatly by nesting depth.',
    faqs: [
      {
        question: 'Does the HTML Formatter handle void elements like <img>, <br>, and <input>?',
        answer:
          'Yes. Self-closing and HTML5 void tags are recognized properly so they do not throw off indentation levels for subsequent elements.',
      },
      {
        question: 'When should I minify HTML instead of beautifying it?',
        answer:
          'Use beautify mode while editing, auditing accessibility, or reviewing code; switch to minify mode when embedding compact HTML snippets inside JSON strings, CMS widgets, or email builders.',
      },
      {
        question: 'Will formatting execute any <script> tags inside my pasted HTML?',
        answer:
          'No. The formatter treats your HTML strictly as plain source text and never executes scripts inside the formatting pane.',
      },
      {
        question: 'Can I choose between 2-space and 4-space indentation?',
        answer:
          'Yes. Toggle indentation size to match your repository’s Prettier or editor formatting convention.',
      },
    ],
  },

  'css-formatter': {
    seoTitle: 'CSS Formatter & Minifier Online Free — Fast | Toolixoo',
    seoDescription:
      'Format compressed CSS stylesheets with clean indentation or minify CSS online free to reduce file size. Runs fast in your browser with no signup.',
    whatIs:
      'CSS Formatter transforms single-line minified stylesheets into readable, properly indented selector blocks—or reverses the process by stripping comments and unnecessary whitespace to produce compact minified CSS.',
    whyUse:
      'Auditing third-party theme overrides, debugging email styles, or shrinking quick custom CSS blocks for CMS injection takes one click without configuring local build pipelines.',
    faqs: [
      {
        question: 'Does CSS Minify remove CSS comments too?',
        answer:
          'Yes. Standard `/* ... */` comments and redundant spaces around braces, colons, and semicolons are stripped cleanly to minimize byte size.',
      },
      {
        question: 'Will formatting work with nested @media queries and @keyframes?',
        answer:
          'Yes. Brace nesting levels track media queries and animation blocks cleanly so inner rules indent logically.',
      },
      {
        question: 'Does minifying CSS change how selectors render in browsers?',
        answer:
          'No. Spaces required inside compound selectors and property values (such as `1px solid #e2e8f0`) are preserved while unnecessary structural whitespace is removed.',
      },
      {
        question: 'Can I inspect byte savings after minifying a stylesheet?',
        answer:
          'Yes. Copy or review the compact output immediately to see how much lighter your custom stylesheet becomes.',
      },
    ],
  },

  'javascript-minifier': {
    seoTitle: 'JavaScript Minifier Online — Strip Comments | Toolixoo',
    seoDescription:
      'Minify JavaScript snippets safely in your browser by stripping comments and redundant whitespace while preserving strings, regexes, and template literals.',
    whatIs:
      'JavaScript Minifier compacts JS scripts locally by removing single-line and multi-line comments plus redundant whitespace while carefully preserving quoted strings, template literals, and regular expression literals.',
    whyUse:
      'Bookmarklets, lightweight embeddable widgets, tag-manager snippets, and quick prototype scripts benefit from clean whitespace compression without spinning up a full Webpack or Vite bundler.',
    faqs: [
      {
        question: 'Will the minifier accidentally strip URLs like "https://..." inside strings?',
        answer:
          'No. The tokenizer distinguishes quoted strings and template literals from `//` comments, keeping URLs and string contents untouched.',
      },
      {
        question: 'Does it rename variable names or mangle exports?',
        answer:
          'No. It performs safe whitespace and comment stripping without renaming identifiers, so global hooks, inline event handlers, and exported function names remain intact.',
      },
      {
        question: 'Should I keep semicolons in my JavaScript before minifying?',
        answer:
          'Yes. Ending statements with explicit semicolons ensures collapsing line breaks never merges two adjacent statements unintentionally.',
      },
      {
        question: 'Is my proprietary JavaScript source sent to an external server?',
        answer:
          'Never. Tokenization and compression execute purely inside your local browser session.',
      },
    ],
  },

  'html-entity-encoder': {
    seoTitle: 'HTML Entity Encoder & Decoder Online Free | Toolixoo',
    seoDescription:
      'Encode special characters (<, >, &, quotes) into safe HTML entities or decode named and numeric entities back to plain text locally in your browser.',
    whatIs:
      'HTML Entity Encoder converts reserved HTML characters (`<`, `>`, `&`, `"`, `\'`) and special symbols into safe HTML entities so code displays literally inside web pages—and decodes named (`&amp;`, `&copy;`) or numeric (`&#8212;`) entities back to clean readable text.',
    whyUse:
      'Displaying code examples inside blog posts, cleaning scraped CMS titles filled with `&nbsp;` or `&#39;`, and preventing broken HTML attributes requires accurate entity encoding and decoding.',
    faqs: [
      {
        question: 'Which five characters should always be escaped in HTML text?',
        answer:
          'The five core reserved characters are `&` (`&amp;`), `<` (`&lt;`), `>` (`&gt;`), `"` (`&quot;`), and `\'` (`&#39;`). Escaping them prevents browsers from misinterpreting text as live markup.',
      },
      {
        question: 'Can the decoder handle both named entities and numeric codes?',
        answer:
          'Yes. It decodes named entities (like `&mdash;`, `&copy;`, `&nbsp;`), decimal entities (`&#8364;`), and hexadecimal entities (`&#x20AC;`) back into readable characters.',
      },
      {
        question: 'How does HTML entity encoding help prevent XSS issues?',
        answer:
          'Encoding untrusted angle brackets and quotes ensures user text displays safely as literal characters rather than executing as injected HTML tags.',
      },
      {
        question: 'Can I switch instantly between Encode and Decode modes?',
        answer:
          'Yes. Toggle Encode or Decode above the input box to convert text in either direction immediately.',
      },
    ],
  },

  'uuid-generator': {
    seoTitle: 'UUID v4 Generator Online Free — Bulk RFC 4122 | Toolixoo',
    seoDescription:
      'Generate cryptographically random RFC 4122 UUID v4 identifiers individually or in bulk (up to 100) using Web Crypto. Toggle uppercase and hyphens.',
    whatIs:
      'UUID Generator produces standard RFC 4122 Version 4 Universally Unique Identifiers directly inside your browser using the Web Crypto API (`crypto.randomUUID` / `crypto.getRandomValues`), individually or in bulk batches up to 100 with optional uppercase or hyphen-free formatting.',
    whyUse:
      'Database migrations, test fixtures, API idempotency keys, and distributed microservices require collision-resistant unique identifiers that cannot be guessed sequentially.',
    faqs: [
      {
        question: 'Are UUIDs generated here cryptographically random?',
        answer:
          'Yes. Generation relies on your browser’s operating-system-backed Web Crypto API (`crypto.randomUUID()`), never weak `Math.random()`.',
      },
      {
        question: 'How can I recognize a valid Version 4 UUID?',
        answer:
          'In the canonical 8-4-4-4-12 format, the first character of the third group is always `4` (version 4) and the first character of the fourth group is `8`, `9`, `a`, or `b` (RFC 4122 variant).',
      },
      {
        question: 'Can I generate 50 or 100 UUIDs at once for seed scripts?',
        answer:
          'Yes. Set the quantity up to 100 to generate a clean newline-separated batch ready to paste into SQL, JSON, or CSV fixtures.',
      },
      {
        question: 'What is the chance of two generated UUID v4 values colliding?',
        answer:
          'UUID v4 contains 122 random bits (over 5.3 × 10³⁶ combinations), making accidental collisions astronomically negligible in practical applications.',
      },
    ],
  },

  'hash-generator': {
    seoTitle: 'Hash Generator Online Free — MD5, SHA-256 & 512 | Toolixoo',
    seoDescription:
      'Compute MD5, SHA-1, SHA-256, SHA-384, and SHA-512 cryptographic digests for text or local files right inside your browser using Web Crypto SubtleCrypto.',
    whatIs:
      'Hash Generator computes cryptographic checksums—MD5, SHA-1, SHA-256, SHA-384, and SHA-512—for both pasted text strings and local files directly inside your browser via Web Crypto SubtleCrypto, with uppercase/lowercase toggling and hash comparison.',
    whyUse:
      'Verifying downloaded software installers against publisher SHA-256 checksums, checking webhook signature inputs, or fingerprinting local files takes seconds here without uploading large binaries or private text to remote servers.',
    faqs: [
      {
        question: 'Which hash algorithm should I use for file integrity and modern security?',
        answer:
          'Use SHA-256 or SHA-512 for verifying file integrity, API signatures, and checksums. MD5 and SHA-1 are included strictly for legacy compatibility and checksum verification—never for password storage.',
      },
      {
        question: 'Can I verify a downloaded installer file without uploading it?',
        answer:
          'Yes. Drop any local file into the file-hash tab to compute its SHA-256 or MD5 digest strictly inside browser memory and compare it against the vendor’s published hash.',
      },
      {
        question: 'Can a SHA-256 or MD5 hash be reversed back into the original text?',
        answer:
          'No. Cryptographic hash functions are deterministic one-way digests: identical input always yields the exact same hash, but you cannot mathematically invert a hash back into the original message.',
      },
      {
        question: 'Why does changing a single space completely alter the hash?',
        answer:
          'Cryptographic hashes exhibit the avalanche effect—even a 1-bit change (such as a trailing newline or capital letter) flips roughly half of the output bits.',
      },
    ],
  },

  'unix-timestamp-converter': {
    seoTitle: 'Unix Timestamp Converter Free — Epoch to Date | Toolixoo',
    seoDescription:
      'Convert Unix epoch timestamps (seconds or milliseconds) to UTC, ISO 8601, and local date/time—or convert human dates back to epoch with a live clock.',
    whatIs:
      'Unix Timestamp Converter translates numeric Unix epoch values (auto-detecting 10-digit seconds vs. 13-digit milliseconds) into human-readable UTC, ISO 8601, and local browser time zones—and converts calendar dates back into exact Unix timestamps alongside a live running epoch clock.',
    whyUse:
      'Inspecting JWT `exp` claims, database `created_at` columns, analytics logs, and cron schedules constantly requires jumping between numeric epochs and readable local/UTC dates without mental timezone math.',
    faqs: [
      {
        question: 'How do I tell whether a Unix timestamp is in seconds or milliseconds?',
        answer:
          'Modern timestamps in seconds are 10 digits long (e.g., `1765000000`), while JavaScript millisecond timestamps are 13 digits long (e.g., `1765000000000`). The converter detects both automatically.',
      },
      {
        question: 'What time zone is Unix epoch time based on?',
        answer:
          'Unix time is always measured in UTC (Coordinated Universal Time) starting from January 1, 1970 at 00:00:00 UTC, independent of daylight saving time or regional offsets.',
      },
      {
        question: 'Does the tool show both UTC and my local system time zone?',
        answer:
          'Yes. Every conversion displays UTC, ISO 8601, your browser’s local time zone, and relative elapsed time side by side.',
      },
      {
        question: 'Can I convert dates prior to 1970 using negative timestamps?',
        answer:
          'Yes. Negative Unix timestamps represent seconds before January 1, 1970 UTC and decode cleanly.',
      },
    ],
  },

  'regex-tester': {
    seoTitle: 'Online Regex Tester — Live Matches & Groups | Toolixoo',
    seoDescription:
      'Test JavaScript regular expressions live in your browser with g, i, m, s, and u flags, inline match highlighting, capture groups, and syntax error alerts.',
    whatIs:
      'Regex Tester lets developers build and debug JavaScript regular expressions interactively against sample text—toggling flags (`g`, `i`, `m`, `s`, `u`), highlighting every match inline, and inspecting captured group values and match indices.',
    whyUse:
      'Writing validation patterns for emails, log lines, SKUs, or markdown parsers by trial-and-error in code wastes compile cycles. Testing live in your browser confirms edge cases and capture groups before deploying.',
    faqs: [
      {
        question: 'What do the g, i, m, s, and u regex flags control?',
        answer:
          '`g` finds all matches instead of stopping at the first, `i` ignores letter case, `m` makes `^` and `$` match each line, `s` lets `.` match newlines, and `u` enables full Unicode mode.',
      },
      {
        question: 'Can I inspect numbered capture groups like ($1, $2)?',
        answer:
          'Yes. Every parenthesized group inside your pattern is listed cleanly alongside each match’s exact character index.',
      },
      {
        question: 'Which regex engine syntax does Regex Tester follow?',
        answer:
          'It runs directly on your browser’s native ECMAScript (JavaScript) RegExp engine, making results 100% faithful to frontend JS and Node.js runtimes.',
      },
      {
        question: 'What happens if I type an unclosed bracket or invalid escape?',
        answer:
          'An inline diagnostic banner immediately explains the exact RegExp syntax error without crashing the test workspace.',
      },
    ],
  },

  'jwt-decoder': {
    seoTitle: 'JWT Decoder Online — Inspect Header & Claims | Toolixoo',
    seoDescription:
      'Decode JSON Web Token (JWT) headers and payload claims locally in your browser. Inspect iat/exp timestamps and expiration status with zero server uploads.',
    whatIs:
      'JWT Decoder parses three-part JSON Web Tokens (`header.payload.signature`) strictly inside your local browser, displaying formatted JSON for the JOSE header and payload claims while translating numeric `iat`, `nbf`, and `exp` timestamps into readable dates and active/expired status.',
    whyUse:
      'Debugging OAuth logins, API bearer tokens, and role-based permissions often requires checking claims inside real authentication tokens. Decoding locally guarantees live tokens are never leaked to third-party web tools.',
    faqs: [
      {
        question: 'Does JWT Decoder verify the cryptographic signature?',
        answer:
          'No—it decodes and inspects the Base64URL header and payload structure locally without requiring your private signing secret or public JWKS key. Signature verification must always happen on your trusted backend.',
      },
      {
        question: 'Is it safe to paste a real access token into this tool?',
        answer:
          'Decoding happens 100% locally inside your browser tab with zero network requests. Even so, best security practice is to test with short-lived or staging tokens whenever possible.',
      },
      {
        question: 'How does the tool determine whether a JWT is expired?',
        answer:
          'It compares the numeric Unix `exp` (Expiration Time) claim inside the payload against your browser’s current UTC clock and shows whether the token is currently valid or expired.',
      },
      {
        question: 'Why does a JWT always have three dot-separated segments?',
        answer:
          'Standard JWS tokens consist of Base64URL-encoded Header, Payload, and Signature separated by two dots (`.`). Tokens missing three segments display a clear validation warning.',
      },
    ],
  },

  'html-preview-editor': {
    seoTitle: 'Live HTML & CSS Preview Editor — Responsive | Toolixoo',
    seoDescription:
      'Write HTML and CSS with an instant sandboxed live preview and Desktop, Tablet, and Mobile viewport toggles. Download standalone HTML files locally.',
    whatIs:
      'HTML Preview Editor provides a split-pane browser playground where you write HTML and CSS on one side and see instant rendered output inside a sandboxed preview frame—complete with Desktop, Tablet, and Mobile viewport switchers and one-click `.html` export.',
    whyUse:
      'Testing email layouts, landing page sections, CSS grid experiments, or classroom web exercises locally is faster than setting up project folders and local servers for small standalone prototypes.',
    faqs: [
      {
        question: 'How is the live HTML preview isolated safely?',
        answer:
          'Your markup renders inside a sandboxed `<iframe>` using `srcDoc`, keeping prototype CSS and markup neatly separated from the surrounding Toolixoo workspace.',
      },
      {
        question: 'Can I check how my HTML snippet looks on mobile screens?',
        answer:
          'Yes. Switch between Desktop, Tablet, and Mobile viewport presets in the preview toolbar to verify responsive breakpoints immediately.',
      },
      {
        question: 'Can I export my work as a standalone HTML file?',
        answer:
          'Yes. Click Download HTML to save a self-contained `.html` file bundling your markup and `<style>` rules ready to open anywhere.',
      },
      {
        question: 'Does the preview update automatically as I type?',
        answer:
          'Yes. Edits reflect live inside the preview pane with zero manual page refreshes.',
      },
    ],
  },
};

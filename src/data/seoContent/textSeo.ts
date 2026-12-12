import type { ToolSeoProfile } from './types';

export type TextToolSlug =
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
  | 'reading-time-calculator';

export const TEXT_SEO: Record<TextToolSlug, ToolSeoProfile> = {
  'word-counter': {
    seoTitle: 'Online Word Counter — Words, Chars & Read Time | Toolixoo',
    seoDescription:
      'Count words, characters, sentences, paragraphs, reading time, and speaking duration live as you type or paste. Private browser writing counter.',
    whatIs:
      'Word Counter analyzes essays, articles, scripts, and business drafts in real time—tracking exact word count, characters with and without spaces, sentence and paragraph counts, estimated silent reading time, and speaking duration.',
    whyUse:
      'Academic papers, grant proposals, SEO blog briefs, and presentation scripts enforce strict length targets. Checking live metrics inside a distraction-free browser workspace keeps private drafts off third-party writing servers.',
    faqs: [
      {
        question: 'How are hyphenated words and numbers counted?',
        answer:
          'Words are tokenized on whitespace boundaries so standard hyphenated compounds (like "browser-local") count as one word, matching typical web publishing editors.',
      },
      {
        question: 'What reading and speaking speeds are used for time estimates?',
        answer:
          'Reading time uses an average adult silent reading pace of roughly 200–225 words per minute, while speaking time estimates standard presentation delivery around 130–150 words per minute.',
      },
      {
        question: 'Can I paste long 10,000-word manuscripts without lag?',
        answer:
          'Yes. Counting runs locally in browser memory and updates smoothly even on multi-chapter reports or white papers.',
      },
      {
        question: 'Does the Word Counter save my pasted draft to a database?',
        answer:
          'Never. Your text stays strictly inside the current browser tab and clears completely when you click Clear or close the page.',
      },
    ],
  },

  'case-converter': {
    seoTitle: 'Case Converter Online Free — UPPER & Title Case | Toolixoo',
    seoDescription:
      'Convert text instantly between UPPERCASE, lowercase, Title Case, Sentence case, and Capitalized Case. Fix Caps Lock mistakes and format headings fast.',
    whatIs:
      'Case Converter transforms pasted paragraphs, headlines, or spreadsheet lists between UPPERCASE, lowercase, Sentence case, Title Case, and Capitalized Case in a single click without manual retyping.',
    whyUse:
      'Accidentally typing an email with Caps Lock on, cleaning ALL-CAPS database exports, or standardizing blog headlines for editorial style guides takes seconds here instead of tedious manual editing.',
    faqs: [
      {
        question: 'What is the difference between Title Case and Capitalized Case?',
        answer:
          'Capitalized Case capitalizes the first letter of every word, whereas Title Case follows headline conventions by capitalizing major words while keeping short connectors (like "and", "of", "the") lowercase unless at the start.',
      },
      {
        question: 'How does Sentence case handle multi-paragraph text?',
        answer:
          'Sentence case converts body text to lowercase and capitalizes the first letter after line breaks, periods, question marks, and exclamation marks.',
      },
      {
        question: 'Will converting case strip my line breaks or punctuation?',
        answer:
          'No. Paragraph spacing, bullet lines, numbers, and punctuation stay completely intact—only letter casing changes.',
      },
      {
        question: 'Can I copy the converted output back into Word or Google Docs?',
        answer:
          'Yes. Click Copy Result to place clean plain text on your clipboard ready to paste into documents, emails, or CMS fields.',
      },
    ],
  },

  'text-repeater': {
    seoTitle: 'Text Repeater Online — Custom Separators | Toolixoo',
    seoDescription:
      'Repeat any word, phrase, or test line up to safe browser limits with custom separators (new line, space, comma). Fast QA and formatting helper.',
    whatIs:
      'Text Repeater duplicates any word, sentence, or multi-line snippet a chosen number of times using your selected separator—new line, space, comma, or custom delimiter—with built-in safety caps so your browser tab stays responsive.',
    whyUse:
      'QA engineers generating stress-test strings, spreadsheet users building placeholder rows, and educators creating printable practice lines can generate cleanly separated repeated blocks instantaneously.',
    faqs: [
      {
        question: 'Which separators can I place between repeated items?',
        answer:
          'Choose New Line (ideal for spreadsheet lists), Single Space, Comma, or enter your own custom separator such as " | " or "; ".',
      },
      {
        question: 'Why does Text Repeater include a repetition safety limit?',
        answer:
          'Capping maximum generated output prevents accidental multi-hundred-megabyte strings from freezing browser memory or crashing your clipboard.',
      },
      {
        question: 'Can I add line numbering or prefix formatting?',
        answer:
          'You can combine Text Repeater with custom separators and paste the result directly into code editors, CSV files, or documents.',
      },
      {
        question: 'Is repeated output downloadable or copyable in one click?',
        answer:
          'Yes. Use Copy Output to transfer the entire generated block straight to your clipboard without manually highlighting thousands of lines.',
      },
    ],
  },

  'character-counter': {
    seoTitle: 'Character Counter Online — UTF-8 & Limit Checks | Toolixoo',
    seoDescription:
      'Count exact characters with and without spaces, letters, digits, punctuation, and UTF-8 bytes—with live SEO title, meta, and social limit indicators.',
    whatIs:
      'Character Counter measures exact character totals with and without spaces, breaks down letters, digits, and UTF-8 byte size, and checks your copy live against common SEO title (60 chars), meta description (160 chars), SMS, and social platform caps.',
    whyUse:
      'Truncated Google meta descriptions, split multi-part SMS alerts, and cut-off ad headlines reduce click-through rates. Checking exact character and byte lengths before publishing keeps copy tight and compliant.',
    faqs: [
      {
        question: 'Why is UTF-8 byte length sometimes larger than character count?',
        answer:
          'Standard ASCII letters take 1 byte each in UTF-8, while accented characters, non-Latin scripts, and emojis take 2 to 4 bytes—critical when checking database VARCHAR or API byte limits.',
      },
      {
        question: 'What are the recommended character limits for SEO titles and meta descriptions?',
        answer:
          'Aim for 50–60 characters for SEO page titles and 145–160 characters for meta descriptions so Google search snippets display cleanly without awkward ellipsis cutoffs.',
      },
      {
        question: 'Does the counter distinguish characters with spaces vs. without spaces?',
        answer:
          'Yes. Both metrics update side by side on every keystroke so you can match either editorial guideline.',
      },
      {
        question: 'How does it count emojis and line breaks?',
        answer:
          'Line breaks are counted inside total characters with spaces, and UTF-8 byte weight reflects multi-byte emoji sequences accurately.',
      },
    ],
  },

  'remove-duplicate-lines': {
    seoTitle: 'Remove Duplicate Lines Online Free — Clean Lists | Toolixoo',
    seoDescription:
      'Deduplicate lists of emails, keywords, URLs, or log entries locally. Toggle case sensitivity, trim extra whitespace, preserve order, or sort A–Z.',
    whatIs:
      'Remove Duplicate Lines cleans pasted text lists by stripping repeated rows while showing exact counts of original lines, unique lines kept, and duplicates removed—with options for case-sensitive matching, whitespace trimming, and optional A–Z sorting.',
    whyUse:
      'Marketing lists, SEO keyword exports, CRM contact sheets, and server logs routinely accumulate duplicates that skew reports or trigger duplicate emails. Cleaning lists locally keeps customer emails and internal logs completely private.',
    faqs: [
      {
        question: 'Does deduplicating keep my original line order?',
        answer:
          'Yes. By default the first occurrence of each unique line stays in its exact original position. Toggle optional A–Z sorting only when you want an alphabetized list.',
      },
      {
        question: 'What does Trim Whitespace before comparing do?',
        answer:
          'Enabling whitespace trimming treats "apple@example.com " (with a trailing space) as identical to "apple@example.com", catching subtle copy-paste duplicates.',
      },
      {
        question: 'Should I turn Case-Sensitive matching on or off for email lists?',
        answer:
          'Turn Case-Sensitive off for email lists and SEO keywords so "Team@Domain.com" and "team@domain.com" are recognized as duplicates.',
      },
      {
        question: 'Can I also remove empty blank lines at the same time?',
        answer:
          'Yes. Toggle Ignore Blank Lines to drop empty spacer rows while deduplicating your dataset.',
      },
    ],
  },

  'remove-extra-spaces': {
    seoTitle: 'Remove Extra Spaces Online — Clean Messy Text | Toolixoo',
    seoDescription:
      'Strip double spaces, leading/trailing whitespace, stray tabs, and redundant blank lines from text copied out of PDFs, emails, or spreadsheets.',
    whatIs:
      'Remove Extra Spaces normalizes messy whitespace in pasted text by collapsing multiple consecutive spaces into single spaces, trimming leading and trailing spaces on every line, converting stray tabs, and removing excessive blank lines.',
    whyUse:
      'Copying paragraphs from PDFs, scanned OCR output, or legacy emails almost always introduces broken indentation, double spaces, and jagged empty lines. One click restores clean, publish-ready formatting.',
    faqs: [
      {
        question: 'Will removing extra spaces merge all my paragraphs into one giant block?',
        answer:
          'No. You can collapse double spaces and trim trailing line spaces while keeping single paragraph breaks intact, or optionally flatten blank lines when needed.',
      },
      {
        question: 'Does it also clean tab characters copied from spreadsheets?',
        answer:
          'Yes. Stray horizontal tabs can be normalized into single spaces so pasted notes align neatly in documents and CMS editors.',
      },
      {
        question: 'Can I see how many extra characters were removed?',
        answer:
          'Yes. Before-and-after character counts show immediately how much redundant whitespace was stripped.',
      },
      {
        question: 'Is it safe to paste confidential memos or contract clauses here?',
        answer:
          'Yes. All text cleanup runs locally in JavaScript inside your browser tab with zero network transmission.',
      },
    ],
  },

  'text-sorter': {
    seoTitle: 'Online Text Sorter — A–Z, Numeric & Length | Toolixoo',
    seoDescription:
      'Sort lines alphabetically (A–Z, Z–A), numerically, by character length, reversed, or randomly shuffled. Fast browser list organizer for work and study.',
    whatIs:
      'Text Sorter orders multi-line lists using your choice of sorting rule: alphabetical A–Z or Z–A, natural numeric value, shortest-to-longest character length, reversed order, or cryptographically fair random shuffle.',
    whyUse:
      'Organizing bibliographies, inventory SKUs, attendee rosters, or CSS properties directly in the browser is far quicker than opening a spreadsheet app just to sort a text list.',
    faqs: [
      {
        question: 'Why does Numeric Sort differ from Alphabetical Sort?',
        answer:
          'Alphabetical sorting places "100" before "20" because "1" comes before "2". Numeric sorting parses actual numerical values so 2, 20, and 100 arrange in true ascending order.',
      },
      {
        question: 'Can I sort lines by character length to spot long headlines?',
        answer:
          'Yes. Select Length sort to order items from shortest to longest (or longest to shortest), making it easy to spot URLs or titles that exceed limits.',
      },
      {
        question: 'How does Random Shuffle order items?',
        answer:
          'Random Shuffle uses unbiased Fisher-Yates shuffling so you can randomize giveaway entries, quiz questions, or presentation order fairly.',
      },
      {
        question: 'Does sorting ignore uppercase vs. lowercase differences?',
        answer:
          'Case-insensitive alphabetical sorting groups "Apple" and "apricot" naturally together instead of pushing all lowercase words to the bottom.',
      },
    ],
  },

  'reverse-text-generator': {
    seoTitle: 'Reverse Text Generator Free — Flip Words Online | Toolixoo',
    seoDescription:
      'Reverse text by characters, flip word order, invert lines, or mirror words online free in your browser. Paste your text and copy cleanly—no signup.',
    whatIs:
      'Reverse Text Generator flips pasted text in four distinct modes: reversing the entire character sequence, reversing word order, reversing letters inside each individual word, or inverting multi-line order from bottom to top.',
    whyUse:
      'Developers testing string algorithms, editors flipping chronological log lines, and puzzle creators crafting palindromes or mirrored clues get instant results across all four reversal modes.',
    faqs: [
      {
        question: 'What is the difference between Reverse Word Order and Reverse Each Word?',
        answer:
          'Reverse Word Order turns "Hello World Today" into "Today World Hello", whereas Reverse Each Word turns it into "olleH dlroW yadoT".',
      },
      {
        question: 'How is Reverse Line Order useful for office or developer work?',
        answer:
          'Inverting line order flips newest-first activity logs or reverse-chronological notes into oldest-first reading order in one click.',
      },
      {
        question: 'Does character reversal handle emojis and Unicode cleanly?',
        answer:
          'Yes. Using Unicode-aware array splitting preserves accented characters and standard symbols accurately instead of scrambling surrogate pairs.',
      },
      {
        question: 'Can I copy the reversed output immediately?',
        answer:
          'Yes. Click Copy Output to transfer the reversed string straight to your clipboard.',
      },
    ],
  },

  'find-and-replace': {
    seoTitle: 'Online Find and Replace — Case & Regex Support | Toolixoo',
    seoDescription:
      'Search and replace text globally with live match counts, case-sensitivity toggle, and optional regular expression mode right inside your browser.',
    whatIs:
      'Find and Replace performs fast bulk search-and-replace across pasted text with instant match counting, optional case sensitivity, whole-text global replacement, and an optional Regular Expression (Regex) mode for pattern-based edits.',
    whyUse:
      'Updating product names across release notes, swapping placeholder variables in templates, or reformatting structured CSV snippets without installing a code editor saves repetitive manual work.',
    faqs: [
      {
        question: 'How do I replace text only when capitalization matches exactly?',
        answer:
          'Enable the Case-Sensitive toggle so searching for "US" matches uppercase country codes without accidentally replacing lowercase "us" inside sentences.',
      },
      {
        question: 'Can I use Regular Expressions like \\d+ or capture groups?',
        answer:
          'Yes. Enable Regex mode to match patterns and reference captured groups ($1, $2) inside your replacement string. Invalid regex syntax displays a clear inline error.',
      },
      {
        question: 'How do I delete every occurrence of a phrase or symbol?',
        answer:
          'Enter the phrase in the Find box, leave the Replace With box completely empty, and apply the replacement to strip every match cleanly.',
      },
      {
        question: 'Does it show how many matches were found before I copy?',
        answer:
          'Yes. Live match counts update as you type so you can verify the scope of your change immediately.',
      },
    ],
  },

  'text-to-slug-converter': {
    seoTitle: 'Text to Slug Converter Free — Clean SEO URLs | Toolixoo',
    seoDescription:
      'Convert titles and product names into clean, lowercase, ASCII-safe SEO URL slugs in single or batch mode. Free, fast, and runs locally—no sign-up.',
    whatIs:
      'Text to Slug Converter turns raw article titles, category names, or multi-line product lists into clean, search-engine-friendly URL slugs—lowercasing words, transliterating accented characters to ASCII, removing special punctuation, and joining terms with hyphens or underscores.',
    whyUse:
      'Clean, descriptive URL slugs improve search engine readability, prevent broken percent-encoded links, and keep CMS migrations consistent across hundreds of blog posts or e-commerce SKUs.',
    faqs: [
      {
        question: 'Should SEO URL slugs use hyphens (-) or underscores (_)?',
        answer:
          'Google recommends hyphens (-) as word separators in URLs (e.g., "monthly-loan-emi-calculator") because search crawlers treat hyphens as spaces between words.',
      },
      {
        question: 'How does the converter handle accented letters like é, ñ, or ü?',
        answer:
          'It normalizes Unicode diacritics automatically so "Café Résumé" converts cleanly into "cafe-resume" without garbled percent encoding.',
      },
      {
        question: 'Can I convert 50 blog titles into slugs all at once?',
        answer:
          'Yes. Paste one title per line to generate a matching line-by-line list of clean slugs ready for spreadsheet import.',
      },
      {
        question: 'Does it strip duplicate hyphens and trailing punctuation?',
        answer:
          'Yes. Consecutive spaces, symbols, and leading/trailing punctuation collapse neatly into single clean separators.',
      },
    ],
  },

  'lorem-ipsum-generator': {
    seoTitle: 'Lorem Ipsum Generator Free — Words & Paragraphs | Toolixoo',
    seoDescription:
      'Generate clean Lorem Ipsum placeholder text by exact paragraph count, sentence count, or word count. Ready for wireframes, slide decks, and UI mockups.',
    whatIs:
      'Lorem Ipsum Generator produces clean Latin placeholder copy tailored to your exact layout needs—whether you need 3 balanced paragraphs, 8 sentences, or an exact 120-word block for UI wireframes, print layouts, and theme previews.',
    whyUse:
      'Real draft English copy distracts stakeholders during early layout and typography reviews. Standardized placeholder text lets designers and developers test line lengths, truncation, and responsive wrapping objectively.',
    faqs: [
      {
        question: 'Can I generate an exact word count instead of full paragraphs?',
        answer:
          'Yes. Switch between Paragraphs, Sentences, and Words modes to generate the exact length required for card snippets, table cells, or hero subheadings.',
      },
      {
        question: 'Can I start the output with the classic "Lorem ipsum dolor sit amet..." opening?',
        answer:
          'Yes. Toggle the classic opening option on or off depending on whether you want recognizable traditional Latin or fresh varied sentences.',
      },
      {
        question: 'Why do designers still use Lorem Ipsum in mockups?',
        answer:
          'Its letter frequency and word-length distribution resemble natural English prose, revealing realistic visual balance without pulling reviewers into copyediting.',
      },
      {
        question: 'Does the output contain any hidden HTML formatting tags?',
        answer:
          'No. It outputs clean plain text separated by standard line breaks so it pastes neatly into Figma, Google Docs, HTML editors, and PowerPoint.',
      },
    ],
  },

  'random-text-generator': {
    seoTitle: 'Random Text Generator Free — Sample Sentences | Toolixoo',
    seoDescription:
      'Generate readable random English sentences, word lists, or 16-character alphanumeric test strings locally for QA testing, forms, and sample data.',
    whatIs:
      'Random Text Generator creates fresh readable English sample sentences, random vocabulary lists, or fixed-length alphanumeric test strings directly in browser memory for software QA, form validation, and database seeding.',
    whyUse:
      'Unlike repetitive Lorem Ipsum, varied English sentences and random alphanumeric codes help developers test search indexing, font wrapping, and unique-field validation without inventing sample entries manually.',
    faqs: [
      {
        question: 'When should I use Random Text Generator instead of Lorem Ipsum?',
        answer:
          'Use Random Text Generator when testing English spellcheckers, search filters, readable table rows, or unique alphanumeric reference codes rather than Latin typesetting blocks.',
      },
      {
        question: 'How are random strings generated inside the browser?',
        answer:
          'Selection runs locally in JavaScript inside your browser tab, generating new non-repeating outputs each time you click Generate.',
      },
      {
        question: 'Should I use alphanumeric test strings as real account passwords?',
        answer:
          'For real account credentials, use our dedicated Password Generator which uses cryptographically secure Web Crypto rejection sampling and customizable symbol sets.',
      },
      {
        question: 'Can I generate multiple lines of test strings in bulk?',
        answer:
          'Yes. Increase the item count to create bulk batches of sentences, words, or test IDs and copy them in one click.',
      },
    ],
  },

  'text-comparison-tool': {
    seoTitle: 'Online Text Diff & Comparison Tool — Line Diff | Toolixoo',
    seoDescription:
      'Compare two text blocks, contracts, or config files line-by-line with accurate LCS diff highlighting. Spot added, removed, and unchanged lines locally.',
    whatIs:
      'Text Comparison Tool runs a Longest Common Subsequence (LCS) diff algorithm locally in your browser to compare an Original text block against a Modified version—highlighting added lines, removed lines, and unchanged context clearly.',
    whyUse:
      'Reviewing revised contract paragraphs, comparing `.env` or JSON config snapshots, or verifying editorial changes by eye is notoriously error-prone. Running a local diff catches every single-line change without sending confidential documents to online diff servers.',
    faqs: [
      {
        question: 'What algorithm powers the line-by-line diff?',
        answer:
          'It computes an exact Longest Common Subsequence (LCS) alignment so inserted or deleted lines stay properly synchronized rather than flagging every subsequent line as changed.',
      },
      {
        question: 'Are added and removed lines indicated by more than just color?',
        answer:
          'Yes. Added rows display clear "+" prefixes and removed rows display "−" prefixes alongside visual highlights for accessibility and easy scanning.',
      },
      {
        question: 'Can I compare sensitive legal agreements or source code safely?',
        answer:
          'Yes. Both text panes stay 100% inside your local browser memory—nothing is transmitted over the network or logged.',
      },
      {
        question: 'Does it report summary counts of added, removed, and unchanged lines?',
        answer:
          'Yes. Top summary metrics immediately show how many lines were added, deleted, or kept identical between both drafts.',
      },
    ],
  },

  'line-counter': {
    seoTitle: 'Online Line Counter — Non-Empty & Length Stats | Toolixoo',
    seoDescription:
      'Count total lines, non-empty lines, blank lines, plus shortest, longest, and average line character length locally. Built for logs, CSVs, and code.',
    whatIs:
      'Line Counter inspects multi-line text, CSV exports, code files, or keyword lists to count total lines, populated non-empty lines, blank spacer lines, and shortest, longest, and average line lengths in real time.',
    whyUse:
      'Developers verifying line-width style guides, analysts checking CSV record counts before database import, and writers auditing verse or subtitle files get instant structural counts without launching terminal commands.',
    faqs: [
      {
        question: 'What is the difference between Total Lines and Non-Empty Lines?',
        answer:
          'Total Lines includes every line break in the text, whereas Non-Empty Lines excludes blank rows or lines containing only spaces and tabs—ideal for counting real data records.',
      },
      {
        question: 'Why are Longest and Average Line Length useful?',
        answer:
          'Knowing the longest line immediately flags records that exceed fixed-width import limits, code linters (like 80 or 100 columns), or subtitle display caps.',
      },
      {
        question: 'Does Line Counter handle Windows (CRLF) and Unix (LF) line endings?',
        answer:
          'Yes. Both `\\r\\n` and `\\n` line breaks are normalized accurately so pasted files from Windows, macOS, and Linux produce identical counts.',
      },
      {
        question: 'Can I paste thousands of CSV rows into the Line Counter?',
        answer:
          'Yes. Counting executes locally in milliseconds inside browser memory with no upload latency.',
      },
    ],
  },

  'reading-time-calculator': {
    seoTitle: 'Reading & Speaking Time Calculator Online Free | Toolixoo',
    seoDescription:
      'Estimate silent reading duration and presentation speaking time from any article or speech script with adjustable WPM speed sliders. Instant browser math.',
    whatIs:
      'Reading Time Calculator estimates how long an audience will take to read an article silently or deliver a script aloud, with customizable words-per-minute (WPM) sliders for slow, standard, and brisk pacing.',
    whyUse:
      'Blog editors publishing "5 min read" estimates, keynote speakers timing 10-minute slots, and video creators planning voiceover lengths avoid running over schedule by calibrating script length against real WPM speeds.',
    faqs: [
      {
        question: 'What is the average silent reading speed for web articles?',
        answer:
          'Most English web publications estimate between 200 and 250 words per minute (roughly 225 WPM), though dense technical or legal articles read closer to 160–180 WPM.',
      },
      {
        question: 'How fast should I pace a keynote speech or YouTube voiceover?',
        answer:
          'Clear conversational presentations and podcasts typically average 125 to 150 words per minute—slow enough for emphasis, pauses, and audience comprehension.',
      },
      {
        question: 'Can I customize the WPM slider to match my own speaking pace?',
        answer:
          'Yes. Drag the reading or speaking WPM slider to match technical documentation, children’s reading levels, or fast-paced explainer videos.',
      },
      {
        question: 'Does it also show exact word count alongside duration?',
        answer:
          'Yes. Live word and character totals appear beside the minutes-and-seconds readout so you know exactly how many words to trim or add.',
      },
    ],
  },
};

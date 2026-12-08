import type { ToolSeoProfile } from './types';

export type SocialToolSlug =
  | 'youtube-description-generator'
  | 'youtube-hashtag-generator'
  | 'youtube-thumbnail-downloader'
  | 'instagram-bio-generator'
  | 'instagram-caption-generator'
  | 'hashtag-generator'
  | 'social-media-character-counter'
  | 'youtube-rpm-calculator'
  | 'instagram-engagement-rate-calculator';

export const SOCIAL_SEO: Record<SocialToolSlug, ToolSeoProfile> = {
  'youtube-description-generator': {
    seoTitle: 'YouTube Description Generator — SEO & Chapters | Toolixoo',
    seoDescription:
      'Build structured YouTube video descriptions with opening search hooks, timestamp chapters, resource links, calls to action, and clean hashtags locally.',
    whatIs:
      'YouTube Description Generator organizes your video title, opening hook, timestamped chapters, links, and relevant hashtags into a clean, copy-ready YouTube description formatted for both viewer scannability and YouTube search indexing.',
    whyUse:
      'The first two lines above the "Show more" fold heavily influence click-through engagement, while properly formatted `00:00` chapter timestamps unlock Google video key moments. Using a structured builder keeps uploads consistent across every episode.',
    faqs: [
      {
        question: 'How must YouTube chapter timestamps be formatted to activate on videos?',
        answer:
          'Start your chapter list with `00:00` on its own line, include at least three timestamps in ascending order, and ensure each chapter spans at least 10 seconds.',
      },
      {
        question: 'What is the maximum character limit for a YouTube video description?',
        answer:
          'YouTube allows up to 5,000 characters per video description, though only the first ~150 characters appear above the fold before viewers click "More".',
      },
      {
        question: 'How many hashtags should I place at the end of a YouTube description?',
        answer:
          'Stick to 3 to 5 tightly relevant hashtags. YouTube displays up to 3 hashtags above the video title and ignores all hashtags if you exceed 60.',
      },
      {
        question: 'Does the generator work for YouTube Shorts descriptions too?',
        answer:
          'Yes. Omit long chapter lists and focus on a concise opening hook plus 3 focused hashtags for crisp Shorts descriptions.',
      },
    ],
  },

  'youtube-hashtag-generator': {
    seoTitle: 'YouTube Hashtag Generator — Focused Video Tags | Toolixoo',
    seoDescription:
      'Generate clean, topic-relevant YouTube hashtags from your video keyword and select the top 3 above-title tags following YouTube policy guidelines.',
    whatIs:
      'YouTube Hashtag Generator produces curated, clickable topic hashtags based on your video niche and keyword, letting you toggle individual tags on or off while keeping track of YouTube’s 3-above-title best practice.',
    whyUse:
      'Stuffing irrelevant trending tags violates YouTube’s spam metadata policies and confuses recommendation signals. Selecting 3 to 5 crisp, topic-matched hashtags helps viewers browsing topic feeds discover your video cleanly.',
    faqs: [
      {
        question: 'Why does YouTube only show three hashtags above my video title?',
        answer:
          'YouTube automatically surfaces the first 3 hashtags from your description above the title (unless you place hashtags directly inside the title itself). Putting your top 3 niche tags first ensures the best labels appear.',
      },
      {
        question: 'Are YouTube hashtags the same as YouTube Studio backend tags?',
        answer:
          'No. Hashtags (`#productivity`) are visible clickable links placed inside your description, whereas Studio tags are hidden comma-separated keywords mainly helpful for common misspellings.',
      },
      {
        question: 'Should I put spaces or special symbols inside YouTube hashtags?',
        answer:
          'No. Spaces break a hashtag immediately, and punctuation is stripped—keep tags single-word or clean CamelCase compounds like `#ExcelTips`.',
      },
      {
        question: 'Can I pick only the specific hashtags I want before copying?',
        answer:
          'Yes. Click tags to select or deselect them and copy your final chosen set in one click.',
      },
    ],
  },

  'youtube-thumbnail-downloader': {
    seoTitle: 'YouTube Thumbnail Downloader — HD 1280×720 | Toolixoo',
    seoDescription:
      'Preview and download public YouTube video thumbnails in MaxRes HD (1280×720), Standard (640×480), HQ, and MQ resolutions directly from any YouTube URL.',
    whatIs:
      'YouTube Thumbnail Downloader extracts the video ID from any standard YouTube watch link, `youtu.be` short link, or Shorts URL and previews every available thumbnail resolution—MaxRes HD (1280×720), SD (640×480), HQ (480×360), and MQ (320×180)—for quick reference or saving.',
    whyUse:
      'Creators archiving their own channel artwork, designers comparing thumbnail legibility at small mobile sizes, and bloggers embedding video previews can inspect and download clean thumbnails without taking blurry screenshots.',
    faqs: [
      {
        question: 'Why is MaxRes HD (1280×720) unavailable on some older videos?',
        answer:
          'YouTube only generates `maxresdefault.jpg` when the uploader uploaded a 720p/1080p HD video or custom HD thumbnail. Older or lower-resolution uploads fall back cleanly to SD (640×480) or HQ (480×360).',
      },
      {
        question: 'Which YouTube URL formats are supported?',
        answer:
          'Paste standard `youtube.com/watch?v=...` links, `youtu.be/...` short links, `youtube.com/shorts/...` URLs, or even a bare 11-character video ID.',
      },
      {
        question: 'Is it okay to reuse someone else’s downloaded YouTube thumbnail?',
        answer:
          'Thumbnails are protected by the creator’s copyright. Use downloaded thumbnails for your own channel backups, authorized editorial coverage, or private design inspiration—never re-upload another creator’s artwork as your own.',
      },
      {
        question: 'Does this tool download the YouTube video file itself?',
        answer:
          'No. It strictly previews and downloads publicly served thumbnail image files directly from YouTube’s standard `img.youtube.com` endpoints.',
      },
    ],
  },

  'instagram-bio-generator': {
    seoTitle: 'Instagram Bio Generator — 150-Char Limit Check | Toolixoo',
    seoDescription:
      'Create clean, professional Instagram bios for creators, founders, and businesses—strictly verified against Instagram’s 150-character profile limit.',
    whatIs:
      'Instagram Bio Generator drafts structured profile bio options tailored to your role, niche, value proposition, and call to action—with real-time verification against Instagram’s strict 150-character bio cap.',
    whyUse:
      'Visitors decide within three seconds whether to follow an Instagram profile or tap your link-in-bio. Formatting concise, scannable lines that fit under 150 characters prevents awkward mid-word cutoffs.',
    faqs: [
      {
        question: 'What is Instagram’s exact character limit for profile bios?',
        answer:
          'Instagram caps profile bios at exactly 150 characters including spaces, punctuation, line breaks, and emojis. The generator tracks every variation against this cap automatically.',
      },
      {
        question: 'Should I put searchable keywords in my Instagram Name field or Bio?',
        answer:
          'Put your primary searchable role or city (like "Product Designer" or "Austin Bakery") in the bold Name field and use your 150-character bio for credibility and a clear call to action.',
      },
      {
        question: 'Do fancy Unicode script fonts hurt Instagram bio accessibility?',
        answer:
          'Yes—screen readers struggle with mathematical Unicode fonts and search indexing ignores them. Clean standard text with intentional line breaks reads sharper and stays searchable.',
      },
      {
        question: 'Can I customize a generated bio before copying?',
        answer:
          'Yes. Adjust your niche, tone, and CTA inputs to generate tailored options and copy your favorite variation in one click.',
      },
    ],
  },

  'instagram-caption-generator': {
    seoTitle: 'Instagram Caption Generator — 4 Creator Tones | Toolixoo',
    seoDescription:
      'Draft structured Instagram captions in Engaging, Minimal, Educational, and Storytelling tones with hooks, line spacing, and CTAs ready to copy locally.',
    whatIs:
      'Instagram Caption Generator structures your post topic, key takeaway, and call to action into ready-to-polish captions across four distinct styles—Engaging, Minimal, Educational, and Storytelling—with live character counts.',
    whyUse:
      'Staring at a blank caption box slows down consistent publishing schedules. Starting from clean hook-body-CTA structures lets marketers and creators publish thoughtful posts in half the time.',
    faqs: [
      {
        question: 'How long can an Instagram caption be before it truncates?',
        answer:
          'Instagram allows up to 2,200 characters per caption, but feeds fold text after roughly the first 125 characters—so placing a crisp hook in your opening line is essential.',
      },
      {
        question: 'Which caption tone performs best for carousel tutorials?',
        answer:
          'Educational and Storytelling structures work especially well for carousels because they invite saves and comments when paired with a clear closing question.',
      },
      {
        question: 'Should hashtags go inside the caption or first comment?',
        answer:
          'Instagram officially recommends placing relevant keywords and 3–5 focused hashtags directly in the caption itself for reliable search discovery.',
      },
      {
        question: 'Does the generator preserve clean paragraph line breaks when copied?',
        answer:
          'Yes. Output uses clean standard newlines so spacing pastes neatly into Instagram’s mobile app or desktop scheduling tools.',
      },
    ],
  },

  'hashtag-generator': {
    seoTitle: 'Hashtag Generator — Instagram, TikTok & LinkedIn | Toolixoo',
    seoDescription:
      'Build balanced Core, Niche, and Community hashtag groups tailored for Instagram, TikTok, LinkedIn, or X. Pick tags selectively and copy cleanly.',
    whatIs:
      'Hashtag Generator organizes topic-relevant hashtags into three strategic tiers—Broad Core tags, Focused Niche tags, and Community discovery tags—adapted to platform best practices for Instagram, TikTok, LinkedIn, and X.',
    whyUse:
      'Using only massive million-post hashtags buries posts instantly, while overly obscure tags get zero impressions. Mixing niche and community tags tailored to each platform’s recommended count improves targeted discovery.',
    faqs: [
      {
        question: 'How many hashtags work best on LinkedIn vs. Instagram?',
        answer:
          'LinkedIn posts read cleanest with 3 to 5 professional topic hashtags; Instagram and TikTok also favor 3 to 8 tightly relevant niche tags rather than spamming 30 unrelated ones.',
      },
      {
        question: 'Why are hashtags split into Core, Niche, and Community buckets?',
        answer:
          'Core tags tell the algorithm your broad industry, Niche tags match specific search intent, and Community tags connect with active practitioners and peers.',
      },
      {
        question: 'Can I deselect tags that do not fit my exact post before copying?',
        answer:
          'Yes. Toggle individual tags on or off and copy only your curated selection with one click.',
      },
      {
        question: 'Does using CamelCase like #SmallBusinessTips help?',
        answer:
          'Yes. Capitalizing each word makes multi-word hashtags instantly readable for humans and allows screen readers to pronounce words separately.',
      },
    ],
  },

  'social-media-character-counter': {
    seoTitle: 'Social Media Character Counter — X, IG & LinkedIn | Toolixoo',
    seoDescription:
      'Check one draft simultaneously against character limits for X (280), Instagram (2,200), LinkedIn (3,000), YouTube, TikTok, Threads, and Pinterest.',
    whatIs:
      'Social Media Character Counter checks a single pasted post live against official character ceilings across seven major platforms simultaneously—X/Twitter, Instagram, LinkedIn, YouTube Titles/Descriptions, TikTok, Threads, and Pinterest—flagging remaining characters or overages clearly.',
    whyUse:
      'Cross-posting announcements across X, LinkedIn, Threads, and Instagram routinely hits mismatched length ceilings. Checking every platform at once lets social media managers trim copy cleanly before scheduling.',
    faqs: [
      {
        question: 'What are the main character limits checked simultaneously?',
        answer:
          'The workspace tracks X/Twitter standard posts (280), Threads (500), Pinterest descriptions (500), YouTube titles (100), Instagram captions (2,200), TikTok captions (2,200), and LinkedIn posts (3,000).',
      },
      {
        question: 'How does X/Twitter count URLs inside a 280-character post?',
        answer:
          'X automatically wraps links with `t.co`, counting every URL as 23 characters regardless of actual link length—keep a small buffer if your draft contains long URLs.',
      },
      {
        question: 'Why does Instagram show both a caption limit and a bio limit?',
        answer:
          'Instagram bios cap strictly at 150 characters while post captions allow 2,200 characters (folding after ~125 characters in the feed).',
      },
      {
        question: 'Are spaces, hashtags, and line breaks included in social limits?',
        answer:
          'Yes. Every platform counts spaces, line breaks, punctuation, and hashtags toward total character usage.',
      },
    ],
  },

  'youtube-rpm-calculator': {
    seoTitle: 'YouTube RPM & Ad Revenue Calculator | Toolixoo',
    seoDescription:
      'Estimate daily, monthly, and yearly YouTube ad revenue from views and RPM—or convert gross playback CPM to creator net RPM after YouTube’s 45% share.',
    whatIs:
      'YouTube RPM Calculator projects daily, monthly, and annual YouTube Partner Program ad revenue from daily views and either direct creator RPM (Revenue Per Mille) or gross advertiser CPM adjusted for YouTube’s standard 55% creator revenue share.',
    whyUse:
      'Many new creators confuse gross advertiser CPM with actual take-home RPM and overestimate channel earnings by 2× or more. Modeling realistic RPM ranges helps creators budget production gear and sponsorship rates responsibly.',
    faqs: [
      {
        question: 'What is the difference between YouTube CPM and RPM?',
        answer:
          'CPM (Cost Per Mille) is what advertisers pay per 1,000 monetized playbacks before YouTube takes its cut. RPM (Revenue Per Mille) is what you actually earn per 1,000 total video views after YouTube’s 45% share and unmonetized views.',
      },
      {
        question: 'Why do finance and B2B software channels have higher RPM than entertainment?',
        answer:
          'Advertisers bid dramatically more to reach audiences researching mortgages, SaaS tools, and investments—especially in US, UK, Canada, and Australia geographies—resulting in much higher RPM.',
      },
      {
        question: 'Do YouTube Shorts have the same RPM as long-form videos?',
        answer:
          'No. Long-form videos typically earn several dollars per 1,000 views depending on niche and geography, whereas Shorts ad-pool RPM is typically a few cents per 1,000 views.',
      },
      {
        question: 'Does this estimate include sponsorships, memberships, or affiliate income?',
        answer:
          'No. It models AdSense watch-page revenue only; brand integrations, channel memberships, and affiliate links sit on top of ad revenue.',
      },
    ],
  },

  'instagram-engagement-rate-calculator': {
    seoTitle: 'Instagram Engagement Rate Calculator | Toolixoo',
    seoDescription:
      'Calculate Instagram engagement rate %, total post interactions, like-to-comment ratio, and account size benchmark tier from followers, likes, and comments.',
    whatIs:
      'Instagram Engagement Rate Calculator computes engagement rate percentage (`(Likes + Comments + Saves + Shares) ÷ Followers × 100`), total interactions, like-to-comment ratio, and how the score compares against typical benchmarks for nano, micro, mid-tier, and macro accounts.',
    whyUse:
      'Follower counts alone are easily inflated and tell brands little about real audience interest. Measuring engagement rate and comment depth helps marketers evaluate influencer partnerships and creators track content resonance honestly.',
    faqs: [
      {
        question: 'What formula calculates Instagram engagement rate by followers?',
        answer:
          'Standard Engagement Rate by Followers (ERF) divides total post interactions (likes, comments, and optional saves/shares) by total follower count, then multiplies by 100.',
      },
      {
        question: 'What is considered a strong Instagram engagement rate?',
        answer:
          'Benchmarks scale with account size: nano accounts (under 10K) often see 3%–6%+, micro accounts (10K–100K) average 1.5%–3.5%, and larger accounts above 100K commonly average 1%–2%.',
      },
      {
        question: 'Why should I average 5 to 10 recent posts instead of checking just one?',
        answer:
          'A single viral Reel or slow weekend post can skew metrics wildly. Averaging likes and comments across your last 6–12 posts reveals true baseline audience health.',
      },
      {
        question: 'What does a healthy like-to-comment ratio indicate?',
        answer:
          'A balanced ratio of genuine comments alongside likes signals active community conversation rather than passive scrolling or hollow engagement pods.',
      },
    ],
  },
};

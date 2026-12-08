import React, { useMemo, useState } from 'react';
import { Copy, ExternalLink, RefreshCw } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 1. YouTube Description Generator
 * ==========================================================================*/
export function YoutubeDescriptionGeneratorTool() {
  const { showToast } = useToast();
  const [title, setTitle] = useState('How to Compress Images Without Losing Quality');
  const [summary, setSummary] = useState('In this video, we walk through practical image compression settings for faster websites, smaller email attachments, and crisp visuals.');
  const [chapters, setChapters] = useState('00:00 Introduction\n01:15 Choosing JPG vs WebP\n03:40 Quality Slider Comparison\n06:10 Final Export Tips');
  const [links, setLinks] = useState('Free Image Compressor: https://toolixoo.com/image-compressor/');
  const [tags, setTags] = useState('#ImageCompression #WebPerformance #CreatorTips');

  const output = useMemo(() => {
    const sections: string[] = [];
    if (summary.trim()) sections.push(summary.trim());
    if (title.trim()) sections.push(`In this guide on ${title.trim()}, you will learn actionable steps you can apply right away.`);
    if (chapters.trim()) sections.push(`⏱️ TIMESTAMPS\n${chapters.trim()}`);
    if (links.trim()) sections.push(`🔗 RESOURCES & LINKS\n${links.trim()}`);
    sections.push('👍 If this video helped you, consider liking the video and subscribing for more practical tutorials.');
    if (tags.trim()) sections.push(tags.trim());
    return sections.join('\n\n');
  }, [title, summary, chapters, links, tags]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-3.5">
          <div>
            <label htmlFor="yd-title" className="block text-xs font-semibold text-[#475569] mb-1">Video Title / Main Keyword</label>
            <input id="yd-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="yd-sum" className="block text-xs font-semibold text-[#475569] mb-1">Hook & Summary (First 2 lines visible in search)</label>
            <textarea id="yd-sum" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] p-3 text-sm" />
          </div>
          <div>
            <label htmlFor="yd-chap" className="block text-xs font-semibold text-[#475569] mb-1">Timestamps / Chapters</label>
            <textarea id="yd-chap" rows={4} value={chapters} onChange={(e) => setChapters(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] p-3 text-xs font-mono" />
          </div>
          <div>
            <label htmlFor="yd-links" className="block text-xs font-semibold text-[#475569] mb-1">Resources & Social Links</label>
            <textarea id="yd-links" rows={2} value={links} onChange={(e) => setLinks(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] p-3 text-xs font-mono" />
          </div>
          <div>
            <label htmlFor="yd-tags" className="block text-xs font-semibold text-[#475569] mb-1">Hashtags (max 3 shown above title)</label>
            <input id="yd-tags" type="text" value={tags} onChange={(e) => setTags(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Ready-to-Paste Description ({output.length} / 5,000 chars)
            </span>
            <button
              type="button"
              onClick={() => copyTextToClipboard(output).then(() => showToast('Description copied.', 'success'))}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
          </div>
          <textarea rows={18} readOnly value={output} className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#0F172A]" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. YouTube Hashtag Generator
 * ==========================================================================*/
export function YoutubeHashtagGeneratorTool() {
  const { showToast } = useToast();
  const [topic, setTopic] = useState('web development');
  const [selected, setSelected] = useState<string[]>([]);

  const generated = useMemo(() => {
    const clean = topic.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const joined = words.join('');
    const camel = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
    const base = [
      `#${camel}`,
      `#${camel}Tips`,
      `#${camel}Tutorial`,
      `#${camel}Guide`,
      `#${camel}2026`,
      `#Learn${camel}`,
      `#${words[0]}`,
      `#${joined}forbeginners`,
      '#YouTubeTips',
      '#HowTo',
      '#StepByStep',
      '#Tutorial',
      '#Shorts',
      '#CreatorCommunity',
      '#Productivity',
    ];
    return Array.from(new Set(base));
  }, [topic]);

  const toggleTag = (tag: string) => {
    setSelected((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const activeTags = selected.length > 0 ? selected : generated.slice(0, 3);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="yht-topic" className="block text-sm font-medium text-[#0F172A] mb-1.5">Enter Your Video Topic or Niche</label>
        <input id="yht-topic" type="text" value={topic} onChange={(e) => { setTopic(e.target.value); setSelected([]); }} placeholder="e.g. fitness, cooking, react tutorial" className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm" />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Click hashtags to select (YouTube displays the first 3 above your title; keep under 15 total)</p>
        <div className="flex flex-wrap gap-2">
          {generated.map((tag) => {
            const on = activeTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                  on ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-mono text-[#0F172A] break-words">{activeTags.join(' ')}</p>
        <button
          type="button"
          onClick={() => copyTextToClipboard(activeTags.join(' ')).then(() => showToast(`Copied ${activeTags.length} hashtags.`, 'success'))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold shrink-0 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" /> Copy Selected ({activeTags.length})
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. YouTube Thumbnail Downloader
 * ==========================================================================*/
function extractYoutubeId(input: string): string | null {
  const s = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function YoutubeThumbnailDownloaderTool() {
  const { showToast } = useToast();
  const [urlInput, setUrlInput] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');

  const videoId = useMemo(() => extractYoutubeId(urlInput), [urlInput]);

  const variants = videoId
    ? [
        { label: 'Max Resolution HD (1280×720)', file: 'maxresdefault.jpg', url: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` },
        { label: 'Standard Definition (640×480)', file: 'sddefault.jpg', url: `https://i.ytimg.com/vi/${videoId}/sddefault.jpg` },
        { label: 'High Quality (480×360)', file: 'hqdefault.jpg', url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` },
        { label: 'Medium Quality (320×180)', file: 'mqdefault.jpg', url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="yt-url" className="block text-sm font-medium text-[#0F172A] mb-1.5">YouTube Video URL or 11-Character Video ID</label>
        <input
          id="yt-url"
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>

      {!videoId && urlInput.trim() && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">
          Could not detect a valid 11-character YouTube video ID. Paste a full YouTube watch, Shorts, or youtu.be link.
        </div>
      )}

      {videoId && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {variants.map((v) => (
            <div key={v.file} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden flex flex-col">
              <div className="bg-[#F8FAFC] aspect-video flex items-center justify-center overflow-hidden border-b border-[#E2E8F0]">
                <img src={v.url} alt={`${v.label} thumbnail`} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F172A]">{v.label}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyTextToClipboard(v.url).then(() => showToast('Image URL copied.', 'success'))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> URL
                  </button>
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={`${videoId}-${v.file}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open Full Image
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 5. Instagram Bio Generator
 * ==========================================================================*/
export function InstagramBioGeneratorTool() {
  const { showToast } = useToast();
  const [role, setRole] = useState('Product Designer & Creator');
  const [niche, setNiche] = useState('Clean UI & Digital Workflows');
  const [cta, setCta] = useState('Free resources below ↓');
  const [location, setLocation] = useState('Austin, TX');
  const [seed, setSeed] = useState(0);

  const bios = useMemo(() => {
    void seed;
    const r = role.trim() || 'Creator';
    const n = niche.trim() || 'Daily Inspiration';
    const c = cta.trim() || 'Link below ↓';
    const loc = location.trim();
    const locLine = loc ? `📍 ${loc}\n` : '';
    return [
      `${r}\nSharing ${n}\n${locLine}${c}`,
      `✨ ${r}\n💡 Helping you master ${n}\n👇 ${c}`,
      `${r} | ${n}\n${loc ? `Based in ${loc}\n` : ''}${c}`,
      `Building & sharing ${n}\n• ${r}\n• ${c}`,
      `${r}\nMaking ${n} simple & actionable.\n${locLine}🔗 ${c}`,
    ];
  }, [role, niche, cta, location, seed]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="igb-role" className="block text-xs font-semibold text-[#475569] mb-1">Your Role / Identity</label>
          <input id="igb-role" type="text" value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="igb-niche" className="block text-xs font-semibold text-[#475569] mb-1">Topic / What You Share</label>
          <input id="igb-niche" type="text" value={niche} onChange={(e) => setNiche(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="igb-cta" className="block text-xs font-semibold text-[#475569] mb-1">Call to Action</label>
          <input id="igb-cta" type="text" value={cta} onChange={(e) => setCta(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="igb-loc" className="block text-xs font-semibold text-[#475569] mb-1">Location (Optional)</label>
          <input id="igb-loc" type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-sm" />
        </div>
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] cursor-pointer">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Variations
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bios.map((bio, i) => {
          const ok = bio.length <= 150;
          return (
            <div key={i} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-3">
              <pre className="text-sm font-sans whitespace-pre-wrap text-[#0F172A] leading-relaxed">{bio}</pre>
              <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9]">
                <span className={`text-xs font-mono ${ok ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                  {bio.length} / 150 chars
                </span>
                <button type="button" onClick={() => copyTextToClipboard(bio).then(() => showToast('Bio copied.', 'success'))} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer">
                  <Copy className="w-3.5 h-3.5" /> Copy Bio
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import { useCurrency } from '../../lib/currency';
import { CurrencySelector } from '../../components/CurrencySelector';

/* ============================================================================
 * 6. Instagram Caption Generator
 * ==========================================================================*/
type CaptionTone = 'engaging' | 'minimal' | 'educational' | 'story';

export function InstagramCaptionGeneratorTool() {
  const { showToast } = useToast();
  const [topic, setTopic] = useState('Morning desk setup for deep focus');
  const [tone, setTone] = useState<CaptionTone>('engaging');
  const [cta, setCta] = useState('Save this post for later and tell me your favorite tip below!');

  const captions = useMemo(() => {
    const t = topic.trim() || 'today’s highlight';
    const c = cta.trim() || 'Drop a comment below!';
    const map: Record<CaptionTone, string[]> = {
      engaging: [
        `Small upgrades make a big difference.\n\nToday’s focus: ${t}.\n\n${c}`,
        `Real talk — ${t} completely changed how I approach my day.\n\n${c}`,
        `If you’ve been looking for a sign to refresh your routine, this is it: ${t}.\n\n${c}`,
      ],
      minimal: [
        `${t}.\n\n${c}`,
        `Simple, clean, intentional — ${t}.`,
        `Less clutter, better focus. ${t}.`,
      ],
      educational: [
        `3 quick takeaways from ${t}:\n\n1. Start with one clear priority.\n2. Remove unnecessary friction.\n3. Keep your workflow repeatable.\n\n${c}`,
        `Want better results with ${t}? Focus on consistency over perfection.\n\n${c}`,
      ],
      story: [
        `A few months ago I used to overcomplicate everything. Then I started focusing on ${t}, and the difference was immediate.\n\n${c}`,
        `Behind the scenes of ${t} — it took a few iterations to dial in, but it’s finally clicking.\n\n${c}`,
      ],
    };
    return map[tone];
  }, [topic, tone, cta]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="igc-topic" className="block text-xs font-semibold text-[#475569] mb-1">Post Subject / Photo Context</label>
          <input id="igc-topic" type="text" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="igc-cta" className="block text-xs font-semibold text-[#475569] mb-1">Call to Action</label>
          <input id="igc-cta" type="text" value={cta} onChange={(e) => setCta(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ['engaging', 'Engaging'],
          ['minimal', 'Minimal / Short'],
          ['educational', 'Educational / Tips'],
          ['story', 'Storytelling'],
        ] as [CaptionTone, string][]).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTone(id)} className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${tone === id ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569]'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {captions.map((cap, idx) => (
          <div key={idx} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 space-y-3">
            <pre className="text-sm font-sans whitespace-pre-wrap text-[#0F172A] leading-relaxed">{cap}</pre>
            <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9]">
              <span className="text-xs font-mono text-[#64748B]">{cap.length} / 2,200 chars</span>
              <button type="button" onClick={() => copyTextToClipboard(cap).then(() => showToast('Caption copied.', 'success'))} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer">
                <Copy className="w-3.5 h-3.5" /> Copy Caption
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. Hashtag Generator (Multi-Platform)
 * ==========================================================================*/
type SocialPlatform = 'instagram' | 'tiktok' | 'linkedin' | 'x';

export function HashtagGeneratorTool() {
  const { showToast } = useToast();
  const [keyword, setKeyword] = useState('digital marketing');
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [picked, setPicked] = useState<string[]>([]);

  const groups = useMemo(() => {
    const clean = keyword.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 0) return { core: [], niche: [], community: [] };
    const camel = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
    const core = [`#${camel}`, ...words.map((w) => `#${w}`), `#${camel}Tips`, `#${camel}Strategy`];
    const niche = [`#${camel}Guide`, `#${camel}Daily`, `#${camel}Ideas`, `#${camel}2026`, `#Learn${camel}`];
    const platformTags: Record<SocialPlatform, string[]> = {
      instagram: ['#ContentCreator', '#InstaTips', '#CreativeCommunity', '#GrowthMindset', '#DailyInspiration'],
      tiktok: ['#LearnOnTikTok', '#CreatorTips', '#HowTo', '#TikTokTips', '#BehindTheScenes'],
      linkedin: ['#ProfessionalGrowth', '#Leadership', '#Productivity', '#IndustryInsights', '#CareerTips'],
      x: ['#BuildInPublic', '#TechTips', '#Workflow', '#CreatorEconomy', '#Insights'],
    };
    return {
      core: Array.from(new Set(core)),
      niche: Array.from(new Set(niche)),
      community: platformTags[platform],
    };
  }, [keyword, platform]);

  const allTags = [...groups.core, ...groups.niche, ...groups.community];
  const active = picked.length > 0 ? picked : allTags.slice(0, platform === 'linkedin' || platform === 'x' ? 4 : 10);

  const toggle = (tag: string) => {
    setPicked((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="ht-kw" className="block text-sm font-medium text-[#0F172A] mb-1">Topic or Keyword</label>
          <input id="ht-kw" type="text" value={keyword} onChange={(e) => { setKeyword(e.target.value); setPicked([]); }} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="ht-plat" className="block text-sm font-medium text-[#0F172A] mb-1">Platform</label>
          <select id="ht-plat" value={platform} onChange={(e) => { setPlatform(e.target.value as SocialPlatform); setPicked([]); }} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm">
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="linkedin">LinkedIn</option>
            <option value="x">X (Twitter)</option>
          </select>
        </div>
      </div>

      {([
        ['Core Topic Hashtags', groups.core],
        ['Niche Discovery Hashtags', groups.niche],
        ['Platform Community Hashtags', groups.community],
      ] as [string, string[]][]).map(([heading, list]) => (
        <div key={heading} className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{heading}</p>
          <div className="flex flex-wrap gap-2">
            {list.map((tag) => {
              const on = active.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggle(tag)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                    on ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-mono text-[#0F172A] break-words">{active.join(' ')}</p>
        <button
          type="button"
          onClick={() => copyTextToClipboard(active.join(' ')).then(() => showToast(`Copied ${active.length} hashtags.`, 'success'))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold shrink-0 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" /> Copy ({active.length})
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. Social Media Character Counter
 * ==========================================================================*/
const PLATFORM_LIMITS = [
  { name: 'X / Twitter Post', limit: 280 },
  { name: 'Instagram Bio', limit: 150 },
  { name: 'Instagram Caption', limit: 2200 },
  { name: 'YouTube Title', limit: 100 },
  { name: 'YouTube Description', limit: 5000 },
  { name: 'LinkedIn Post', limit: 3000 },
  { name: 'LinkedIn Headline', limit: 220 },
  { name: 'TikTok Caption', limit: 2200 },
  { name: 'Threads Post', limit: 500 },
  { name: 'Pinterest Pin Description', limit: 500 },
];

export function SocialMediaCharCounterTool() {
  const [post, setPost] = useState('');
  const len = post.length;
  const words = post.trim() ? post.trim().split(/\s+/).length : 0;
  const hashtags = (post.match(/#[\w]+/g) || []).length;
  const mentions = (post.match(/@[\w.]+/g) || []).length;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label htmlFor="smcc-in" className="text-sm font-medium text-[#0F172A]">Draft Your Social Post or Bio</label>
          <span className="text-xs font-mono text-[#64748B]">
            {len} chars · {words} words · {hashtags} hashtags · {mentions} mentions
          </span>
        </div>
        <textarea
          id="smcc-in"
          rows={6}
          value={post}
          onChange={(e) => setPost(e.target.value)}
          placeholder="Type or paste your social media copy to verify character limits across every major platform..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {PLATFORM_LIMITS.map((p) => {
          const remaining = p.limit - len;
          const over = remaining < 0;
          const pct = Math.min(100, (len / p.limit) * 100);
          return (
            <div key={p.name} className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0F172A]">{p.name}</span>
                <span className={`font-mono tabular-nums font-semibold ${over ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                  {over ? `${Math.abs(remaining)} over` : `${remaining} left`} ({len}/{p.limit})
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div className={`h-full transition-all ${over ? 'bg-[#DC2626]' : pct > 85 ? 'bg-[#D97706]' : 'bg-[#2563EB]'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. YouTube RPM Calculator
 * ==========================================================================*/
export function YoutubeRpmCalculatorTool() {
  const { code, currency, setCurrency, formatAmount } = useCurrency();
  const [mode, setMode] = useState<'rpm' | 'cpm'>('rpm');
  const [dailyViews, setDailyViews] = useState('15000');
  const [rpm, setRpm] = useState('4.50');
  const [cpm, setCpm] = useState('10.00');
  const [monetizedPct, setMonetizedPct] = useState('65');

  const result = useMemo(() => {
    const views = parseFloat(dailyViews);
    if (!Number.isFinite(views) || views < 0) return { status: 'error' as const, error: 'Enter a valid non-negative daily view count.' };

    let effectiveRpm = 0;
    if (mode === 'rpm') {
      const r = parseFloat(rpm);
      if (!Number.isFinite(r) || r < 0) return { status: 'error' as const, error: 'Enter a valid RPM value.' };
      effectiveRpm = r;
    } else {
      const c = parseFloat(cpm);
      const mp = parseFloat(monetizedPct);
      if (!Number.isFinite(c) || !Number.isFinite(mp) || c < 0 || mp < 0 || mp > 100) {
        return { status: 'error' as const, error: 'Enter valid CPM and monetized playback percentage (0–100%).' };
      }
      // Standard 55% creator share on YouTube long-form ads
      effectiveRpm = c * (mp / 100) * 0.55;
    }

    const daily = (views / 1000) * effectiveRpm;
    return {
      status: 'ok' as const,
      effectiveRpm,
      daily,
      monthly: daily * 30,
      yearly: daily * 365,
      monthlyViews: views * 30,
    };
  }, [mode, dailyViews, rpm, cpm, monetizedPct]);

  return (
    <div className="space-y-6">
      <CurrencySelector value={code} onChange={setCurrency} id="ytr-currency" />

      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
        <button type="button" onClick={() => setMode('rpm')} className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'rpm' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Calculate from RPM</button>
        <button type="button" onClick={() => setMode('cpm')} className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${mode === 'cpm' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>Estimate RPM from CPM (55% Share)</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="ytr-views" className="block text-sm font-medium text-[#0F172A] mb-1">Daily Views</label>
          <input id="ytr-views" type="number" min="0" value={dailyViews} onChange={(e) => setDailyViews(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
        </div>
        {mode === 'rpm' ? (
          <div>
            <label htmlFor="ytr-rpm" className="block text-sm font-medium text-[#0F172A] mb-1">
              RPM ({currency.symbol} per 1,000 views)
            </label>
            <input id="ytr-rpm" type="number" min="0" step="0.1" value={rpm} onChange={(e) => setRpm(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="ytr-cpm" className="block text-sm font-medium text-[#0F172A] mb-1">
                Playback CPM ({currency.symbol})
              </label>
              <input id="ytr-cpm" type="number" min="0" step="0.1" value={cpm} onChange={(e) => setCpm(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="ytr-mp" className="block text-sm font-medium text-[#0F172A] mb-1">Monetized Playbacks (%)</label>
              <input id="ytr-mp" type="number" min="0" max="100" value={monetizedPct} onChange={(e) => setMonetizedPct(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
            </div>
          </>
        )}
      </div>

      {result.status === 'error' && <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>}

      {result.status === 'ok' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Effective RPM</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.effectiveRpm)}</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Est. Daily Earnings</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.daily)}</p>
            </div>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Est. Monthly (30d)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{formatAmount(result.monthly)}</p>
              <p className="text-xs text-[#64748B] mt-0.5">{result.monthlyViews.toLocaleString()} views/mo</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">Est. Yearly (365d)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#16A34A] mt-1">{formatAmount(result.yearly)}</p>
            </div>
          </div>
          <p className="text-xs text-[#64748B]">
            Actual YouTube Partner Program earnings vary significantly by audience country, content niche, seasonality, Shorts vs long-form watch time, and ad blockers.
          </p>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 10. Instagram Engagement Rate Calculator
 * ==========================================================================*/
export function InstagramEngagementCalculatorTool() {
  const [followers, setFollowers] = useState('25000');
  const [likes, setLikes] = useState('920');
  const [comments, setComments] = useState('48');
  const [savesShares, setSavesShares] = useState('110');

  const result = useMemo(() => {
    const f = parseFloat(followers);
    const l = parseFloat(likes || '0');
    const c = parseFloat(comments || '0');
    const s = parseFloat(savesShares || '0');
    if (!Number.isFinite(f) || !Number.isFinite(l) || !Number.isFinite(c) || !Number.isFinite(s) || f <= 0 || l < 0 || c < 0 || s < 0) {
      return { status: 'error' as const, error: 'Enter a positive follower count and non-negative interaction numbers.' };
    }
    const interactions = l + c + s;
    const rate = (interactions / f) * 100;
    let tier = 'Average';
    let tone = 'text-[#2563EB]';
    if (rate < 1) {
      tier = 'Low (< 1%)';
      tone = 'text-[#D97706]';
    } else if (rate < 3) {
      tier = 'Average / Solid (1%–3%)';
      tone = 'text-[#2563EB]';
    } else if (rate < 6) {
      tier = 'High Engagement (3%–6%)';
      tone = 'text-[#16A34A]';
    } else {
      tier = 'Very High / Viral (6%+)';
      tone = 'text-[#16A34A]';
    }
    return { status: 'ok' as const, interactions, rate, tier, tone, likeToComment: c > 0 ? l / c : 0 };
  }, [followers, likes, comments, savesShares]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="ige-fol" className="block text-sm font-medium text-[#0F172A] mb-1">Followers</label>
          <input id="ige-fol" type="number" min="1" value={followers} onChange={(e) => setFollowers(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="ige-lik" className="block text-sm font-medium text-[#0F172A] mb-1">Avg. Likes / Post</label>
          <input id="ige-lik" type="number" min="0" value={likes} onChange={(e) => setLikes(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="ige-com" className="block text-sm font-medium text-[#0F172A] mb-1">Avg. Comments / Post</label>
          <input id="ige-com" type="number" min="0" value={comments} onChange={(e) => setComments(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
        </div>
        <div>
          <label htmlFor="ige-sav" className="block text-sm font-medium text-[#0F172A] mb-1">Saves & Shares (Optional)</label>
          <input id="ige-sav" type="number" min="0" value={savesShares} onChange={(e) => setSavesShares(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums" />
        </div>
      </div>

      {result.status === 'error' && <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{result.error}</div>}

      {result.status === 'ok' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Engagement Rate</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{result.rate.toFixed(2)}%</p>
            <p className={`text-xs font-semibold mt-1 ${result.tone}`}>{result.tier}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Interactions / Post</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">{result.interactions.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Likes per Comment</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">
              {result.likeToComment > 0 ? `${result.likeToComment.toFixed(1)}:1` : '—'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

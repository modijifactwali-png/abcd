import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileText,
  Loader2,
  Sparkles,
  SpellCheck,
} from 'lucide-react';
import { AiServiceError, fetchAiStatus, postAiEndpoint } from '../../lib/aiClient';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';
import { buildPdfFromBlocks, markdownToDocBlocks } from '../../lib/pdfDocBuilder';

function AiNotice({ configured }: { configured: boolean | null }) {
  if (configured !== false) return null;
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold">AI backend configuration required</p>
        <p className="mt-0.5 opacity-90">
          Add <code className="rounded bg-amber-500/15 px-1 py-0.5 font-mono">GEMINI_API_KEY</code> on the server to
          enable live AI generation.
        </p>
      </div>
    </div>
  );
}

/* =========================================================================
   4. AI MEETING NOTES GENERATOR
   ========================================================================= */
interface MeetingNotesResult {
  title: string;
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: { task: string; owner: string; due: string }[];
  followUpQuestions: string[];
}

export function AiMeetingNotesTool() {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MeetingNotesResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchAiStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  const handleUploadTxt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    setTranscript(text.slice(0, 45_000));
    if (!meetingTitle) setMeetingTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const generateNotes = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await postAiEndpoint<MeetingNotesResult>('meeting-notes', {
        meetingTitle,
        transcript,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process meeting transcript.');
      if (err instanceof AiServiceError && err.unconfigured) setAiConfigured(false);
    } finally {
      setLoading(false);
    }
  };

  const buildMarkdown = (r: MeetingNotesResult) => {
    const lines = [
      `# ${r.title || 'Meeting Notes'}`,
      '',
      '## Executive Summary',
      r.summary,
      '',
      '## Key Points',
      ...r.keyPoints.map((p) => `- ${p}`),
      '',
      '## Decisions Made',
      ...(r.decisions.length ? r.decisions.map((d) => `- ${d}`) : ['- No formal decisions logged.']),
      '',
      '## Action Items',
      ...(r.actionItems.length
        ? r.actionItems.map((a) => `- [ ] ${a.task} (Owner: ${a.owner}, Due: ${a.due})`)
        : ['- No action items detected.']),
    ];
    if (r.followUpQuestions?.length) {
      lines.push('', '## Follow-up Questions', ...r.followUpQuestions.map((q) => `- ${q}`));
    }
    return lines.join('\n');
  };

  const exportPdf = async () => {
    if (!result) return;
    const blocks = markdownToDocBlocks(buildMarkdown(result));
    const { bytes } = await buildPdfFromBlocks(blocks, { title: result.title || 'Meeting Notes' });
    downloadBlob(
      new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
      `${(result.title || 'meeting-notes').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`
    );
  };

  return (
    <div className="space-y-5">
      <AiNotice configured={aiConfigured} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
            Meeting Title (optional)
          </label>
          <input
            value={meetingTitle}
            onChange={(e) => setMeetingTitle(e.target.value)}
            placeholder="e.g., Q4 Product Roadmap Sync"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="flex flex-col justify-end">
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-blue-500">
            <FileText className="h-4 w-4" />
            Load .TXT / .VTT / .SRT Transcript
            <input type="file" accept=".txt,.vtt,.srt,.md" onChange={handleUploadTxt} className="hidden" />
          </label>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
          Meeting Transcript
        </label>
        <textarea
          rows={7}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Paste Zoom, Google Meet, Microsoft Teams, or raw meeting transcript here…"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-sm text-[var(--text-primary)]"
        />
      </div>

      <button
        type="button"
        disabled={loading || transcript.trim().length < 20}
        onClick={generateNotes}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
        {loading ? 'Extracting Notes & Action Items…' : 'Generate Meeting Notes'}
      </button>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[var(--text-primary)]">{result.title}</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(buildMarkdown(result));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied MD' : 'Copy Markdown'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    new Blob([buildMarkdown(result)], { type: 'text/markdown;charset=utf-8' }),
                    `${(result.title || 'meeting-notes').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5" /> .MD
              </button>
              <button
                type="button"
                onClick={exportPdf}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" /> Export PDF
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">Summary</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">{result.summary}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Key Discussion Points</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-primary)]">
                {result.keyPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                Decisions Made
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                {result.decisions.length > 0 ? (
                  result.decisions.map((d, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{d}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-[var(--text-muted)]">No formal decisions detected in transcript.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Action Items</p>
            {result.actionItems.length > 0 ? (
              <div className="mt-2.5 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="pb-2 pr-3 font-semibold">Task</th>
                      <th className="pb-2 pr-3 font-semibold">Owner</th>
                      <th className="pb-2 font-semibold">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/60 text-[var(--text-primary)]">
                    {result.actionItems.map((item, i) => (
                      <tr key={i}>
                        <td className="py-2 pr-3">{item.task}</td>
                        <td className="py-2 pr-3 font-medium text-blue-600 dark:text-blue-400">{item.owner}</td>
                        <td className="py-2 text-[var(--text-secondary)]">{item.due}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--text-muted)]">No explicit action items found.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   5. AI TEXT SUMMARIZER
   ========================================================================= */
export function AiTextSummarizerTool() {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [text, setText] = useState('');
  const [length, setLength] = useState<'short' | 'medium' | 'detailed'>('medium');
  const [format, setFormat] = useState<'paragraph' | 'bullets'>('bullets');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    summary: string;
    bullets: string[];
    keyTakeaway: string;
    originalWords: number;
    summaryWords: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchAiStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const summarize = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await postAiEndpoint<{
        summary: string;
        bullets: string[];
        keyTakeaway: string;
        originalWords: number;
        summaryWords: number;
      }>('summarize', { text, length, format });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to summarize text.');
      if (err instanceof AiServiceError && err.unconfigured) setAiConfigured(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <AiNotice configured={aiConfigured} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Depth:</span>
          {(['short', 'medium', 'detailed'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setLength(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                length === m
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">View:</span>
          {(['bullets', 'paragraph'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                format === f
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {f === 'bullets' ? 'Bullet Points' : 'Paragraph'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-semibold text-[var(--text-secondary)]">Source Article, Essay, or Report</label>
          <span className="text-xs text-[var(--text-muted)]">{wordCount.toLocaleString()} words</span>
        </div>
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste long text, articles, study notes, or reports to summarize cleanly…"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-sm text-[var(--text-primary)]"
        />
      </div>

      <button
        type="button"
        disabled={loading || text.trim().length < 30}
        onClick={summarize}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {loading ? 'Summarizing…' : 'Summarize Text'}
      </button>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[var(--text-muted)]">
              Reduced <strong className="text-[var(--text-primary)]">{result.originalWords}</strong> words →{' '}
              <strong className="text-blue-600 dark:text-blue-400">{result.summaryWords}</strong> words
            </div>
            <button
              type="button"
              onClick={async () => {
                const content =
                  format === 'bullets'
                    ? `${result.keyTakeaway}\n\n${result.bullets.map((b) => `• ${b}`).join('\n')}`
                    : result.summary;
                await copyTextToClipboard(content);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Summary'}
            </button>
          </div>

          {result.keyTakeaway && (
            <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3.5 text-sm font-medium text-[var(--text-primary)]">
              <span className="mr-1.5 text-xs font-bold uppercase text-blue-600 dark:text-blue-400">Key Takeaway:</span>
              {result.keyTakeaway}
            </div>
          )}

          {format === 'paragraph' ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
              {result.summary}
            </p>
          ) : (
            <ul className="list-disc space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 pl-8 text-sm leading-relaxed text-[var(--text-primary)]">
              {result.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   6. AI GRAMMAR AND WRITING ASSISTANT
   ========================================================================= */
interface GrammarResult {
  correctedText: string;
  rewrittenText: string;
  readabilityNote: string;
  corrections: { original: string; corrected: string; category: string; reason: string }[];
}

export function AiGrammarCheckerTool() {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [text, setText] = useState('');
  const [style, setStyle] = useState<'Professional' | 'Academic' | 'Friendly' | 'Concise'>('Professional');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<GrammarResult | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    fetchAiStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  const checkWriting = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await postAiEndpoint<GrammarResult>('grammar', { text, style });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check grammar.');
      if (err instanceof AiServiceError && err.unconfigured) setAiConfigured(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <AiNotice configured={aiConfigured} />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">Rewrite Style:</span>
        {(['Professional', 'Academic', 'Friendly', 'Concise'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStyle(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              style === s
                ? 'bg-blue-600 text-white'
                : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Your Draft Text</label>
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste sentences, emails, essays, or documentation to fix grammar, spelling, clarity, and tone…"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-sm text-[var(--text-primary)]"
        />
      </div>

      <button
        type="button"
        disabled={loading || text.trim().length < 5}
        onClick={checkWriting}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SpellCheck className="h-4 w-4" />}
        {loading ? 'Checking Grammar & Clarity…' : 'Check Grammar & Rewrite'}
      </button>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {result.readabilityNote && (
            <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-xs text-[var(--text-primary)]">
              <strong className="text-blue-600 dark:text-blue-400">Editorial Feedback: </strong>
              {result.readabilityNote}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  Grammar & Spelling Fixed
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(result.correctedText);
                    setCopiedKey('fixed');
                    setTimeout(() => setCopiedKey(''), 1500);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400"
                >
                  {copiedKey === 'fixed' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'fixed' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                {result.correctedText}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                  {style} Rewrite
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(result.rewrittenText);
                    setCopiedKey('rewrite');
                    setTimeout(() => setCopiedKey(''), 1500);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400"
                >
                  {copiedKey === 'rewrite' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'rewrite' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                {result.rewrittenText}
              </p>
            </div>
          </div>

          {result.corrections.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                Key Corrections Explained ({result.corrections.length})
              </p>
              <div className="space-y-2.5">
                {result.corrections.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
                        {c.category}
                      </span>
                      <span className="line-through text-red-600 dark:text-red-400">{c.original}</span>
                      <span className="text-[var(--text-muted)]">→</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">{c.corrected}</span>
                    </div>
                    <p className="mt-1.5 text-[var(--text-secondary)]">{c.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

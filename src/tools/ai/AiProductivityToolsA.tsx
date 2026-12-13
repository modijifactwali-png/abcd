import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { FileDropzone } from '../../components/FileDropzone';
import { pdfjsLib } from '../../lib/pdfjsSetup';
import { AiServiceError, fetchAiStatus, postAiEndpoint } from '../../lib/aiClient';
import { copyTextToClipboard, downloadBlob, formatBytes, MAX_PDF_BYTES } from '../../lib/fileUtils';
import { sanitizeWinAnsi } from '../../lib/pdfDocBuilder';

function AiConfigNotice({ configured }: { configured: boolean | null }) {
  if (configured !== false) return null;
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold">AI backend configuration required</p>
        <p className="mt-0.5 opacity-90">
          Set <code className="rounded bg-amber-500/15 px-1 py-0.5 font-mono">GEMINI_API_KEY</code> on the server to
          enable live AI responses. Local PDF reading and PDF resume export still work immediately.
        </p>
      </div>
    </div>
  );
}

/* =========================================================================
   1. CHAT WITH PDF
   ========================================================================= */
interface PdfPageChunk {
  page: number;
  text: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  citedPages?: number[];
}

export function ChatWithPdfTool() {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PdfPageChunk[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([
    'What are the main conclusions of this document?',
    'List any important dates, numbers, or deadlines mentioned.',
    'Summarize the key sections page by page.',
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    fetchAiStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    setFile(f);
    setMessages([]);
    setPages([]);
    setTotalPages(0);
    setExtracting(true);

    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      const loadingTask = pdfjsLib.getDocument({ data: buf });
      const pdf = await loadingTask.promise;
      setTotalPages(pdf.numPages);

      const extracted: PdfPageChunk[] = [];
      const limit = Math.min(pdf.numPages, 80);
      for (let i = 1; i <= limit; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (text) extracted.push({ page: i, text });
      }
      await loadingTask.destroy();

      if (extracted.length === 0) {
        setError(
          'No selectable text was found in this PDF (it may be a scanned image). Run it through our PDF OCR tool first to extract searchable text.'
        );
      } else {
        setPages(extracted);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to read this PDF file.');
    } finally {
      setExtracting(false);
    }
  };

  const askPdf = async (mode: 'qa' | 'summary', customQuestion?: string) => {
    if (pages.length === 0 || loading) return;
    const q = (customQuestion ?? question).trim();
    if (mode === 'qa' && !q) return;

    setError('');
    setLoading(true);
    const userDisplay = mode === 'summary' ? 'Summarize this entire PDF document with page citations.' : q;
    const nextHistory = [...messages, { role: 'user' as const, content: userDisplay }];
    setMessages(nextHistory);
    if (mode === 'qa' && !customQuestion) setQuestion('');

    try {
      const data = await postAiEndpoint<{
        answer: string;
        citedPages: number[];
        followUpSuggestions: string[];
      }>('chat-pdf', {
        mode,
        question: q,
        fileName: file?.name || 'document.pdf',
        pages,
        history: messages.slice(-6),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer,
          citedPages: data.citedPages,
        },
      ]);
      if (data.followUpSuggestions?.length) {
        setSuggestions(data.followUpSuggestions);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze PDF.';
      setError(msg);
      if (err instanceof AiServiceError && err.unconfigured) {
        setAiConfigured(false);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <AiConfigNotice configured={aiConfigured} />

      {!file ? (
        <FileDropzone
          accept=".pdf,application/pdf"
          maxSizeBytes={MAX_PDF_BYTES}
          onFiles={handleFile}
          title="Upload a PDF document to chat with"
          subtitle="Supports multi-page reports, contracts, textbooks, and research papers up to 50 MB"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{file.name}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatBytes(file.size)} • {totalPages} {totalPages === 1 ? 'page' : 'pages'} •{' '}
                  {extracting ? 'Extracting text…' : `${pages.length} readable pages indexed`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={extracting || loading || pages.length === 0}
                onClick={() => askPdf('summary')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Summarize PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPages([]);
                  setMessages([]);
                  setError('');
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
              >
                Change PDF
              </button>
            </div>
          </div>

          {/* Chat Thread */}
          <div className="min-h-[300px] max-h-[460px] space-y-3 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <MessageSquare className="mb-2.5 h-8 w-8 text-blue-500/70" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Ask any question about this document
                </p>
                <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                  Answers stay grounded in the extracted pages and cite exact page numbers like [Page 3].
                </p>
                {pages.length > 0 && (
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={loading}
                        onClick={() => askPdf('qa', s)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-blue-500/50 hover:text-[var(--text-primary)]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    {m.role === 'assistant' && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60 pt-2">
                        <div className="flex flex-wrap gap-1.5">
                          {m.citedPages && m.citedPages.length > 0 && (
                            <>
                              <span className="text-[11px] font-medium text-[var(--text-muted)]">Sources:</span>
                              {m.citedPages.map((p) => (
                                <span
                                  key={p}
                                  className="rounded bg-blue-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400"
                                >
                                  Page {p}
                                </span>
                              ))}
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await copyTextToClipboard(m.content);
                            setCopiedIdx(idx);
                            setTimeout(() => setCopiedIdx(null), 1600);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {copiedIdx === idx ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                          {copiedIdx === idx ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                Reading document pages and generating cited answer…
              </div>
            )}
          </div>

          {messages.length > 0 && suggestions.length > 0 && !loading && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => askPdf('qa', s)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-blue-500/40"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Prompt Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askPdf('qa');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={extracting || loading || pages.length === 0}
              placeholder="Ask a specific question about your PDF…"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={extracting || loading || pages.length === 0 || !question.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Ask
            </button>
          </form>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   2. AI RESUME BUILDER
   ========================================================================= */
interface ResumeExperience {
  id: string;
  role: string;
  company: string;
  period: string;
  bullets: string;
}

interface ResumeEducation {
  id: string;
  degree: string;
  school: string;
  year: string;
}

export function AiResumeBuilderTool() {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [template, setTemplate] = useState<'classic' | 'modern' | 'minimal'>('modern');
  const [fullName, setFullName] = useState('Aarav Sharma');
  const [targetRole, setTargetRole] = useState('Senior Product Designer');
  const [email, setEmail] = useState('aarav.sharma@example.com');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [location, setLocation] = useState('Bengaluru, India');
  const [website, setWebsite] = useState('linkedin.com/in/aaravsharma');
  const [summary, setSummary] = useState(
    'Product designer with 6+ years of experience crafting B2B SaaS workflows, accessible design systems, and conversion-focused web applications.'
  );
  const [skills, setSkills] = useState('Figma, Design Systems, Prototyping, User Research, HTML/CSS, Accessibility (WCAG), Analytics');
  const [experiences, setExperiences] = useState<ResumeExperience[]>([
    {
      id: 'exp-1',
      role: 'Lead Product Designer',
      company: 'CloudFlow Systems',
      period: '2022 – Present',
      bullets:
        'Led end-to-end redesign of analytics dashboard used by 45,000+ monthly teams.\nBuilt a shared multi-theme component library reducing engineering handoff time by 35%.',
    },
  ]);
  const [education, setEducation] = useState<ResumeEducation[]>([
    { id: 'edu-1', degree: 'B.Des in Interaction Design', school: 'National Institute of Design', year: '2018' },
  ]);

  const [aiLoading, setAiLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [atsTips, setAtsTips] = useState<string[]>([]);
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAiStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  const enhanceWithAi = async () => {
    setError('');
    setAiLoading(true);
    try {
      const expText = experiences
        .map((e) => `${e.role} at ${e.company} (${e.period}):\n${e.bullets}`)
        .join('\n\n');
      const data = await postAiEndpoint<{
        summary: string;
        improvedBullets: string[];
        suggestedSkills: string[];
        atsTips: string[];
      }>('resume', {
        targetRole,
        summary,
        skills,
        experienceText: expText,
      });

      if (data.summary) setSummary(data.summary);
      if (data.improvedBullets?.length && experiences.length > 0) {
        setExperiences((prev) =>
          prev.map((item, i) => (i === 0 ? { ...item, bullets: data.improvedBullets.join('\n') } : item))
        );
      }
      setSuggestedSkills(data.suggestedSkills || []);
      setAtsTips(data.atsTips || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enhance resume.');
      if (err instanceof AiServiceError && err.unconfigured) setAiConfigured(false);
    } finally {
      setAiLoading(false);
    }
  };

  const exportResumePdf = async () => {
    setExporting(true);
    setError('');
    try {
      const pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle(sanitizeWinAnsi(`${fullName} - Resume`));
      const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const pageW = 595.28;
      const pageH = 841.89;
      const margin = 46;
      const contentW = pageW - margin * 2;
      let page = pdfDoc.addPage([pageW, pageH]);
      let y = pageH - margin;

      const accentColor =
        template === 'modern'
          ? rgb(0.14, 0.39, 0.92)
          : template === 'minimal'
            ? rgb(0.2, 0.25, 0.33)
            : rgb(0.08, 0.14, 0.24);

      const ensureSpace = (needed: number) => {
        if (y - needed < margin) {
          page = pdfDoc.addPage([pageW, pageH]);
          y = pageH - margin;
        }
      };

      const wrap = (text: string, font: typeof regular, size: number, maxW: number) => {
        const clean = sanitizeWinAnsi(text);
        const words = clean.split(' ').filter(Boolean);
        const lines: string[] = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (font.widthOfTextAtSize(test, size) <= maxW) {
            cur = test;
          } else {
            if (cur) lines.push(cur);
            cur = w;
          }
        }
        if (cur) lines.push(cur);
        return lines;
      };

      const drawSectionHeader = (title: string) => {
        ensureSpace(26);
        y -= 10;
        page.drawText(sanitizeWinAnsi(title.toUpperCase()), {
          x: margin,
          y: y - 11,
          size: 10.5,
          font: bold,
          color: accentColor,
        });
        y -= 15;
        page.drawLine({
          start: { x: margin, y },
          end: { x: pageW - margin, y },
          thickness: template === 'modern' ? 1.2 : 0.7,
          color: template === 'modern' ? accentColor : rgb(0.8, 0.84, 0.88),
        });
        y -= 10;
      };

      // Header block
      if (template === 'modern') {
        page.drawRectangle({ x: 0, y: pageH - 8, width: pageW, height: 8, color: accentColor });
      }
      page.drawText(sanitizeWinAnsi(fullName || 'Your Name'), {
        x: margin,
        y: y - 22,
        size: 21,
        font: bold,
        color: rgb(0.06, 0.09, 0.16),
      });
      y -= 28;
      if (targetRole.trim()) {
        page.drawText(sanitizeWinAnsi(targetRole), {
          x: margin,
          y: y - 12,
          size: 12,
          font: bold,
          color: accentColor,
        });
        y -= 17;
      }
      const contactLine = [email, phone, location, website].filter((x) => x.trim()).join('  |  ');
      if (contactLine) {
        for (const line of wrap(contactLine, regular, 9, contentW)) {
          page.drawText(line, { x: margin, y: y - 9, size: 9, font: regular, color: rgb(0.35, 0.4, 0.48) });
          y -= 12;
        }
      }

      if (summary.trim()) {
        drawSectionHeader('Professional Summary');
        for (const line of wrap(summary, regular, 10, contentW)) {
          ensureSpace(14);
          page.drawText(line, { x: margin, y: y - 10, size: 10, font: regular, color: rgb(0.15, 0.19, 0.27) });
          y -= 14;
        }
      }

      if (experiences.length > 0) {
        drawSectionHeader('Experience');
        for (const exp of experiences) {
          ensureSpace(34);
          const leftHead = sanitizeWinAnsi(`${exp.role}${exp.company ? ` — ${exp.company}` : ''}`);
          page.drawText(leftHead, { x: margin, y: y - 11, size: 10.5, font: bold, color: rgb(0.08, 0.11, 0.18) });
          if (exp.period.trim()) {
            const pTxt = sanitizeWinAnsi(exp.period);
            const pw = regular.widthOfTextAtSize(pTxt, 9.5);
            page.drawText(pTxt, {
              x: pageW - margin - pw,
              y: y - 11,
              size: 9.5,
              font: regular,
              color: rgb(0.4, 0.45, 0.54),
            });
          }
          y -= 16;

          const bullets = exp.bullets
            .split('\n')
            .map((b) => b.replace(/^[•\-*]\s*/, '').trim())
            .filter(Boolean);
          for (const b of bullets) {
            const lines = wrap(`- ${b}`, regular, 9.8, contentW - 8);
            for (const l of lines) {
              ensureSpace(14);
              page.drawText(l, { x: margin + 8, y: y - 9.8, size: 9.8, font: regular, color: rgb(0.18, 0.22, 0.3) });
              y -= 13.5;
            }
          }
          y -= 6;
        }
      }

      if (education.length > 0) {
        drawSectionHeader('Education');
        for (const edu of education) {
          ensureSpace(20);
          page.drawText(sanitizeWinAnsi(`${edu.degree}${edu.school ? ` — ${edu.school}` : ''}`), {
            x: margin,
            y: y - 10,
            size: 10,
            font: bold,
            color: rgb(0.08, 0.11, 0.18),
          });
          if (edu.year.trim()) {
            const yTxt = sanitizeWinAnsi(edu.year);
            const yw = regular.widthOfTextAtSize(yTxt, 9.5);
            page.drawText(yTxt, {
              x: pageW - margin - yw,
              y: y - 10,
              size: 9.5,
              font: regular,
              color: rgb(0.4, 0.45, 0.54),
            });
          }
          y -= 16;
        }
      }

      if (skills.trim()) {
        drawSectionHeader('Skills');
        for (const line of wrap(skills, regular, 9.8, contentW)) {
          ensureSpace(14);
          page.drawText(line, { x: margin, y: y - 9.8, size: 9.8, font: regular, color: rgb(0.18, 0.22, 0.3) });
          y -= 14;
        }
      }

      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `${(fullName || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-ats-resume.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <AiConfigNotice configured={aiConfigured} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">ATS Template:</span>
          {(['modern', 'classic', 'minimal'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTemplate(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                template === t
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={aiLoading}
            onClick={enhanceWithAi}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/10 px-3.5 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-500/20 disabled:opacity-50 dark:text-blue-400"
          >
            {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            AI Optimize for ATS
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={exportResumePdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Export ATS PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editor Column */}
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Target Role</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">LinkedIn / Portfolio</label>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Professional Summary</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">Work Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setExperiences((prev) => [
                    ...prev,
                    { id: `exp-${Date.now()}`, role: '', company: '', period: '', bullets: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add Role
              </button>
            </div>
            {experiences.map((exp) => (
              <div key={exp.id} className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    placeholder="Job Title"
                    value={exp.role}
                    onChange={(e) =>
                      setExperiences((prev) => prev.map((x) => (x.id === exp.id ? { ...x, role: e.target.value } : x)))
                    }
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) =>
                      setExperiences((prev) => prev.map((x) => (x.id === exp.id ? { ...x, company: e.target.value } : x)))
                    }
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <div className="flex gap-1.5">
                    <input
                      placeholder="2022 – Present"
                      value={exp.period}
                      onChange={(e) =>
                        setExperiences((prev) => prev.map((x) => (x.id === exp.id ? { ...x, period: e.target.value } : x)))
                      }
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    {experiences.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setExperiences((prev) => prev.filter((x) => x.id !== exp.id))}
                        className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-muted)] hover:text-red-500"
                        aria-label="Remove experience"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={3}
                  placeholder="One achievement per line…"
                  value={exp.bullets}
                  onChange={(e) =>
                    setExperiences((prev) => prev.map((x) => (x.id === exp.id ? { ...x, bullets: e.target.value } : x)))
                  }
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 text-xs text-[var(--text-primary)]"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setEducation((prev) => [...prev, { id: `edu-${Date.now()}`, degree: '', school: '', year: '' }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add Education
              </button>
            </div>
            {education.map((edu) => (
              <div key={edu.id} className="grid gap-2 sm:grid-cols-3">
                <input
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) =>
                    setEducation((prev) => prev.map((x) => (x.id === edu.id ? { ...x, degree: e.target.value } : x)))
                  }
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <input
                  placeholder="University / Institution"
                  value={edu.school}
                  onChange={(e) =>
                    setEducation((prev) => prev.map((x) => (x.id === edu.id ? { ...x, school: e.target.value } : x)))
                  }
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <input
                  placeholder="Graduation Year"
                  value={edu.year}
                  onChange={(e) =>
                    setEducation((prev) => prev.map((x) => (x.id === edu.id ? { ...x, year: e.target.value } : x)))
                  }
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Skills (comma-separated)</label>
            <input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            {suggestedSkills.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestedSkills.map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => {
                      if (!skills.toLowerCase().includes(sk.toLowerCase())) {
                        setSkills((prev) => (prev.trim() ? `${prev}, ${sk}` : sk));
                      }
                    }}
                    className="rounded-md border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400"
                  >
                    + {sk}
                  </button>
                ))}
              </div>
            )}
          </div>

          {atsTips.length > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-900 dark:text-emerald-200">
              <p className="font-semibold">AI ATS Recommendations</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {atsTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Live ATS Resume Preview */}
        <div className="rounded-2xl border border-[var(--border)] bg-white p-6 text-slate-900 shadow-sm">
          {template === 'modern' && <div className="-mx-6 -mt-6 mb-5 h-2 rounded-t-2xl bg-blue-600" />}
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">{fullName || 'Your Name'}</h2>
          <p
            className={`mt-0.5 text-sm font-semibold ${
              template === 'modern' ? 'text-blue-600' : 'text-slate-600'
            }`}
          >
            {targetRole}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {[email, phone, location, website].filter(Boolean).join(' • ')}
          </p>

          {summary && (
            <div className="mt-5">
              <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Professional Summary
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">{summary}</p>
            </div>
          )}

          {experiences.length > 0 && (
            <div className="mt-5">
              <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Experience
              </h3>
              <div className="mt-2.5 space-y-3">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">
                        {exp.role || 'Role'}
                        {exp.company ? ` — ${exp.company}` : ''}
                      </p>
                      <span className="text-[11px] text-slate-500">{exp.period}</span>
                    </div>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                      {exp.bullets
                        .split('\n')
                        .map((b) => b.replace(/^[•\-*]\s*/, '').trim())
                        .filter(Boolean)
                        .map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {education.length > 0 && (
            <div className="mt-5">
              <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Education
              </h3>
              <div className="mt-2 space-y-1.5">
                {education.map((edu) => (
                  <div key={edu.id} className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800">
                      {edu.degree}
                      {edu.school ? ` — ${edu.school}` : ''}
                    </span>
                    <span className="text-[11px] text-slate-500">{edu.year}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {skills && (
            <div className="mt-5">
              <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Skills
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">{skills}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   3. AI EMAIL WRITER
   ========================================================================= */
export function AiEmailWriterTool() {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'compose' | 'reply'>('compose');
  const [tone, setTone] = useState<'Formal' | 'Friendly' | 'Concise' | 'Persuasive'>('Formal');
  const [length, setLength] = useState<'Short' | 'Medium' | 'Detailed'>('Medium');
  const [recipient, setRecipient] = useState('');
  const [senderName, setSenderName] = useState('');
  const [incomingEmail, setIncomingEmail] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    subjectLines: string[];
    emailBody: string;
    alternativeReply: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    fetchAiStatus().then((s) => setAiConfigured(s.configured));
  }, []);

  const generateEmail = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await postAiEndpoint<{
        subjectLines: string[];
        emailBody: string;
        alternativeReply: string;
      }>('email', {
        mode,
        tone,
        length,
        recipient,
        senderName,
        purpose,
        incomingEmail,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate email.');
      if (err instanceof AiServiceError && err.unconfigured) setAiConfigured(false);
    } finally {
      setLoading(false);
    }
  };

  const copyField = async (key: string, text: string) => {
    await copyTextToClipboard(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  return (
    <div className="space-y-5">
      <AiConfigNotice configured={aiConfigured} />

      <div className="flex flex-wrap gap-2">
        {(['compose', 'reply'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              mode === m
                ? 'bg-blue-600 text-white'
                : 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {m === 'compose' ? 'Write New Email' : 'Draft Smart Reply'}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Writing Tone</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as typeof tone)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            <option value="Formal">Formal</option>
            <option value="Friendly">Friendly</option>
            <option value="Concise">Concise</option>
            <option value="Persuasive">Persuasive</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Length</label>
          <select
            value={length}
            onChange={(e) => setLength(e.target.value as typeof length)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            <option value="Short">Short</option>
            <option value="Medium">Medium</option>
            <option value="Detailed">Detailed</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Recipient (optional)</label>
          <input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="e.g., Hiring Manager, Priya"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Your Name (optional)</label>
          <input
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="e.g., Rohan Verma"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      {mode === 'reply' && (
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
            Email You Received
          </label>
          <textarea
            rows={4}
            value={incomingEmail}
            onChange={(e) => setIncomingEmail(e.target.value)}
            placeholder="Paste the email you want to reply to…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-sm text-[var(--text-primary)]"
          />
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
          {mode === 'compose' ? 'What should this email communicate?' : 'Key points for your reply'}
        </label>
        <textarea
          rows={3}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder={
            mode === 'compose'
              ? 'Example: Follow up with the client about the Q3 website redesign proposal sent last Tuesday and offer a quick 15-minute call this Thursday.'
              : 'Example: Thank them for the update, confirm Thursday at 3 PM IST works, and ask them to share the agenda.'
          }
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-sm text-[var(--text-primary)]"
        />
      </div>

      <button
        type="button"
        disabled={loading || (!purpose.trim() && !incomingEmail.trim())}
        onClick={generateEmail}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
        {loading ? 'Generating Email…' : 'Generate Email'}
      </button>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Subject Line Options</p>
            <div className="mt-2 space-y-2">
              {result.subjectLines.map((subj, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  <span>{subj}</span>
                  <button
                    type="button"
                    onClick={() => copyField(`subj-${idx}`, subj)}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400"
                  >
                    {copiedKey === `subj-${idx}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === `subj-${idx}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Generated Email</p>
              <button
                type="button"
                onClick={() => copyField('body', result.emailBody)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                {copiedKey === 'body' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'body' ? 'Copied' : 'Copy Email'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 font-sans text-sm leading-relaxed text-[var(--text-primary)]">
              {result.emailBody}
            </pre>
          </div>

          {result.alternativeReply && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Quick Short Version</p>
                <button
                  type="button"
                  onClick={() => copyField('alt', result.alternativeReply)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400"
                >
                  {copiedKey === 'alt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'alt' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {result.alternativeReply}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

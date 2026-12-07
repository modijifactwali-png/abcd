import { useMemo, useState } from 'react';
import { Copy, Trash2, ClipboardList } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

function formatDuration(minutesFloat: number): string {
  if (minutesFloat <= 0) return '0 sec';
  const totalSeconds = Math.ceil(minutesFloat * 60);
  if (totalSeconds < 60) return `${totalSeconds} sec`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return secs > 0 ? `${mins} min ${secs} sec` : `${mins} min`;
}

export function WordCounterTool() {
  const { showToast } = useToast();
  const [text, setText] = useState<string>('');

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const charsWithSpaces = text.length;
    const charsWithoutSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed
      ? trimmed
          .split(/[.!?]+(?=\s|$)/)
          .map((s) => s.trim())
          .filter(Boolean).length
      : 0;
    const paragraphs = trimmed
      ? text
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean).length
      : 0;
    const readingTime = formatDuration(words / 200);
    const speakingTime = formatDuration(words / 130);

    return {
      words,
      charsWithSpaces,
      charsWithoutSpaces,
      sentences,
      paragraphs,
      readingTime,
      speakingTime,
    };
  }, [text]);

  const handleCopyStats = async () => {
    const summary = [
      `Words: ${stats.words}`,
      `Characters (with spaces): ${stats.charsWithSpaces}`,
      `Characters (without spaces): ${stats.charsWithoutSpaces}`,
      `Sentences: ${stats.sentences}`,
      `Paragraphs: ${stats.paragraphs}`,
      `Estimated reading time: ${stats.readingTime}`,
      `Estimated speaking time: ${stats.speakingTime}`,
    ].join('\n');
    const ok = await copyTextToClipboard(summary);
    if (ok) showToast('Word count statistics copied');
  };

  const handleCopyText = async () => {
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (ok) showToast('Text copied to clipboard');
  };

  return (
    <div className="space-y-6">
      {/* Live metrics grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'Words', value: stats.words.toLocaleString('en-US'), primary: true },
          { label: 'Characters', value: stats.charsWithSpaces.toLocaleString('en-US') },
          { label: 'No Spaces', value: stats.charsWithoutSpaces.toLocaleString('en-US') },
          { label: 'Sentences', value: stats.sentences.toLocaleString('en-US') },
          { label: 'Paragraphs', value: stats.paragraphs.toLocaleString('en-US') },
          { label: 'Read Time', value: stats.readingTime },
          { label: 'Speak Time', value: stats.speakingTime },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-3"
          >
            <p className="text-[11px] font-medium text-[#64748B]">{metric.label}</p>
            <p
              className={`mt-1 font-mono text-base font-bold tabular-nums ${
                metric.primary ? 'text-[#2563EB]' : 'text-[#0F172A]'
              }`}
            >
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Text input */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label htmlFor="word-counter-input" className="text-xs font-semibold text-[#0F172A]">
            Enter or Paste Your Text
          </label>
          <span className="text-xs text-[#64748B]">Updates live as you type</span>
        </div>
        <textarea
          id="word-counter-input"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste an article, essay, email, or speech script here..."
          className="input-field min-h-[240px] resize-y leading-relaxed"
        />
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setText('')}
          disabled={!text}
          className="btn-secondary text-xs"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear Text
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyText}
            disabled={!text}
            className="btn-secondary text-xs"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Text
          </button>
          <button type="button" onClick={handleCopyStats} className="btn-primary text-xs">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Results
          </button>
        </div>
      </div>
    </div>
  );
}

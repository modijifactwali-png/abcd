import { useState } from 'react';
import { Repeat, Copy, Trash2, Download, AlertCircle } from 'lucide-react';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type SeparatorPreset = 'newline' | 'space' | 'comma' | 'none' | 'custom';

const MAX_REPETITIONS = 10_000;
const MAX_OUTPUT_CHARS = 1_000_000;
const PREVIEW_CHAR_LIMIT = 100_000;

export function TextRepeaterTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<string>('');
  const [count, setCount] = useState<string>('10');
  const [sepPreset, setSepPreset] = useState<SeparatorPreset>('newline');
  const [customSep, setCustomSep] = useState<string>(' | ');
  const [addNumbering, setAddNumbering] = useState<boolean>(false);
  const [output, setOutput] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const getSeparator = (): string => {
    switch (sepPreset) {
      case 'newline':
        return '\n';
      case 'space':
        return ' ';
      case 'comma':
        return ', ';
      case 'none':
        return '';
      case 'custom':
        return customSep;
    }
  };

  const handleRepeat = () => {
    setError(null);
    if (!source) {
      setError('Please enter text to repeat.');
      setOutput('');
      return;
    }

    const n = Number(count);
    if (!Number.isInteger(n) || n < 1) {
      setError('Repetition count must be a whole number of at least 1.');
      return;
    }
    if (n > MAX_REPETITIONS) {
      setError(
        `Maximum repetition count is ${MAX_REPETITIONS.toLocaleString('en-US')} to protect browser performance.`
      );
      return;
    }

    const sep = getSeparator();
    const avgNumberPrefix = addNumbering ? String(n).length + 2 : 0;
    const projectedSize = n * (source.length + avgNumberPrefix) + (n - 1) * sep.length;

    if (projectedSize > MAX_OUTPUT_CHARS) {
      setError(
        `Requested output (~${projectedSize.toLocaleString(
          'en-US'
        )} characters) exceeds the 1,000,000 character browser safety limit. Lower the repetition count or shorten the input.`
      );
      return;
    }

    const parts: string[] = new Array(n);
    for (let i = 0; i < n; i++) {
      parts[i] = addNumbering ? `${i + 1}. ${source}` : source;
    }
    const result = parts.join(sep);
    setOutput(result);
    showToast(`Repeated text ${n.toLocaleString('en-US')} times`);
  };

  const handleCopy = async () => {
    if (!output) return;
    const ok = await copyTextToClipboard(output);
    if (ok) showToast('Repeated text copied to clipboard');
  };

  const handleDownloadTxt = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'toolixoo-repeated-text.txt');
    showToast('Downloaded toolixoo-repeated-text.txt');
  };

  const handleClear = () => {
    setSource('');
    setOutput('');
    setError(null);
  };

  const isPreviewTruncated = output.length > PREVIEW_CHAR_LIMIT;
  const previewValue = isPreviewTruncated
    ? `${output.slice(0, PREVIEW_CHAR_LIMIT)}\n\n... [Preview truncated at 100,000 chars — Copy or Download includes all ${output.length.toLocaleString(
        'en-US'
      )} characters]`
    : output;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="repeat-source" className="block text-xs font-semibold text-[#0F172A]">
          Text to Repeat
        </label>
        <textarea
          id="repeat-source"
          rows={3}
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="Enter a word, sentence, or line to repeat..."
          className="input-field mt-1.5"
        />
      </div>

      <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-3">
          <label htmlFor="repeat-count" className="block text-xs font-semibold text-[#0F172A]">
            Repetitions (1–10,000)
          </label>
          <input
            id="repeat-count"
            type="number"
            min={1}
            max={MAX_REPETITIONS}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="input-field mt-1.5 font-mono tabular-nums"
          />
        </div>

        <div className="sm:col-span-4">
          <label htmlFor="repeat-sep" className="block text-xs font-semibold text-[#0F172A]">
            Separator
          </label>
          <select
            id="repeat-sep"
            value={sepPreset}
            onChange={(e) => setSepPreset(e.target.value as SeparatorPreset)}
            className="input-field mt-1.5"
          >
            <option value="newline">New Line</option>
            <option value="space">Single Space</option>
            <option value="comma">Comma + Space (, )</option>
            <option value="none">None (Joined)</option>
            <option value="custom">Custom Separator</option>
          </select>
        </div>

        {sepPreset === 'custom' && (
          <div className="sm:col-span-3">
            <label htmlFor="repeat-custom-sep" className="block text-xs font-semibold text-[#0F172A]">
              Custom Value
            </label>
            <input
              id="repeat-custom-sep"
              type="text"
              value={customSep}
              onChange={(e) => setCustomSep(e.target.value)}
              className="input-field mt-1.5 font-mono"
            />
          </div>
        )}

        <div className={sepPreset === 'custom' ? 'sm:col-span-2' : 'sm:col-span-5'}>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer py-2.5">
            <input
              type="checkbox"
              checked={addNumbering}
              onChange={(e) => setAddNumbering(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
            />
            Add numbering (1., 2., ...)
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={handleClear} className="btn-secondary text-xs">
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
        <button type="button" onClick={handleRepeat} className="btn-primary px-5 py-2.5">
          <Repeat className="h-4 w-4" aria-hidden="true" />
          Repeat Text
        </button>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <label htmlFor="repeat-output" className="font-semibold text-[#0F172A]">
            Output Preview
          </label>
          <span className="font-mono text-[#64748B] tabular-nums">
            {output.length.toLocaleString('en-US')} characters
          </span>
        </div>
        <textarea
          id="repeat-output"
          rows={8}
          readOnly
          value={previewValue}
          placeholder="Click Repeat Text to generate output..."
          className="input-field min-h-[200px] resize-y bg-[#F8FAFC] font-mono text-sm"
        />
      </div>

      {output && (
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={handleDownloadTxt} className="btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download TXT
          </button>
          <button type="button" onClick={handleCopy} className="btn-primary text-xs">
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Result
          </button>
        </div>
      )}
    </div>
  );
}

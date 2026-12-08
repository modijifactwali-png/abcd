import { useState } from 'react';
import {
  Braces,
  Minimize2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Copy,
  Download,
  Trash2,
  FileCode2,
} from 'lucide-react';
import { copyTextToClipboard, downloadBlob, formatBytes } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type IndentOption = '2' | '4' | 'tab';

const SAMPLE_JSON = JSON.stringify(
  {
    platform: 'Toolixoo',
    version: '1.0',
    clientSideProcessing: true,
    categories: ['Image Tools', 'PDF Tools', 'Calculators', 'Developer Tools'],
    limits: {
      maxImageMb: 25,
      maxPdfMb: 50,
    },
    contact: {
      email: 'support@toolixoo.com',
      registrationRequired: false,
    },
  },
  null,
  2
);

interface JsonErrorInfo {
  message: string;
  line?: number;
  column?: number;
}

function parseJsonError(raw: string, err: unknown): JsonErrorInfo {
  const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';

  // Extract explicit line/column if engine provides them (Firefox / Safari)
  const lineColMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(msg);
  if (lineColMatch) {
    return {
      message: msg,
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }

  // Extract character position if V8 / Chrome provides "position N"
  const posMatch = /position\s+(\d+)/i.exec(msg);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const slice = raw.slice(0, pos);
    const lines = slice.split('\n');
    return {
      message: msg,
      line: lines.length,
      column: lines[lines.length - 1].length + 1,
    };
  }

  return { message: msg };
}

export function JsonFormatterTool() {
  const { showToast } = useToast();
  const [input, setInput] = useState<string>('');
  const [indent, setIndent] = useState<IndentOption>('2');
  const [status, setStatus] = useState<
    | { type: 'idle' }
    | { type: 'valid'; summary: string }
    | { type: 'error'; info: JsonErrorInfo }
  >({ type: 'idle' });

  const getIndentSpace = () => (indent === 'tab' ? '\t' : Number(indent));

  const runAction = (action: 'format' | 'minify' | 'validate') => {
    if (!input.trim()) {
      setStatus({
        type: 'error',
        info: { message: 'Please paste or type JSON input before running validation.' },
      });
      return;
    }

    try {
      const parsed = JSON.parse(input);
      let nextText = input;
      if (action === 'format') {
        nextText = JSON.stringify(parsed, null, getIndentSpace());
        setInput(nextText);
      } else if (action === 'minify') {
        nextText = JSON.stringify(parsed);
        setInput(nextText);
      }

      const rootType = Array.isArray(parsed)
        ? `Array (${parsed.length} items)`
        : parsed === null
        ? 'Null'
        : typeof parsed === 'object'
        ? `Object (${Object.keys(parsed).length} top-level keys)`
        : typeof parsed;

      const byteSize = new TextEncoder().encode(nextText).length;
      const summary = `Valid JSON · Root: ${rootType} · ${formatBytes(byteSize)}`;
      setStatus({ type: 'valid', summary });

      if (action === 'format') showToast('JSON formatted cleanly');
      else if (action === 'minify') showToast('JSON minified');
      else showToast('JSON syntax is valid');
    } catch (err) {
      setStatus({ type: 'error', info: parseJsonError(input, err) });
    }
  };

  const handleLoadSample = () => {
    setInput(SAMPLE_JSON);
    setStatus({
      type: 'valid',
      summary: 'Sample JSON loaded · Ready to format, minify, or edit',
    });
  };

  const handleCopy = async () => {
    if (!input) return;
    const ok = await copyTextToClipboard(input);
    if (ok) showToast('JSON copied to clipboard');
  };

  const handleDownload = () => {
    if (!input) return;
    const blob = new Blob([input], { type: 'application/json;charset=utf-8' });
    downloadBlob(blob, 'formatted.json');
    showToast('Downloaded formatted.json');
  };

  const handleClear = () => {
    setInput('');
    setStatus({ type: 'idle' });
  };

  const lineCount = input ? input.split('\n').length : 0;
  const isLargePayload = input.length > 500_000 || lineCount > 10_000;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => runAction('format')}
            className="btn-primary py-2 px-3.5 text-xs"
          >
            <Braces className="h-3.5 w-3.5" aria-hidden="true" />
            Format JSON
          </button>
          <button
            type="button"
            onClick={() => runAction('minify')}
            className="btn-secondary py-2 px-3.5 text-xs"
          >
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Minify
          </button>
          <button
            type="button"
            onClick={() => runAction('validate')}
            className="btn-secondary py-2 px-3.5 text-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Validate
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="json-indent" className="text-xs font-medium text-[#475569]">
            Indent:
          </label>
          <select
            id="json-indent"
            value={indent}
            onChange={(e) => setIndent(e.target.value as IndentOption)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
          >
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
            <option value="tab">Tab</option>
          </select>

          <button type="button" onClick={handleLoadSample} className="btn-secondary py-1.5 px-3 text-xs">
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            Sample JSON
          </button>
        </div>
      </div>

      {/* Validation Status Banner */}
      {status.type === 'valid' && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-[#16A34A]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{status.summary}</span>
        </div>
      )}

      {status.type === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">
              JSON Syntax Error
              {status.info.line !== undefined && (
                <span className="ml-2 font-mono">
                  (Line {status.info.line}
                  {status.info.column !== undefined ? `, Column ${status.info.column}` : ''})
                </span>
              )}
            </p>
            <p className="mt-0.5 font-mono">{status.info.message}</p>
          </div>
        </div>
      )}

      {isLargePayload && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            Large JSON payload ({lineCount.toLocaleString('en-US')} lines · {formatBytes(input.length)}). Formatting and validation run locally and may take a moment.
          </span>
        </div>
      )}

      {/* Editor */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <label htmlFor="json-editor" className="font-semibold text-[#0F172A]">
            JSON Editor
          </label>
          <span className="font-mono text-[#64748B] tabular-nums">
            {lineCount.toLocaleString('en-US')} {lineCount === 1 ? 'line' : 'lines'} ·{' '}
            {input.length.toLocaleString('en-US')} chars
          </span>
        </div>
        <textarea
          id="json-editor"
          rows={14}
          spellCheck={false}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (status.type !== 'idle') setStatus({ type: 'idle' });
          }}
          placeholder='{"name": "Toolixoo", "active": true}'
          className={`input-field min-h-[300px] resize-y font-mono text-sm leading-relaxed ${
            status.type === 'error' ? 'input-field-error' : ''
          }`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleClear}
          disabled={!input}
          className="btn-secondary text-xs"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!input}
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .json
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!input}
            className="btn-primary text-xs"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy JSON
          </button>
        </div>
      </div>
    </div>
  );
}

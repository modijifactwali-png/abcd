import { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Trash2, AlertCircle } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type Mode = 'encode' | 'decode';
type Scope = 'component' | 'full';

export function UrlEncoderDecoderTool() {
  const { showToast } = useToast();
  const [mode, setMode] = useState<Mode>('encode');
  const [scope, setScope] = useState<Scope>('component');
  const [plusAsSpace, setPlusAsSpace] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');

  const result = useMemo(() => {
    if (!input) return { output: '', error: null as string | null };
    try {
      if (mode === 'encode') {
        let encoded =
          scope === 'component' ? encodeURIComponent(input) : encodeURI(input);
        if (plusAsSpace) {
          encoded = encoded.replace(/%20/g, '+');
        }
        return { output: encoded, error: null as string | null };
      } else {
        const prepared = plusAsSpace ? input.replace(/\+/g, ' ') : input;
        const decoded =
          scope === 'component'
            ? decodeURIComponent(prepared)
            : decodeURI(prepared);
        return { output: decoded, error: null as string | null };
      }
    } catch {
      return {
        output: '',
        error:
          'Malformed percent-encoding sequence detected (for example an incomplete "%2" or invalid "%ZZ"). Check the encoded string and try again.',
      };
    }
  }, [input, mode, scope, plusAsSpace]);

  const handleSwap = () => {
    if (!result.output) return;
    setInput(result.output);
    setMode((prev) => (prev === 'encode' ? 'decode' : 'encode'));
    showToast('Swapped input and output');
  };

  const handleCopy = async () => {
    if (!result.output) return;
    const ok = await copyTextToClipboard(result.output);
    if (ok) showToast(mode === 'encode' ? 'Encoded URL copied' : 'Decoded URL copied');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setMode('encode')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'encode'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Encode URL
            </button>
            <button
              type="button"
              onClick={() => setMode('decode')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'decode'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Decode URL
            </button>
          </div>

          <select
            aria-label="Encoding scope"
            value={scope}
            onChange={(e) => setScope(e.target.value as Scope)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
          >
            <option value="component">Component (encodeURIComponent)</option>
            <option value="full">Full URL (keep : / ? &amp; =)</option>
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={plusAsSpace}
            onChange={(e) => setPlusAsSpace(e.target.checked)}
            className="h-4 w-4 rounded accent-[#2563EB]"
          />
          Treat <code className="font-mono">+</code> as space (form query)
        </label>
      </div>

      {result.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{result.error}</span>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="url-input" className="font-semibold text-[#0F172A]">
              {mode === 'encode' ? 'Unencoded Text or URL' : 'Percent-Encoded Input'}
            </label>
            <span className="font-mono text-[#64748B] tabular-nums">
              {input.length.toLocaleString('en-US')} chars
            </span>
          </div>
          <textarea
            id="url-input"
            rows={8}
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'encode'
                ? 'e.g. https://toolixoo.app/search?q=café & tools'
                : 'e.g. https%3A%2F%2Ftoolixoo.app%2Fsearch%3Fq%3Dcaf%C3%A9%20%26%20tools'
            }
            className={`input-field min-h-[210px] resize-y font-mono text-sm ${
              result.error ? 'input-field-error' : ''
            }`}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="url-output" className="font-semibold text-[#0F172A]">
              {mode === 'encode' ? 'Encoded Output' : 'Decoded Output'}
            </label>
            <span className="font-mono text-[#64748B] tabular-nums">
              {result.output.length.toLocaleString('en-US')} chars
            </span>
          </div>
          <textarea
            id="url-output"
            rows={8}
            readOnly
            value={result.output}
            placeholder="Converted result appears live here..."
            className="input-field min-h-[210px] resize-y bg-[#F8FAFC] font-mono text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setInput('')}
          disabled={!input}
          className="btn-secondary text-xs"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSwap}
            disabled={!result.output}
            className="btn-secondary text-xs"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            Swap &amp; Flip Mode
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!result.output}
            className="btn-primary text-xs"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Output
          </button>
        </div>
      </div>
    </div>
  );
}

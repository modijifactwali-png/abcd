import { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Trash2, AlertCircle, AlertTriangle } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type Mode = 'encode' | 'decode';

function encodeUtf8ToBase64(text: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  const base64 = btoa(binary);
  if (!urlSafe) return base64;
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64ToUtf8(input: string): string {
  const trimmed = input.replace(/\s+/g, '');
  if (!trimmed) return '';
  // Normalize URL-safe variants and validate allowed alphabet
  let normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error('Input contains characters that are not valid Base64.');
  }
  const mod = normalized.length % 4;
  if (mod === 1) {
    throw new Error('Invalid Base64 length. Check for missing or truncated characters.');
  }
  if (mod > 0) {
    normalized += '='.repeat(4 - mod);
  }

  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function Base64Tool() {
  const { showToast } = useToast();
  const [mode, setMode] = useState<Mode>('encode');
  const [input, setInput] = useState<string>('');
  const [urlSafe, setUrlSafe] = useState<boolean>(false);

  const result = useMemo(() => {
    if (!input) return { output: '', error: null as string | null };
    if (input.length > 2_000_000) {
      return { output: '', error: 'Input exceeds 2,000,000 character browser safety limit.' };
    }
    try {
      const output =
        mode === 'encode'
          ? encodeUtf8ToBase64(input, urlSafe)
          : decodeBase64ToUtf8(input);
      return { output, error: null as string | null };
    } catch (err) {
      return {
        output: '',
        error:
          err instanceof Error
            ? err.message
            : 'Could not decode Base64 string. Verify the input is valid UTF-8 Base64.',
      };
    }
  }, [input, mode, urlSafe]);

  const handleSwap = () => {
    if (!result.output) return;
    setInput(result.output);
    setMode((prev) => (prev === 'encode' ? 'decode' : 'encode'));
    showToast('Swapped input and output');
  };

  const handleCopy = async () => {
    if (!result.output) return;
    const ok = await copyTextToClipboard(result.output);
    if (ok) showToast(mode === 'encode' ? 'Base64 copied' : 'Decoded text copied');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('encode')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'encode'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Encode to Base64
          </button>
          <button
            type="button"
            onClick={() => setMode('decode')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'decode'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Decode Base64
          </button>
        </div>

        {mode === 'encode' ? (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={urlSafe}
              onChange={(e) => setUrlSafe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
            />
            URL-safe Base64 (- and _, no padding)
          </label>
        ) : (
          <span className="text-xs text-[#64748B]">
            Auto-accepts both standard (<code className="font-mono">+/=</code>) and URL-safe (<code className="font-mono">-_</code>) Base64
          </span>
        )}
      </div>

      {input.length > 500_000 && !result.error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            Large input ({input.length.toLocaleString('en-US')} characters). Conversion runs locally in your browser; maximum safe limit is 2,000,000 characters.
          </span>
        </div>
      )}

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
            <label htmlFor="b64-input" className="font-semibold text-[#0F172A]">
              {mode === 'encode' ? 'Plain Text (UTF-8)' : 'Base64 Input'}
            </label>
            <span className="font-mono text-[#64748B] tabular-nums">
              {input.length.toLocaleString('en-US')} chars
            </span>
          </div>
          <textarea
            id="b64-input"
            rows={8}
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'encode'
                ? 'Enter text, JSON, or Unicode characters (e.g. Café — 日本語)...'
                : 'Paste a Base64 string (e.g. SGVsbG8gVE9PTE9SQSE=)...'
            }
            className={`input-field min-h-[210px] resize-y font-mono text-sm ${
              result.error ? 'input-field-error' : ''
            }`}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="b64-output" className="font-semibold text-[#0F172A]">
              {mode === 'encode' ? 'Base64 Output' : 'Decoded UTF-8 Text'}
            </label>
            <span className="font-mono text-[#64748B] tabular-nums">
              {result.output.length.toLocaleString('en-US')} chars
            </span>
          </div>
          <textarea
            id="b64-output"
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

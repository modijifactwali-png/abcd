import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Download, RefreshCw, Upload, Monitor, Tablet, Smartphone } from 'lucide-react';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';
import { md5Hex, shaHex } from '../../lib/cryptoHash';
import { useToast } from '../../lib/toast';

/* ============================================================================
 * 7. UUID Generator
 * ==========================================================================*/
function generateUuidV4(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function UuidGeneratorTool() {
  const { showToast } = useToast();
  const [count, setCount] = useState('5');
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, () => generateUuidV4()));

  const regenerate = (nOverride?: number) => {
    const n = Math.max(1, Math.min(100, nOverride ?? (parseInt(count, 10) || 1)));
    setUuids(Array.from({ length: n }, () => generateUuidV4()));
  };

  const formatted = useMemo(() => {
    return uuids.map((u) => {
      let val = noHyphens ? u.replace(/-/g, '') : u;
      if (uppercase) val = val.toUpperCase();
      return val;
    });
  }, [uuids, uppercase, noHyphens]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="uuid-cnt" className="block text-xs font-medium text-[#64748B] mb-1">Quantity (1–100)</label>
          <input
            id="uuid-cnt"
            type="number"
            min="1"
            max="100"
            value={count}
            onChange={(e) => {
              setCount(e.target.value);
              const parsed = parseInt(e.target.value, 10);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) regenerate(parsed);
            }}
            className="w-24 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm font-mono tabular-nums"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-[#475569] pb-2 cursor-pointer">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
          Uppercase
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-[#475569] pb-2 cursor-pointer">
          <input type="checkbox" checked={noHyphens} onChange={(e) => setNoHyphens(e.target.checked)} />
          Remove hyphens
        </label>
        <button
          type="button"
          onClick={() => regenerate()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Generate UUID v4
        </button>
        <button
          type="button"
          onClick={async () => {
            await copyTextToClipboard(formatted.join('\n'));
            showToast(`Copied ${formatted.length} UUIDs.`, 'success');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          Copy All
        </button>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] divide-y divide-[#F1F5F9] overflow-hidden bg-[#FFFFFF] max-h-96 overflow-y-auto">
        {formatted.map((id, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-2.5 text-sm font-mono hover:bg-[#F8FAFC]">
            <span className="text-[#0F172A] break-all">{id}</span>
            <button
              type="button"
              onClick={async () => {
                await copyTextToClipboard(id);
                showToast('UUID copied.', 'success');
              }}
              className="ml-3 shrink-0 text-xs font-sans font-semibold text-[#2563EB] cursor-pointer"
            >
              Copy
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. Hash Generator (MD5, SHA-1, SHA-256, SHA-384, SHA-512)
 * ==========================================================================*/
interface HashSet {
  md5: string;
  sha1: string;
  sha256: string;
  sha384: string;
  sha512: string;
}

export function HashGeneratorTool() {
  const { showToast } = useToast();
  const [text, setText] = useState('Hello Toolixoo');
  const [fileName, setFileName] = useState<string | null>(null);
  const [uppercase, setUppercase] = useState(false);
  const [hashes, setHashes] = useState<HashSet>({ md5: '', sha1: '', sha256: '', sha384: '', sha512: '' });

  const computeFromBytes = async (bytes: Uint8Array) => {
    const [sha1, sha256, sha384, sha512] = await Promise.all([
      shaHex('SHA-1', bytes),
      shaHex('SHA-256', bytes),
      shaHex('SHA-384', bytes),
      shaHex('SHA-512', bytes),
    ]);
    setHashes({ md5: md5Hex(bytes), sha1, sha256, sha384, sha512 });
  };

  useEffect(() => {
    if (fileName) return;
    const bytes = new TextEncoder().encode(text);
    void computeFromBytes(bytes);
  }, [text, fileName]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(`${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
    const buf = new Uint8Array(await file.arrayBuffer());
    await computeFromBytes(buf);
    showToast(`Computed hashes for ${file.name}.`, 'success');
  };

  const rows: { label: string; value: string }[] = [
    { label: 'MD5 (128-bit)', value: hashes.md5 },
    { label: 'SHA-1 (160-bit)', value: hashes.sha1 },
    { label: 'SHA-256 (256-bit)', value: hashes.sha256 },
    { label: 'SHA-384 (384-bit)', value: hashes.sha384 },
    { label: 'SHA-512 (512-bit)', value: hashes.sha512 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Hash a Local File
            <input type="file" onChange={handleFile} className="hidden" />
          </label>
          {fileName && (
            <button
              type="button"
              onClick={() => setFileName(null)}
              className="text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              Switch back to text ({fileName})
            </button>
          )}
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
          Uppercase hex
        </label>
      </div>

      {!fileName && (
        <div>
          <label htmlFor="hg-in" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Input Text</label>
          <textarea id="hg-in" rows={4} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
      )}

      <div className="space-y-2.5">
        {rows.map((row) => {
          const val = uppercase ? row.value.toUpperCase() : row.value;
          return (
            <div key={row.label} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-[#475569]">{row.label}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(val);
                    showToast(`${row.label} copied.`, 'success');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
              <p className="text-xs font-mono text-[#0F172A] break-all select-all">{val || '—'}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. Unix Timestamp Converter
 * ==========================================================================*/
export function UnixTimestampTool() {
  const { showToast } = useToast();
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 16));

  useEffect(() => {
    const id = window.setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);

  const parsedTs = useMemo(() => {
    if (!tsInput.trim()) return { status: 'empty' as const };
    const n = Number(tsInput.trim());
    if (!Number.isFinite(n)) return { status: 'error' as const, error: 'Enter a valid numeric Unix timestamp.' };
    const isMs = Math.abs(n) > 1e11;
    const ms = isMs ? n : n * 1000;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return { status: 'error' as const, error: 'Timestamp out of valid date range.' };
    return {
      status: 'ok' as const,
      unitDetected: isMs ? 'Milliseconds' : 'Seconds',
      utc: d.toUTCString(),
      iso: d.toISOString(),
      local: d.toLocaleString(),
    };
  }, [tsInput]);

  const parsedDate = useMemo(() => {
    if (!dateInput) return null;
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return null;
    return { sec: Math.floor(d.getTime() / 1000), ms: d.getTime() };
  }, [dateInput]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Current Unix Epoch Time (Live)</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">{nowSec}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await copyTextToClipboard(String(nowSec));
            showToast('Current Unix timestamp copied.', 'success');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
          Copy Now
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#0F172A]">Unix Timestamp → Human Date</h3>
          <input
            type="text"
            aria-label="Unix timestamp"
            value={tsInput}
            onChange={(e) => setTsInput(e.target.value)}
            placeholder="e.g. 1735689600"
            className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono tabular-nums"
          />
          {parsedTs.status === 'error' && <p className="text-xs text-[#DC2626]">{parsedTs.error}</p>}
          {parsedTs.status === 'ok' && (
            <div className="space-y-2 text-xs font-mono bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
              <div><span className="text-[#64748B] font-sans">Detected: </span>{parsedTs.unitDetected}</div>
              <div><span className="text-[#64748B] font-sans">UTC: </span>{parsedTs.utc}</div>
              <div><span className="text-[#64748B] font-sans">ISO 8601: </span>{parsedTs.iso}</div>
              <div><span className="text-[#64748B] font-sans">Local: </span>{parsedTs.local}</div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#0F172A]">Human Date → Unix Timestamp</h3>
          <input
            type="datetime-local"
            aria-label="Date and time"
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm font-mono"
          />
          {parsedDate && (
            <div className="space-y-2 text-xs font-mono bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
              <div className="flex justify-between items-center">
                <span><span className="text-[#64748B] font-sans">Seconds: </span><strong>{parsedDate.sec}</strong></span>
                <button type="button" onClick={() => copyTextToClipboard(String(parsedDate.sec)).then(() => showToast('Seconds copied.', 'success'))} className="text-[#2563EB] font-sans font-semibold cursor-pointer">Copy</button>
              </div>
              <div className="flex justify-between items-center">
                <span><span className="text-[#64748B] font-sans">Milliseconds: </span><strong>{parsedDate.ms}</strong></span>
                <button type="button" onClick={() => copyTextToClipboard(String(parsedDate.ms)).then(() => showToast('Milliseconds copied.', 'success'))} className="text-[#2563EB] font-sans font-semibold cursor-pointer">Copy</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 10. Regex Tester
 * ==========================================================================*/
interface RegexMatchInfo {
  index: number;
  text: string;
  groups: string[];
}

export function RegexTesterTool() {
  const [pattern, setPattern] = useState('([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})');
  const [flags, setFlags] = useState('g');
  const [testText, setTestText] = useState('Contact support@toolixoo.app or billing@example.org for assistance.');

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  const result = useMemo(() => {
    if (!pattern) return { status: 'empty' as const };
    try {
      const safeFlags = flags.includes('g') ? flags : `${flags}g`;
      const re = new RegExp(pattern, safeFlags);
      const matches: RegexMatchInfo[] = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(testText)) !== null && guard < 500) {
        guard++;
        matches.push({ index: m.index, text: m[0], groups: m.slice(1) });
        if (m[0].length === 0) re.lastIndex++;
        if (!flags.includes('g')) break;
      }

      const segments: { text: string; matched: boolean }[] = [];
      let cursor = 0;
      for (const hit of matches) {
        if (hit.index > cursor) segments.push({ text: testText.slice(cursor, hit.index), matched: false });
        segments.push({ text: hit.text, matched: true });
        cursor = hit.index + hit.text.length;
      }
      if (cursor < testText.length) segments.push({ text: testText.slice(cursor), matched: false });

      return { status: 'ok' as const, matches, segments };
    } catch (err) {
      return { status: 'error' as const, error: err instanceof Error ? err.message : 'Invalid regular expression' };
    }
  }, [pattern, flags, testText]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-3">
          <label htmlFor="rx-pat" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">Regular Expression</label>
          <input id="rx-pat" type="text" value={pattern} onChange={(e) => setPattern(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
        </div>
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">Flags</span>
          <div className="flex gap-1.5">
            {['g', 'i', 'm', 's', 'u'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => toggleFlag(f)}
                className={`w-9 h-10 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                  flags.includes(f) ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { label: 'Email', p: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})' },
          { label: 'URL', p: 'https?:\\/\\/[\\w.-]+(?:\\/[\\w./?%&=-]*)?' },
          { label: 'ISO Date', p: '\\b\\d{4}-\\d{2}-\\d{2}\\b' },
          { label: 'Hex Color', p: '#(?:[0-9a-fA-F]{3}){1,2}\\b' },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => setPattern(preset.p)}
            className="px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            Preset: {preset.label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="rx-test" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">Test String</label>
        <textarea id="rx-test" rows={5} value={testText} onChange={(e) => setTestText(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-sm font-mono text-[#0F172A]" />
      </div>

      {result.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-mono text-[#DC2626]">{result.error}</div>
      )}

      {result.status === 'ok' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="flex justify-between text-xs font-semibold text-[#475569] mb-2">
              <span>Match Highlight Preview</span>
              <span className="font-mono text-[#2563EB]">{result.matches.length} {result.matches.length === 1 ? 'match' : 'matches'}</span>
            </div>
            <div className="font-mono text-sm whitespace-pre-wrap break-words leading-relaxed text-[#0F172A]">
              {result.segments.map((seg, idx) =>
                seg.matched ? (
                  <mark key={idx} className="bg-[#DBEAFE] text-[#1E3A8A] rounded px-0.5">{seg.text}</mark>
                ) : (
                  <span key={idx}>{seg.text}</span>
                )
              )}
            </div>
          </div>

          {result.matches.length > 0 && (
            <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
              <table className="w-full text-xs text-left font-mono">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3.5 py-2">#</th>
                    <th className="px-3.5 py-2">Index</th>
                    <th className="px-3.5 py-2">Match</th>
                    <th className="px-3.5 py-2">Capture Groups</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-[#FFFFFF]">
                  {result.matches.map((m, i) => (
                    <tr key={i}>
                      <td className="px-3.5 py-2 text-[#64748B]">{i + 1}</td>
                      <td className="px-3.5 py-2 text-[#64748B]">{m.index}</td>
                      <td className="px-3.5 py-2 text-[#0F172A] font-semibold">{m.text}</td>
                      <td className="px-3.5 py-2 text-[#475569]">{m.groups.length > 0 ? m.groups.join(' | ') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 11. JWT Decoder
 * ==========================================================================*/
function decodeBase64Url(segment: string): string {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(segment.length / 4) * 4, '=');
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEwNDgiLCJuYW1lIjoiQWxleCBNb3JnYW4iLCJyb2xlIjoiZWRpdG9yIiwiaWF0IjoxNzM1Njg5NjAwLCJleHAiOjE4OTM0NTYwMDB9.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

export function JwtDecoderTool() {
  const { showToast } = useToast();
  const [token, setToken] = useState(SAMPLE_JWT);

  const decoded = useMemo(() => {
    const clean = token.trim();
    if (!clean) return { status: 'empty' as const };
    const parts = clean.split('.');
    if (parts.length !== 3) {
      return { status: 'error' as const, error: 'A standard JWT must contain exactly 3 dot-separated Base64URL parts (header.payload.signature).' };
    }
    try {
      const headerObj = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
      const payloadObj = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
      const nowSec = Math.floor(Date.now() / 1000);
      const exp = typeof payloadObj.exp === 'number' ? payloadObj.exp : null;
      const iat = typeof payloadObj.iat === 'number' ? payloadObj.iat : null;
      const expired = exp !== null ? nowSec > exp : null;
      return {
        status: 'ok' as const,
        headerJson: JSON.stringify(headerObj, null, 2),
        payloadJson: JSON.stringify(payloadObj, null, 2),
        signature: parts[2],
        expDate: exp ? new Date(exp * 1000).toUTCString() : null,
        iatDate: iat ? new Date(iat * 1000).toUTCString() : null,
        expired,
      };
    } catch {
      return { status: 'error' as const, error: 'Unable to decode Base64URL JSON segments. Check that the token is intact.' };
    }
  }, [token]);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="jwt-in" className="block text-sm font-medium text-[#0F172A] mb-1.5">Encoded JWT Token (Decoded Locally Only)</label>
        <textarea id="jwt-in" rows={4} value={token} onChange={(e) => setToken(e.target.value)} spellCheck={false} className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-xs font-mono text-[#0F172A] break-all focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]" />
      </div>

      {decoded.status === 'error' && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">{decoded.error}</div>
      )}

      {decoded.status === 'ok' && (
        <div className="space-y-4">
          {(decoded.expDate || decoded.iatDate) && (
            <div className="flex flex-wrap gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
              {decoded.iatDate && <span>Issued At (iat): <strong className="font-mono text-[#0F172A]">{decoded.iatDate}</strong></span>}
              {decoded.expDate && (
                <span>
                  Expires (exp): <strong className={`font-mono ${decoded.expired ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>{decoded.expDate} ({decoded.expired ? 'Expired' : 'Active'})</strong>
                </span>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">Header</span>
                <button type="button" onClick={() => copyTextToClipboard(decoded.headerJson).then(() => showToast('Header copied.', 'success'))} className="text-xs font-semibold text-[#2563EB] cursor-pointer">Copy</button>
              </div>
              <pre className="p-4 text-xs font-mono text-[#0F172A] overflow-x-auto">{decoded.headerJson}</pre>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">Payload</span>
                <button type="button" onClick={() => copyTextToClipboard(decoded.payloadJson).then(() => showToast('Payload copied.', 'success'))} className="text-xs font-semibold text-[#2563EB] cursor-pointer">Copy</button>
              </div>
              <pre className="p-4 text-xs font-mono text-[#0F172A] overflow-x-auto">{decoded.payloadJson}</pre>
            </div>
          </div>

          <p className="text-xs text-[#64748B]">
            Note: Decoding inspects Base64URL claims without verifying the cryptographic signature secret. Never paste production secrets into untrusted websites.
          </p>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 12. HTML Preview Editor
 * ==========================================================================*/
const DEFAULT_HTML_PREVIEW = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
    .box { max-width: 480px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; }
    h1 { margin: 0 0 8px; font-size: 22px; color: #2563eb; }
    p { margin: 0; line-height: 1.6; color: #475569; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Live HTML Preview</h1>
    <p>Edit the HTML and CSS on the left to see changes update immediately inside the sandboxed preview.</p>
  </div>
</body>
</html>`;

export function HtmlPreviewEditorTool() {
  const { showToast } = useToast();
  const [code, setCode] = useState(DEFAULT_HTML_PREVIEW);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const frameWidth = viewport === 'desktop' ? '100%' : viewport === 'tablet' ? '768px' : '375px';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button type="button" onClick={() => setViewport('desktop')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${viewport === 'desktop' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
            <Monitor className="w-3.5 h-3.5" /> Desktop
          </button>
          <button type="button" onClick={() => setViewport('tablet')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${viewport === 'tablet' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
            <Tablet className="w-3.5 h-3.5" /> Tablet
          </button>
          <button type="button" onClick={() => setViewport('mobile')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${viewport === 'mobile' ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0]' : 'text-[#64748B]'}`}>
            <Smartphone className="w-3.5 h-3.5" /> Mobile
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(code);
              showToast('HTML copied.', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(new Blob([code], { type: 'text/html' }), 'preview.html')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download .html
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="hpe-code" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">HTML / CSS Code</label>
          <textarea
            id="hpe-code"
            rows={16}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 text-xs font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">Sandboxed Live Preview</span>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-2 h-[388px] overflow-auto flex justify-center">
            <iframe
              title="HTML live preview"
              sandbox="allow-scripts"
              srcDoc={code}
              style={{ width: frameWidth }}
              className="h-full bg-[#FFFFFF] rounded-lg border border-[#E2E8F0] transition-all"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

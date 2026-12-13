import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCode2,
  XCircle,
} from 'lucide-react';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';

/* =========================================================================
   24. CSV TO JSON CONVERTER
   ========================================================================= */
const SAMPLE_CSV = `id,name,role,salary_usd,active
1,Aarav Patel,Frontend Engineer,95000,true
2,"Meera Nair",Product Designer,102000,true
3,"Kabir, Singh",Data Analyst,84000,false`;

function parseCsvRows(input: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function coerceValue(raw: string, autoTypes: boolean): unknown {
  const trimmed = raw.trim();
  if (!autoTypes) return trimmed;
  if (trimmed === '') return '';
  if (trimmed.toLowerCase() === 'true') return true;
  if (trimmed.toLowerCase() === 'false') return false;
  if (trimmed.toLowerCase() === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

export function CsvToJsonTool() {
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [delimiter, setDelimiter] = useState<'auto' | ',' | ';' | '\t'>('auto');
  const [hasHeader, setHasHeader] = useState(true);
  const [autoTypes, setAutoTypes] = useState(true);
  const [minify, setMinify] = useState(false);
  const [copied, setCopied] = useState(false);

  const resolvedDelimiter = useMemo(() => {
    if (delimiter !== 'auto') return delimiter;
    const firstLine = csv.split(/\r?\n/)[0] || '';
    const counts = [',', ';', '\t'].map((d) => ({ d, c: firstLine.split(d).length - 1 }));
    counts.sort((a, b) => b.c - a.c);
    return counts[0].c > 0 ? counts[0].d : ',';
  }, [csv, delimiter]);

  const { jsonText, rowCount, colCount, error } = useMemo(() => {
    try {
      const rows = parseCsvRows(csv, resolvedDelimiter);
      if (rows.length === 0) return { jsonText: '[]', rowCount: 0, colCount: 0, error: '' };
      const maxCols = Math.max(...rows.map((r) => r.length));
      let data: unknown;
      if (hasHeader) {
        const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
        data = rows.slice(1).map((r) => {
          const obj: Record<string, unknown> = {};
          headers.forEach((h, idx) => {
            obj[h] = coerceValue(r[idx] ?? '', autoTypes);
          });
          return obj;
        });
      } else {
        data = rows.map((r) => r.map((c) => coerceValue(c, autoTypes)));
      }
      const str = JSON.stringify(data, null, minify ? 0 : 2);
      JSON.parse(str); // validate
      return {
        jsonText: str,
        rowCount: hasHeader ? Math.max(0, rows.length - 1) : rows.length,
        colCount: maxCols,
        error: '',
      };
    } catch (e) {
      return { jsonText: '', rowCount: 0, colCount: 0, error: e instanceof Error ? e.message : 'Invalid CSV.' };
    }
  }, [csv, resolvedDelimiter, hasHeader, autoTypes, minify]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 font-semibold hover:border-blue-500">
            <FileCode2 className="h-3.5 w-3.5" />
            Upload .CSV
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setCsv(await f.text());
              }}
              className="hidden"
            />
          </label>
          <select
            value={delimiter}
            onChange={(e) => setDelimiter(e.target.value as typeof delimiter)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5"
          >
            <option value="auto">Auto delimiter ({resolvedDelimiter === '\t' ? 'Tab' : resolvedDelimiter})</option>
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (TSV)</option>
          </select>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} className="accent-blue-600" />
            First row is header
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={autoTypes} onChange={(e) => setAutoTypes(e.target.checked)} className="accent-blue-600" />
            Parse numbers/booleans
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={minify} onChange={(e) => setMinify(e.target.checked)} className="accent-blue-600" />
            Minify
          </label>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(jsonText);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy JSON'}
          </button>
          <button
            type="button"
            onClick={() =>
              downloadBlob(new Blob([jsonText], { type: 'application/json;charset=utf-8' }), 'converted.json')
            }
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Download .JSON
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">CSV Input</label>
          <textarea
            rows={13}
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">Validated JSON Output</span>
            <span className="text-[var(--text-muted)]">
              {rowCount} records • {colCount} columns
            </span>
          </div>
          <textarea
            readOnly
            rows={13}
            value={jsonText}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

/* =========================================================================
   25. XML FORMATTER & VALIDATOR
   ========================================================================= */
const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?><catalog><tool id="101"><name>XML Formatter</name><category>Developer</category><free>true</free></tool></catalog>`;

function formatXmlString(xml: string, indentUnit: string): string {
  const cleaned = xml.replace(/>\s*</g, '><').trim();
  const tokens = cleaned.replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n');
  let depth = 0;
  const lines: string[] = [];

  for (const raw of tokens) {
    const token = raw.trim();
    if (!token) continue;
    const isClosing = /^<\/.+>/.test(token);
    const isSelfClosing = /\/>$/.test(token) || /^<\?.*\?>$/.test(token) || /^<!/.test(token);
    const isInlinePair = /^<[^/!?][^>]*>[^<]+<\/[^>]+>$/.test(token);

    if (isClosing) depth = Math.max(0, depth - 1);
    lines.push(`${indentUnit.repeat(depth)}${token}`);
    if (!isClosing && !isSelfClosing && !isInlinePair && /^<[^/!?]/.test(token)) {
      depth++;
    }
  }
  return lines.join('\n');
}

export function XmlFormatterTool() {
  const [xml, setXml] = useState(SAMPLE_XML);
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [output, setOutput] = useState(() => formatXmlString(SAMPLE_XML, '  '));
  const [copied, setCopied] = useState(false);

  const validation = useMemo(() => {
    if (!xml.trim()) return { valid: false, message: 'Enter XML content to validate.' };
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'application/xml');
    const errNode = doc.querySelector('parsererror');
    if (errNode) {
      return { valid: false, message: (errNode.textContent || 'Invalid XML syntax').replace(/\s+/g, ' ').trim() };
    }
    return { valid: true, message: 'Valid well-formed XML document.' };
  }, [xml]);

  const indentStr = indent === 'tab' ? '\t' : indent === '4' ? '    ' : '  ';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={indent}
            onChange={(e) => setIndent(e.target.value as typeof indent)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs"
          >
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
            <option value="tab">Tab Indent</option>
          </select>
          <button
            type="button"
            onClick={() => setOutput(formatXmlString(xml, indentStr))}
            className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Format / Beautify
          </button>
          <button
            type="button"
            onClick={() => setOutput(xml.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim())}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold"
          >
            Minify
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(output);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(new Blob([output], { type: 'application/xml;charset=utf-8' }), 'formatted.xml')}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> .XML
          </button>
        </div>
      </div>

      <div
        className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
          validation.valid
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
            : 'border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-300'
        }`}
      >
        {validation.valid ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
        <span>{validation.message}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Raw XML</label>
          <textarea
            rows={13}
            value={xml}
            onChange={(e) => setXml(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Formatted Output</label>
          <textarea
            readOnly
            rows={13}
            value={output}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   26. SQL FORMATTER & BEAUTIFIER
   ========================================================================= */
const SAMPLE_SQL = `select u.id, u.full_name, count(o.id) as total_orders, sum(o.amount) as revenue from users u inner join orders o on o.user_id = u.id where o.status = 'completed' and o.created_at >= '2026-01-01' group by u.id, u.full_name having sum(o.amount) > 500 order by revenue desc limit 25;`;

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'JOIN', 'ON',
  'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'GROUP', 'BY', 'HAVING', 'ORDER', 'ASC', 'DESC',
  'LIMIT', 'OFFSET', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE',
  'ALTER', 'DROP', 'DISTINCT', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'BETWEEN',
  'LIKE', 'EXISTS', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX',
]);

function beautifySql(raw: string, indent: string, uppercase: boolean): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';

  const kw = (word: string) => (uppercase ? word.toUpperCase() : word.toLowerCase());

  // Normalize major multi-word and single-word SQL clauses onto new lines
  let formatted = collapsed
    .replace(/\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|OFFSET|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|UNION ALL|UNION|INNER JOIN|LEFT JOIN|RIGHT JOIN|FULL JOIN|CROSS JOIN|JOIN)\b/gi, (m) => `\n${kw(m)}`)
    .replace(/\b(AND|OR)\b/gi, (m) => `\n${indent}${kw(m)}`)
    .replace(/,\s*/g, `,\n${indent}`)
    .replace(/\b(AS|ON|IN|IS|NOT|NULL|ASC|DESC|DISTINCT|CASE|WHEN|THEN|ELSE|END|BETWEEN|LIKE|EXISTS)\b/gi, (m) => kw(m))
    .trim();

  // Indent SELECT columns cleanly
  formatted = formatted.replace(/^((?:SELECT|select))\s+/gm, `$1\n${indent}`);
  return formatted;
}

export function SqlFormatterTool() {
  const [sql, setSql] = useState(SAMPLE_SQL);
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [uppercase, setUppercase] = useState(true);
  const [mode, setMode] = useState<'beautify' | 'minify'>('beautify');
  const [copied, setCopied] = useState(false);

  const indentStr = indent === 'tab' ? '\t' : indent === '4' ? '    ' : '  ';
  const result = useMemo(
    () => (mode === 'minify' ? sql.replace(/\s+/g, ' ').trim() : beautifySql(sql, indentStr, uppercase)),
    [sql, indentStr, uppercase, mode]
  );

  // Safe React syntax highlighting (no dangerouslySetInnerHTML)
  const renderHighlighted = (code: string) =>
    code.split(/(\s+|'[^']*'|\b\d+(?:\.\d+)?\b|[(),;])/g).map((tok, i) => {
      if (!tok) return null;
      if (tok.startsWith("'")) {
        return <span key={i} className="text-emerald-600 dark:text-emerald-400">{tok}</span>;
      }
      if (/^\d+(\.\d+)?$/.test(tok)) {
        return <span key={i} className="text-amber-600 dark:text-amber-400">{tok}</span>;
      }
      if (SQL_KEYWORDS.has(tok.toUpperCase())) {
        return <span key={i} className="font-bold text-blue-600 dark:text-blue-400">{tok}</span>;
      }
      return <span key={i}>{tok}</span>;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setMode('beautify')}
            className={`rounded-lg px-3 py-1.5 font-semibold ${
              mode === 'beautify' ? 'bg-blue-600 text-white' : 'border border-[var(--border)] bg-[var(--surface-elevated)]'
            }`}
          >
            Beautify
          </button>
          <button
            type="button"
            onClick={() => setMode('minify')}
            className={`rounded-lg px-3 py-1.5 font-semibold ${
              mode === 'minify' ? 'bg-blue-600 text-white' : 'border border-[var(--border)] bg-[var(--surface-elevated)]'
            }`}
          >
            Minify
          </button>
          <select
            value={indent}
            onChange={(e) => setIndent(e.target.value as typeof indent)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5"
          >
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
            <option value="tab">Tab</option>
          </select>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="accent-blue-600" />
            UPPERCASE keywords
          </label>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(result);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy SQL'}
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(new Blob([result], { type: 'text/sql;charset=utf-8' }), 'query.sql')}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> .SQL
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">SQL Query Input</label>
          <textarea
            rows={12}
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Formatted & Highlighted SQL</label>
          <pre className="h-[268px] overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
            {renderHighlighted(result)}
          </pre>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   27. CRON EXPRESSION GENERATOR
   ========================================================================= */
const CRON_PRESETS = [
  { label: 'Every 5 minutes', expr: '*/5 * * * *' },
  { label: 'Every hour (on :00)', expr: '0 * * * *' },
  { label: 'Daily at midnight', expr: '0 0 * * *' },
  { label: 'Weekdays at 9:00 AM', expr: '0 9 * * 1-5' },
  { label: 'Every Sunday at 2:30 AM', expr: '30 2 * * 0' },
  { label: '1st of every month', expr: '0 0 1 * *' },
];

function matchCronField(expr: string, value: number, min: number, max: number): boolean {
  const parts = expr.split(',');
  for (const raw of parts) {
    const part = raw.trim();
    if (part === '*') return true;
    if (part.includes('/')) {
      const [base, stepStr] = part.split('/');
      const step = Number(stepStr);
      if (!step || step <= 0) continue;
      if (base === '*') {
        if ((value - min) % step === 0) return true;
      } else if (base.includes('-')) {
        const [a, b] = base.split('-').map(Number);
        if (value >= a && value <= b && (value - a) % step === 0) return true;
      } else {
        const start = Number(base);
        if (value >= start && (value - start) % step === 0) return true;
      }
    } else if (part.includes('-')) {
      const [a, b] = part.split('-').map(Number);
      if (value >= Math.max(min, a) && value <= Math.min(max, b)) return true;
    } else if (Number(part) === value) {
      return true;
    }
  }
  return false;
}

function describeCron(min: string, hour: string, dom: string, month: string, dow: string): string {
  const bits: string[] = [];
  if (min === '*' && hour === '*') bits.push('Every minute');
  else if (min.startsWith('*/') && hour === '*') bits.push(`Every ${min.slice(2)} minutes`);
  else if (hour === '*') bits.push(`At minute ${min} past every hour`);
  else if (hour.startsWith('*/')) bits.push(`At minute ${min} every ${hour.slice(2)} hours`);
  else bits.push(`At ${hour.padStart(2, '0')}:${min.padStart(2, '0')}`);

  if (dom !== '*') bits.push(`on day ${dom} of the month`);
  if (month !== '*') bits.push(`in month ${month}`);
  if (dow !== '*') {
    const names: Record<string, string> = {
      '0': 'Sunday', '1': 'Monday', '2': 'Tuesday', '3': 'Wednesday',
      '4': 'Thursday', '5': 'Friday', '6': 'Saturday', '1-5': 'Monday through Friday', '0,6': 'weekends',
    };
    bits.push(`on ${names[dow] || `weekday ${dow}`}`);
  }
  return bits.join(', ') + '.';
}

export function CronExpressionGeneratorTool() {
  const [minute, setMinute] = useState('0');
  const [hour, setHour] = useState('9');
  const [dom, setDom] = useState('*');
  const [month, setMonth] = useState('*');
  const [dow, setDow] = useState('1-5');
  const [copied, setCopied] = useState(false);

  const expression = `${minute} ${hour} ${dom} ${month} ${dow}`;

  const applyPreset = (expr: string) => {
    const [m, h, d, mo, dw] = expr.split(' ');
    setMinute(m);
    setHour(h);
    setDom(d);
    setMonth(mo);
    setDow(dw);
  };

  const nextRuns = useMemo(() => {
    const runs: Date[] = [];
    const cursor = new Date();
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);

    let guard = 0;
    while (runs.length < 8 && guard < 120_000) {
      guard++;
      if (
        matchCronField(month, cursor.getMonth() + 1, 1, 12) &&
        matchCronField(dom, cursor.getDate(), 1, 31) &&
        matchCronField(dow, cursor.getDay(), 0, 6) &&
        matchCronField(hour, cursor.getHours(), 0, 23) &&
        matchCronField(minute, cursor.getMinutes(), 0, 59)
      ) {
        runs.push(new Date(cursor.getTime()));
      }
      cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return runs;
  }, [minute, hour, dom, month, dow]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
            Generated Cron Expression
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tracking-wider text-[var(--text-primary)]">
            {expression}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{describeCron(minute, hour, dom, month, dow)}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await copyTextToClipboard(expression);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied Expression' : 'Copy Cron'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          { label: 'Minute (0-59)', value: minute, set: setMinute },
          { label: 'Hour (0-23)', value: hour, set: setHour },
          { label: 'Day / Month (1-31)', value: dom, set: setDom },
          { label: 'Month (1-12)', value: month, set: setMonth },
          { label: 'Day / Week (0-6)', value: dow, set: setDow },
        ].map((f) => (
          <div key={f.label}>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">{f.label}</label>
            <input
              value={f.value}
              onChange={(e) => f.set(e.target.value.trim() || '*')}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-center font-mono text-sm font-bold text-[var(--text-primary)]"
            />
          </div>
        ))}
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">Common Schedule Presets</p>
        <div className="flex flex-wrap gap-2">
          {CRON_PRESETS.map((p) => (
            <button
              key={p.expr}
              type="button"
              onClick={() => applyPreset(p.expr)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-blue-500 hover:text-[var(--text-primary)]"
            >
              {p.label} <span className="ml-1 font-mono text-[11px] text-blue-600 dark:text-blue-400">({p.expr})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
          <Clock className="h-3.5 w-3.5" /> Next 8 Scheduled Executions (Local Time)
        </p>
        {nextRuns.length === 0 ? (
          <p className="text-xs text-amber-600">No upcoming runs found for this expression syntax.</p>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {nextRuns.map((d, i) => (
              <div
                key={i}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              >
                {d.toLocaleString(undefined, {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   28. COLOR CONTRAST CHECKER (WCAG 2.1 AA / AAA)
   ========================================================================= */
function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function suggestAccessibleForeground(bg: string): string[] {
  const candidates = ['#0f172a', '#1e293b', '#1d4ed8', '#ffffff', '#f8fafc', '#fef08a', '#bae6fd'];
  return candidates.filter((c) => contrastRatio(c, bg) >= 4.5).slice(0, 4);
}

export function ColorContrastCheckerTool() {
  const [fg, setFg] = useState('#1d4ed8');
  const [bg, setBg] = useState('#ffffff');

  const ratio = contrastRatio(fg, bg);
  const suggestions = suggestAccessibleForeground(bg);

  const checks = [
    { label: 'WCAG AA Normal Text', req: '4.5:1', pass: ratio >= 4.5 },
    { label: 'WCAG AAA Normal Text', req: '7.0:1', pass: ratio >= 7.0 },
    { label: 'WCAG AA Large Text (18pt+)', req: '3.0:1', pass: ratio >= 3.0 },
    { label: 'WCAG AA UI & Icons', req: '3.0:1', pass: ratio >= 3.0 },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Foreground (Text) Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={fg}
              onChange={(e) => setFg(e.target.value)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border)]"
            />
            <input
              value={fg}
              onChange={(e) => setFg(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-sm uppercase text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="flex items-end justify-center">
          <button
            type="button"
            onClick={() => {
              setFg(bg);
              setBg(fg);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-blue-500"
          >
            <ArrowLeftRight className="h-4 w-4" /> Swap Colors
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Background Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border)]"
            />
            <input
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-sm uppercase text-[var(--text-primary)]"
            />
          </div>
        </div>
      </div>

      {/* Live Preview + Ratio */}
      <div className="grid gap-4 md:grid-cols-3">
        <div
          style={{ backgroundColor: bg, color: fg }}
          className="flex flex-col justify-center rounded-2xl border border-[var(--border)] p-6 md:col-span-2"
        >
          <p className="text-2xl font-extrabold tracking-tight">Accessible Typography Preview</p>
          <p className="mt-2 text-sm leading-relaxed">
            The quick brown fox jumps over the lazy dog. Good contrast ensures everyone can read body copy, buttons,
            and form controls effortlessly across desktop and mobile displays.
          </p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Contrast Ratio</p>
          <p className="mt-2 text-4xl font-extrabold text-[var(--text-primary)]">{ratio.toFixed(2)}:1</p>
          <span
            className={`mt-2 rounded-lg px-2.5 py-1 text-xs font-bold ${
              ratio >= 7
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : ratio >= 4.5
                  ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                  : 'bg-red-500/15 text-red-700 dark:text-red-300'
            }`}
          >
            {ratio >= 7 ? 'AAA Excellent' : ratio >= 4.5 ? 'AA Pass' : 'Below AA'}
          </span>
        </div>
      </div>

      {/* Compliance Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {checks.map((c) => (
          <div
            key={c.label}
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5"
          >
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">{c.label}</p>
              <p className="text-[11px] text-[var(--text-muted)]">Min {c.req}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                c.pass
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/15 text-red-700 dark:text-red-300'
              }`}
            >
              {c.pass ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
              {c.pass ? 'PASS' : 'FAIL'}
            </span>
          </div>
        ))}
      </div>

      {/* Accessible Suggestions */}
      {suggestions.length > 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
            Accessible Foreground Suggestions for {bg.toUpperCase()}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFg(c)}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-mono font-semibold"
              >
                <span className="h-4 w-4 rounded border border-black/15" style={{ backgroundColor: c }} />
                {c.toUpperCase()} ({contrastRatio(c, bg).toFixed(1)}:1)
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

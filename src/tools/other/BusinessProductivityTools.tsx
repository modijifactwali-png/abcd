import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';
import { sanitizeWinAnsi } from '../../lib/pdfDocBuilder';
import {
  formatTimeZoneSnapshot,
  WORLD_COUNTRIES_AZ,
} from '../../data/worldCountriesTimezones';

/* =========================================================================
   29. PROFESSIONAL INVOICE GENERATOR (PDF EXPORT)
   ========================================================================= */
interface InvoiceItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

const CURRENCIES = [
  { code: 'USD', symbol: '$', pdfPrefix: '$' },
  { code: 'INR', symbol: '₹', pdfPrefix: 'Rs. ' },
  { code: 'EUR', symbol: '€', pdfPrefix: 'EUR ' },
  { code: 'GBP', symbol: '£', pdfPrefix: 'GBP ' },
];

export function InvoiceGeneratorTool() {
  const [businessName, setBusinessName] = useState('Toolixoo Studio LLC');
  const [businessDetails, setBusinessDetails] = useState('120 Market Street, Suite 400\nSan Francisco, CA\nbilling@example.com');
  const [clientName, setClientName] = useState('Acme Digital Pvt. Ltd.');
  const [clientDetails, setClientDetails] = useState('42 Residency Road\nBengaluru 560025\naccounts@acme.example');
  const [invoiceNo, setInvoiceNo] = useState('INV-2026-0042');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10));
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [taxPercent, setTaxPercent] = useState(18);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [notes, setNotes] = useState('Thank you for your business. Please complete payment via bank transfer within 14 days.');
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: 'i-1', description: 'UI/UX Product Design & Prototype', qty: 1, rate: 1200 },
    { id: 'i-2', description: 'Frontend Engineering Sprint (Hours)', qty: 15, rate: 85 },
  ]);
  const [exporting, setExporting] = useState(false);

  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const subtotal = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
  const discountAmt = (subtotal * Math.max(0, discountPercent)) / 100;
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxAmt = (taxable * Math.max(0, taxPercent)) / 100;
  const grandTotal = taxable + taxAmt;

  const fmt = (n: number) => `${currency.symbol}${n.toFixed(2)}`;
  const fmtPdf = (n: number) => `${currency.pdfPrefix}${n.toFixed(2)}`;

  const exportInvoicePdf = async () => {
    setExporting(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]);
      const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const { width, height } = page.getSize();
      const m = 44;
      let y = height - m;

      // Top accent bar
      page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: rgb(0.14, 0.39, 0.92) });

      // Header left: Business
      page.drawText(sanitizeWinAnsi(businessName || 'Invoice'), {
        x: m,
        y: y - 18,
        size: 18,
        font: bold,
        color: rgb(0.06, 0.09, 0.16),
      });
      // Header right: INVOICE badge
      const invTitle = 'INVOICE';
      const invW = bold.widthOfTextAtSize(invTitle, 22);
      page.drawText(invTitle, {
        x: width - m - invW,
        y: y - 18,
        size: 22,
        font: bold,
        color: rgb(0.14, 0.39, 0.92),
      });

      y -= 34;
      const bizLines = businessDetails.split('\n').filter(Boolean);
      bizLines.forEach((line, idx) => {
        page.drawText(sanitizeWinAnsi(line), {
          x: m,
          y: y - idx * 13,
          size: 9.5,
          font: regular,
          color: rgb(0.35, 0.4, 0.48),
        });
      });

      const metaRows = [
        `Invoice #: ${invoiceNo}`,
        `Issue Date: ${issueDate}`,
        `Due Date: ${dueDate}`,
      ];
      metaRows.forEach((line, idx) => {
        const clean = sanitizeWinAnsi(line);
        const w = regular.widthOfTextAtSize(clean, 9.5);
        page.drawText(clean, {
          x: width - m - w,
          y: y - idx * 13,
          size: 9.5,
          font: idx === 0 ? bold : regular,
          color: rgb(0.15, 0.19, 0.27),
        });
      });

      y -= Math.max(bizLines.length, metaRows.length) * 13 + 22;

      // Bill To Box
      page.drawRectangle({ x: m, y: y - 64, width: width - m * 2, height: 64, color: rgb(0.96, 0.97, 0.99) });
      page.drawText('BILL TO', { x: m + 12, y: y - 16, size: 8.5, font: bold, color: rgb(0.4, 0.45, 0.54) });
      page.drawText(sanitizeWinAnsi(clientName), { x: m + 12, y: y - 30, size: 11, font: bold, color: rgb(0.06, 0.09, 0.16) });
      clientDetails
        .split('\n')
        .filter(Boolean)
        .slice(0, 2)
        .forEach((line, idx) => {
          page.drawText(sanitizeWinAnsi(line), {
            x: m + 12,
            y: y - 44 - idx * 12,
            size: 9,
            font: regular,
            color: rgb(0.3, 0.35, 0.43),
          });
        });

      y -= 86;

      // Table Header
      page.drawRectangle({ x: m, y: y - 24, width: width - m * 2, height: 24, color: rgb(0.14, 0.39, 0.92) });
      page.drawText('DESCRIPTION', { x: m + 10, y: y - 16, size: 9, font: bold, color: rgb(1, 1, 1) });
      page.drawText('QTY', { x: width - m - 190, y: y - 16, size: 9, font: bold, color: rgb(1, 1, 1) });
      page.drawText('RATE', { x: width - m - 135, y: y - 16, size: 9, font: bold, color: rgb(1, 1, 1) });
      page.drawText('AMOUNT', { x: width - m - 68, y: y - 16, size: 9, font: bold, color: rgb(1, 1, 1) });
      y -= 24;

      // Items
      items.forEach((it, idx) => {
        const rowH = 26;
        if (idx % 2 === 1) {
          page.drawRectangle({ x: m, y: y - rowH, width: width - m * 2, height: rowH, color: rgb(0.98, 0.98, 0.99) });
        }
        page.drawText(sanitizeWinAnsi(it.description).slice(0, 54), {
          x: m + 10,
          y: y - 17,
          size: 9.5,
          font: regular,
          color: rgb(0.1, 0.14, 0.2),
        });
        page.drawText(String(it.qty), { x: width - m - 190, y: y - 17, size: 9.5, font: regular, color: rgb(0.15, 0.19, 0.27) });
        page.drawText(fmtPdf(it.rate), { x: width - m - 135, y: y - 17, size: 9.5, font: regular, color: rgb(0.15, 0.19, 0.27) });
        page.drawText(fmtPdf(it.qty * it.rate), { x: width - m - 68, y: y - 17, size: 9.5, font: bold, color: rgb(0.06, 0.09, 0.16) });
        y -= rowH;
      });

      y -= 18;
      // Totals Box right-aligned
      const sumX = width - m - 210;
      const drawSummaryLine = (label: string, val: string, isTotal = false) => {
        page.drawText(label, {
          x: sumX,
          y: y - 12,
          size: isTotal ? 11.5 : 9.5,
          font: isTotal ? bold : regular,
          color: isTotal ? rgb(0.06, 0.09, 0.16) : rgb(0.35, 0.4, 0.48),
        });
        const vw = (isTotal ? bold : regular).widthOfTextAtSize(val, isTotal ? 11.5 : 9.5);
        page.drawText(val, {
          x: width - m - vw,
          y: y - 12,
          size: isTotal ? 11.5 : 9.5,
          font: isTotal ? bold : regular,
          color: isTotal ? rgb(0.14, 0.39, 0.92) : rgb(0.1, 0.14, 0.2),
        });
        y -= isTotal ? 24 : 17;
      };

      drawSummaryLine('Subtotal', fmtPdf(subtotal));
      if (discountPercent > 0) drawSummaryLine(`Discount (${discountPercent}%)`, `-${fmtPdf(discountAmt)}`);
      if (taxPercent > 0) drawSummaryLine(`Tax (${taxPercent}%)`, fmtPdf(taxAmt));
      page.drawLine({ start: { x: sumX, y: y + 4 }, end: { x: width - m, y: y + 4 }, thickness: 1, color: rgb(0.8, 0.84, 0.88) });
      y -= 4;
      drawSummaryLine('TOTAL DUE', fmtPdf(grandTotal), true);

      if (notes.trim()) {
        y -= 18;
        page.drawText('NOTES & PAYMENT TERMS', { x: m, y, size: 8.5, font: bold, color: rgb(0.4, 0.45, 0.54) });
        y -= 14;
        page.drawText(sanitizeWinAnsi(notes).slice(0, 110), {
          x: m,
          y,
          size: 9,
          font: regular,
          color: rgb(0.3, 0.35, 0.43),
        });
      }

      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `${(invoiceNo || 'invoice').replace(/[^a-zA-Z0-9-_]/g, '-')}.pdf`
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Editor */}
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Your Business Name</label>
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Bill To (Client Name)</label>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Business Address / Email</label>
            <textarea
              rows={3}
              value={businessDetails}
              onChange={(e) => setBusinessDetails(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Client Address / Email</label>
            <textarea
              rows={3}
              value={clientDetails}
              onChange={(e) => setClientDetails(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 text-xs"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Invoice #</label>
            <input
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Currency</label>
            <select
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Issue Date</label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">Line Items</p>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [...prev, { id: `i-${Date.now()}`, description: '', qty: 1, rate: 0 }])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <Plus className="h-3.5 w-3.5" /> Add Item
            </button>
          </div>
          {items.map((it) => (
            <div key={it.id} className="grid grid-cols-12 gap-2">
              <input
                placeholder="Item description"
                value={it.description}
                onChange={(e) =>
                  setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, description: e.target.value } : x)))
                }
                className="col-span-6 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                min={0}
                value={it.qty}
                onChange={(e) =>
                  setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, qty: Number(e.target.value) || 0 } : x)))
                }
                className="col-span-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1.5 text-xs"
              />
              <input
                type="number"
                min={0}
                value={it.rate}
                onChange={(e) =>
                  setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, rate: Number(e.target.value) || 0 } : x)))
                }
                className="col-span-3 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1.5 text-xs"
              />
              <button
                type="button"
                disabled={items.length === 1}
                onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                className="col-span-1 flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-red-500 disabled:opacity-30"
                aria-label="Remove item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Tax / GST (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={taxPercent}
              onChange={(e) => setTaxPercent(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Discount (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Payment Notes / Bank Details</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 text-xs"
          />
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={exportInvoicePdf}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Download Professional PDF Invoice
        </button>
      </div>

      {/* Live Invoice Preview */}
      <div className="rounded-2xl border border-[var(--border)] bg-white p-6 text-slate-900 shadow-sm">
        <div className="-mx-6 -mt-6 mb-5 h-2 rounded-t-2xl bg-blue-600" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{businessName || 'Your Business'}</h2>
            <p className="mt-1 whitespace-pre-line text-xs text-slate-500">{businessDetails}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold tracking-tight text-blue-600">INVOICE</p>
            <p className="mt-1 text-xs font-semibold text-slate-800">{invoiceNo}</p>
            <p className="text-[11px] text-slate-500">Issued: {issueDate}</p>
            <p className="text-[11px] text-slate-500">Due: {dueDate}</p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bill To</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900">{clientName}</p>
          <p className="whitespace-pre-line text-xs text-slate-600">{clientDetails}</p>
        </div>

        <table className="mt-5 w-full text-left text-xs">
          <thead>
            <tr className="bg-blue-600 text-white">
              <th className="rounded-l-lg px-3 py-2 font-semibold">Description</th>
              <th className="px-2 py-2 text-right font-semibold">Qty</th>
              <th className="px-2 py-2 text-right font-semibold">Rate</th>
              <th className="rounded-r-lg px-3 py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.map((it) => (
              <tr key={it.id}>
                <td className="px-3 py-2.5 text-slate-800">{it.description || '—'}</td>
                <td className="px-2 py-2.5 text-right text-slate-600">{it.qty}</td>
                <td className="px-2 py-2.5 text-right text-slate-600">{fmt(it.rate)}</td>
                <td className="px-3 py-2.5 text-right font-semibold text-slate-900">{fmt(it.qty * it.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 ml-auto max-w-xs space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{fmt(subtotal)}</span>
          </div>
          {discountPercent > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Discount ({discountPercent}%)</span>
              <span>-{fmt(discountAmt)}</span>
            </div>
          )}
          {taxPercent > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Tax ({taxPercent}%)</span>
              <span>{fmt(taxAmt)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
            <span>Total Due</span>
            <span className="text-blue-600">{fmt(grandTotal)}</span>
          </div>
        </div>

        {notes && (
          <div className="mt-6 border-t border-slate-200 pt-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Notes</p>
            <p className="mt-1 text-xs text-slate-600">{notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   30. TIME ZONE MEETING PLANNER (LIVE SECONDS + A-Z COUNTRIES + DST ENGINE)
   ========================================================================= */

function getZoneHour(date: Date, timeZone: string): number {
  return formatTimeZoneSnapshot(date, timeZone, true, false).hour24;
}

export function TimeZoneMeetingPlannerTool() {
  const [now, setNow] = useState(() => new Date());
  const [liveMode, setLiveMode] = useState(true);
  const [use24h, setUse24h] = useState(false);
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [utcHour, setUtcHour] = useState(() => new Date().getUTCHours());
  const [utcMinute, setUtcMinute] = useState(() => Math.floor(new Date().getUTCMinutes() / 15) * 15);
  const [zones, setZones] = useState<string[]>([
    'Asia/Kolkata',
    'Europe/London',
    'America/New_York',
    'America/Los_Angeles',
  ]);
  const [addZone, setAddZone] = useState('Asia/Singapore');
  const [copied, setCopied] = useState(false);

  // Real-time ticking seconds every 1000ms
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const uniqueCountryZones = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ id: string; label: string; shortName: string }> = [];
    for (const c of WORLD_COUNTRIES_AZ) {
      if (seen.has(c.tz)) continue;
      seen.add(c.tz);
      list.push({
        id: c.tz,
        label: `${c.country} (${c.capital})`,
        shortName: c.country,
      });
    }
    list.push({ id: 'UTC', label: 'UTC (Coordinated Universal Time)', shortName: 'UTC' });
    return list;
  }, []);

  const selectedInstant = useMemo(() => {
    if (liveMode) return now;
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, utcHour, utcMinute, now.getUTCSeconds()));
  }, [liveMode, now, dateStr, utcHour, utcMinute]);

  const activeUtcHour = liveMode ? now.getUTCHours() : utcHour;
  const activeUtcMin = liveMode ? now.getUTCMinutes() : utcMinute;
  const activeUtcSec = now.getUTCSeconds();

  const availableToAdd = useMemo(
    () => uniqueCountryZones.filter((z) => !zones.includes(z.id)),
    [uniqueCountryZones, zones]
  );

  const selectedAddValue = availableToAdd.some((z) => z.id === addZone)
    ? addZone
    : (availableToAdd[0]?.id ?? '');

  const inviteSummary = useMemo(() => {
    const labelDate = liveMode ? now.toISOString().slice(0, 10) : dateStr;
    const lines = [`Meeting Time Comparison (${labelDate}):`];
    zones.forEach((tz) => {
      const info = formatTimeZoneSnapshot(selectedInstant, tz, use24h, true);
      const label = uniqueCountryZones.find((z) => z.id === tz)?.label || tz;
      lines.push(`• ${label}: ${info.time} ${info.tzShort} (${info.day})`);
    });
    return lines.join('\n');
  }, [zones, selectedInstant, dateStr, liveMode, now, use24h, uniqueCountryZones]);

  const switchToCustom = (nextHour: number, nextMinute = utcMinute) => {
    setLiveMode(false);
    setUtcHour(nextHour);
    setUtcMinute(nextMinute);
  };

  return (
    <div className="space-y-5">
      {/* Mode + Clock Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
          <button
            type="button"
            onClick={() => {
              const cur = new Date();
              setLiveMode(true);
              setDateStr(cur.toISOString().slice(0, 10));
              setUtcHour(cur.getUTCHours());
              setUtcMinute(cur.getUTCMinutes());
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              liveMode
                ? 'bg-blue-600 text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Live Real-Time
          </button>
          <button
            type="button"
            onClick={() => setLiveMode(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !liveMode
                ? 'bg-blue-600 text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Plan Custom Time
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-muted)]">
            UTC {String(activeUtcHour).padStart(2, '0')}:{String(activeUtcMin).padStart(2, '0')}:
            {String(activeUtcSec).padStart(2, '0')}
          </span>
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
            <button
              type="button"
              onClick={() => setUse24h(false)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                !use24h ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              12h
            </button>
            <button
              type="button"
              onClick={() => setUse24h(true)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                use24h ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              24h
            </button>
          </div>
        </div>
      </div>

      {/* Controls Strip */}
      <div className="grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Meeting Date</label>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => {
              setDateStr(e.target.value);
              setLiveMode(false);
            }}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
            Meeting Time (UTC:{' '}
            <span className="font-mono tabular-nums">
              {String(activeUtcHour).padStart(2, '0')}:{String(activeUtcMin).padStart(2, '0')}:
              {String(activeUtcSec).padStart(2, '0')}
            </span>
            )
          </label>
          <div className="flex gap-2">
            <input
              type="range"
              min={0}
              max={23}
              value={activeUtcHour}
              onChange={(e) => switchToCustom(Number(e.target.value))}
              className="flex-1 accent-blue-600"
            />
            <select
              value={Math.floor(activeUtcMin / 15) * 15}
              onChange={(e) => switchToCustom(activeUtcHour, Number(e.target.value))}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1.5 font-mono text-xs tabular-nums"
            >
              <option value={0}>:00</option>
              <option value={15}>:15</option>
              <option value={30}>:30</option>
              <option value={45}>:45</option>
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
            Add Country A–Z ({availableToAdd.length})
          </label>
          <div className="flex gap-2">
            <select
              value={selectedAddValue}
              onChange={(e) => setAddZone(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              {availableToAdd.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                if (selectedAddValue && !zones.includes(selectedAddValue)) {
                  setZones((prev) => [...prev, selectedAddValue]);
                }
              }}
              className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Selected Time Cards with Real-Time Ticking Seconds */}
      <div className="grid gap-3 sm:grid-cols-2">
        {zones.map((tz) => {
          const info = formatTimeZoneSnapshot(selectedInstant, tz, use24h, true);
          const liveNowInfo = formatTimeZoneSnapshot(now, tz, use24h, true);
          const localHr = info.hour24;
          const status =
            localHr >= 9 && localHr < 18
              ? { label: 'Working Hours', cls: 'text-emerald-600 dark:text-emerald-400' }
              : localHr >= 7 && localHr < 21
                ? { label: 'Extended Hours', cls: 'text-amber-600 dark:text-amber-400' }
                : { label: 'Night / Off Hours', cls: 'text-[var(--text-muted)]' };
          const label = uniqueCountryZones.find((z) => z.id === tz)?.label || tz;

          return (
            <div
              key={tz}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <p className="truncate text-xs font-bold text-[var(--text-primary)]">{label}</p>
                </div>
                <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                  {info.time}{' '}
                  <span className="font-sans text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {info.tzShort}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {info.day} · DST adjusted
                  {!liveMode && (
                    <span className="ml-1.5 font-mono tabular-nums text-[var(--text-secondary)]">
                      · Live now: {liveNowInfo.time}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`text-[11px] font-semibold whitespace-nowrap ${status.cls}`}>
                  {status.label}
                </span>
                {zones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setZones((prev) => prev.filter((z) => z !== tz))}
                    className="text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                    aria-label="Remove timezone"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 24-Hour Visual Overlap Picker */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            Click any hour column to pick the best global overlap
          </p>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(inviteSummary);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Invite Times' : 'Copy Meeting Summary'}
          </button>
        </div>
        <div className="min-w-[680px] space-y-1.5">
          {zones.map((tz) => {
            const [y, m, d] = dateStr.split('-').map(Number);
            const rowLabel = uniqueCountryZones.find((z) => z.id === tz)?.shortName || tz.split('/')[1]?.replace('_', ' ') || tz;
            return (
              <div key={tz} className="flex items-center gap-2">
                <span className="w-32 shrink-0 truncate text-[11px] font-semibold text-[var(--text-secondary)]">
                  {rowLabel}
                </span>
                <div className="grid flex-1 grid-cols-[repeat(24,minmax(0,1fr))] gap-0.5">
                  {Array.from({ length: 24 }, (_, h) => {
                    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, h, 0, 0));
                    const localH = getZoneHour(dt, tz);
                    const isSelected = h === activeUtcHour;
                    const bgCls =
                      localH >= 9 && localH < 18
                        ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                        : localH >= 7 && localH < 21
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                          : 'bg-[var(--surface-muted)] text-[var(--text-muted)]';
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => switchToCustom(h)}
                        title={`${rowLabel}: ${localH}:00`}
                        className={`rounded py-1.5 text-center font-mono text-[10px] font-semibold tabular-nums transition cursor-pointer ${bgCls} ${
                          isSelected ? 'ring-2 ring-blue-600' : ''
                        }`}
                      >
                        {localH}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

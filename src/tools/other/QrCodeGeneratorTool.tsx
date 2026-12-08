import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, RotateCcw, AlertTriangle, AlertCircle } from 'lucide-react';
import { downloadDataUrl } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type QrType = 'url' | 'text' | 'wifi' | 'email' | 'phone' | 'contact';
type EcLevel = 'L' | 'M' | 'Q' | 'H';

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linear = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = hexLuminance(fg);
  const l2 = hexLuminance(bg);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

function escapeWifi(val: string): string {
  return val.replace(/([\\;,:"])/g, '\\$1');
}

export function QrCodeGeneratorTool() {
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [qrType, setQrType] = useState<QrType>('url');
  // Payloads
  const [urlVal, setUrlVal] = useState('https://toolixoo.com');
  const [textVal, setTextVal] = useState('Hello from Toolixoo');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [phoneVal, setPhoneVal] = useState('');

  const [contactName, setContactName] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactUrl, setContactUrl] = useState('');

  // Appearance
  const [fgColor, setFgColor] = useState('#0F172A');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [size, setSize] = useState<number>(512);
  const [ecLevel, setEcLevel] = useState<EcLevel>('M');
  const [renderError, setRenderError] = useState<string | null>(null);

  const payload = useMemo(() => {
    switch (qrType) {
      case 'url':
        return urlVal.trim();
      case 'text':
        return textVal;
      case 'wifi': {
        if (!wifiSsid.trim()) return '';
        const pwdPart = wifiSecurity === 'nopass' ? '' : `P:${escapeWifi(wifiPassword)};`;
        return `WIFI:T:${wifiSecurity};S:${escapeWifi(wifiSsid.trim())};${pwdPart}H:${
          wifiHidden ? 'true' : 'false'
        };;`;
      }
      case 'email': {
        if (!emailTo.trim()) return '';
        const params = new URLSearchParams();
        if (emailSubject.trim()) params.set('subject', emailSubject.trim());
        if (emailBody.trim()) params.set('body', emailBody.trim());
        const qs = params.toString();
        return `mailto:${emailTo.trim()}${qs ? `?${qs}` : ''}`;
      }
      case 'phone': {
        const cleaned = phoneVal.trim();
        return cleaned ? `tel:${cleaned}` : '';
      }
      case 'contact': {
        if (!contactName.trim() && !contactPhone.trim() && !contactEmail.trim()) return '';
        const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
        if (contactName.trim()) lines.push(`FN:${contactName.trim()}`);
        if (contactOrg.trim()) lines.push(`ORG:${contactOrg.trim()}`);
        if (contactPhone.trim()) lines.push(`TEL;TYPE=CELL:${contactPhone.trim()}`);
        if (contactEmail.trim()) lines.push(`EMAIL:${contactEmail.trim()}`);
        if (contactUrl.trim()) lines.push(`URL:${contactUrl.trim()}`);
        lines.push('END:VCARD');
        return lines.join('\n');
      }
    }
  }, [
    qrType,
    urlVal,
    textVal,
    wifiSsid,
    wifiPassword,
    wifiSecurity,
    wifiHidden,
    emailTo,
    emailSubject,
    emailBody,
    phoneVal,
    contactName,
    contactOrg,
    contactPhone,
    contactEmail,
    contactUrl,
  ]);

  const lowContrast = useMemo(() => contrastRatio(fgColor, bgColor) < 3.5, [fgColor, bgColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!payload) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setRenderError(null);
      return;
    }

    let cancelled = false;
    QRCode.toCanvas(
      canvas,
      payload,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: { dark: fgColor, light: bgColor },
      },
      (err) => {
        if (cancelled) return;
        if (err) {
          setRenderError('Input is too long or invalid for a QR code. Try shortening the text.');
        } else {
          setRenderError(null);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [payload, fgColor, bgColor, size, ecLevel]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !payload || renderError) return;
    const dataUrl = canvas.toDataURL('image/png');
    downloadDataUrl(dataUrl, `toolixoo-qr-${qrType}.png`);
    showToast(`Downloaded toolixoo-qr-${qrType}.png`);
  };

  const handleReset = () => {
    setUrlVal('https://toolixoo.com');
    setTextVal('');
    setWifiSsid('');
    setWifiPassword('');
    setWifiSecurity('WPA');
    setWifiHidden(false);
    setEmailTo('');
    setEmailSubject('');
    setEmailBody('');
    setPhoneVal('');
    setContactName('');
    setContactOrg('');
    setContactPhone('');
    setContactEmail('');
    setContactUrl('');
    setFgColor('#0F172A');
    setBgColor('#FFFFFF');
    setSize(512);
    setEcLevel('M');
    setRenderError(null);
  };

  const TABS: Array<{ id: QrType; label: string }> = [
    { id: 'url', label: 'URL' },
    { id: 'text', label: 'Text' },
    { id: 'wifi', label: 'Wi-Fi' },
    { id: 'email', label: 'Email' },
    { id: 'phone', label: 'Phone' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div className="space-y-6">
      {/* QR Type Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1.5">
        {TABS.map((tab) => {
          const active = qrType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQrType(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Form & Customization */}
        <div className="space-y-5 lg:col-span-7">
          {qrType === 'url' && (
            <div>
              <label htmlFor="qr-url" className="block text-xs font-semibold text-[#0F172A]">
                Website URL
              </label>
              <input
                id="qr-url"
                type="url"
                value={urlVal}
                onChange={(e) => setUrlVal(e.target.value)}
                placeholder="https://example.com"
                className="input-field mt-1.5"
              />
            </div>
          )}

          {qrType === 'text' && (
            <div>
              <label htmlFor="qr-text" className="block text-xs font-semibold text-[#0F172A]">
                Plain Text Content
              </label>
              <textarea
                id="qr-text"
                rows={4}
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                placeholder="Enter text, note, or instructions..."
                className="input-field mt-1.5"
              />
            </div>
          )}

          {qrType === 'wifi' && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="qr-ssid" className="block text-xs font-semibold text-[#0F172A]">
                  Network Name (SSID)
                </label>
                <input
                  id="qr-ssid"
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="OfficeGuestWiFi"
                  className="input-field mt-1.5"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="qr-wifi-sec" className="block text-xs font-semibold text-[#0F172A]">
                    Encryption
                  </label>
                  <select
                    id="qr-wifi-sec"
                    value={wifiSecurity}
                    onChange={(e) =>
                      setWifiSecurity(e.target.value as 'WPA' | 'WEP' | 'nopass')
                    }
                    className="input-field mt-1.5"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (No Password)</option>
                  </select>
                </div>
                {wifiSecurity !== 'nopass' && (
                  <div>
                    <label htmlFor="qr-wifi-pass" className="block text-xs font-semibold text-[#0F172A]">
                      Password
                    </label>
                    <input
                      id="qr-wifi-pass"
                      type="text"
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      placeholder="Enter Wi-Fi password"
                      className="input-field mt-1.5 font-mono"
                    />
                  </div>
                )}
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                Hidden network
              </label>
            </div>
          )}

          {qrType === 'email' && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="qr-email-to" className="block text-xs font-semibold text-[#0F172A]">
                  Recipient Email
                </label>
                <input
                  id="qr-email-to"
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="hello@example.com"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="qr-email-sub" className="block text-xs font-semibold text-[#0F172A]">
                  Subject (Optional)
                </label>
                <input
                  id="qr-email-sub"
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Quick inquiry"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="qr-email-body" className="block text-xs font-semibold text-[#0F172A]">
                  Message Body (Optional)
                </label>
                <textarea
                  id="qr-email-body"
                  rows={3}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>
            </div>
          )}

          {qrType === 'phone' && (
            <div>
              <label htmlFor="qr-phone" className="block text-xs font-semibold text-[#0F172A]">
                Phone Number (include country code)
              </label>
              <input
                id="qr-phone"
                type="tel"
                value={phoneVal}
                onChange={(e) => setPhoneVal(e.target.value)}
                placeholder="+1 555 019 2834"
                className="input-field mt-1.5 font-mono"
              />
            </div>
          )}

          {qrType === 'contact' && (
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="qr-c-name" className="block text-xs font-semibold text-[#0F172A]">
                  Full Name
                </label>
                <input
                  id="qr-c-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="qr-c-org" className="block text-xs font-semibold text-[#0F172A]">
                  Organization
                </label>
                <input
                  id="qr-c-org"
                  type="text"
                  value={contactOrg}
                  onChange={(e) => setContactOrg(e.target.value)}
                  placeholder="Northstar Studio"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="qr-c-phone" className="block text-xs font-semibold text-[#0F172A]">
                  Phone
                </label>
                <input
                  id="qr-c-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+1 555 010 9900"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="qr-c-email" className="block text-xs font-semibold text-[#0F172A]">
                  Email
                </label>
                <input
                  id="qr-c-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="qr-c-url" className="block text-xs font-semibold text-[#0F172A]">
                  Website
                </label>
                <input
                  id="qr-c-url"
                  type="url"
                  value={contactUrl}
                  onChange={(e) => setContactUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="input-field mt-1.5"
                />
              </div>
            </div>
          )}

          {/* Style Controls */}
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qr-fg" className="block text-xs font-semibold text-[#0F172A]">
                Foreground Color
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  id="qr-fg"
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
                <span className="font-mono text-xs text-[#475569]">{fgColor.toUpperCase()}</span>
              </div>
            </div>

            <div>
              <label htmlFor="qr-bg" className="block text-xs font-semibold text-[#0F172A]">
                Background Color
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  id="qr-bg"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
                <span className="font-mono text-xs text-[#475569]">{bgColor.toUpperCase()}</span>
              </div>
            </div>

            <div>
              <label htmlFor="qr-size" className="block text-xs font-semibold text-[#0F172A]">
                PNG Size
              </label>
              <select
                id="qr-size"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="input-field mt-1.5 text-sm"
              >
                <option value={256}>256 × 256 px</option>
                <option value={512}>512 × 512 px (Recommended)</option>
                <option value={768}>768 × 768 px</option>
                <option value={1024}>1024 × 1024 px (Print)</option>
              </select>
            </div>

            <div>
              <label htmlFor="qr-ec" className="block text-xs font-semibold text-[#0F172A]">
                Error Correction
              </label>
              <select
                id="qr-ec"
                value={ecLevel}
                onChange={(e) => setEcLevel(e.target.value as EcLevel)}
                className="input-field mt-1.5 text-sm"
              >
                <option value="L">Low (7%)</option>
                <option value="M">Medium (15%)</option>
                <option value="Q">Quartile (25%)</option>
                <option value="H">High (30%)</option>
              </select>
            </div>
          </div>

          {lowContrast && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                Low color contrast detected. For reliable phone scanning, pick a dark foreground and a light background.
              </span>
            </div>
          )}

          {renderError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{renderError}</span>
            </div>
          )}
        </div>

        {/* Right: Live QR Preview */}
        <div className="flex flex-col items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 lg:col-span-5">
          <p className="text-xs font-semibold text-[#475569]">Live QR Code Preview</p>

          <div className="my-5 flex h-64 w-64 items-center justify-center rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <canvas
              ref={canvasRef}
              className={`max-h-full max-w-full ${payload && !renderError ? 'block' : 'hidden'}`}
            />
            {(!payload || renderError) && (
              <p className="px-4 text-center text-xs text-[#64748B]">
                Fill in the fields on the left to generate a scannable QR code.
              </p>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!payload || Boolean(renderError)}
              className="btn-primary w-full py-2.5"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PNG ({size}×{size})
            </button>
            <button type="button" onClick={handleReset} className="btn-secondary w-full py-2 text-xs">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Fields
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Monitor,
  Play,
  RotateCw,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
} from 'lucide-react';
import { copyTextToClipboard, downloadBlob } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

type EditorTab = 'html' | 'css' | 'js';
type DeviceType = 'android' | 'ios' | 'tablet' | 'desktop';
type Orientation = 'portrait' | 'landscape';

interface ConsoleEntry {
  id: number;
  level: 'log' | 'info' | 'warn' | 'error';
  message: string;
  time: string;
}

interface StarterTemplate {
  id: string;
  label: string;
  html: string;
  css: string;
  js: string;
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'mobile-app',
    label: 'Mobile App UI',
    html: `<div class="app">
  <header class="app-header">
    <h1>Quick Utilities</h1>
    <p>Live HTML, CSS &amp; JS Mobile Preview</p>
    <input id="search" type="search" placeholder="Search tools..." autocomplete="off" />
  </header>

  <main class="cards" id="cardList">
    <article class="card" data-name="Image Resizer">
      <div class="icon blue">IR</div>
      <div>
        <h2>Image Resizer</h2>
        <p>Resize photos to exact dimensions instantly.</p>
      </div>
    </article>

    <article class="card" data-name="Word Counter">
      <div class="icon emerald">WC</div>
      <div>
        <h2>Word Counter</h2>
        <p>Count words, characters, and reading time.</p>
      </div>
    </article>

    <article class="card" data-name="PDF Compressor">
      <div class="icon violet">PC</div>
      <div>
        <h2>PDF Compressor</h2>
        <p>Shrink large PDF files right in your browser.</p>
      </div>
    </article>

    <article class="card" data-name="Color Contrast">
      <div class="icon amber">CC</div>
      <div>
        <h2>Color Contrast</h2>
        <p>Check WCAG AA &amp; AAA accessibility ratios.</p>
      </div>
    </article>
  </main>

  <footer class="status-bar" id="statusText">Showing 4 tools</footer>
</div>`,
    css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: #f1f5f9;
  color: #0f172a;
  min-height: 100vh;
}

.app {
  padding: 18px 16px 28px;
}

.app-header {
  margin-bottom: 16px;
}

.app-header h1 {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.app-header p {
  font-size: 12px;
  color: #64748b;
  margin-top: 2px;
}

#search {
  margin-top: 12px;
  width: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

#search:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
}

.cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 13px;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease;
}

.card:active {
  transform: scale(0.98);
}

.card.selected {
  border-color: #2563eb;
  background: #eff6ff;
}

.icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  flex-shrink: 0;
}

.icon.blue { background: #2563eb; }
.icon.emerald { background: #059669; }
.icon.violet { background: #7c3aed; }
.icon.amber { background: #d97706; }

.card h2 {
  font-size: 14px;
  font-weight: 700;
}

.card p {
  font-size: 12px;
  color: #64748b;
  margin-top: 2px;
  line-height: 1.35;
}

.status-bar {
  margin-top: 14px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}`,
    js: `const searchInput = document.getElementById("search");
const cards = Array.from(document.querySelectorAll(".card"));
const statusText = document.getElementById("statusText");

searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  let visible = 0;

  cards.forEach((card) => {
    const match = card.innerText.toLowerCase().includes(q);
    card.style.display = match ? "flex" : "none";
    if (match) visible++;
  });

  statusText.textContent = visible
    ? \`Showing \${visible} matching tool\${visible === 1 ? "" : "s"}\`
    : "No tools matched your search";
});

cards.forEach((card) => {
  card.addEventListener("click", () => {
    cards.forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
    console.log("Opened tool:", card.dataset.name);
  });
});

console.log("Mobile preview ready — try searching or tapping a card!");`,
  },
  {
    id: 'interactive-counter',
    label: 'Interactive Counter',
    html: `<div class="panel">
  <p class="kicker">JavaScript State Demo</p>
  <div class="value" id="count">0</div>
  <div class="actions">
    <button id="dec" type="button">−1</button>
    <button id="reset" type="button" class="ghost">Reset</button>
    <button id="inc" type="button" class="primary">+1</button>
  </div>
</div>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #0f172a;
  color: #f8fafc;
  font-family: system-ui, -apple-system, sans-serif;
  padding: 20px;
}

.panel {
  width: 100%;
  max-width: 300px;
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 20px;
  padding: 28px 20px;
  text-align: center;
}

.kicker {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 600;
}

.value {
  font-size: 56px;
  font-weight: 800;
  margin: 14px 0 22px;
  font-variant-numeric: tabular-nums;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
}

button {
  border: 1px solid #475569;
  background: #334155;
  color: #fff;
  padding: 11px 0;
  border-radius: 12px;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
}

button.primary {
  background: #2563eb;
  border-color: #2563eb;
}

button.ghost {
  background: transparent;
}`,
    js: `let count = 0;
const countEl = document.getElementById("count");

function render() {
  countEl.textContent = String(count);
}

document.getElementById("inc").addEventListener("click", () => {
  count++;
  render();
  console.log("Counter incremented to", count);
});

document.getElementById("dec").addEventListener("click", () => {
  count--;
  render();
  console.log("Counter decremented to", count);
});

document.getElementById("reset").addEventListener("click", () => {
  count = 0;
  render();
  console.info("Counter reset");
});`,
  },
  {
    id: 'blank',
    label: 'Blank Canvas',
    html: `<main class="wrap">
  <h1>Hello World</h1>
  <p>Start editing HTML, CSS, and JavaScript.</p>
</main>`,
    css: `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  padding: 24px;
  color: #0f172a;
}

h1 {
  font-size: 22px;
  margin-bottom: 8px;
}`,
    js: `console.log("Ready!");`,
  },
];

const CONSOLE_BRIDGE_SCRIPT = `<script>
(function(){
  function fmt(args){
    return Array.prototype.slice.call(args).map(function(a){
      if (typeof a === 'string') return a;
      if (a instanceof Error) return a.name + ': ' + a.message;
      try { return JSON.stringify(a); } catch(e) { return String(a); }
    }).join(' ');
  }
  ['log','info','warn','error'].forEach(function(lvl){
    var orig = console[lvl];
    console[lvl] = function(){
      try {
        window.parent.postMessage({ __toolixooConsole: true, level: lvl, message: fmt(arguments) }, '*');
      } catch(e){}
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(ev){
    try {
      window.parent.postMessage({
        __toolixooConsole: true,
        level: 'error',
        message: (ev.message || 'Script error') + (ev.lineno ? ' (line ' + ev.lineno + ')' : '')
      }, '*');
    } catch(e){}
  });
  window.addEventListener('unhandledrejection', function(ev){
    try {
      window.parent.postMessage({
        __toolixooConsole: true,
        level: 'error',
        message: 'Unhandled Promise Rejection: ' + String(ev.reason || '')
      }, '*');
    } catch(e){}
  });
})();
</script>`;

function buildCombinedHtml(html: string, css: string, js: string, includeBridge: boolean): string {
  const safeCss = css.replace(/<\/style>/gi, '<\\/style>');
  const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
  const styleTag = safeCss.trim() ? `<style>\n${safeCss}\n</style>` : '';
  const scriptTag = safeJs.trim() ? `<script>\n${safeJs}\n</script>` : '';
  const bridge = includeBridge ? CONSOLE_BRIDGE_SCRIPT : '';

  const isFullDoc = /<!doctype\s+html|<html[\s>]/i.test(html);
  if (isFullDoc) {
    let doc = html;
    if (bridge || styleTag) {
      if (/<head[^>]*>/i.test(doc)) {
        doc = doc.replace(/<head[^>]*>/i, (m) => `${m}\n${bridge}`);
      } else {
        doc = `${bridge}\n${doc}`;
      }
      if (styleTag) {
        if (/<\/head>/i.test(doc)) {
          doc = doc.replace(/<\/head>/i, `${styleTag}\n</head>`);
        } else {
          doc = `${styleTag}\n${doc}`;
        }
      }
    }
    if (scriptTag) {
      if (/<\/body>/i.test(doc)) {
        doc = doc.replace(/<\/body>/i, `${scriptTag}\n</body>`);
      } else {
        doc = `${doc}\n${scriptTag}`;
      }
    }
    return doc;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Toolixoo Live Preview</title>
  ${bridge}
  ${styleTag}
</head>
<body>
${html}
${scriptTag}
</body>
</html>`;
}

function getClockTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

const DEVICE_SPECS: Record<
  Exclude<DeviceType, 'desktop'>,
  { name: string; width: number; height: number }
> = {
  android: { name: 'Android · 360×740', width: 360, height: 740 },
  ios: { name: 'iPhone Pro · 375×760', width: 375, height: 760 },
  tablet: { name: 'Tablet · 768×960', width: 768, height: 960 },
};

export function HtmlPreviewEditorTool() {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<EditorTab>('html');
  const [htmlCode, setHtmlCode] = useState(STARTER_TEMPLATES[0].html);
  const [cssCode, setCssCode] = useState(STARTER_TEMPLATES[0].css);
  const [jsCode, setJsCode] = useState(STARTER_TEMPLATES[0].js);

  const [device, setDevice] = useState<DeviceType>('android');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [showBrowserBar, setShowBrowserBar] = useState(false);
  const [autoRun, setAutoRun] = useState(true);
  const [runNonce, setRunNonce] = useState(0);
  const [copied, setCopied] = useState(false);

  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [clock, setClock] = useState(getClockTime);

  const [previewDoc, setPreviewDoc] = useState(() =>
    buildCombinedHtml(STARTER_TEMPLATES[0].html, STARTER_TEMPLATES[0].css, STARTER_TEMPLATES[0].js, true)
  );

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 520, height: 640 });
  const logCounterRef = useRef(1);

  // Update phone status bar clock once per minute
  useEffect(() => {
    const id = window.setInterval(() => setClock(getClockTime()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Measure preview stage cleanly so phone/tablet frames auto-fit without ugly clipping
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      setStageSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Listen for sandboxed iframe console logs safely
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const data = event.data as { __toolixooConsole?: boolean; level?: ConsoleEntry['level']; message?: string } | null;
      if (!data || !data.__toolixooConsole) return;
      const level = data.level || 'log';
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setConsoleLogs((prev) => [
        ...prev.slice(-79),
        {
          id: logCounterRef.current++,
          level,
          message: String(data.message ?? ''),
          time,
        },
      ]);
      if (level === 'error') {
        setConsoleOpen(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Debounced auto-run compilation
  useEffect(() => {
    if (!autoRun) return;
    const timer = window.setTimeout(() => {
      setConsoleLogs([]);
      setPreviewDoc(buildCombinedHtml(htmlCode, cssCode, jsCode, true));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [htmlCode, cssCode, jsCode, autoRun]);

  const handleManualRun = useCallback(() => {
    setConsoleLogs([]);
    setRunNonce((n) => n + 1);
    setPreviewDoc(buildCombinedHtml(htmlCode, cssCode, jsCode, true));
  }, [htmlCode, cssCode, jsCode]);

  const exportDocument = useMemo(
    () => buildCombinedHtml(htmlCode, cssCode, jsCode, false),
    [htmlCode, cssCode, jsCode]
  );

  const activeCode = activeTab === 'html' ? htmlCode : activeTab === 'css' ? cssCode : jsCode;
  const setActiveCode = (val: string) => {
    if (activeTab === 'html') setHtmlCode(val);
    else if (activeTab === 'css') setCssCode(val);
    else setJsCode(val);
  };

  const lineCount = useMemo(() => Math.max(1, activeCode.split('\n').length), [activeCode]);

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${activeCode.slice(0, start)}  ${activeCode.slice(end)}`;
      setActiveCode(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleManualRun();
    }
  };

  const loadTemplate = (tplId: string) => {
    const tpl = STARTER_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setHtmlCode(tpl.html);
    setCssCode(tpl.css);
    setJsCode(tpl.js);
    setConsoleLogs([]);
    setPreviewDoc(buildCombinedHtml(tpl.html, tpl.css, tpl.js, true));
    setRunNonce((n) => n + 1);
  };

  // Compute physical device chassis dimensions & crisp auto-scale
  const deviceGeometry = useMemo(() => {
    if (device === 'desktop') return null;
    const base = DEVICE_SPECS[device];
    const screenW = orientation === 'portrait' ? base.width : base.height;
    const screenH = orientation === 'portrait' ? base.height : base.width;
    const bezelPad = device === 'tablet' ? 28 : 22;
    const outerW = screenW + bezelPad;
    const outerH = screenH + bezelPad;
    const availW = Math.max(260, stageSize.width - 36);
    const availH = Math.max(380, stageSize.height - 28);
    const scale = Math.min(1, availW / outerW, availH / outerH);
    return { screenW, screenH, outerW, outerH, scale };
  }, [device, orientation, stageSize]);

  const errorCount = consoleLogs.filter((l) => l.level === 'error').length;

  return (
    <div className="space-y-4">
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Device Switcher (Android, iOS, Tablet, Desktop) */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Preview device frame"
            className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1"
          >
            {(
              [
                { id: 'android', label: 'Android', icon: Smartphone },
                { id: 'ios', label: 'iOS', icon: Smartphone },
                { id: 'tablet', label: 'Tablet', icon: Tablet },
                { id: 'desktop', label: 'Desktop', icon: Monitor },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = device === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDevice(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-2xs border border-[var(--border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          {device !== 'desktop' && (
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'portrait' ? 'landscape' : 'portrait'))}
              title={`Rotate to ${orientation === 'portrait' ? 'Landscape' : 'Portrait'}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {orientation === 'portrait' ? 'Portrait' : 'Landscape'}
            </button>
          )}

          {(device === 'android' || device === 'ios') && (
            <button
              type="button"
              onClick={() => setShowBrowserBar((v) => !v)}
              aria-pressed={showBrowserBar}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showBrowserBar
                  ? 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Browser Bar
            </button>
          )}
        </div>

        {/* Right Actions: Starter Template, Run, Copy, Download */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Load starter template"
            defaultValue="mobile-app"
            onChange={(e) => loadTemplate(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            {STARTER_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                Template: {tpl.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleManualRun}
            title="Run preview now (Ctrl/Cmd + Enter)"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-blue-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            Run
          </button>

          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(exportDocument);
              setCopied(true);
              showToast('Combined HTML + CSS + JS copied.', 'success');
              window.setTimeout(() => setCopied(false), 1600);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={() => downloadBlob(new Blob([exportDocument], { type: 'text/html;charset=utf-8' }), 'index.html')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .html
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Code Editor (HTML/CSS/JS) + Right Realistic Device Preview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT PANE: HTML / CSS / JS Code Editor + Live Console */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] lg:col-span-6">
          {/* Code Language Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Code language tabs">
              {(
                [
                  { id: 'html', label: 'HTML', dot: 'bg-orange-500', hasCode: htmlCode.trim().length > 0 },
                  { id: 'css', label: 'CSS', dot: 'bg-sky-500', hasCode: cssCode.trim().length > 0 },
                  { id: 'js', label: 'JavaScript', dot: 'bg-amber-400', hasCode: jsCode.trim().length > 0 },
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border)] shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${tab.hasCode ? tab.dot : 'bg-slate-400/50'}`} aria-hidden="true" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={autoRun}
                  onChange={(e) => setAutoRun(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-blue-600"
                />
                Auto-run
              </label>
              <span className="font-mono tabular-nums">{lineCount} lines</span>
            </div>
          </div>

          {/* Code Editor Surface with Synced Line Numbers */}
          <div className="relative flex h-[470px] sm:h-[540px] bg-slate-950 font-mono text-xs leading-6 text-slate-100">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 shrink-0 select-none overflow-hidden border-r border-slate-800 bg-slate-900/70 py-3.5 pr-2.5 text-right font-mono text-[11px] leading-6 tabular-nums text-slate-500"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              aria-label={`${activeTab.toUpperCase()} code editor`}
              value={activeCode}
              onChange={(e) => setActiveCode(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onScroll={(e) => {
                if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              placeholder={
                activeTab === 'html'
                  ? 'Write HTML markup or paste a full <!DOCTYPE html> document…'
                  : activeTab === 'css'
                    ? 'Write CSS styles…'
                    : 'Write JavaScript (console.log output appears below)…'
              }
              className="h-full w-full resize-none bg-transparent p-3.5 font-mono text-xs leading-6 text-slate-100 placeholder:text-slate-600 focus:outline-none"
            />
          </div>

          {/* Interactive JavaScript Console Bar & Drawer */}
          <div className="border-t border-[var(--border)] bg-[var(--surface-muted)]">
            <div className="flex items-center justify-between px-3 py-2">
              <button
                type="button"
                onClick={() => setConsoleOpen((o) => !o)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Terminal className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
                Console
                <span className="font-mono text-[11px] font-normal tabular-nums text-[var(--text-muted)]">
                  ({consoleLogs.length})
                </span>
                {errorCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-red-500">
                    · {errorCount} {errorCount === 1 ? 'error' : 'errors'}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-2">
                {consoleLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConsoleLogs([])}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConsoleOpen((o) => !o)}
                  className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {consoleOpen ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {consoleOpen && (
              <div className="max-h-36 overflow-y-auto border-t border-[var(--border)] bg-slate-950 px-3 py-2 font-mono text-[11px]">
                {consoleLogs.length === 0 ? (
                  <p className="text-slate-500">No console messages yet. Use console.log() in JavaScript.</p>
                ) : (
                  <ul className="space-y-1">
                    {consoleLogs.map((entry) => (
                      <li
                        key={entry.id}
                        className={`flex items-start justify-between gap-3 border-b border-slate-900 pb-1 last:border-b-0 ${
                          entry.level === 'error'
                            ? 'text-red-400'
                            : entry.level === 'warn'
                              ? 'text-amber-300'
                              : entry.level === 'info'
                                ? 'text-sky-300'
                                : 'text-slate-200'
                        }`}
                      >
                        <span className="break-all whitespace-pre-wrap">{entry.message}</span>
                        <span className="shrink-0 tabular-nums text-[10px] text-slate-500">{entry.time}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Authentic Device Preview Simulator */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] lg:col-span-6">
          {/* Preview Meta Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <Code2 className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
              <span>Live Device Preview</span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
              {device === 'desktop'
                ? 'Desktop · 100% fluid'
                : `${DEVICE_SPECS[device].name.split('·')[0].trim()} · ${deviceGeometry?.screenW}×${deviceGeometry?.screenH}${
                    deviceGeometry && deviceGeometry.scale < 0.99 ? ` · ${Math.round(deviceGeometry.scale * 100)}%` : ''
                  }`}
            </span>
          </div>

          {/* Preview Stage Canvas */}
          <div
            ref={stageRef}
            className="relative flex min-h-[540px] flex-1 items-center justify-center overflow-hidden bg-slate-100 p-4 dark:bg-[#090D16]"
          >
            {device === 'desktop' ? (
              /* DESKTOP BROWSER CHROME */
              <div className="flex h-full min-h-[510px] w-full flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-lg dark:border-slate-700">
                <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-100 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="flex-1 truncate rounded-md border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
                    https://preview.toolixoo.local/index.html
                  </div>
                </div>
                <iframe
                  key={`desktop-${runNonce}`}
                  ref={iframeRef}
                  title="Desktop live HTML CSS JS preview"
                  sandbox="allow-scripts"
                  srcDoc={previewDoc}
                  className="h-full min-h-[470px] w-full flex-1 bg-white"
                />
              </div>
            ) : (
              /* REALISTIC HARDWARE DEVICE CHASSIS (ANDROID / iOS / TABLET) */
              deviceGeometry && (
                <div
                  style={{
                    width: `${Math.round(deviceGeometry.outerW * deviceGeometry.scale)}px`,
                    height: `${Math.round(deviceGeometry.outerH * deviceGeometry.scale)}px`,
                  }}
                  className="relative shrink-0"
                >
                  <div
                    style={{
                      width: `${deviceGeometry.outerW}px`,
                      height: `${deviceGeometry.outerH}px`,
                      transform: `scale(${deviceGeometry.scale})`,
                      transformOrigin: 'top left',
                    }}
                    className={`relative select-none transition-all duration-200 ${
                      device === 'android'
                        ? 'rounded-[42px] bg-[#161920] p-[11px] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65),inset_0_0_0_2px_rgba(255,255,255,0.12)] ring-1 ring-slate-700/80'
                        : device === 'ios'
                          ? 'rounded-[50px] bg-[#1c1d21] p-[11px] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.68),inset_0_0_0_2.5px_rgba(226,232,240,0.22)] ring-1 ring-slate-600/80'
                          : 'rounded-[30px] bg-[#17191f] p-[14px] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.6),inset_0_0_0_2px_rgba(255,255,255,0.14)] ring-1 ring-slate-700/80'
                    }`}
                  >
                    {/* Physical Side Hardware Buttons */}
                    {device === 'android' && orientation === 'portrait' && (
                      <>
                        {/* Right-edge Volume Rocker + Power Button */}
                        <span aria-hidden="true" className="absolute -right-[3px] top-[120px] h-16 w-[3px] rounded-r-sm bg-slate-600" />
                        <span aria-hidden="true" className="absolute -right-[3px] top-[202px] h-10 w-[3px] rounded-r-sm bg-slate-500" />
                      </>
                    )}
                    {device === 'ios' && orientation === 'portrait' && (
                      <>
                        {/* Left-edge Action + Volume Up/Down */}
                        <span aria-hidden="true" className="absolute -left-[3px] top-[104px] h-6 w-[3px] rounded-l-sm bg-slate-500" />
                        <span aria-hidden="true" className="absolute -left-[3px] top-[146px] h-11 w-[3px] rounded-l-sm bg-slate-500" />
                        <span aria-hidden="true" className="absolute -left-[3px] top-[202px] h-11 w-[3px] rounded-l-sm bg-slate-500" />
                        {/* Right-edge Side Power Button */}
                        <span aria-hidden="true" className="absolute -right-[3px] top-[168px] h-16 w-[3px] rounded-r-sm bg-slate-500" />
                      </>
                    )}

                    {/* Inner Glass Screen Display */}
                    <div
                      className={`relative flex h-full w-full flex-col overflow-hidden bg-white ${
                        device === 'android'
                          ? 'rounded-[32px]'
                          : device === 'ios'
                            ? 'rounded-[40px]'
                            : 'rounded-[18px]'
                      }`}
                    >
                      {/* ANDROID STATUS BAR + PUNCH-HOLE CAMERA */}
                      {device === 'android' && (
                        <div className="relative flex h-8 shrink-0 items-center justify-between bg-slate-950 px-5 text-[11px] font-semibold text-white">
                          <span className="font-mono tabular-nums tracking-tight">{clock}</span>
                          {/* Authentic Centered Punch-Hole Camera */}
                          <span
                            aria-hidden="true"
                            className="absolute left-1/2 top-1/2 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black ring-1 ring-slate-800"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-800 ring-1 ring-blue-900/60" />
                          </span>
                          {/* Android 5G + WiFi + Battery Icons */}
                          <div className="flex items-center gap-1.5 text-[10px]" aria-hidden="true">
                            <span className="font-sans font-bold tracking-tighter">5G</span>
                            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M2 20h20V4L2 20z" opacity="0.35" />
                              <path d="M2 20h15V9L2 20z" />
                            </svg>
                            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 18c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm-5.6-2.9l1.4 1.4C9 15.6 10.4 15 12 15s3 .6 4.2 1.5l1.4-1.4C16.1 13.8 14.1 13 12 13s-4.1.8-5.6 2.1zm-3-3l1.4 1.4C6.8 11.9 9.3 11 12 11s5.2.9 7.2 2.5l1.4-1.4C18.3 10.2 15.3 9 12 9s-6.3 1.2-8.6 3.1z" />
                            </svg>
                            <div className="flex items-center gap-0.5">
                              <div className="h-2.5 w-4 rounded-[2px] border border-white/80 p-[1px]">
                                <div className="h-full w-[85%] rounded-[1px] bg-white" />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* iOS STATUS BAR + DYNAMIC ISLAND */}
                      {device === 'ios' && (
                        <div className="relative flex h-11 shrink-0 items-center justify-between bg-slate-950 px-6 text-[12px] font-semibold text-white">
                          <span className="font-mono tabular-nums tracking-tight">{clock}</span>
                          {/* Authentic Dynamic Island Capsule */}
                          <div
                            aria-hidden="true"
                            className="absolute left-1/2 top-2 flex h-[24px] w-[96px] -translate-x-1/2 items-center justify-end rounded-full bg-black px-2.5 ring-1 ring-white/10"
                          >
                            <span className="h-2.5 w-2.5 rounded-full bg-slate-900 ring-1 ring-indigo-900/60" />
                          </div>
                          {/* iOS Signal Bars + WiFi + Battery */}
                          <div className="flex items-center gap-1.5" aria-hidden="true">
                            <svg className="h-3 w-4" viewBox="0 0 20 14" fill="currentColor">
                              <rect x="1" y="9" width="3" height="4" rx="0.8" />
                              <rect x="6" y="6.5" width="3" height="6.5" rx="0.8" />
                              <rect x="11" y="4" width="3" height="9" rx="0.8" />
                              <rect x="16" y="1" width="3" height="12" rx="0.8" />
                            </svg>
                            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 18c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm-5.6-2.9l1.4 1.4C9 15.6 10.4 15 12 15s3 .6 4.2 1.5l1.4-1.4C16.1 13.8 14.1 13 12 13s-4.1.8-5.6 2.1zm-3-3l1.4 1.4C6.8 11.9 9.3 11 12 11s5.2.9 7.2 2.5l1.4-1.4C18.3 10.2 15.3 9 12 9s-6.3 1.2-8.6 3.1z" />
                            </svg>
                            <div className="flex items-center">
                              <div className="h-3 w-5 rounded-[3px] border border-white/80 p-[1.5px]">
                                <div className="h-full w-full rounded-[1.5px] bg-white" />
                              </div>
                              <div className="ml-[1px] h-1.5 w-[2px] rounded-r-xs bg-white/80" />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TABLET STATUS BAR */}
                      {device === 'tablet' && (
                        <div className="flex h-7 shrink-0 items-center justify-between bg-slate-950 px-5 text-[11px] font-semibold text-white">
                          <span className="font-mono tabular-nums">{clock}</span>
                          <span className="text-[10px] text-slate-400">Tablet Preview</span>
                          <span className="font-mono text-[10px] tabular-nums">100%</span>
                        </div>
                      )}

                      {/* OPTIONAL MOBILE BROWSER URL BAR (Chrome for Android / Safari for iOS) */}
                      {showBrowserBar && (device === 'android' || device === 'ios') && (
                        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 text-[11px] text-slate-600">
                          <div className="flex flex-1 items-center justify-center rounded-full bg-white px-3 py-1 font-mono text-[11px] text-slate-700 shadow-2xs">
                            toolixoo.local/preview
                          </div>
                        </div>
                      )}

                      {/* LIVE SANDBOXED VIEWPORT */}
                      <iframe
                        key={`${device}-${runNonce}`}
                        ref={iframeRef}
                        title={`${device} live HTML CSS JS preview`}
                        sandbox="allow-scripts"
                        srcDoc={previewDoc}
                        className="w-full flex-1 bg-white"
                      />

                      {/* BOTTOM NAVIGATION GESTURE BAR (Android / iOS) */}
                      {device === 'android' && (
                        <div className="flex h-6 shrink-0 items-center justify-center bg-slate-950">
                          <span aria-hidden="true" className="h-1 w-24 rounded-full bg-white/75" />
                        </div>
                      )}
                      {device === 'ios' && (
                        <div className="flex h-6 shrink-0 items-center justify-center bg-white">
                          <span aria-hidden="true" className="h-[4px] w-32 rounded-full bg-slate-900/85" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

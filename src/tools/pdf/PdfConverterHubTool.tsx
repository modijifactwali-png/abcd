import { useEffect, useState } from 'react';
import {
  Code2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  ArrowLeftRight,
} from 'lucide-react';
import {
  WordToPdfTool,
  PdfToWordTool,
  ExcelToPdfTool,
  PdfToExcelTool,
} from './PdfConvertersOfficeA';
import {
  PptToPdfTool,
  PdfToPptTool,
  PdfToPngTool,
  HtmlToPdfTool,
} from './PdfConvertersOfficeB';

export type PdfConverterTabId =
  | 'word-to-pdf'
  | 'pdf-to-word'
  | 'excel-to-pdf'
  | 'pdf-to-excel'
  | 'ppt-to-pdf'
  | 'pdf-to-ppt'
  | 'pdf-to-png'
  | 'html-to-pdf';

interface ConverterTabSpec {
  id: PdfConverterTabId;
  label: string;
  shortFrom: string;
  shortTo: string;
  subtitle: string;
  group: 'to-pdf' | 'from-pdf';
  accent: string;
  icon: typeof FileText;
}

const CONVERTER_TABS: ConverterTabSpec[] = [
  {
    id: 'word-to-pdf',
    label: 'Word to PDF',
    shortFrom: 'DOCX',
    shortTo: 'PDF',
    subtitle: 'DOCX, DOC, RTF, TXT → PDF',
    group: 'to-pdf',
    accent: 'text-blue-700 bg-blue-50 border-blue-200',
    icon: FileText,
  },
  {
    id: 'pdf-to-word',
    label: 'PDF to Word',
    shortFrom: 'PDF',
    shortTo: 'DOCX',
    subtitle: 'PDF → Editable DOCX & DOC',
    group: 'from-pdf',
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    icon: FileText,
  },
  {
    id: 'excel-to-pdf',
    label: 'Excel to PDF',
    shortFrom: 'XLSX',
    shortTo: 'PDF',
    subtitle: 'XLSX, XLS, CSV, ODS → PDF',
    group: 'to-pdf',
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: FileSpreadsheet,
  },
  {
    id: 'pdf-to-excel',
    label: 'PDF to Excel',
    shortFrom: 'PDF',
    shortTo: 'XLSX',
    subtitle: 'PDF Tables → XLSX & CSV',
    group: 'from-pdf',
    accent: 'text-teal-700 bg-teal-50 border-teal-200',
    icon: FileSpreadsheet,
  },
  {
    id: 'ppt-to-pdf',
    label: 'PPT to PDF',
    shortFrom: 'PPTX',
    shortTo: 'PDF',
    subtitle: 'PowerPoint PPTX → PDF Slides',
    group: 'to-pdf',
    accent: 'text-orange-700 bg-orange-50 border-orange-200',
    icon: Presentation,
  },
  {
    id: 'pdf-to-ppt',
    label: 'PDF to PPT',
    shortFrom: 'PDF',
    shortTo: 'PPTX',
    subtitle: 'PDF Pages → PowerPoint PPTX',
    group: 'from-pdf',
    accent: 'text-amber-700 bg-amber-50 border-amber-200',
    icon: Presentation,
  },
  {
    id: 'pdf-to-png',
    label: 'PDF to PNG',
    shortFrom: 'PDF',
    shortTo: 'PNG',
    subtitle: 'PDF Pages → Lossless HD PNG',
    group: 'from-pdf',
    accent: 'text-sky-700 bg-sky-50 border-sky-200',
    icon: FileImage,
  },
  {
    id: 'html-to-pdf',
    label: 'HTML / Text to PDF',
    shortFrom: 'HTML',
    shortTo: 'PDF',
    subtitle: 'HTML, Markdown, TXT → PDF',
    group: 'to-pdf',
    accent: 'text-violet-700 bg-violet-50 border-violet-200',
    icon: Code2,
  },
];

const VALID_TABS = new Set<string>(CONVERTER_TABS.map((t) => t.id));

function readInitialTab(): PdfConverterTabId {
  if (typeof window === 'undefined') return 'word-to-pdf';
  const params = new URLSearchParams(window.location.search);
  const q = params.get('format') || params.get('tab') || '';
  if (VALID_TABS.has(q)) return q as PdfConverterTabId;
  return 'word-to-pdf';
}

export function PdfConverterHubTool() {
  const [activeTab, setActiveTab] = useState<PdfConverterTabId>(readInitialTab);
  const [filterGroup, setFilterGroup] = useState<'all' | 'to-pdf' | 'from-pdf'>('all');

  useEffect(() => {
    const onPop = () => {
      const next = readInitialTab();
      setActiveTab(next);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleSelectTab = (tabId: PdfConverterTabId) => {
    setActiveTab(tabId);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('format', tabId);
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch {
      // Ignore history errors
    }
  };

  const visibleTabs =
    filterGroup === 'all'
      ? CONVERTER_TABS
      : CONVERTER_TABS.filter((t) => t.group === filterGroup);

  const currentSpec = CONVERTER_TABS.find((t) => t.id === activeTab) ?? CONVERTER_TABS[0];

  return (
    <div className="space-y-6">
      {/* Unified Format Picker Header */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <p className="text-xs font-bold text-[#0F172A]">
              Choose Conversion Format (8 Tools in 1)
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: 'all', label: 'All (8)' },
                { id: 'to-pdf', label: 'Convert to PDF' },
                { id: 'from-pdf', label: 'Convert from PDF' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterGroup(f.id)}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  filterGroup === f.id
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                aria-pressed={isActive}
                className={`group flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#2563EB] bg-white shadow-sm ring-2 ring-[#2563EB]/15'
                    : 'border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      isActive ? 'border-[#2563EB]/30 bg-blue-50 text-[#1D4ED8]' : tab.accent
                    }`}
                  >
                    {tab.shortFrom} → {tab.shortTo}
                  </span>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#2563EB]' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p
                  className={`mt-2 text-xs font-bold ${
                    isActive ? 'text-[#2563EB]' : 'text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-[#64748B]">
                  {tab.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Format Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">{currentSpec.label}</h2>
          <p className="text-xs text-[#64748B]">{currentSpec.subtitle}</p>
        </div>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#475569]">
          {currentSpec.shortFrom} → {currentSpec.shortTo}
        </span>
      </div>

      {/* Active Converter Workspace */}
      <div>
        {activeTab === 'word-to-pdf' && <WordToPdfTool />}
        {activeTab === 'pdf-to-word' && <PdfToWordTool />}
        {activeTab === 'excel-to-pdf' && <ExcelToPdfTool />}
        {activeTab === 'pdf-to-excel' && <PdfToExcelTool />}
        {activeTab === 'ppt-to-pdf' && <PptToPdfTool />}
        {activeTab === 'pdf-to-ppt' && <PdfToPptTool />}
        {activeTab === 'pdf-to-png' && <PdfToPngTool />}
        {activeTab === 'html-to-pdf' && <HtmlToPdfTool />}
      </div>
    </div>
  );
}

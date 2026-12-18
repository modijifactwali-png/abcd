import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Loader2 } from 'lucide-react';
import { pdfjsLib } from '../lib/pdfjsSetup';

/**
 * Renders a crisp, sandbox-safe client-side visual preview of a generated PDF Blob
 * using PDF.js canvas rendering (works reliably on desktop, mobile, and iframes).
 */
export function PdfPreviewStrip({ blob, pageCount }: { blob: Blob; pageCount: number }) {
  const [pageNum, setPageNum] = useState(1);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setPageNum(1);
  }, [blob]);

  useEffect(() => {
    let cancelled = false;
    let currentTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    let madeUrl: string | null = null;

    const renderPage = async () => {
      setLoading(true);
      setErr(null);
      try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (cancelled) return;
        currentTask = pdfjsLib.getDocument({ data: bytes });
        const pdf = await currentTask.promise;
        if (cancelled) return;
        const clamped = Math.max(1, Math.min(pageNum, pdf.numPages));
        const page = await pdf.getPage(clamped);
        if (cancelled) return;

        const baseVp = page.getViewport({ scale: 1 });
        const targetW = Math.min(960, Math.max(520, baseVp.width * 1.4));
        const scale = Math.min(2, targetW / Math.max(1, baseVp.width));
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        if (cancelled) return;

        const outBlob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/png')
        );
        if (cancelled || !outBlob) return;
        madeUrl = URL.createObjectURL(outBlob);
        setImgUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return madeUrl;
        });
      } catch {
        if (!cancelled) setErr('Preview could not be rendered, but your PDF download is ready.');
      } finally {
        if (!cancelled) setLoading(false);
        void currentTask?.destroy();
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      void currentTask?.destroy();
      if (madeUrl) URL.revokeObjectURL(madeUrl);
    };
  }, [blob, pageNum]);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          <span className="text-xs font-bold text-[#0F172A]">Exported PDF Visual Preview</span>
        </div>
        {pageCount > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pageNum <= 1 || loading}
              onClick={() => setPageNum((p) => Math.max(1, p - 1))}
              className="btn-secondary px-2 py-1 text-xs"
              aria-label="Previous PDF page"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[82px] text-center font-mono text-[11px] font-semibold text-[#475569]">
              Page {pageNum} / {pageCount}
            </span>
            <button
              type="button"
              disabled={pageNum >= pageCount || loading}
              onClick={() => setPageNum((p) => Math.min(pageCount, p + 1))}
              className="btn-secondary px-2 py-1 text-xs"
              aria-label="Next PDF page"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-slate-200 bg-slate-100/80 p-3">
        {loading && !imgUrl ? (
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
            <span>Rendering preview...</span>
          </div>
        ) : err ? (
          <p className="text-xs text-[#64748B]">{err}</p>
        ) : imgUrl ? (
          <img
            src={imgUrl}
            alt={`PDF preview page ${pageNum}`}
            className={`max-h-[460px] w-auto rounded border border-slate-300 bg-white shadow-sm object-contain transition-opacity ${
              loading ? 'opacity-60' : 'opacity-100'
            }`}
          />
        ) : null}
      </div>
    </div>
  );
}

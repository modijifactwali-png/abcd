import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Columns2,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Loader2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  ScanSearch,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';
import {
  STANDARD_VIDEO_EXPORT_FORMATS,
  exportVideoMultiFormat,
  formatVideoTime,
  inspectVideoFile,
  type LoadedVideoMeta,
  type VideoContainerFormat,
  type VideoProcessOutput,
} from '../../lib/videoUtils';
import {
  detectSubtitlesMultiFrame,
  processVideoSubtitleFrame,
  type BrushStroke,
  type DetectZone,
  type RemovalStyle,
  type SubtitleBox,
} from '../../lib/videoInpaintEngine';

type RemovalMode = 'manual' | 'ai';
type DrawTool = 'box' | 'brush' | 'eraser';

interface HistorySnapshot {
  boxes: SubtitleBox[];
  strokes: BrushStroke[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

const REMOVAL_STYLES: Array<{ id: RemovalStyle; label: string; hint: string }> = [
  { id: 'inpaint', label: 'Smart Inpaint', hint: 'Seamless background fill' },
  { id: 'blur', label: 'Soft Blur', hint: 'Smooth Gaussian blur' },
  { id: 'solid', label: 'Solid Cover', hint: 'Clean bar cover' },
  { id: 'mosaic', label: 'Mosaic', hint: 'Pixelated censor' },
];

export function VideoSubtitleRemoverTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);

  // Mode & Drawing Tools
  const [mode, setMode] = useState<RemovalMode>('manual');
  const [drawTool, setDrawTool] = useState<DrawTool>('box');
  const [brushSize, setBrushSize] = useState<number>(24);

  // Removal Style Settings (all <2.5ms/frame — real-time 30 FPS!)
  const [removalStyle, setRemovalStyle] = useState<RemovalStyle>('inpaint');
  const [smoothness, setSmoothness] = useState<number>(74);
  const [haloExpandPx, setHaloExpandPx] = useState<number>(2);
  const [solidAutoColor, setSolidAutoColor] = useState<boolean>(true);
  const [solidColor, setSolidColor] = useState<string>('#000000');

  // AI Auto-Detection Controls
  const [detectZone, setDetectZone] = useState<DetectZone>('top-bottom');
  const [detectSensitivity, setDetectSensitivity] = useState<number>(68);
  const [detecting, setDetecting] = useState<boolean>(false);
  const [detectStatus, setDetectStatus] = useState<string>('');

  // Export Settings
  const [outputFormat, setOutputFormat] = useState<VideoContainerFormat>('mp4');
  const [includeAudio, setIncludeAudio] = useState<boolean>(true);

  // Masks & Undo History
  const [boxes, setBoxes] = useState<SubtitleBox[]>([]);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [strokes, setStrokes] = useState<BrushStroke[]>([]);
  const [history, setHistory] = useState<HistorySnapshot[]>([]);

  // Real-Time Stage Preview
  const [livePreview, setLivePreview] = useState<boolean>(false);
  const [holdingOriginal, setHoldingOriginal] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [mutedPreview, setMutedPreview] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);

  // Export Processing & Result
  const [processing, setProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [result, setResult] = useState<VideoProcessOutput | null>(null);
  const [splitCompare, setSplitCompare] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [error, setError] = useState<string | null>(null);

  const editVideoRef = useRef<HTMLVideoElement | null>(null);
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayMaskRef = useRef<HTMLCanvasElement | null>(null);
  const inpaintMaskRef = useRef<HTMLCanvasElement | null>(null);
  const tempBlurRef = useRef<HTMLCanvasElement | null>(null);
  const resultVideoRef = useRef<HTMLVideoElement | null>(null);
  const origCompareVideoRef = useRef<HTMLVideoElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  const interactionRef = useRef<
    | { type: 'none' }
    | { type: 'draw-box'; startX: number; startY: number; boxId: string }
    | { type: 'move-box'; boxId: string; offsetX: number; offsetY: number }
    | { type: 'resize-box'; boxId: string }
    | { type: 'paint'; strokeId: string }
  >({ type: 'none' });

  useEffect(() => {
    overlayMaskRef.current = document.createElement('canvas');
    inpaintMaskRef.current = document.createElement('canvas');
    tempBlurRef.current = document.createElement('canvas');
    return () => {
      cancelRef.current?.();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  const pushHistory = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-24),
      {
        boxes: boxes.map((b) => ({ ...b })),
        strokes: strokes.map((s) => ({ ...s, points: [...s.points] })),
      },
    ]);
  }, [boxes, strokes]);

  // Keyboard shortcuts: Delete/Backspace removes selected box, Space toggles Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.code === 'Space' && source && !processing && !detecting) {
        e.preventDefault();
        const v = editVideoRef.current;
        if (!v) return;
        if (v.paused) {
          v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        } else {
          v.pause();
          setIsPlaying(false);
        }
        return;
      }
      if (!selectedBoxId) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        pushHistory();
        setBoxes((prev) => prev.filter((b) => b.id !== selectedBoxId));
        setSelectedBoxId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedBoxId, pushHistory, source, processing, detecting]);

  const drawFrame = useCallback(() => {
    const video = editVideoRef.current;
    const canvas = editCanvasRef.current;
    if (!video || !canvas || !source || video.readyState < 2) return;

    const maxPreviewW = 840;
    const scale = Math.min(1, maxPreviewW / Math.max(1, source.width));
    const pw = Math.max(2, Math.round(source.width * scale));
    const ph = Math.max(2, Math.round(source.height * scale));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, pw, ph);

    const hasMask = boxes.length > 0 || strokes.some((s) => !s.isEraser);

    // Real-time 30 FPS Clean Preview right on the stage!
    if (livePreview && !holdingOriginal && hasMask && inpaintMaskRef.current) {
      processVideoSubtitleFrame(
        ctx,
        pw,
        ph,
        video.currentTime,
        boxes,
        strokes,
        {
          style: removalStyle,
          smoothness,
          haloExpandPx,
          solidAutoColor,
          solidColor,
        },
        inpaintMaskRef.current,
        tempBlurRef.current ?? undefined
      );
      return;
    }

    if (holdingOriginal) return;

    // Mask Editing Overlay (strokes + draggable/resizable boxes)
    const maskCanvas = overlayMaskRef.current;
    if (maskCanvas && strokes.length > 0) {
      if (maskCanvas.width !== pw || maskCanvas.height !== ph) {
        maskCanvas.width = pw;
        maskCanvas.height = ph;
      }
      const mctx = maskCanvas.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, pw, ph);
        const minDim = Math.min(pw, ph);
        for (const s of strokes) {
          if (s.points.length === 0) continue;
          const r = Math.max(3, s.radiusNorm * minDim);
          mctx.save();
          mctx.lineCap = 'round';
          mctx.lineJoin = 'round';
          mctx.lineWidth = r * 2;
          if (s.isEraser) {
            mctx.globalCompositeOperation = 'destination-out';
            mctx.strokeStyle = 'rgba(0,0,0,1)';
          } else {
            mctx.globalCompositeOperation = 'source-over';
            mctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
          }
          mctx.beginPath();
          mctx.moveTo(s.points[0].x * pw, s.points[0].y * ph);
          for (let i = 1; i < s.points.length; i++) {
            mctx.lineTo(s.points[i].x * pw, s.points[i].y * ph);
          }
          if (s.points.length === 1) {
            mctx.lineTo(s.points[0].x * pw + 0.5, s.points[0].y * ph + 0.5);
          }
          mctx.stroke();
          mctx.restore();
        }
        ctx.drawImage(maskCanvas, 0, 0);
      }
    }

    const t = video.currentTime;
    for (const box of boxes) {
      const isSelected = box.id === selectedBoxId;
      const isActiveNow = t + 0.05 >= box.startSec && t - 0.05 <= box.endSec;
      const bx = box.x * pw;
      const by = box.y * ph;
      const bw = box.w * pw;
      const bh = box.h * ph;

      ctx.save();
      ctx.fillStyle = isActiveNow
        ? box.source === 'ai'
          ? 'rgba(37, 99, 235, 0.30)'
          : 'rgba(20, 184, 166, 0.34)'
        : 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(bx, by, bw, bh);

      ctx.setLineDash([6, 4]);
      ctx.lineWidth = isSelected ? 2.5 : 1.75;
      ctx.strokeStyle = isSelected
        ? '#FFFFFF'
        : isActiveNow
        ? box.source === 'ai'
          ? '#38BDF8'
          : '#2DD4BF'
        : '#94A3B8';
      ctx.strokeRect(bx, by, bw, bh);
      ctx.setLineDash([]);

      const tag = box.source === 'ai' ? 'AI Subtitle' : 'Subtitle Box';
      ctx.font = '600 10px sans-serif';
      const labelW = ctx.measureText(tag).width + 10;
      ctx.fillStyle = box.source === 'ai' ? '#2563EB' : '#0D9488';
      ctx.fillRect(bx, Math.max(0, by - 16), labelW, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tag, bx + 5, Math.max(11, by - 5));

      if (isSelected) {
        ctx.fillStyle = '#2563EB';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.fillRect(bx + bw - 6, by + bh - 6, 12, 12);
        ctx.strokeRect(bx + bw - 6, by + bh - 6, 12, 12);
      }
      ctx.restore();
    }
  }, [
    source,
    boxes,
    strokes,
    selectedBoxId,
    livePreview,
    holdingOriginal,
    removalStyle,
    smoothness,
    haloExpandPx,
    solidAutoColor,
    solidColor,
  ]);

  useEffect(() => {
    if (!source) return;
    let rafId = 0;
    const tick = () => {
      drawFrame();
      if (editVideoRef.current && !editVideoRef.current.paused) {
        setCurrentTime(editVideoRef.current.currentTime);
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [source, isPlaying, drawFrame]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const meta = await inspectVideoFile(file);
      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return meta;
      });
      setResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return null;
      });
      setBoxes([]);
      setStrokes([]);
      setHistory([]);
      setSelectedBoxId(null);
      setLivePreview(false);
      setSplitCompare(false);
      setIsPlaying(false);
      setCurrentTime(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this video file.');
    }
  };

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!source || processing || detecting) return;
    if (livePreview) {
      void togglePlay();
      return;
    }
    if (editVideoRef.current && !editVideoRef.current.paused) {
      editVideoRef.current.pause();
      setIsPlaying(false);
    }

    const pt = getNormPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (drawTool === 'brush' || drawTool === 'eraser') {
      pushHistory();
      const newStroke: BrushStroke = {
        id: makeId('stroke'),
        isEraser: drawTool === 'eraser',
        radiusNorm: brushSize / 640,
        points: [pt],
      };
      setStrokes((prev) => [...prev, newStroke]);
      interactionRef.current = { type: 'paint', strokeId: newStroke.id };
      return;
    }

    // Check resize handle of selected box
    const sel = boxes.find((b) => b.id === selectedBoxId);
    if (sel) {
      const hx = sel.x + sel.w;
      const hy = sel.y + sel.h;
      if (Math.abs(pt.x - hx) < 0.04 && Math.abs(pt.y - hy) < 0.045) {
        pushHistory();
        interactionRef.current = { type: 'resize-box', boxId: sel.id };
        return;
      }
    }

    // Check move existing box
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        setSelectedBoxId(b.id);
        pushHistory();
        interactionRef.current = {
          type: 'move-box',
          boxId: b.id,
          offsetX: pt.x - b.x,
          offsetY: pt.y - b.y,
        };
        return;
      }
    }

    // Draw new subtitle box
    pushHistory();
    const newBox: SubtitleBox = {
      id: makeId('box'),
      x: pt.x,
      y: pt.y,
      w: 0.01,
      h: 0.01,
      startSec: 0,
      endSec: Number((source.duration || 10).toFixed(1)),
      source: 'manual',
    };
    setBoxes((prev) => [...prev, newBox]);
    setSelectedBoxId(newBox.id);
    interactionRef.current = {
      type: 'draw-box',
      startX: pt.x,
      startY: pt.y,
      boxId: newBox.id,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const act = interactionRef.current;
    if (act.type === 'none') return;
    const pt = getNormPoint(e);

    if (act.type === 'draw-box') {
      const nx = Math.min(act.startX, pt.x);
      const ny = Math.min(act.startY, pt.y);
      const nw = Math.max(0.02, Math.abs(pt.x - act.startX));
      const nh = Math.max(0.02, Math.abs(pt.y - act.startY));
      setBoxes((prev) =>
        prev.map((b) => (b.id === act.boxId ? { ...b, x: nx, y: ny, w: nw, h: nh } : b))
      );
    } else if (act.type === 'move-box') {
      setBoxes((prev) =>
        prev.map((b) => {
          if (b.id !== act.boxId) return b;
          const nx = Math.max(0, Math.min(1 - b.w, pt.x - act.offsetX));
          const ny = Math.max(0, Math.min(1 - b.h, pt.y - act.offsetY));
          return { ...b, x: nx, y: ny };
        })
      );
    } else if (act.type === 'resize-box') {
      setBoxes((prev) =>
        prev.map((b) => {
          if (b.id !== act.boxId) return b;
          const nw = Math.max(0.03, Math.min(1 - b.x, pt.x - b.x));
          const nh = Math.max(0.025, Math.min(1 - b.y, pt.y - b.y));
          return { ...b, w: nw, h: nh };
        })
      );
    } else if (act.type === 'paint') {
      setStrokes((prev) =>
        prev.map((s) => (s.id === act.strokeId ? { ...s, points: [...s.points, pt] } : s))
      );
    }
  };

  const handlePointerUp = () => {
    const act = interactionRef.current;
    if (act.type === 'draw-box') {
      setBoxes((prev) => prev.filter((b) => b.id !== act.boxId || (b.w >= 0.03 && b.h >= 0.025)));
    }
    interactionRef.current = { type: 'none' };
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoxes(prev.boxes);
    setStrokes(prev.strokes);
    setSelectedBoxId(null);
  };

  const handleAutoDetect = async () => {
    if (!source) return;
    setError(null);
    setLivePreview(false);
    setDetecting(true);
    setDetectStatus('AI scanning video frames for subtitles...');
    try {
      pushHistory();
      const found = await detectSubtitlesMultiFrame(
        source.url,
        source.width,
        source.height,
        source.duration,
        detectZone,
        detectSensitivity,
        setDetectStatus
      );
      setBoxes(found);
      setSelectedBoxId(found[0]?.id ?? null);
      showToast(
        `AI detected ${found.length} subtitle ${found.length === 1 ? 'area' : 'areas'} — toggle Live Preview to inspect!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auto detection failed.');
    } finally {
      setDetecting(false);
      setDetectStatus('');
    }
  };

  const handleExport = async () => {
    if (!source) return;
    setError(null);

    let activeBoxes = boxes.map((b) => ({ ...b }));
    const activeStrokes = strokes.map((s) => ({ ...s, points: [...s.points] }));
    const hasAnyMask = activeBoxes.length > 0 || activeStrokes.some((s) => !s.isEraser);

    if (!hasAnyMask) {
      if (mode === 'ai') {
        setDetecting(true);
        setDetectStatus('Scanning frames for subtitles...');
        try {
          const found = await detectSubtitlesMultiFrame(
            source.url,
            source.width,
            source.height,
            source.duration,
            detectZone,
            detectSensitivity,
            setDetectStatus
          );
          activeBoxes = found;
          setBoxes(found);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Auto detection failed.');
          setDetecting(false);
          setDetectStatus('');
          return;
        }
        setDetecting(false);
        setDetectStatus('');
      } else {
        setError('Drag a box (or paint with the brush) over the subtitle first, or switch to AI Auto Detect.');
        return;
      }
    }

    if (editVideoRef.current && !editVideoRef.current.paused) {
      editVideoRef.current.pause();
      setIsPlaying(false);
    }

    setProcessing(true);
    setProgress(0);
    setStatusText(`Removing subtitles smoothly at 30 FPS (.${outputFormat.toUpperCase()})...`);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });

    const exportMaskCanvas = document.createElement('canvas');
    const exportTempCanvas = document.createElement('canvas');
    const snapOptions = {
      style: removalStyle,
      smoothness,
      haloExpandPx,
      solidAutoColor,
      solidColor,
    };

    try {
      const out = await exportVideoMultiFormat({
        source,
        outputFormat,
        maxHeight: 'original',
        bitrateKbps: 6500,
        fps: 30,
        includeAudio,
        renderCustomFrame: (ctx, video, width, height, t) => {
          ctx.drawImage(video, 0, 0, width, height);
          processVideoSubtitleFrame(
            ctx,
            width,
            height,
            t,
            activeBoxes,
            activeStrokes,
            snapOptions,
            exportMaskCanvas,
            exportTempCanvas
          );
        },
        onProgress: setProgress,
        onStatus: setStatusText,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });

      if (out) {
        setResult(out);
        setSplitCompare(false);
        showToast(`Subtitle-free video ready (.${out.ext.toUpperCase()})!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process video.');
    } finally {
      cancelRef.current = null;
      setProcessing(false);
      setStatusText('');
    }
  };

  const togglePlay = async () => {
    const v = editVideoRef.current;
    if (!v) return;
    if (v.paused) {
      try {
        await v.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (sec: number) => {
    if (!editVideoRef.current) return;
    editVideoRef.current.currentTime = sec;
    setCurrentTime(sec);
    requestAnimationFrame(drawFrame);
  };

  const updateBoxTime = (id: string, field: 'startSec' | 'endSec', val: number) => {
    if (!source) return;
    const clamped = Math.max(0, Math.min(source.duration || 9999, Number.isFinite(val) ? val : 0));
    setBoxes((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        if (field === 'startSec') {
          return { ...b, startSec: Math.min(clamped, b.endSec) };
        }
        return { ...b, endSec: Math.max(clamped, b.startSec) };
      })
    );
  };

  const hasMask = boxes.length > 0 || strokes.some((s) => !s.isEraser);

  return (
    <div className="space-y-5">
      <input
        ref={uploadInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.m4v,.ogg"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!source ? (
        <FileDropzone
          accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.m4v,.ogg"
          label="Drop a video to remove hardcoded subtitles, captions, or date stamps"
          hint="100% Free & Unlimited · Real-Time 30 FPS Live Preview · Manual Box/Brush + AI Auto Detect · Private Browser Processing"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          {/* Hidden source video driving interactive canvas */}
          <video
            ref={editVideoRef}
            src={source.url}
            muted={mutedPreview}
            playsInline
            loop
            onLoadedData={() => drawFrame()}
            onSeeked={() => drawFrame()}
            onEnded={() => setIsPlaying(false)}
            className="hidden"
          />

          {/* Compact File Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs min-w-0">
              <span className="font-bold text-[#0F172A] truncate max-w-[220px] sm:max-w-[300px]">
                {source.file.name}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {source.width}×{source.height}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {formatVideoTime(source.duration)}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {formatBytes(source.file.size)}
              </span>
            </div>

            <button
              type="button"
              disabled={processing || detecting}
              onClick={() => uploadInputRef.current?.click()}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          {/* Main 2-Column Workspace */}
          <div className="grid gap-5 lg:grid-cols-12 items-start">
            {/* LEFT: Live Interactive Video Canvas */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-8 flex flex-col">
              {/* Top Stage Bar: Edit Mask vs Live 30 FPS Clean Preview */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLivePreview(false)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                      !livePreview
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-slate-200 bg-white text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Mask
                  </button>
                  <button
                    type="button"
                    disabled={!hasMask}
                    onClick={() => setLivePreview(true)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-45 ${
                      livePreview
                        ? 'border-[#14B8A6] bg-[#14B8A6] text-white'
                        : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#14B8A6]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Live Clean Preview
                  </button>
                </div>

                {livePreview && hasMask && (
                  <button
                    type="button"
                    onPointerDown={() => setHoldingOriginal(true)}
                    onPointerUp={() => setHoldingOriginal(false)}
                    onPointerLeave={() => setHoldingOriginal(false)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:border-[#2563EB] cursor-pointer select-none"
                  >
                    <EyeOff className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    {holdingOriginal ? 'Showing Original' : 'Hold to Compare Original'}
                  </button>
                )}
              </div>

              {/* Canvas Stage */}
              <div className="relative flex min-h-[380px] sm:min-h-[440px] items-center justify-center bg-[#111318] p-3 select-none">
                <canvas
                  ref={editCanvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`block max-h-[440px] max-w-full rounded-lg shadow-lg touch-none ${
                    livePreview ? 'cursor-pointer' : 'cursor-crosshair'
                  }`}
                />

                {/* Centered Play button hint when paused in Live Clean Preview */}
                {livePreview && !isPlaying && !processing && !detecting && (
                  <button
                    type="button"
                    onClick={() => void togglePlay()}
                    aria-label="Play clean preview"
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#2563EB]/90 text-white shadow-xl ring-4 ring-white/25 hover:bg-[#1D4ED8] hover:scale-105 transition-all cursor-pointer"
                  >
                    <Play className="h-6 w-6 ml-0.5 fill-current" aria-hidden="true" />
                  </button>
                )}

                {/* Helpful floating hint when no mask drawn yet */}
                {!hasMask && !processing && !detecting && (
                  <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-lg bg-black/75 px-3.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-xs whitespace-nowrap">
                    Drag a rectangle over the subtitle — or click AI Auto Detect
                  </div>
                )}

                {/* Processing / Detecting Overlay */}
                {(processing || detecting) && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/75 px-6 text-center text-white backdrop-blur-[2px]">
                    <Loader2 className="h-10 w-10 animate-spin text-[#2563EB]" aria-hidden="true" />
                    <p className="mt-3 text-base font-bold text-white">
                      {detecting ? 'AI Detecting Subtitles...' : 'Exporting Subtitle-Free Video...'}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-300">
                      {detecting ? detectStatus : statusText}
                    </p>
                    {processing && (
                      <div className="mt-4 w-full max-w-xs space-y-2">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full bg-[#2563EB] transition-all duration-150"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                          <span>30 FPS Smooth Encoding</span>
                          <span>{progress}%</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => cancelRef.current?.()}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                        >
                          <Square className="h-3 w-3" />
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Playback Scrubber Bar — High-Contrast Play / Pause visible in Light & Dark Mode */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 bg-white px-4 py-3 text-xs">
                <button
                  type="button"
                  disabled={processing || detecting}
                  onClick={() => void togglePlay()}
                  aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-xs font-bold text-white shadow-sm hover:bg-[#1D4ED8] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={processing || detecting}
                    onClick={() => handleSeek(Math.max(0, currentTime - 1))}
                    title="Back 1 second"
                    aria-label="Back 1 second"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer disabled:opacity-40"
                  >
                    <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={processing || detecting}
                    onClick={() => handleSeek(Math.min(source.duration || 1, currentTime + 1))}
                    title="Forward 1 second"
                    aria-label="Forward 1 second"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer disabled:opacity-40"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <input
                  type="range"
                  aria-label="Video timeline scrubber"
                  min={0}
                  max={Math.max(0.1, source.duration || 1)}
                  step={0.05}
                  value={Math.min(currentTime, source.duration || 1)}
                  disabled={processing || detecting}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="min-w-[110px] flex-1 accent-[#2563EB] cursor-pointer"
                />

                <span className="font-mono text-[11px] font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                  {formatVideoTime(currentTime)} / {formatVideoTime(source.duration)}
                </span>

                <button
                  type="button"
                  onClick={() => setMutedPreview((m) => !m)}
                  aria-label={mutedPreview ? 'Unmute preview' : 'Mute preview'}
                  title={mutedPreview ? 'Unmute preview' : 'Mute preview'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                >
                  {mutedPreview ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* RIGHT: Clean Controls Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 space-y-4">
              {/* Mode Toggle: Manual vs AI Auto Detect */}
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Selection Mode</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    disabled={processing || detecting}
                    onClick={() => setMode('manual')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'manual' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
                    }`}
                  >
                    <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                    Manual
                  </button>
                  <button
                    type="button"
                    disabled={processing || detecting}
                    onClick={() => setMode('ai')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'ai' ? 'bg-white text-[#2563EB] shadow-sm' : 'text-[#64748B]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Auto Detect
                  </button>
                </div>
              </div>

              {mode === 'manual' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDrawTool('box');
                          setLivePreview(false);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                          drawTool === 'box'
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-slate-200 bg-[#F8FAFC] text-[#475569]'
                        }`}
                      >
                        <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                        Box
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawTool('brush');
                          setLivePreview(false);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                          drawTool === 'brush'
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-slate-200 bg-[#F8FAFC] text-[#475569]'
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Brush
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawTool('eraser');
                          setLivePreview(false);
                        }}
                        title="Eraser"
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer ${
                          drawTool === 'eraser'
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-slate-200 bg-[#F8FAFC] text-[#475569]'
                        }`}
                      >
                        <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={history.length === 0 || processing}
                        onClick={handleUndo}
                        title="Undo"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] disabled:opacity-40 cursor-pointer"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={!hasMask || processing}
                        onClick={() => {
                          pushHistory();
                          setBoxes([]);
                          setStrokes([]);
                          setSelectedBoxId(null);
                          setLivePreview(false);
                        }}
                        title="Clear all"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#DC2626] hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {(drawTool === 'brush' || drawTool === 'eraser') && (
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-[#475569]">
                        <span>{drawTool === 'brush' ? 'Brush Size' : 'Eraser Size'}</span>
                        <span className="font-mono text-[#0F172A] tabular-nums">{brushSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={60}
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="mt-1 w-full accent-[#2563EB] cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#475569]">Scan Area</p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'bottom', label: 'Bottom' },
                          { id: 'top-bottom', label: 'Top + Bot' },
                          { id: 'full', label: 'Full Frame' },
                        ] as const
                      ).map((z) => (
                        <button
                          key={z.id}
                          type="button"
                          disabled={detecting || processing}
                          onClick={() => setDetectZone(z.id)}
                          className={`rounded-md border py-1.5 text-[11px] font-semibold cursor-pointer ${
                            detectZone === z.id
                              ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                              : 'border-slate-200 bg-white text-[#475569]'
                          }`}
                        >
                          {z.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-[#475569]">
                      <span>Detection Sensitivity</span>
                      <span className="font-mono text-[#0F172A] tabular-nums">{detectSensitivity}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={95}
                      value={detectSensitivity}
                      disabled={detecting || processing}
                      onChange={(e) => setDetectSensitivity(Number(e.target.value))}
                      className="mt-1 w-full accent-[#2563EB] cursor-pointer"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={detecting || processing}
                    onClick={handleAutoDetect}
                    className="btn-secondary w-full py-2 text-xs"
                  >
                    <ScanSearch className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    Detect Subtitles Now
                  </button>
                </div>
              )}

              {/* Selected Subtitle Regions with Start–End Time Controls */}
              {boxes.length > 0 && (
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                    <span>Subtitle Regions ({boxes.length})</span>
                    <span>Press Del to remove</span>
                  </div>
                  <div className="max-h-32 space-y-1.5 overflow-y-auto pr-0.5">
                    {boxes.map((b, idx) => (
                      <div
                        key={b.id}
                        onClick={() => setSelectedBoxId(b.id)}
                        className={`rounded-lg border p-2 text-[11px] cursor-pointer space-y-1.5 ${
                          selectedBoxId === b.id
                            ? 'border-[#2563EB] bg-blue-50/60'
                            : 'border-slate-200 bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#0F172A]">
                            {b.source === 'ai' ? `AI Subtitle #${idx + 1}` : `Region #${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              pushHistory();
                              setBoxes((prev) => prev.filter((item) => item.id !== b.id));
                              if (selectedBoxId === b.id) setSelectedBoxId(null);
                            }}
                            className="text-[#DC2626] hover:opacity-75 cursor-pointer"
                            aria-label="Delete subtitle region"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
                            <span>Start</span>
                            <input
                              type="number"
                              min={0}
                              max={source.duration}
                              step={0.5}
                              value={b.startSec}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => updateBoxTime(b.id, 'startSec', Number(e.target.value))}
                              className="w-full min-w-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#0F172A]"
                            />
                            <button
                              type="button"
                              title="Set start to current playback time"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateBoxTime(b.id, 'startSec', Number(currentTime.toFixed(1)));
                              }}
                              className="shrink-0 rounded border border-slate-200 bg-white px-1 py-0.5 text-[9px] font-bold text-[#2563EB] hover:bg-blue-50 cursor-pointer"
                            >
                              Now
                            </button>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
                            <span>End</span>
                            <input
                              type="number"
                              min={0}
                              max={source.duration}
                              step={0.5}
                              value={b.endSec}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => updateBoxTime(b.id, 'endSec', Number(e.target.value))}
                              className="w-full min-w-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#0F172A]"
                            />
                            <button
                              type="button"
                              title="Set end to current playback time"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateBoxTime(b.id, 'endSec', Number(currentTime.toFixed(1)));
                              }}
                              className="shrink-0 rounded border border-slate-200 bg-white px-1 py-0.5 text-[9px] font-bold text-[#2563EB] hover:bg-blue-50 cursor-pointer"
                            >
                              Now
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Removal Style */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold text-[#0F172A]">Removal Style</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {REMOVAL_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      disabled={processing}
                      onClick={() => setRemovalStyle(st.id)}
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        removalStyle === st.id
                          ? 'border-[#2563EB] bg-blue-50/60 text-[#0F172A]'
                          : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-xs font-bold text-[#0F172A]">{st.label}</span>
                      <span className="block text-[10px] text-[#64748B]">{st.hint}</span>
                    </button>
                  ))}
                </div>

                {removalStyle === 'solid' ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs">
                    <label className="inline-flex items-center gap-2 font-medium text-[#0F172A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={solidAutoColor}
                        onChange={(e) => setSolidAutoColor(e.target.checked)}
                        className="accent-[#2563EB]"
                      />
                      Auto-match background bar
                    </label>
                    {!solidAutoColor && (
                      <input
                        type="color"
                        value={solidColor}
                        onChange={(e) => setSolidColor(e.target.value)}
                        aria-label="Bar cover color"
                        className="h-6 w-9 cursor-pointer rounded border border-slate-200 bg-transparent"
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-[#475569]">
                        <span>
                          {removalStyle === 'inpaint'
                            ? 'Seamless Blend Smoothness'
                            : removalStyle === 'blur'
                            ? 'Blur Strength'
                            : 'Mosaic Block Size'}
                        </span>
                        <span className="font-mono text-[#0F172A] tabular-nums">{smoothness}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={smoothness}
                        disabled={processing}
                        onChange={(e) => setSmoothness(Number(e.target.value))}
                        className="mt-1 w-full accent-[#2563EB] cursor-pointer"
                      />
                    </div>

                    {removalStyle === 'inpaint' && (
                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-[#475569]">
                          <span>Edge Halo Guard (Removes Outlines)</span>
                          <span className="font-mono text-[#0F172A] tabular-nums">{haloExpandPx}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={4}
                          step={1}
                          value={haloExpandPx}
                          disabled={processing}
                          onChange={(e) => setHaloExpandPx(Number(e.target.value))}
                          className="mt-1 w-full accent-[#2563EB] cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Output Format & Audio */}
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                <select
                  aria-label="Output video format"
                  value={outputFormat}
                  disabled={processing}
                  onChange={(e) => setOutputFormat(e.target.value as VideoContainerFormat)}
                  className="input-field max-w-[145px] py-1.5 text-xs"
                >
                  {STANDARD_VIDEO_EXPORT_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAudio}
                    disabled={processing}
                    onChange={(e) => setIncludeAudio(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  Keep audio
                </label>
              </div>

              {/* Primary Export Button */}
              <button
                type="button"
                disabled={processing || detecting}
                onClick={handleExport}
                className="btn-primary w-full py-3 text-sm font-bold"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing... ({progress}%)
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Remove Subtitles &amp; Export Video
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Exported Clean Video Result Card */}
          {result && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A]" aria-hidden="true" />
                  <span>Subtitle-Free Video Ready</span>
                  <span className="font-mono text-xs font-medium text-[#475569] tabular-nums">
                    ({result.width}×{result.height} · .{result.ext.toUpperCase()} · {formatBytes(result.size)})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {result.browserPlayable && (
                    <button
                      type="button"
                      onClick={() => setSplitCompare((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                        splitCompare
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-slate-200 bg-white text-[#0F172A]'
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {splitCompare ? 'Split Compare ON' : 'Before / After Split'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(
                        result.blob,
                        `${sanitizeBaseName(source.file.name)}-no-subtitles.${result.ext}`
                      )
                    }
                    className="btn-primary py-2 px-4 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download .{result.ext.toUpperCase()}
                  </button>
                </div>
              </div>

              {result.browserPlayable && (
                <div className="flex justify-center rounded-xl bg-[#111318] p-3">
                  <div
                    className="relative inline-flex overflow-hidden rounded-lg"
                    onPointerDown={(e) => {
                      if (!splitCompare) return;
                      draggingSplitRef.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const rect = e.currentTarget.getBoundingClientRect();
                      setSplitPct(
                        Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100)))
                      );
                    }}
                    onPointerMove={(e) => {
                      if (!draggingSplitRef.current || !splitCompare) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      setSplitPct(
                        Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100)))
                      );
                    }}
                    onPointerUp={() => {
                      draggingSplitRef.current = false;
                    }}
                    style={{ cursor: splitCompare ? 'ew-resize' : 'default' }}
                  >
                    <video
                      ref={resultVideoRef}
                      src={result.url}
                      controls
                      playsInline
                      onPlay={() => {
                        if (splitCompare && origCompareVideoRef.current && resultVideoRef.current) {
                          origCompareVideoRef.current.currentTime = resultVideoRef.current.currentTime;
                          origCompareVideoRef.current.play().catch(() => undefined);
                        }
                      }}
                      onPause={() => origCompareVideoRef.current?.pause()}
                      onTimeUpdate={(e) => {
                        if (splitCompare && origCompareVideoRef.current) {
                          const t = e.currentTarget.currentTime;
                          if (Math.abs(origCompareVideoRef.current.currentTime - t) > 0.18) {
                            origCompareVideoRef.current.currentTime = t;
                          }
                        }
                      }}
                      className="block max-h-[420px] max-w-full rounded-lg"
                    />
                    {splitCompare && (
                      <>
                        <video
                          ref={origCompareVideoRef}
                          src={source.url}
                          muted
                          playsInline
                          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                          className="pointer-events-none absolute inset-0 h-full w-full object-contain rounded-lg"
                        />
                        <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                          Original
                        </span>
                        <span className="pointer-events-none absolute right-3 top-3 rounded bg-[#16A34A]/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          Cleaned
                        </span>
                        <div
                          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                          style={{ left: `${splitPct}%` }}
                        >
                          <div className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#2563EB] text-[11px] font-bold text-white shadow">
                            ⇄
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

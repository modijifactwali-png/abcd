import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Columns2,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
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

type UpscaleTarget = 'original' | '2x' | '1080p' | '1440p' | '2160p';

interface EnhanceSettings {
  sharpness: number; // 0..100
  denoise: number; // 0..100
  clarity: number; // 0..100
  vibrance: number; // -30..60
  brightness: number; // -25..25
  contrast: number; // -20..50
}

interface PresetOption {
  id: string;
  label: string;
  settings: EnhanceSettings;
}

const PRESETS: PresetOption[] = [
  {
    id: 'hd-balanced',
    label: 'HD Crisp',
    settings: { sharpness: 48, denoise: 22, clarity: 28, vibrance: 14, brightness: 2, contrast: 10 },
  },
  {
    id: '4k-ultra',
    label: '4K Ultra',
    settings: { sharpness: 72, denoise: 30, clarity: 42, vibrance: 18, brightness: 3, contrast: 16 },
  },
  {
    id: 'low-light',
    label: 'Low-Light Fix',
    settings: { sharpness: 40, denoise: 55, clarity: 35, vibrance: 16, brightness: 12, contrast: 18 },
  },
  {
    id: 'anime-screen',
    label: 'Anime / Screen',
    settings: { sharpness: 82, denoise: 18, clarity: 22, vibrance: 26, brightness: 0, contrast: 14 },
  },
  {
    id: 'cinema',
    label: 'Cinema Pop',
    settings: { sharpness: 52, denoise: 25, clarity: 48, vibrance: 22, brightness: -2, contrast: 22 },
  },
];

// Lightweight WebGL GPU Video Enhancement & CAS Sharpening Engine (with 2D fallback)
class WebGlVideoEnhancer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private locations: Record<string, WebGLUniformLocation | null> = {};

  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl', {
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return;
    this.gl = gl;
    this.init(gl);
  }

  private init(gl: WebGLRenderingContext) {
    const vsSrc = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        v_uv.y = 1.0 - v_uv.y;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;
    const fsSrc = `
      precision mediump float;
      uniform sampler2D u_tex;
      uniform vec2 u_texel;
      uniform float u_sharpness;
      uniform float u_denoise;
      uniform float u_clarity;
      uniform float u_vibrance;
      uniform float u_brightness;
      uniform float u_contrast;
      varying vec2 v_uv;

      vec3 sampleRgb(vec2 offset) {
        return texture2D(u_tex, clamp(v_uv + offset, vec2(0.0), vec2(1.0))).rgb;
      }

      void main() {
        vec3 c = sampleRgb(vec2(0.0));
        vec3 n = sampleRgb(vec2(0.0, -u_texel.y));
        vec3 s = sampleRgb(vec2(0.0, u_texel.y));
        vec3 e = sampleRgb(vec2(u_texel.x, 0.0));
        vec3 w = sampleRgb(vec2(-u_texel.x, 0.0));
        vec3 ne = sampleRgb(vec2(u_texel.x, -u_texel.y));
        vec3 nw = sampleRgb(vec2(-u_texel.x, -u_texel.y));
        vec3 se = sampleRgb(vec2(u_texel.x, u_texel.y));
        vec3 sw = sampleRgb(vec2(-u_texel.x, u_texel.y));

        // 1. Edge-preserving bilateral-inspired denoise (smooths flat noise, protects strong edges)
        if (u_denoise > 0.001) {
          float sigma = 0.055 + u_denoise * 0.14;
          float invSig = 1.0 / (2.0 * sigma * sigma);
          vec3 sum = c;
          float wSum = 1.0;

          vec3 neighbors[8];
          neighbors[0] = n; neighbors[1] = s; neighbors[2] = e; neighbors[3] = w;
          neighbors[4] = ne; neighbors[5] = nw; neighbors[6] = se; neighbors[7] = sw;

          for (int i = 0; i < 8; i++) {
            vec3 d = neighbors[i] - c;
            float dist2 = dot(d, d);
            float wt = exp(-dist2 * invSig);
            sum += neighbors[i] * wt;
            wSum += wt;
          }
          vec3 denoised = sum / wSum;
          c = mix(c, denoised, u_denoise * 0.78);
        }

        // 2. Contrast-Adaptive Sharpening (CAS / Halo-controlled Unsharp Mask)
        if (u_sharpness > 0.001) {
          vec3 blur = (n + s + e + w) * 0.175 + (ne + nw + se + sw) * 0.075;
          vec3 mn = min(c, min(min(n, s), min(e, w)));
          vec3 mx = max(c, max(max(n, s), max(e, w)));
          vec3 detail = c - blur;
          // Limit sharpening overshoot near extreme contrast edges to prevent ringing halos
          vec3 amp = clamp(min(mn, 1.0 - mx) * 2.4 + 0.22, 0.0, 1.0);
          c = clamp(c + detail * (u_sharpness * 2.15) * amp, 0.0, 1.0);
        }

        // 3. Local Micro-Contrast / Clarity (wide radius unsharp boost)
        if (u_clarity > 0.001) {
          vec2 wide = u_texel * 2.5;
          vec3 wideBlur = (
            sampleRgb(vec2(wide.x, 0.0)) +
            sampleRgb(vec2(-wide.x, 0.0)) +
            sampleRgb(vec2(0.0, wide.y)) +
            sampleRgb(vec2(0.0, -wide.y))
          ) * 0.25;
          c = clamp(c + (c - wideBlur) * (u_clarity * 0.65), 0.0, 1.0);
        }

        // 4. Exposure / Brightness & S-curve Contrast
        c = c + vec3(u_brightness * 0.35);
        c = (c - 0.5) * (1.0 + u_contrast * 0.75) + 0.5;
        c = clamp(c, 0.0, 1.0);

        // 5. Intelligent Color Vibrance (boosts muted tones more than already-saturated colors)
        if (abs(u_vibrance) > 0.001) {
          float avg = (c.r + c.g + c.b) / 3.0;
          float mxC = max(c.r, max(c.g, c.b));
          float sat = mxC - min(c.r, min(c.g, c.b));
          float amt = u_vibrance * (1.0 - sat * 0.65);
          c = clamp(mix(vec3(avg), c, 1.0 + amt), 0.0, 1.0);
        }

        gl_FragColor = vec4(c, 1.0);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }
    this.program = prog;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.texture = tex;

    this.locations = {
      u_texel: gl.getUniformLocation(prog, 'u_texel'),
      u_sharpness: gl.getUniformLocation(prog, 'u_sharpness'),
      u_denoise: gl.getUniformLocation(prog, 'u_denoise'),
      u_clarity: gl.getUniformLocation(prog, 'u_clarity'),
      u_vibrance: gl.getUniformLocation(prog, 'u_vibrance'),
      u_brightness: gl.getUniformLocation(prog, 'u_brightness'),
      u_contrast: gl.getUniformLocation(prog, 'u_contrast'),
    };
  }

  public isReady(): boolean {
    return Boolean(this.gl && this.program && this.texture);
  }

  public renderToContext(
    targetCtx: CanvasRenderingContext2D,
    video: HTMLVideoElement,
    width: number,
    height: number,
    settings: EnhanceSettings
  ) {
    const gl = this.gl;
    if (!gl || !this.program || !this.texture) {
      // Fallback: 2D high-quality scaling + CSS filter enhancement
      targetCtx.save();
      targetCtx.imageSmoothingEnabled = true;
      targetCtx.imageSmoothingQuality = 'high';
      const br = 100 + settings.brightness * 0.9;
      const ct = 100 + settings.contrast * 0.9 + settings.clarity * 0.25;
      const sat = 100 + settings.vibrance * 1.1;
      targetCtx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${sat}%)`;
      targetCtx.drawImage(video, 0, 0, width, height);
      targetCtx.restore();
      return;
    }

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      gl.viewport(0, 0, width, height);
    }

    gl.useProgram(this.program);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);

    gl.uniform2f(this.locations.u_texel, 1 / Math.max(1, width), 1 / Math.max(1, height));
    gl.uniform1f(this.locations.u_sharpness, settings.sharpness / 100);
    gl.uniform1f(this.locations.u_denoise, settings.denoise / 100);
    gl.uniform1f(this.locations.u_clarity, settings.clarity / 100);
    gl.uniform1f(this.locations.u_vibrance, settings.vibrance / 100);
    gl.uniform1f(this.locations.u_brightness, settings.brightness / 100);
    gl.uniform1f(this.locations.u_contrast, settings.contrast / 100);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(this.canvas, 0, 0, width, height);
  }

  public dispose() {
    if (this.gl) {
      if (this.texture) this.gl.deleteTexture(this.texture);
      if (this.program) this.gl.deleteProgram(this.program);
    }
    this.gl = null;
    this.program = null;
    this.texture = null;
  }
}

function computeTargetDimensions(
  srcW: number,
  srcH: number,
  target: UpscaleTarget
): { width: number; height: number } {
  const safeW = Math.max(2, srcW || 1280);
  const safeH = Math.max(2, srcH || 720);
  const aspect = safeW / safeH;

  let outW = safeW;
  let outH = safeH;

  if (target === '2x') {
    outW = safeW * 2;
    outH = safeH * 2;
    // Cap safely at 4K UHD bounds so browser MediaRecorder stays smooth
    const maxW = 3840;
    const maxH = 2160;
    if (outW > maxW || outH > maxH) {
      const s = Math.min(maxW / outW, maxH / outH);
      outW *= s;
      outH *= s;
    }
  } else if (target === '1080p' || target === '1440p' || target === '2160p') {
    const desiredShort = target === '1080p' ? 1080 : target === '1440p' ? 1440 : 2160;
    if (aspect >= 1) {
      outH = Math.max(safeH, desiredShort);
      outW = outH * aspect;
    } else {
      // Portrait video (9:16 Reels/Shorts): scale short side (width) to 1080/1440/2160
      outW = Math.max(safeW, desiredShort);
      outH = outW / aspect;
    }
    // Keep within 3840 max side for reliable browser encoding
    const maxDim = 3840;
    if (outW > maxDim || outH > maxDim) {
      const s = maxDim / Math.max(outW, outH);
      outW *= s;
      outH *= s;
    }
  }

  return {
    width: Math.max(2, Math.round(outW / 2) * 2),
    height: Math.max(2, Math.round(outH / 2) * 2),
  };
}

export function VideoQualityUpscalerTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<LoadedVideoMeta | null>(null);
  const [targetPreset, setTargetPreset] = useState<UpscaleTarget>('1080p');
  const [activeStyleId, setActiveStyleId] = useState<string>('hd-balanced');
  const [settings, setSettings] = useState<EnhanceSettings>(PRESETS[0].settings);

  const [compareSplit, setCompareSplit] = useState<number>(50);
  const [showCompare, setShowCompare] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [mutedPreview, setMutedPreview] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const [outputFormat, setOutputFormat] = useState<VideoContainerFormat>('mp4');
  const [bitrateKbps, setBitrateKbps] = useState<number>(12000);
  const [fps, setFps] = useState<30 | 60>(30);
  const [includeAudio, setIncludeAudio] = useState<boolean>(true);

  const [processing, setProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [result, setResult] = useState<VideoProcessOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const enhancerRef = useRef<WebGlVideoEnhancer | null>(null);
  const exportEnhancerRef = useRef<WebGlVideoEnhancer | null>(null);
  const draggingSplitRef = useRef<boolean>(false);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    enhancerRef.current = new WebGlVideoEnhancer();
    return () => {
      cancelRef.current?.();
      enhancerRef.current?.dispose();
      exportEnhancerRef.current?.dispose();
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

  const drawPreviewFrame = useCallback(() => {
    const video = previewVideoRef.current;
    const canvas = previewCanvasRef.current;
    if (!video || !canvas || !source || video.readyState < 2) return;

    const previewMaxW = 960;
    const scale = Math.min(1, previewMaxW / Math.max(1, source.width));
    const pw = Math.max(2, Math.round(source.width * scale));
    const ph = Math.max(2, Math.round(source.height * scale));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw enhanced full frame first
    if (enhancerRef.current) {
      enhancerRef.current.renderToContext(ctx, video, pw, ph, settings);
    } else {
      ctx.drawImage(video, 0, 0, pw, ph);
    }

    // If Before/After split compare is active, draw original unenhanced frame on left side
    if (showCompare) {
      const splitX = Math.round((compareSplit / 100) * pw);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, ph);
      ctx.clip();
      ctx.drawImage(video, 0, 0, pw, ph);
      ctx.restore();

      // Divider line & handle badge
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, ph);
      ctx.stroke();

      // Small circular handle at middle
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.arc(splitX, ph / 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left/right arrows inside handle
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⇄', splitX, ph / 2 + 0.5);
      ctx.restore();
    }
  }, [source, settings, showCompare, compareSplit]);

  // Live animation loop while playing + immediate redraw on settings/seek change
  useEffect(() => {
    if (!source) return;
    let rafId = 0;
    const tick = () => {
      drawPreviewFrame();
      if (previewVideoRef.current && !previewVideoRef.current.paused) {
        setCurrentTime(previewVideoRef.current.currentTime);
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [source, isPlaying, drawPreviewFrame]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const meta = await inspectVideoFile(file);
      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return meta;
      });
      setIsPlaying(false);
      setCurrentTime(0);
      // Automatically pick smart upscale target based on source height
      const shortSide = Math.min(meta.width, meta.height);
      if (shortSide < 1080) {
        setTargetPreset('1080p');
        setBitrateKbps(10000);
      } else if (shortSide < 1440) {
        setTargetPreset('1440p');
        setBitrateKbps(14000);
      } else {
        setTargetPreset('2160p');
        setBitrateKbps(20000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this video file.');
    }
  };

  const togglePlay = async () => {
    const video = previewVideoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (sec: number) => {
    const video = previewVideoRef.current;
    if (!video) return;
    video.currentTime = sec;
    setCurrentTime(sec);
    requestAnimationFrame(drawPreviewFrame);
  };

  const updateSplitFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!showCompare) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    setCompareSplit(pct);
  };

  const applyPreset = (preset: PresetOption) => {
    setActiveStyleId(preset.id);
    setSettings({ ...preset.settings });
  };

  const updateSetting = <K extends keyof EnhanceSettings>(key: K, val: number) => {
    setActiveStyleId('custom');
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleUpscaleExport = async () => {
    if (!source) return;
    if (previewVideoRef.current && !previewVideoRef.current.paused) {
      previewVideoRef.current.pause();
      setIsPlaying(false);
    }
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setProcessing(true);
    setProgress(0);

    const targetDims = computeTargetDimensions(source.width, source.height, targetPreset);
    setStatusText(
      `Upscaling to ${targetDims.width}×${targetDims.height}px (${outputFormat.toUpperCase()})...`
    );

    exportEnhancerRef.current?.dispose();
    const exportGpu = new WebGlVideoEnhancer();
    exportEnhancerRef.current = exportGpu;

    const snapSettings = { ...settings };

    try {
      const out = await exportVideoMultiFormat({
        source,
        outputFormat,
        targetDimensions: targetDims,
        bitrateKbps,
        fps,
        includeAudio,
        renderCustomFrame: (ctx, video, width, height) => {
          exportGpu.renderToContext(ctx, video, width, height, snapSettings);
        },
        onProgress: setProgress,
        onStatus: setStatusText,
        onRegisterCancel: (fn) => {
          cancelRef.current = fn;
        },
      });
      if (out) {
        setResult(out);
        showToast(
          `Upscaled video ready (${out.width}×${out.height}px · .${out.ext.toUpperCase()})`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upscale video.');
    } finally {
      cancelRef.current = null;
      exportGpu.dispose();
      exportEnhancerRef.current = null;
      setProcessing(false);
      setStatusText('');
    }
  };

  const handleReset = () => {
    cancelRef.current?.();
    if (source?.url) URL.revokeObjectURL(source.url);
    if (result?.url) URL.revokeObjectURL(result.url);
    setSource(null);
    setResult(null);
    setProgress(0);
    setStatusText('');
    setIsPlaying(false);
    setCurrentTime(0);
    setError(null);
  };

  const outDims = source ? computeTargetDimensions(source.width, source.height, targetPreset) : null;

  return (
    <div className="space-y-6">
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
          label="Drop a video to upscale resolution to 1080p, 2K, or 4K & enhance clarity"
          hint="Maximum 150 MB · GPU Contrast-Adaptive Sharpening, Denoise & Color Boost · Before/After Live Split · 100% browser-local"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-5">
          {/* Hidden video element driving canvas preview */}
          <video
            ref={previewVideoRef}
            src={source.url}
            muted={mutedPreview}
            playsInline
            loop
            onLoadedData={() => drawPreviewFrame()}
            onSeeked={() => drawPreviewFrame()}
            onEnded={() => setIsPlaying(false)}
            className="hidden"
          />

          {/* Top Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {source.width}×{source.height}px
              </span>
              {outDims && (
                <>
                  <span className="font-semibold text-[#2563EB]">→</span>
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono font-bold text-[#2563EB] tabular-nums">
                    {outDims.width}×{outDims.height}px
                  </span>
                </>
              )}
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {formatVideoTime(source.duration)} · {formatBytes(source.file.size)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={processing}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Video
            </button>
          </div>

          {/* Main Workspace Grid */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Live Before/After Upscaler Preview */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-8 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0F172A]">
                  {showCompare
                    ? 'Live Split Compare — Drag divider left/right to compare Original vs Enhanced'
                    : 'Live Enhanced Video Preview'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowCompare((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    showCompare
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-slate-200 bg-[#F8FAFC] text-[#475569]'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {showCompare ? 'Split View ON' : 'Split View OFF'}
                </button>
              </div>

              <div className="relative flex min-h-[300px] sm:min-h-[400px] flex-1 items-center justify-center bg-[#09090B] p-3">
                {showCompare && (
                  <>
                    <span className="pointer-events-none absolute left-5 top-5 z-10 rounded bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                      Original ({source.height}p)
                    </span>
                    <span className="pointer-events-none absolute right-5 top-5 z-10 rounded bg-[#2563EB]/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                      Enhanced ({outDims?.height}p)
                    </span>
                  </>
                )}
                <canvas
                  ref={previewCanvasRef}
                  onPointerDown={(e) => {
                    if (!showCompare) return;
                    draggingSplitRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    updateSplitFromPointer(e);
                  }}
                  onPointerMove={(e) => {
                    if (!draggingSplitRef.current) return;
                    updateSplitFromPointer(e);
                  }}
                  onPointerUp={() => {
                    draggingSplitRef.current = false;
                  }}
                  className={`max-h-[440px] max-w-full rounded shadow-md touch-none ${
                    showCompare ? 'cursor-ew-resize' : 'cursor-default'
                  }`}
                />
              </div>

              {/* Video Transport Bar */}
              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={processing}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer shrink-0"
                  aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <span className="font-mono text-[11px] text-[#475569] tabular-nums w-10">
                  {formatVideoTime(currentTime)}
                </span>
                <input
                  type="range"
                  aria-label="Seek video preview"
                  min={0}
                  max={Math.max(0.1, source.duration)}
                  step={0.05}
                  value={currentTime}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  disabled={processing}
                  className="flex-1 accent-[#2563EB] cursor-pointer"
                />
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums w-10 text-right">
                  {formatVideoTime(source.duration)}
                </span>
                <button
                  type="button"
                  onClick={() => setMutedPreview((m) => !m)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  aria-label={mutedPreview ? 'Unmute preview' : 'Mute preview'}
                >
                  {mutedPreview ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Right: Upscaling & Enhancement Controls */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
              {/* Target Resolution Upscaling */}
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Target Upscale Resolution</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: '1080p', label: '1080p HD' },
                      { id: '1440p', label: '2K QHD' },
                      { id: '2160p', label: '4K UHD' },
                      { id: '2x', label: '2× Scale' },
                      { id: 'original', label: 'Original' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={processing}
                      onClick={() => {
                        setTargetPreset(opt.id);
                        if (opt.id === '2160p') setBitrateKbps(20000);
                        else if (opt.id === '1440p' || opt.id === '2x') setBitrateKbps(14000);
                        else setBitrateKbps(10000);
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        targetPreset === opt.id
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                          : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Studio Enhancement Presets */}
              <div className="border-t border-slate-100 pt-3.5">
                <p className="text-xs font-bold text-[#0F172A]">Enhancement Presets</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={processing}
                      onClick={() => applyPreset(p)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        activeStyleId === p.id
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fine Tuning Sliders */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  Detail &amp; Clarity Engine
                </div>

                {(
                  [
                    { key: 'sharpness', label: 'Detail Sharpness (CAS)', min: 0, max: 100, suffix: '%' },
                    { key: 'denoise', label: 'Smart Denoise', min: 0, max: 100, suffix: '%' },
                    { key: 'clarity', label: 'Micro-Contrast Clarity', min: 0, max: 100, suffix: '%' },
                    { key: 'vibrance', label: 'Color Vibrance', min: -30, max: 60, suffix: '%' },
                    { key: 'contrast', label: 'Dynamic Contrast', min: -20, max: 50, suffix: '%' },
                    { key: 'brightness', label: 'Exposure / Brightness', min: -25, max: 25, suffix: '' },
                  ] as const
                ).map((s) => (
                  <div key={s.key}>
                    <div className="flex justify-between text-[11px] font-semibold text-[#475569]">
                      <span>{s.label}</span>
                      <span className="font-mono text-[#0F172A] tabular-nums">
                        {settings[s.key] > 0 && s.min < 0 ? `+${settings[s.key]}` : settings[s.key]}
                        {s.suffix}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      value={settings[s.key]}
                      disabled={processing}
                      onChange={(e) => updateSetting(s.key, Number(e.target.value))}
                      className="mt-0.5 w-full accent-[#2563EB] cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              {/* Export Options */}
              <div className="space-y-3 border-t border-slate-100 pt-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="upscale-format" className="block text-[11px] font-semibold text-[#475569]">
                      Output Format
                    </label>
                    <select
                      id="upscale-format"
                      value={outputFormat}
                      disabled={processing}
                      onChange={(e) => setOutputFormat(e.target.value as VideoContainerFormat)}
                      className="input-field mt-1 py-1.5 text-xs"
                    >
                      {STANDARD_VIDEO_EXPORT_FORMATS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="upscale-bitrate" className="block text-[11px] font-semibold text-[#475569]">
                      Quality Bitrate
                    </label>
                    <select
                      id="upscale-bitrate"
                      value={bitrateKbps}
                      disabled={processing}
                      onChange={(e) => setBitrateKbps(Number(e.target.value))}
                      className="input-field mt-1 py-1.5 text-xs"
                    >
                      <option value={6000}>High (6 Mbps)</option>
                      <option value={10000}>HD Crisp (10 Mbps)</option>
                      <option value={14000}>2K Studio (14 Mbps)</option>
                      <option value={20000}>4K Master (20 Mbps)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 font-medium text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeAudio}
                      disabled={processing}
                      onChange={(e) => setIncludeAudio(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    Keep original audio
                  </label>
                  <div className="flex items-center gap-1">
                    {([30, 60] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        disabled={processing}
                        onClick={() => setFps(rate)}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          fps === rate
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-[#475569]'
                        }`}
                      >
                        {rate} FPS
                      </button>
                    ))}
                  </div>
                </div>

                {processing ? (
                  <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
                        {statusText || 'Upscaling frames...'}
                      </span>
                      <span className="font-mono text-[#2563EB] tabular-nums">{progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full bg-[#2563EB] transition-all duration-200"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => cancelRef.current?.()}
                      className="btn-secondary w-full py-1.5 text-xs"
                    >
                      <Square className="h-3 w-3" />
                      Cancel Upscaling
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleUpscaleExport}
                    className="btn-primary w-full py-2.5 text-sm"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Upscale &amp; Enhance Video
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Exported Output Card */}
          {result && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      Upscaled Video Ready ({result.width} × {result.height}px · .{result.ext.toUpperCase()})
                    </p>
                    <p className="text-xs text-[#475569]">
                      Output size: {formatBytes(result.size)} · Enhanced locally with zero watermarks
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadBlob(
                      result.blob,
                      `${sanitizeBaseName(source.file.name)}-upscaled-${result.height}p.${result.ext}`
                    )
                  }
                  className="btn-primary py-2 px-4 text-xs"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Upscaled Video
                </button>
              </div>
              {result.browserPlayable && (
                <video
                  src={result.url}
                  controls
                  className="max-h-[380px] w-full rounded-lg bg-black"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

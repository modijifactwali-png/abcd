import { useEffect, useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Video,
  Square,
} from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

const MAX_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB browser safety cap

type ResolutionPreset = 'original' | '1080' | '720' | '480' | '360';

interface SourceVideo {
  file: File;
  url: string;
  width: number;
  height: number;
  duration: number;
}

interface CompressedVideoResult {
  blob: Blob;
  url: string;
  size: number;
  width: number;
  height: number;
  mimeType: string;
  ext: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function pickSupportedRecorderMime(includeAudio: boolean): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;

  const candidates = includeAudio
    ? [
        { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
        { mimeType: 'video/mp4', ext: 'mp4' },
        { mimeType: 'video/webm', ext: 'webm' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/mp4', ext: 'mp4' },
        { mimeType: 'video/webm', ext: 'webm' },
      ];

  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) {
      return item;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function computeTargetDimensions(
  srcW: number,
  srcH: number,
  preset: ResolutionPreset
): { width: number; height: number } {
  if (preset === 'original') {
    return {
      width: Math.max(2, srcW - (srcW % 2)),
      height: Math.max(2, srcH - (srcH % 2)),
    };
  }
  const maxShortOrHeight = Number(preset);
  if (srcH <= maxShortOrHeight) {
    return {
      width: Math.max(2, srcW - (srcW % 2)),
      height: Math.max(2, srcH - (srcH % 2)),
    };
  }
  const scale = maxShortOrHeight / srcH;
  const w = Math.max(2, Math.round((srcW * scale) / 2) * 2);
  const h = Math.max(2, Math.round((srcH * scale) / 2) * 2);
  return { width: w, height: h };
}

export function VideoCompressorTool() {
  const { showToast } = useToast();
  const [source, setSource] = useState<SourceVideo | null>(null);
  const [resolution, setResolution] = useState<ResolutionPreset>('720');
  const [bitrateKbps, setBitrateKbps] = useState<number>(1200);
  const [fps, setFps] = useState<number>(30);
  const [keepAudio, setKeepAudio] = useState<boolean>(true);

  const [compressing, setCompressing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [result, setResult] = useState<CompressedVideoResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source?.url]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  const handleFiles = async (files: FileList | File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });

    const isVideo =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|ogg|ogv)$/i.test(file.name);
    if (!isVideo) {
      setError('Unsupported file type. Please select an MP4, WebM, MOV, or OGG video file.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError(
        `Video is too large (${formatBytes(file.size)}). Maximum supported size is 150 MB.`
      );
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const meta = await new Promise<{ width: number; height: number; duration: number }>(
        (resolve, reject) => {
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.muted = true;
          v.playsInline = true;
          v.onloadedmetadata = () => {
            if (!v.videoWidth || !v.videoHeight) {
              reject(new Error('Could not detect video frames. This codec may not be supported by your browser.'));
              return;
            }
            resolve({
              width: v.videoWidth,
              height: v.videoHeight,
              duration: Number.isFinite(v.duration) ? v.duration : 0,
            });
          };
          v.onerror = () => {
            reject(
              new Error(
                'This video format or codec could not be decoded by your browser. Try MP4 (H.264) or WebM.'
              )
            );
          };
          v.src = objectUrl;
        }
      );

      setSource((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return {
          file,
          url: objectUrl,
          width: meta.width,
          height: meta.height,
          duration: meta.duration,
        };
      });
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setError(err instanceof Error ? err.message : 'Unable to inspect video file.');
    }
  };

  const handleCompress = async () => {
    if (!source) return;
    setError(null);

    const recorderFormat = pickSupportedRecorderMime(keepAudio);
    if (!recorderFormat) {
      setError('Your browser does not support client-side MediaRecorder video compression.');
      return;
    }

    setResult((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setCompressing(true);
    setProgress(0);

    const targetDims = computeTargetDimensions(source.width, source.height, resolution);
    const hiddenVideo = document.createElement('video');
    hiddenVideo.src = source.url;
    hiddenVideo.playsInline = true;
    hiddenVideo.crossOrigin = 'anonymous';
    hiddenVideo.muted = !keepAudio;

    const canvas = document.createElement('canvas');
    canvas.width = targetDims.width;
    canvas.height = targetDims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Canvas 2D context is unavailable in this browser.');
      setCompressing(false);
      return;
    }

    let audioCtx: AudioContext | null = null;
    let rafId = 0;
    let recorder: MediaRecorder | null = null;
    let cancelled = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      hiddenVideo.pause();
      hiddenVideo.removeAttribute('src');
      hiddenVideo.load();
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => undefined);
      }
      cancelRef.current = null;
    };

    cancelRef.current = () => {
      cancelled = true;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
      setCompressing(false);
      setProgress(0);
    };

    try {
      await new Promise<void>((resolve, reject) => {
        hiddenVideo.oncanplay = () => resolve();
        hiddenVideo.onerror = () =>
          reject(new Error('Failed to load video stream for compression.'));
        hiddenVideo.load();
      });

      if (cancelled) return;

      const canvasStream = canvas.captureStream(fps);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      if (keepAudio) {
        try {
          const AudioContextCtor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtx = new AudioContextCtor();
          const mediaSource = audioCtx.createMediaElementSource(hiddenVideo);
          const audioDest = audioCtx.createMediaStreamDestination();
          mediaSource.connect(audioDest);
          audioDest.stream.getAudioTracks().forEach((track) => tracks.push(track));
        } catch {
          // Video may have no audio track or browser restricted audio capture; continue video-only
          hiddenVideo.muted = true;
        }
      }

      const combinedStream = new MediaStream(tracks);
      const chunks: Blob[] = [];

      const recorderOptions: MediaRecorderOptions = {
        videoBitsPerSecond: bitrateKbps * 1000,
        ...(keepAudio ? { audioBitsPerSecond: 96_000 } : {}),
        ...(recorderFormat.mimeType ? { mimeType: recorderFormat.mimeType } : {}),
      };

      recorder = new MediaRecorder(combinedStream, recorderOptions);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve, reject) => {
        if (!recorder) return reject(new Error('Recorder not initialized.'));
        recorder.onstop = () => {
          const finalMime =
            recorder?.mimeType || recorderFormat.mimeType || 'video/webm';
          resolve(new Blob(chunks, { type: finalMime }));
        };
        recorder.onerror = () => reject(new Error('Video encoding encountered an error.'));
      });

      const drawLoop = () => {
        if (cancelled) return;
        if (hiddenVideo.paused || hiddenVideo.ended) return;
        ctx.drawImage(hiddenVideo, 0, 0, targetDims.width, targetDims.height);
        if (source.duration > 0) {
          const pct = Math.min(99, Math.round((hiddenVideo.currentTime / source.duration) * 100));
          setProgress(pct);
        }
        rafId = requestAnimationFrame(drawLoop);
      };

      hiddenVideo.onended = () => {
        ctx.drawImage(hiddenVideo, 0, 0, targetDims.width, targetDims.height);
        setProgress(100);
        if (recorder && recorder.state !== 'inactive') {
          recorder.stop();
        }
      };

      recorder.start(250);
      if (audioCtx && audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      await hiddenVideo.play();
      drawLoop();

      const outputBlob = await recordingDone;
      if (cancelled) return;

      const outUrl = URL.createObjectURL(outputBlob);
      const actualMime = outputBlob.type || recorderFormat.mimeType || 'video/webm';
      const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';

      setResult({
        blob: outputBlob,
        url: outUrl,
        size: outputBlob.size,
        width: targetDims.width,
        height: targetDims.height,
        mimeType: actualMime,
        ext,
      });
      showToast(`Video compressed (${formatBytes(outputBlob.size)})`);
    } catch (err) {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : 'Video compression failed.');
      }
    } finally {
      cleanup();
      if (!cancelled) {
        setCompressing(false);
      }
    }
  };

  const handleCancel = () => {
    cancelRef.current?.();
    showToast('Compression cancelled', 'info');
  };

  const handleDownload = () => {
    if (!result || !source) return;
    const filename = `${sanitizeBaseName(source.file.name)}-compressed.${result.ext}`;
    downloadBlob(result.blob, filename);
    showToast(`Downloaded ${filename}`);
  };

  const handleReset = () => {
    cancelRef.current?.();
    if (source?.url) URL.revokeObjectURL(source.url);
    if (result?.url) URL.revokeObjectURL(result.url);
    setSource(null);
    setResult(null);
    setProgress(0);
    setError(null);
  };

  const targetDims = source
    ? computeTargetDimensions(source.width, source.height, resolution)
    : null;

  const savingsPct =
    source && result
      ? ((source.file.size - result.size) / source.file.size) * 100
      : 0;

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
          accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.m4v"
          label="Drop an MP4, WebM, or MOV video here to compress"
          hint="Maximum 150 MB · Adjust resolution, bitrate, and audio · Processed locally in your browser"
          onFiles={handleFiles}
        />
      ) : (
        <div className="space-y-6">
          {/* Source metadata summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#0F172A]">{source.file.name}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {source.width} × {source.height}px
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-[#475569] tabular-nums">
                {formatTime(source.duration)}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatBytes(source.file.size)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={compressing}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Change Video
            </button>
          </div>

          {/* Compression Controls */}
          <div className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="vid-res" className="block text-xs font-semibold text-[#0F172A]">
                Max Resolution
              </label>
              <select
                id="vid-res"
                value={resolution}
                disabled={compressing}
                onChange={(e) => setResolution(e.target.value as ResolutionPreset)}
                className="input-field mt-1.5 text-sm"
              >
                <option value="original">Keep Original ({source.height}p)</option>
                <option value="1080">1080p Full HD</option>
                <option value="720">720p HD (Recommended)</option>
                <option value="480">480p SD (Compact)</option>
                <option value="360">360p (Smallest)</option>
              </select>
              {targetDims && (
                <p className="mt-1 font-mono text-[11px] text-[#64748B] tabular-nums">
                  Output: {targetDims.width} × {targetDims.height}px
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="vid-bitrate" className="text-xs font-semibold text-[#0F172A]">
                  Video Bitrate
                </label>
                <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                  {bitrateKbps >= 1000
                    ? `${(bitrateKbps / 1000).toFixed(1)} Mbps`
                    : `${bitrateKbps} kbps`}
                </span>
              </div>
              <input
                id="vid-bitrate"
                type="range"
                min={300}
                max={4000}
                step={100}
                value={bitrateKbps}
                disabled={compressing}
                onChange={(e) => setBitrateKbps(Number(e.target.value))}
                className="mt-3 w-full accent-[#2563EB]"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[#64748B]">
                <span>Smaller</span>
                <span>Sharper</span>
              </div>
            </div>

            <div>
              <label htmlFor="vid-fps" className="block text-xs font-semibold text-[#0F172A]">
                Frame Rate
              </label>
              <select
                id="vid-fps"
                value={fps}
                disabled={compressing}
                onChange={(e) => setFps(Number(e.target.value))}
                className="input-field mt-1.5 text-sm"
              >
                <option value={30}>30 FPS (Standard)</option>
                <option value={24}>24 FPS (Smaller file)</option>
                <option value={15}>15 FPS (Screen / Demo)</option>
              </select>
            </div>

            <div className="flex flex-col justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">Audio Track</span>
              <label className="mt-2 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepAudio}
                  disabled={compressing}
                  onChange={(e) => setKeepAudio(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                <span>Keep original audio</span>
              </label>
            </div>
          </div>

          {/* Compress / Progress Bar */}
          {compressing ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                  Compressing video in your browser...
                </span>
                <span className="font-mono text-sm font-bold text-[#2563EB] tabular-nums">
                  {progress}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>
                  Keep this tab open while encoding plays through the clip in real time.
                </span>
                <button type="button" onClick={handleCancel} className="btn-secondary py-1.5 px-3 text-xs">
                  <Square className="h-3 w-3" aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#64748B]">
                Client-side compression encodes at real-time playback speed (~{formatTime(source.duration)}).
              </p>
              <button
                type="button"
                onClick={handleCompress}
                className="btn-primary px-5 py-2.5"
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                Compress Video
              </button>
            </div>
          )}

          {/* Compression Metrics & Results */}
          {result && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[#64748B]">Original Size</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                    {formatBytes(source.file.size)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Compressed Size</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                    {formatBytes(result.size)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Size Reduction</p>
                  <p
                    className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                      savingsPct > 0 ? 'text-[#16A34A]' : 'text-[#D97706]'
                    }`}
                  >
                    {savingsPct >= 0
                      ? `-${savingsPct.toFixed(1)}%`
                      : `+${Math.abs(savingsPct).toFixed(1)}%`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Output Resolution</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                    {result.width} × {result.height}px
                  </p>
                </div>
              </div>

              {savingsPct <= 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  The source clip was already tightly compressed. Try lowering the Video Bitrate slider or picking a smaller Max Resolution (such as 480p) for stronger reduction.
                </div>
              )}

              <div className="grid gap-5 md:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-[#0F172A]">Original Video</span>
                    <span className="font-mono text-[#64748B] tabular-nums">
                      {formatBytes(source.file.size)}
                    </span>
                  </div>
                  <div className="bg-slate-950 p-2">
                    <video
                      src={source.url}
                      controls
                      className="mx-auto max-h-60 w-full rounded object-contain"
                    />
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      Compressed ({result.ext.toUpperCase()})
                    </span>
                    <span className="font-mono text-[#64748B] tabular-nums">
                      {formatBytes(result.size)}
                    </span>
                  </div>
                  <div className="bg-slate-950 p-2">
                    <video
                      src={result.url}
                      controls
                      className="mx-auto max-h-60 w-full rounded object-contain"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <p className="text-xs text-[#64748B]">
                  {savingsPct > 0
                    ? `Saved ${formatBytes(source.file.size - result.size)} (${savingsPct.toFixed(1)}% smaller).`
                    : 'Compression complete.'}
                </p>
                <button type="button" onClick={handleDownload} className="btn-primary px-5 py-2.5">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Compressed Video (.{result.ext})
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

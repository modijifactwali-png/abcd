// Shared client-side video metadata, MediaRecorder, WAV encoding, and pure-TS GIF89a encoding utilities

import {
  ALL_VIDEO_FORMATS,
  AUDIO_EXPORT_FORMATS,
  transcodeAudioWithFFmpeg,
  transcodeVideoWithFFmpeg,
  type AudioOutputFormat,
  type VideoContainerFormat,
} from './ffmpegEngine';

export {
  ALL_VIDEO_FORMATS,
  STANDARD_VIDEO_EXPORT_FORMATS,
  AUDIO_EXPORT_FORMATS,
  type AudioOutputFormat,
  type VideoContainerFormat,
  type VideoFormatMeta,
  type AudioFormatMeta,
} from './ffmpegEngine';

export const MAX_VIDEO_FILE_BYTES = 150 * 1024 * 1024; // 150 MB

export interface LoadedVideoMeta {
  file: File;
  url: string;
  width: number;
  height: number;
  duration: number;
  browserPlayable: boolean;
}

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatVideoTimePrecise(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00.0';
  const mins = Math.floor(seconds / 60);
  const rem = seconds - mins * 60;
  return `${mins}:${rem.toFixed(1).padStart(4, '0')}`;
}

export function isSupportedVideoFile(file: File): boolean {
  return (
    file.type.startsWith('video/') ||
    /\.(mp4|webm|mov|m4v|ogg|ogv|mkv|avi|flv|wmv)$/i.test(file.name)
  );
}

export async function inspectVideoFile(
  file: File,
  options: { allowNonNative?: boolean } = {}
): Promise<LoadedVideoMeta> {
  if (!isSupportedVideoFile(file)) {
    throw new Error(
      'Unsupported file type. Please choose an MP4, WebM, MOV, AVI, MKV, FLV, or WMV video.'
    );
  }
  if (file.size > MAX_VIDEO_FILE_BYTES) {
    throw new Error('Video exceeds the 150 MB browser safety limit. Please pick a smaller clip.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const meta = await new Promise<{ width: number; height: number; duration: number }>(
      (resolve, reject) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.muted = true;
        video.playsInline = true;
        video.onloadedmetadata = () => {
          if (!video.videoWidth || !video.videoHeight) {
            reject(
              new Error(
                'Could not decode video frames natively in this browser.'
              )
            );
            return;
          }
          resolve({
            width: video.videoWidth,
            height: video.videoHeight,
            duration: Number.isFinite(video.duration) ? video.duration : 0,
          });
        };
        video.onerror = () => {
          reject(
            new Error(
              'Unable to play this video codec natively in the browser.'
            )
          );
        };
        video.src = objectUrl;
      }
    );

    return {
      file,
      url: objectUrl,
      width: meta.width,
      height: meta.height,
      duration: meta.duration,
      browserPlayable: true,
    };
  } catch (err) {
    if (options.allowNonNative) {
      return {
        file,
        url: objectUrl,
        width: 0,
        height: 0,
        duration: 0,
        browserPlayable: false,
      };
    }
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export type VideoFormatChoice = 'auto' | 'webm-vp9' | 'webm-vp8' | 'mp4';

export interface ResolvedMime {
  mimeType: string;
  ext: string;
  label: string;
}

export function getSupportedVideoFormats(): Array<{
  id: VideoFormatChoice;
  label: string;
  ext: string;
  supported: boolean;
}> {
  const canRecord = typeof MediaRecorder !== 'undefined';
  const test = (m: string) => canRecord && MediaRecorder.isTypeSupported(m);

  return [
    {
      id: 'webm-vp9',
      label: 'WebM (VP9 — Best Compression)',
      ext: 'webm',
      supported: test('video/webm;codecs=vp9,opus') || test('video/webm;codecs=vp9'),
    },
    {
      id: 'webm-vp8',
      label: 'WebM (VP8 — Wide Compatibility)',
      ext: 'webm',
      supported: test('video/webm;codecs=vp8,opus') || test('video/webm;codecs=vp8') || test('video/webm'),
    },
    {
      id: 'mp4',
      label: 'MP4 (H.264 — Universal)',
      ext: 'mp4',
      supported: test('video/mp4;codecs=avc1,mp4a.40.2') || test('video/mp4'),
    },
  ];
}

export function pickRecorderMime(
  choice: VideoFormatChoice,
  includeAudio: boolean
): ResolvedMime | null {
  if (typeof MediaRecorder === 'undefined') return null;

  const vp9 = includeAudio
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp9']
    : ['video/webm;codecs=vp9'];
  const vp8 = includeAudio
    ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp8', 'video/webm']
    : ['video/webm;codecs=vp8', 'video/webm'];
  const mp4 = includeAudio
    ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4']
    : ['video/mp4;codecs=avc1', 'video/mp4'];

  const order: Array<{ mimes: string[]; ext: string; label: string }> =
    choice === 'mp4'
      ? [
          { mimes: mp4, ext: 'mp4', label: 'MP4' },
          { mimes: vp9, ext: 'webm', label: 'WebM (VP9)' },
          { mimes: vp8, ext: 'webm', label: 'WebM (VP8)' },
        ]
      : choice === 'webm-vp8'
      ? [
          { mimes: vp8, ext: 'webm', label: 'WebM (VP8)' },
          { mimes: vp9, ext: 'webm', label: 'WebM (VP9)' },
          { mimes: mp4, ext: 'mp4', label: 'MP4' },
        ]
      : [
          { mimes: vp9, ext: 'webm', label: 'WebM (VP9)' },
          { mimes: vp8, ext: 'webm', label: 'WebM (VP8)' },
          { mimes: mp4, ext: 'mp4', label: 'MP4' },
        ];

  for (const group of order) {
    for (const mime of group.mimes) {
      if (MediaRecorder.isTypeSupported(mime)) {
        return { mimeType: mime, ext: group.ext, label: group.label };
      }
    }
  }

  return { mimeType: '', ext: 'webm', label: 'WebM' };
}

export function computeEvenDimensions(
  srcW: number,
  srcH: number,
  maxHeight: number | 'original'
): { width: number; height: number } {
  if (maxHeight === 'original' || srcH <= maxHeight) {
    return {
      width: Math.max(2, srcW - (srcW % 2)),
      height: Math.max(2, srcH - (srcH % 2)),
    };
  }
  const scale = maxHeight / srcH;
  return {
    width: Math.max(2, Math.round((srcW * scale) / 2) * 2),
    height: Math.max(2, Math.round((srcH * scale) / 2) * 2),
  };
}

export interface VideoProcessOptions {
  source: LoadedVideoMeta;
  maxHeight?: number | 'original';
  targetDimensions?: { width: number; height: number };
  bitrateKbps?: number;
  fps?: number;
  includeAudio: boolean;
  playbackRate?: number;
  startTimeSec?: number;
  maxDurationSec?: number;
  format?: VideoFormatChoice;
  drawOverlay?: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    currentTime: number
  ) => void;
  renderCustomFrame?: (
    ctx: CanvasRenderingContext2D,
    video: HTMLVideoElement,
    width: number,
    height: number,
    currentTime: number
  ) => void;
  onProgress: (percent: number) => void;
  onRegisterCancel: (cancelFn: () => void) => void;
}

export interface VideoProcessOutput {
  blob: Blob;
  url: string;
  size: number;
  width: number;
  height: number;
  mimeType: string;
  ext: string;
  browserPlayable?: boolean;
}

export async function processVideoInBrowser(
  opts: VideoProcessOptions
): Promise<VideoProcessOutput | null> {
  const {
    source,
    maxHeight = 'original',
    targetDimensions,
    bitrateKbps = 2500,
    fps = 30,
    includeAudio,
    playbackRate = 1,
    startTimeSec = 0,
    maxDurationSec,
    format = 'auto',
    drawOverlay,
    renderCustomFrame,
    onProgress,
    onRegisterCancel,
  } = opts;

  const resolved = pickRecorderMime(format, includeAudio);
  if (!resolved) {
    throw new Error('Your browser does not support client-side MediaRecorder video encoding.');
  }

  const targetDims = targetDimensions
    ? {
        width: Math.max(2, Math.round(targetDimensions.width / 2) * 2),
        height: Math.max(2, Math.round(targetDimensions.height / 2) * 2),
      }
    : computeEvenDimensions(source.width, source.height, maxHeight);
  const hiddenVideo = document.createElement('video');
  hiddenVideo.src = source.url;
  hiddenVideo.playsInline = true;
  hiddenVideo.crossOrigin = 'anonymous';
  hiddenVideo.muted = !includeAudio;
  hiddenVideo.playbackRate = playbackRate;
  hiddenVideo.defaultPlaybackRate = playbackRate;
  if ('preservesPitch' in hiddenVideo) {
    (hiddenVideo as HTMLVideoElement & { preservesPitch: boolean }).preservesPitch = true;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetDims.width;
  canvas.height = targetDims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D rendering context is unavailable in this browser.');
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
  };

  onRegisterCancel(() => {
    cancelled = true;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    cleanup();
  });

  try {
    await new Promise<void>((resolve, reject) => {
      hiddenVideo.oncanplay = () => resolve();
      hiddenVideo.onerror = () =>
        reject(new Error('Failed to decode video stream in this browser.'));
      hiddenVideo.load();
    });

    if (cancelled) return null;

    hiddenVideo.playbackRate = playbackRate;

    const canvasStream = canvas.captureStream(fps);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    if (includeAudio) {
      try {
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioContextCtor();
        const mediaSource = audioCtx.createMediaElementSource(hiddenVideo);
        const audioDest = audioCtx.createMediaStreamDestination();
        mediaSource.connect(audioDest);
        audioDest.stream.getAudioTracks().forEach((t) => tracks.push(t));
      } catch {
        hiddenVideo.muted = true;
      }
    }

    const combinedStream = new MediaStream(tracks);
    const chunks: Blob[] = [];
    const recOpts: MediaRecorderOptions = {
      videoBitsPerSecond: bitrateKbps * 1000,
      ...(includeAudio ? { audioBitsPerSecond: 128_000 } : {}),
      ...(resolved.mimeType ? { mimeType: resolved.mimeType } : {}),
    };

    recorder = new MediaRecorder(combinedStream, recOpts);
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve, reject) => {
      if (!recorder) return reject(new Error('MediaRecorder failed to initialize.'));
      recorder.onstop = () => {
        const outMime = recorder?.mimeType || resolved.mimeType || 'video/webm';
        resolve(new Blob(chunks, { type: outMime }));
      };
      recorder.onerror = () => reject(new Error('Video encoding encountered an error.'));
    });

    const renderFrame = () => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (renderCustomFrame) {
        renderCustomFrame(ctx, hiddenVideo, targetDims.width, targetDims.height, hiddenVideo.currentTime);
      } else {
        ctx.drawImage(hiddenVideo, 0, 0, targetDims.width, targetDims.height);
      }
      if (drawOverlay) {
        drawOverlay(ctx, targetDims.width, targetDims.height, hiddenVideo.currentTime);
      }
    };

    const clipStart = Math.max(0, Math.min(startTimeSec, Math.max(0, (source.duration || 0) - 0.25)));
    const clipEnd =
      maxDurationSec && maxDurationSec > 0
        ? Math.min(source.duration || clipStart + maxDurationSec, clipStart + maxDurationSec)
        : source.duration || 0;
    const clipSpan = Math.max(0.1, clipEnd - clipStart);

    if (clipStart > 0.01) {
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        hiddenVideo.onseeked = done;
        hiddenVideo.currentTime = clipStart;
        setTimeout(done, 450);
      });
    }

    let finished = false;
    const stopRecordingCleanly = () => {
      if (finished) return;
      finished = true;
      renderFrame();
      onProgress(100);
      hiddenVideo.pause();
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    const drawLoop = () => {
      if (cancelled || finished || hiddenVideo.paused || hiddenVideo.ended) return;
      renderFrame();
      if (maxDurationSec && maxDurationSec > 0 && hiddenVideo.currentTime >= clipEnd - 0.03) {
        stopRecordingCleanly();
        return;
      }
      if (clipSpan > 0) {
        const pct = Math.min(
          99,
          Math.max(0, Math.round(((hiddenVideo.currentTime - clipStart) / clipSpan) * 100))
        );
        onProgress(pct);
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    hiddenVideo.onended = () => {
      stopRecordingCleanly();
    };

    recorder.start(250);
    if (audioCtx && audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    await hiddenVideo.play();
    drawLoop();

    const outputBlob = await donePromise;
    if (cancelled) return null;

    const actualMime = outputBlob.type || resolved.mimeType || 'video/webm';
    const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
    const url = URL.createObjectURL(outputBlob);

    return {
      blob: outputBlob,
      url,
      size: outputBlob.size,
      width: targetDims.width,
      height: targetDims.height,
      mimeType: actualMime,
      ext,
      browserPlayable: ext === 'mp4' || ext === 'webm',
    };
  } finally {
    cleanup();
  }
}

export interface MultiFormatVideoExportOptions {
  source: LoadedVideoMeta;
  outputFormat: VideoContainerFormat;
  maxHeight?: number | 'original';
  targetDimensions?: { width: number; height: number };
  bitrateKbps?: number;
  fps?: number;
  includeAudio: boolean;
  playbackRate?: number;
  startTimeSec?: number;
  maxDurationSec?: number;
  drawOverlay?: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    currentTime: number
  ) => void;
  renderCustomFrame?: (
    ctx: CanvasRenderingContext2D,
    video: HTMLVideoElement,
    width: number,
    height: number,
    currentTime: number
  ) => void;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  onRegisterCancel: (cancelFn: () => void) => void;
}

function browserSupportsNativeMp4(includeAudio: boolean): boolean {
  if (typeof MediaRecorder === 'undefined') return false;
  const tests = includeAudio
    ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4']
    : ['video/mp4;codecs=avc1', 'video/mp4'];
  return tests.some((m) => MediaRecorder.isTypeSupported(m));
}

export async function exportVideoMultiFormat(
  opts: MultiFormatVideoExportOptions
): Promise<VideoProcessOutput | null> {
  const {
    source,
    outputFormat,
    maxHeight = 'original',
    targetDimensions,
    bitrateKbps = 2500,
    fps = 30,
    includeAudio,
    playbackRate = 1,
    startTimeSec,
    maxDurationSec,
    drawOverlay,
    renderCustomFrame,
    onProgress,
    onStatus,
    onRegisterCancel,
  } = opts;

  const fileExtMatch = source.file.name.match(/\.([a-z0-9]+)$/i);
  const inputExt = fileExtMatch ? fileExtMatch[1].toLowerCase() : 'mp4';

  const canRunDirectNative =
    source.browserPlayable &&
    ((outputFormat === 'webm') ||
      (outputFormat === 'mp4' && browserSupportsNativeMp4(includeAudio)));

  // Fast path: native MediaRecorder directly for WebM or natively-supported MP4 (including overlays & custom frames)
  if (canRunDirectNative) {
    onStatus?.(`Encoding ${outputFormat.toUpperCase()} natively in browser...`);
    const nativeOut = await processVideoInBrowser({
      source,
      maxHeight,
      targetDimensions,
      bitrateKbps,
      fps,
      includeAudio,
      playbackRate,
      startTimeSec,
      maxDurationSec,
      format: outputFormat === 'mp4' ? 'mp4' : 'webm-vp9',
      drawOverlay,
      renderCustomFrame,
      onProgress,
      onRegisterCancel,
    });
    if (!nativeOut) return null;
    if (nativeOut.ext === outputFormat) {
      return nativeOut;
    }
    // If browser recorded WebM when MP4 was requested, remux via FFmpeg below
    const transcoded = await transcodeVideoWithFFmpeg({
      inputFile: nativeOut.blob,
      inputExt: nativeOut.ext,
      outputFormat,
      maxHeight: 'original',
      bitrateKbps,
      fps,
      includeAudio,
      onProgress,
      onStatus,
      onRegisterCancel,
    });
    URL.revokeObjectURL(nativeOut.url);
    if (!transcoded) return null;
    return {
      blob: transcoded.blob,
      url: URL.createObjectURL(transcoded.blob),
      size: transcoded.blob.size,
      width: nativeOut.width,
      height: nativeOut.height,
      mimeType: transcoded.mimeType,
      ext: transcoded.ext,
      browserPlayable: transcoded.ext === 'mp4' || transcoded.ext === 'webm',
    };
  }

  // Custom frame pipeline (Watermark, Upscaler, Subtitle Remover) + non-native target format
  if (drawOverlay || renderCustomFrame || targetDimensions) {
    if (!source.browserPlayable) {
      throw new Error(
        'Cannot render custom video frames on this codec directly. Convert to MP4 first using Video Converter.'
      );
    }
    onStatus?.('Step 1/2: Processing enhanced video frames...');
    const staged = await processVideoInBrowser({
      source,
      maxHeight,
      targetDimensions,
      bitrateKbps,
      fps,
      includeAudio,
      playbackRate,
      startTimeSec,
      maxDurationSec,
      format: 'webm-vp9',
      drawOverlay,
      renderCustomFrame,
      onProgress: (p) => onProgress(Math.round(p * 0.55)),
      onRegisterCancel,
    });
    if (!staged) return null;

    onStatus?.(`Step 2/2: Converting to .${outputFormat.toUpperCase()}...`);
    const transcoded = await transcodeVideoWithFFmpeg({
      inputFile: staged.blob,
      inputExt: staged.ext,
      outputFormat,
      maxHeight: 'original',
      bitrateKbps,
      fps,
      includeAudio,
      onProgress: (p) => onProgress(55 + Math.round(p * 0.45)),
      onStatus,
      onRegisterCancel,
    });
    URL.revokeObjectURL(staged.url);
    if (!transcoded) return null;

    return {
      blob: transcoded.blob,
      url: URL.createObjectURL(transcoded.blob),
      size: transcoded.blob.size,
      width: staged.width,
      height: staged.height,
      mimeType: transcoded.mimeType,
      ext: transcoded.ext,
      browserPlayable: transcoded.ext === 'mp4' || transcoded.ext === 'webm',
    };
  }

  // Direct FFmpeg WASM transcoding (MOV, AVI, MKV, FLV, WMV, or MP4 fallback / non-native input)
  const dims =
    source.width > 0 && source.height > 0
      ? computeEvenDimensions(source.width, source.height, maxHeight)
      : { width: 0, height: 0 };

  const transcoded = await transcodeVideoWithFFmpeg({
    inputFile: source.file,
    inputExt,
    outputFormat,
    maxHeight,
    bitrateKbps,
    fps,
    includeAudio,
    playbackRate,
    onProgress,
    onStatus,
    onRegisterCancel,
  });
  if (!transcoded) return null;

  const meta = ALL_VIDEO_FORMATS.find((f) => f.id === transcoded.ext);
  return {
    blob: transcoded.blob,
    url: URL.createObjectURL(transcoded.blob),
    size: transcoded.blob.size,
    width: dims.width,
    height: dims.height,
    mimeType: meta?.mimeType || transcoded.mimeType,
    ext: transcoded.ext,
    browserPlayable: transcoded.ext === 'mp4' || transcoded.ext === 'webm',
  };
}

// ===================== PURE-TS WAV ENCODER =====================

export function encodeAudioBufferToWav(
  audioBuffer: AudioBuffer,
  options: { startSec?: number; endSec?: number; mono?: boolean } = {}
): Blob {
  const sampleRate = audioBuffer.sampleRate;
  const startSample = Math.max(0, Math.floor((options.startSec ?? 0) * sampleRate));
  const endSample = Math.min(
    audioBuffer.length,
    options.endSec !== undefined ? Math.ceil(options.endSec * sampleRate) : audioBuffer.length
  );
  const frameCount = Math.max(1, endSample - startSample);
  const numChannels = options.mono ? 1 : Math.min(2, audioBuffer.numberOfChannels);
  const bytesPerSample = 2; // 16-bit PCM
  const dataSize = frameCount * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
    channels.push(audioBuffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = startSample; i < startSample + frameCount; i++) {
    if (numChannels === 1) {
      let sample = 0;
      for (let c = 0; c < channels.length; c++) {
        sample += channels[c][i] ?? 0;
      }
      sample /= channels.length;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    } else {
      for (let c = 0; c < numChannels; c++) {
        const s = channels[c]?.[i] ?? 0;
        const clamped = Math.max(-1, Math.min(1, s));
        view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
        offset += 2;
      }
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

// ===================== PURE-TS AIFF ENCODER (16-BIT BIG-ENDIAN PCM) =====================

function writeIeee80(view: DataView, offset: number, value: number) {
  let sign = 0;
  let v = value;
  if (v < 0) {
    sign = 0x8000;
    v = -v;
  }
  let exp = 0;
  let mantissa = 0;
  if (v !== 0) {
    exp = Math.floor(Math.log2(v));
    mantissa = Math.round((v / Math.pow(2, exp)) * Math.pow(2, 31));
    exp += 16383;
  }
  view.setUint16(offset, sign | exp, false);
  view.setUint32(offset + 2, mantissa >>> 0, false);
  view.setUint32(offset + 6, 0, false);
}

export function encodeAudioBufferToAiff(
  audioBuffer: AudioBuffer,
  options: { startSec?: number; endSec?: number; mono?: boolean } = {}
): Blob {
  const sampleRate = audioBuffer.sampleRate;
  const startSample = Math.max(0, Math.floor((options.startSec ?? 0) * sampleRate));
  const endSample = Math.min(
    audioBuffer.length,
    options.endSec !== undefined ? Math.ceil(options.endSec * sampleRate) : audioBuffer.length
  );
  const frameCount = Math.max(1, endSample - startSample);
  const numChannels = options.mono ? 1 : Math.min(2, audioBuffer.numberOfChannels);
  const bytesPerSample = 2;
  const soundDataSize = frameCount * numChannels * bytesPerSample;
  const totalSize = 54 + soundDataSize;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'FORM');
  view.setUint32(4, totalSize - 8, false);
  writeStr(8, 'AIFF');

  // COMM chunk (26 bytes total: 8 header + 18 payload)
  writeStr(12, 'COMM');
  view.setUint32(16, 18, false);
  view.setInt16(20, numChannels, false);
  view.setUint32(22, frameCount, false);
  view.setInt16(26, 16, false);
  writeIeee80(view, 28, sampleRate);

  // SSND chunk
  writeStr(38, 'SSND');
  view.setUint32(42, soundDataSize + 8, false);
  view.setUint32(46, 0, false); // offset
  view.setUint32(50, 0, false); // blockSize

  const channels: Float32Array[] = [];
  for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
    channels.push(audioBuffer.getChannelData(c));
  }

  let offset = 54;
  for (let i = startSample; i < startSample + frameCount; i++) {
    if (numChannels === 1) {
      let sample = 0;
      for (let c = 0; c < channels.length; c++) sample += channels[c][i] ?? 0;
      sample /= channels.length;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, false);
      offset += 2;
    } else {
      for (let c = 0; c < numChannels; c++) {
        const clamped = Math.max(-1, Math.min(1, channels[c]?.[i] ?? 0));
        view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, false);
        offset += 2;
      }
    }
  }

  return new Blob([buffer], { type: 'audio/aiff' });
}

// ===================== PURE-JS MP3 ENCODER (@breezystack/lamejs) =====================

export async function encodeAudioBufferToMp3(
  audioBuffer: AudioBuffer,
  options: { startSec?: number; endSec?: number; mono?: boolean; bitrateKbps?: number } = {}
): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const sampleRate = audioBuffer.sampleRate;
  const startSample = Math.max(0, Math.floor((options.startSec ?? 0) * sampleRate));
  const endSample = Math.min(
    audioBuffer.length,
    options.endSec !== undefined ? Math.ceil(options.endSec * sampleRate) : audioBuffer.length
  );
  const frameCount = Math.max(1, endSample - startSample);
  const numChannels = options.mono ? 1 : Math.min(2, audioBuffer.numberOfChannels);
  const kbps = options.bitrateKbps ?? 192;

  const encoder = new Mp3Encoder(numChannels, sampleRate, kbps);
  const leftPcm = new Int16Array(frameCount);
  const rightPcm = numChannels === 2 ? new Int16Array(frameCount) : null;

  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;

  for (let i = 0; i < frameCount; i++) {
    const idx = startSample + i;
    if (numChannels === 1) {
      const avg = audioBuffer.numberOfChannels > 1 ? ((ch0[idx] ?? 0) + (ch1[idx] ?? 0)) * 0.5 : (ch0[idx] ?? 0);
      const s = Math.max(-1, Math.min(1, avg));
      leftPcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    } else {
      const sL = Math.max(-1, Math.min(1, ch0[idx] ?? 0));
      const sR = Math.max(-1, Math.min(1, ch1[idx] ?? 0));
      leftPcm[i] = sL < 0 ? sL * 0x8000 : sL * 0x7fff;
      if (rightPcm) rightPcm[i] = sR < 0 ? sR * 0x8000 : sR * 0x7fff;
    }
  }

  const mp3Chunks: BlobPart[] = [];
  const blockSize = 1152;
  for (let i = 0; i < frameCount; i += blockSize) {
    const leftSlice = leftPcm.subarray(i, i + blockSize);
    const buf =
      numChannels === 2 && rightPcm
        ? encoder.encodeBuffer(leftSlice, rightPcm.subarray(i, i + blockSize))
        : encoder.encodeBuffer(leftSlice);
    if (buf.length > 0) {
      mp3Chunks.push(new Uint8Array(buf));
    }
  }
  const flushBuf = encoder.flush();
  if (flushBuf.length > 0) {
    mp3Chunks.push(new Uint8Array(flushBuf));
  }

  return new Blob(mp3Chunks, { type: 'audio/mpeg' });
}

export async function exportAudioMultiFormat(opts: {
  audioBuffer: AudioBuffer;
  format: AudioOutputFormat;
  startSec: number;
  endSec: number;
  mono: boolean;
  bitrateKbps: number;
  onStatus?: (msg: string) => void;
}): Promise<{ blob: Blob; mimeType: string; ext: AudioOutputFormat }> {
  const { audioBuffer, format, startSec, endSec, mono, bitrateKbps, onStatus } = opts;

  if (format === 'wav') {
    onStatus?.('Encoding lossless 16-bit WAV...');
    const blob = encodeAudioBufferToWav(audioBuffer, { startSec, endSec, mono });
    return { blob, mimeType: 'audio/wav', ext: 'wav' };
  }

  if (format === 'aiff') {
    onStatus?.('Encoding studio 16-bit AIFF...');
    const blob = encodeAudioBufferToAiff(audioBuffer, { startSec, endSec, mono });
    return { blob, mimeType: 'audio/aiff', ext: 'aiff' };
  }

  if (format === 'mp3') {
    onStatus?.(`Encoding MP3 (${bitrateKbps} kbps) locally...`);
    const blob = await encodeAudioBufferToMp3(audioBuffer, {
      startSec,
      endSec,
      mono,
      bitrateKbps,
    });
    return { blob, mimeType: 'audio/mpeg', ext: 'mp3' };
  }

  // M4A, OGG, FLAC, WebM (Opus) via lazy-loaded single-threaded FFmpeg WASM
  const wavBlob = encodeAudioBufferToWav(audioBuffer, { startSec, endSec, mono });
  const meta = AUDIO_EXPORT_FORMATS.find((f) => f.id === format)!;
  const out = await transcodeAudioWithFFmpeg({
    wavBlob,
    outputFormat: format,
    bitrateKbps,
    onStatus,
  });
  return {
    blob: out.blob,
    mimeType: meta.mimeType,
    ext: out.ext,
  };
}

// ===================== PURE-TS ANIMATED GIF89a ENCODER =====================
// Uses 6x6x6 Web-Safe + 40 Grayscale/Warm Ramp 256-color Global Palette + fast LZW compression

function buildUniversalPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  // 6x6x6 RGB cube = 216 colors (levels: 0, 51, 102, 153, 204, 255)
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx++] = Math.round((r * 255) / 5);
        palette[idx++] = Math.round((g * 255) / 5);
        palette[idx++] = Math.round((b * 255) / 5);
      }
    }
  }
  // 40 fine grayscale steps for smooth skin tones, shadows, and monochrome frames
  for (let i = 0; i < 40; i++) {
    const v = Math.round(((i + 0.5) * 255) / 40);
    palette[idx++] = v;
    palette[idx++] = v;
    palette[idx++] = v;
  }
  return palette;
}

const UNIVERSAL_PALETTE = buildUniversalPalette();

function quantizeFrameRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  dither: boolean
): Uint8Array {
  const total = width * height;
  const indexed = new Uint8Array(total);
  const work = dither ? new Float32Array(total * 3) : null;

  if (work) {
    for (let i = 0, p = 0; i < total; i++, p += 4) {
      work[i * 3] = rgba[p];
      work[i * 3 + 1] = rgba[p + 1];
      work[i * 3 + 2] = rgba[p + 2];
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      let r: number;
      let g: number;
      let b: number;
      if (work) {
        r = Math.max(0, Math.min(255, work[i * 3]));
        g = Math.max(0, Math.min(255, work[i * 3 + 1]));
        b = Math.max(0, Math.min(255, work[i * 3 + 2]));
      } else {
        const p = i * 4;
        r = rgba[p];
        g = rgba[p + 1];
        b = rgba[p + 2];
      }

      // Check 6x6x6 cube match
      const ri = Math.round((r * 5) / 255);
      const gi = Math.round((g * 5) / 255);
      const bi = Math.round((b * 5) / 255);
      const cubeIdx = ri * 36 + gi * 6 + bi;
      const cr = UNIVERSAL_PALETTE[cubeIdx * 3];
      const cg = UNIVERSAL_PALETTE[cubeIdx * 3 + 1];
      const cb = UNIVERSAL_PALETTE[cubeIdx * 3 + 2];
      const cubeDist = (r - cr) * (r - cr) + (g - cg) * (g - cg) + (b - cb) * (b - cb);

      // Check grayscale ramp match if color is close to neutral
      let bestIdx = cubeIdx;
      let br = cr;
      let bg = cg;
      let bb = cb;

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const grayStep = Math.max(0, Math.min(39, Math.floor((gray * 40) / 256)));
      const gIdx = 216 + grayStep;
      const gv = UNIVERSAL_PALETTE[gIdx * 3];
      const grayDist = (r - gv) * (r - gv) + (g - gv) * (g - gv) + (b - gv) * (b - gv);
      if (grayDist < cubeDist) {
        bestIdx = gIdx;
        br = gv;
        bg = gv;
        bb = gv;
      }

      indexed[i] = bestIdx;

      if (work) {
        const er = r - br;
        const eg = g - bg;
        const eb = b - bb;
        // Fast Atkinson-inspired subtle error diffusion (avoids noisy grain)
        if (x + 1 < width) {
          const n = (i + 1) * 3;
          work[n] += er * 0.375;
          work[n + 1] += eg * 0.375;
          work[n + 2] += eb * 0.375;
        }
        if (y + 1 < height) {
          const n = (i + width) * 3;
          work[n] += er * 0.25;
          work[n + 1] += eg * 0.25;
          work[n + 2] += eb * 0.25;
          if (x + 1 < width) {
            const n2 = (i + width + 1) * 3;
            work[n2] += er * 0.125;
            work[n2 + 1] += eg * 0.125;
            work[n2 + 2] += eb * 0.125;
          }
        }
      }
    }
  }
  return indexed;
}

function lzwEncodeGif(indices: Uint8Array, minCodeSize = 8): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;

  const outBytes: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const emitCode = (code: number, size: number) => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      outBytes.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  // Flat hash map using integer keys: (prefix << 8) | suffix
  let dict = new Map<number, number>();

  emitCode(clearCode, codeSize);

  let prefix = indices[0] ?? 0;
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      emitCode(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        emitCode(clearCode, codeSize);
        dict = new Map<number, number>();
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
      }
      prefix = k;
    }
  }

  emitCode(prefix, codeSize);
  emitCode(eoiCode, codeSize);
  if (bitCount > 0) {
    outBytes.push(bitBuffer & 0xff);
  }

  // Pack into GIF sub-blocks (max 255 bytes each)
  const blocks: number[] = [minCodeSize];
  for (let pos = 0; pos < outBytes.length; pos += 255) {
    const chunkLen = Math.min(255, outBytes.length - pos);
    blocks.push(chunkLen);
    for (let j = 0; j < chunkLen; j++) {
      blocks.push(outBytes[pos + j]);
    }
  }
  blocks.push(0); // block terminator
  return blocks;
}

export function encodeFramesToGifBlob(
  frames: Uint8ClampedArray[],
  width: number,
  height: number,
  delayCentiseconds: number,
  loopForever = true,
  dither = true
): Blob {
  const bytes: number[] = [];

  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const pushU16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  // GIF89a Header
  pushStr('GIF89a');
  pushU16(width);
  pushU16(height);
  bytes.push(0xf7); // Global Color Table Flag (1), Color Res (7), Sort (0), Size (7 => 256 colors)
  bytes.push(0); // Background color index
  bytes.push(0); // Pixel aspect ratio

  // Global Color Table (256 * 3 = 768 bytes)
  for (let i = 0; i < UNIVERSAL_PALETTE.length; i++) {
    bytes.push(UNIVERSAL_PALETTE[i]);
  }

  // NETSCAPE2.0 Looping Application Extension
  if (loopForever) {
    bytes.push(0x21, 0xff, 0x0b);
    pushStr('NETSCAPE2.0');
    bytes.push(0x03, 0x01, 0x00, 0x00, 0x00); // loop infinitely
  }

  const delay = Math.max(2, Math.round(delayCentiseconds));

  for (const rgba of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04); // disposal method 1
    pushU16(delay);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    bytes.push(0x00); // no local color table

    // Indexed pixels + LZW blocks
    const indexed = quantizeFrameRgba(rgba, width, height, dither);
    const lzwBlocks = lzwEncodeGif(indexed, 8);
    for (let i = 0; i < lzwBlocks.length; i++) {
      bytes.push(lzwBlocks[i]);
    }
  }

  // GIF Trailer
  bytes.push(0x3b);

  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}

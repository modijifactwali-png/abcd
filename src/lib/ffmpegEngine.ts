// Lazy-loaded single-threaded FFmpeg WASM engine (no COOP/COEP headers required — works on Hostinger & all browsers)
import type { FFmpeg } from '@ffmpeg/ffmpeg';

export type VideoContainerFormat = 'mp4' | 'webm' | 'mov' | 'avi' | 'mkv' | 'flv' | 'wmv';
export type AudioOutputFormat = 'mp3' | 'wav' | 'm4a' | 'ogg' | 'flac' | 'aiff' | 'webm';

export interface VideoFormatMeta {
  id: VideoContainerFormat;
  label: string;
  shortLabel: string;
  mimeType: string;
  ext: VideoContainerFormat;
  description: string;
}

export const ALL_VIDEO_FORMATS: VideoFormatMeta[] = [
  {
    id: 'mp4',
    label: 'MP4',
    shortLabel: 'MP4 (H.264)',
    mimeType: 'video/mp4',
    ext: 'mp4',
    description: 'Universal — Works on every phone, browser & social platform',
  },
  {
    id: 'webm',
    label: 'WebM',
    shortLabel: 'WebM (VP8/VP9)',
    mimeType: 'video/webm',
    ext: 'webm',
    description: 'Modern web video with compact file sizes',
  },
  {
    id: 'mov',
    label: 'MOV',
    shortLabel: 'MOV (QuickTime)',
    mimeType: 'video/quicktime',
    ext: 'mov',
    description: 'Apple QuickTime format for macOS, iOS & video editors',
  },
  {
    id: 'avi',
    label: 'AVI',
    shortLabel: 'AVI (MPEG-4)',
    mimeType: 'video/x-msvideo',
    ext: 'avi',
    description: 'Classic desktop container for Windows & legacy players',
  },
  {
    id: 'mkv',
    label: 'MKV',
    shortLabel: 'MKV (Matroska)',
    mimeType: 'video/x-matroska',
    ext: 'mkv',
    description: 'Flexible high-compatibility Matroska container',
  },
  {
    id: 'flv',
    label: 'FLV',
    shortLabel: 'FLV (Flash Video)',
    mimeType: 'video/x-flv',
    ext: 'flv',
    description: 'Lightweight streaming container format',
  },
  {
    id: 'wmv',
    label: 'WMV',
    shortLabel: 'WMV (Windows Media)',
    mimeType: 'video/x-ms-wmv',
    ext: 'wmv',
    description: 'Windows Media Video for Microsoft apps & PowerPoint',
  },
];

export const STANDARD_VIDEO_EXPORT_FORMATS: VideoFormatMeta[] = ALL_VIDEO_FORMATS.filter(
  (f) => f.id !== 'wmv'
);

export interface AudioFormatMeta {
  id: AudioOutputFormat;
  label: string;
  mimeType: string;
  ext: AudioOutputFormat;
  description: string;
  supportsBitrate: boolean;
}

export const AUDIO_EXPORT_FORMATS: AudioFormatMeta[] = [
  {
    id: 'mp3',
    label: 'MP3 — Universal Compressed Audio',
    mimeType: 'audio/mpeg',
    ext: 'mp3',
    description: 'Best balance of small file size and universal playback',
    supportsBitrate: true,
  },
  {
    id: 'wav',
    label: 'WAV — Lossless 16-bit PCM',
    mimeType: 'audio/wav',
    ext: 'wav',
    description: 'Uncompressed studio-grade audio for editing',
    supportsBitrate: false,
  },
  {
    id: 'm4a',
    label: 'M4A (AAC) — Apple & Mobile',
    mimeType: 'audio/mp4',
    ext: 'm4a',
    description: 'High efficiency audio for iPhone, macOS & podcasts',
    supportsBitrate: true,
  },
  {
    id: 'ogg',
    label: 'OGG — Open-Source Compact Audio',
    mimeType: 'audio/ogg',
    ext: 'ogg',
    description: 'Compact open format for web & game engines',
    supportsBitrate: true,
  },
  {
    id: 'flac',
    label: 'FLAC — Lossless Compressed',
    mimeType: 'audio/flac',
    ext: 'flac',
    description: 'Bit-perfect lossless audio at smaller size than WAV',
    supportsBitrate: false,
  },
  {
    id: 'aiff',
    label: 'AIFF — Studio Uncompressed (Apple)',
    mimeType: 'audio/aiff',
    ext: 'aiff',
    description: 'Uncompressed PCM audio for Logic Pro & DAWs',
    supportsBitrate: false,
  },
  {
    id: 'webm',
    label: 'WebM Audio (Opus) — Ultra-Compact',
    mimeType: 'audio/webm',
    ext: 'webm',
    description: 'Modern low-bitrate web audio stream',
    supportsBitrate: true,
  },
];

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;
let activeJobLock = false;

const CORE_CDN_URLS = [
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm',
  'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm',
];

async function getFFmpeg(onStatus?: (msg: string) => void): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    onStatus?.('Loading local media encoder (cached after first use)...');
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import('@ffmpeg/ffmpeg'),
      import('@ffmpeg/util'),
    ]);

    const ffmpeg = new FFmpeg();
    let lastErr: unknown = null;

    for (const baseURL of CORE_CDN_URLS) {
      try {
        const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
        const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
        await ffmpeg.load({ coreURL, wasmURL });
        ffmpegInstance = ffmpeg;
        return ffmpeg;
      } catch (err) {
        lastErr = err;
      }
    }

    loadPromise = null;
    throw new Error(
      lastErr instanceof Error
        ? `Could not load local encoder engine: ${lastErr.message}`
        : 'Could not load local media encoder. Please check your internet connection.'
    );
  })();

  return loadPromise;
}

function buildAtempoChain(speed: number): string {
  // FFmpeg atempo supports 0.5 to 2.0 per filter; chain filters for 0.25x..4.0x
  const clamped = Math.max(0.25, Math.min(4.0, speed));
  const parts: string[] = [];
  let remaining = clamped;
  while (remaining > 2.0) {
    parts.push('atempo=2.0');
    remaining /= 2.0;
  }
  while (remaining < 0.5) {
    parts.push('atempo=0.5');
    remaining /= 0.5;
  }
  parts.push(`atempo=${remaining.toFixed(4)}`);
  return parts.join(',');
}

export interface FFmpegVideoTranscodeOptions {
  inputFile: Blob;
  inputExt?: string;
  outputFormat: VideoContainerFormat;
  maxHeight?: number | 'original';
  bitrateKbps?: number;
  fps?: number;
  includeAudio: boolean;
  playbackRate?: number;
  onProgress?: (percent: number) => void;
  onStatus?: (message: string) => void;
  onRegisterCancel?: (cancelFn: () => void) => void;
}

export async function transcodeVideoWithFFmpeg(
  opts: FFmpegVideoTranscodeOptions
): Promise<{ blob: Blob; mimeType: string; ext: VideoContainerFormat } | null> {
  if (activeJobLock) {
    throw new Error('Another local media export is already running. Please wait or cancel it first.');
  }
  activeJobLock = true;
  let cancelled = false;
  let ffmpeg: FFmpeg | null = null;
  let progressListener: ((ev: { progress: number }) => void) | null = null;

  const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const inExt = (opts.inputExt || 'mp4').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'mp4';
  const inputName = `in_${uniqueId}.${inExt}`;
  const outputName = `out_${uniqueId}.${opts.outputFormat}`;

  opts.onRegisterCancel?.(() => {
    cancelled = true;
    if (ffmpeg) {
      try {
        ffmpeg.terminate();
      } catch {
        // ignore
      }
      ffmpegInstance = null;
      loadPromise = null;
    }
  });

  try {
    ffmpeg = await getFFmpeg(opts.onStatus);
    if (cancelled) return null;

    opts.onStatus?.(`Encoding ${opts.outputFormat.toUpperCase()} locally...`);
    opts.onProgress?.(4);

    progressListener = ({ progress }) => {
      if (cancelled) return;
      if (Number.isFinite(progress) && progress >= 0) {
        const pct = Math.max(5, Math.min(98, Math.round(progress * 100)));
        opts.onProgress?.(pct);
      }
    };
    ffmpeg.on('progress', progressListener);

    const inputBytes = new Uint8Array(await opts.inputFile.arrayBuffer());
    await ffmpeg.writeFile(inputName, inputBytes);
    if (cancelled) return null;

    const args: string[] = ['-i', inputName];

    // Video filters: scaling & speed adjustment
    const vfParts: string[] = [];
    const rate = opts.playbackRate ?? 1;
    if (Math.abs(rate - 1) > 0.005) {
      vfParts.push(`setpts=${(1 / rate).toFixed(5)}*PTS`);
    }
    if (opts.maxHeight && opts.maxHeight !== 'original') {
      vfParts.push(`scale=-2:'min(${opts.maxHeight},ih)'`);
    } else {
      // Ensure even width/height for H.264/MPEG4/WMV encoders
      vfParts.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');
    }

    if (vfParts.length > 0) {
      args.push('-vf', vfParts.join(','));
    }

    if (opts.fps && opts.fps > 0) {
      args.push('-r', String(opts.fps));
    }

    const bitrate = `${Math.max(400, opts.bitrateKbps ?? 2200)}k`;

    // Container-specific codec configuration
    switch (opts.outputFormat) {
      case 'mp4':
        args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-b:v', bitrate);
        args.push('-movflags', '+faststart');
        break;
      case 'mov':
        args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-b:v', bitrate);
        args.push('-movflags', '+faststart', '-f', 'mov');
        break;
      case 'mkv':
        args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-b:v', bitrate);
        args.push('-f', 'matroska');
        break;
      case 'webm':
        args.push('-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '6', '-b:v', bitrate);
        args.push('-f', 'webm');
        break;
      case 'avi':
        args.push('-c:v', 'mpeg4', '-q:v', '5', '-b:v', bitrate, '-f', 'avi');
        break;
      case 'flv':
        args.push('-c:v', 'flv1', '-b:v', bitrate, '-f', 'flv');
        break;
      case 'wmv':
        args.push('-c:v', 'wmv2', '-b:v', bitrate, '-f', 'asf');
        break;
    }

    // Audio configuration
    if (!opts.includeAudio) {
      args.push('-an');
    } else {
      if (Math.abs(rate - 1) > 0.005) {
        args.push('-af', buildAtempoChain(rate));
      }
      switch (opts.outputFormat) {
        case 'mp4':
        case 'mov':
        case 'mkv':
          args.push('-c:a', 'aac', '-b:a', '128k');
          break;
        case 'webm':
          args.push('-c:a', 'libvorbis', '-b:a', '128k');
          break;
        case 'avi':
          args.push('-c:a', 'libmp3lame', '-b:a', '128k');
          break;
        case 'flv':
          args.push('-c:a', 'libmp3lame', '-ar', '44100', '-b:a', '128k');
          break;
        case 'wmv':
          args.push('-c:a', 'wmav2', '-b:a', '128k');
          break;
      }
    }

    args.push('-y', outputName);

    const exitCode = await ffmpeg.exec(args);
    if (cancelled) return null;

    if (exitCode !== 0) {
      // Retry without audio in case source video had no audio stream at all
      if (opts.includeAudio) {
        const silentArgs = args
          .filter((a) => a !== '-af' && a !== '-c:a' && a !== '-b:a' && a !== '-ar')
          .filter((a) => !a.startsWith('atempo=') && a !== 'aac' && a !== 'libvorbis' && a !== 'libmp3lame' && a !== 'wmav2' && a !== '128k' && a !== '44100');
        silentArgs.splice(silentArgs.length - 2, 0, '-an');
        const retryCode = await ffmpeg.exec(silentArgs);
        if (retryCode !== 0) {
          throw new Error(`Encoder exited with code ${retryCode} for .${opts.outputFormat.toUpperCase()}.`);
        }
      } else {
        throw new Error(`Encoder exited with code ${exitCode} for .${opts.outputFormat.toUpperCase()}.`);
      }
    }

    const outData = await ffmpeg.readFile(outputName);
    if (cancelled) return null;

    const bytes = outData instanceof Uint8Array ? new Uint8Array(outData) : new TextEncoder().encode(String(outData));
    const meta = ALL_VIDEO_FORMATS.find((f) => f.id === opts.outputFormat)!;
    opts.onProgress?.(100);

    return {
      blob: new Blob([bytes], { type: meta.mimeType }),
      mimeType: meta.mimeType,
      ext: opts.outputFormat,
    };
  } finally {
    if (ffmpeg && progressListener) {
      try {
        ffmpeg.off('progress', progressListener);
      } catch {
        // ignore
      }
    }
    if (ffmpeg && ffmpeg.loaded) {
      await ffmpeg.deleteFile(inputName).catch(() => undefined);
      await ffmpeg.deleteFile(outputName).catch(() => undefined);
    }
    activeJobLock = false;
  }
}

export async function transcodeAudioWithFFmpeg(opts: {
  wavBlob: Blob;
  outputFormat: Exclude<AudioOutputFormat, 'wav' | 'mp3' | 'aiff'>;
  bitrateKbps: number;
  onStatus?: (msg: string) => void;
}): Promise<{ blob: Blob; mimeType: string; ext: AudioOutputFormat }> {
  if (activeJobLock) {
    throw new Error('Another local media export is already running. Please wait a moment.');
  }
  activeJobLock = true;
  let ffmpeg: FFmpeg | null = null;
  const uid = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const inName = `aud_in_${uid}.wav`;
  const outName = `aud_out_${uid}.${opts.outputFormat}`;

  try {
    ffmpeg = await getFFmpeg(opts.onStatus);
    opts.onStatus?.(`Encoding .${opts.outputFormat.toUpperCase()} audio...`);

    const bytes = new Uint8Array(await opts.wavBlob.arrayBuffer());
    await ffmpeg.writeFile(inName, bytes);

    const args = ['-i', inName];
    const br = `${opts.bitrateKbps}k`;

    switch (opts.outputFormat) {
      case 'm4a':
        args.push('-c:a', 'aac', '-b:a', br, '-f', 'ipod');
        break;
      case 'ogg':
        args.push('-c:a', 'libvorbis', '-b:a', br, '-f', 'ogg');
        break;
      case 'flac':
        args.push('-c:a', 'flac', '-f', 'flac');
        break;
      case 'webm':
        args.push('-c:a', 'libopus', '-b:a', br, '-f', 'webm');
        break;
    }

    args.push('-y', outName);
    const code = await ffmpeg.exec(args);
    if (code !== 0) {
      throw new Error(`Audio encoder failed for .${opts.outputFormat.toUpperCase()}.`);
    }

    const outData = await ffmpeg.readFile(outName);
    const outBytes =
      outData instanceof Uint8Array ? new Uint8Array(outData) : new TextEncoder().encode(String(outData));
    const meta = AUDIO_EXPORT_FORMATS.find((f) => f.id === opts.outputFormat)!;

    return {
      blob: new Blob([outBytes], { type: meta.mimeType }),
      mimeType: meta.mimeType,
      ext: opts.outputFormat,
    };
  } finally {
    if (ffmpeg && ffmpeg.loaded) {
      await ffmpeg.deleteFile(inName).catch(() => undefined);
      await ffmpeg.deleteFile(outName).catch(() => undefined);
    }
    activeJobLock = false;
  }
}

import type { ToolSeoProfile } from './types';

export type VideoToolSlug =
  | 'video-upscaler'
  | 'video-subtitle-remover'
  | 'video-converter'
  | 'video-to-gif'
  | 'extract-audio-from-video'
  | 'video-compressor'
  | 'mute-video'
  | 'video-watermark'
  | 'change-video-speed';

export const VIDEO_SEO: Record<VideoToolSlug, ToolSeoProfile> = {
  'video-upscaler': {
    seoTitle: 'Video Quality Upscaler Online Free — Enhance Video to 1080p, 2K & 4K | Toolixoo',
    seoDescription:
      'Upscale and enhance video quality online for free in your browser. Boost resolution to 1080p, 2K, or 4K with GPU Contrast-Adaptive Sharpening, smart denoise, and live split compare.',
    whatIs:
      'Video Quality Upscaler enhances low-resolution or softly compressed videos directly on your device GPU using a real-time WebGL fragment shader—combining bilateral edge-preserving denoising, Contrast-Adaptive Sharpening (CAS), micro-contrast clarity, color vibrance, and high-bitrate resolution upscaling up to 4K UHD.',
    whyUse:
      'Cloud video upscalers lock exports behind subscriptions, add watermarks, and require uploading gigabytes of personal footage. Running GPU sharpening and resolution upscaling locally inside your browser lets you preview Before/After results live and export crisp, watermark-free MP4, WebM, or MOV videos immediately.',
    faqs: [
      {
        question: 'What target resolutions can I upscale my video to?',
        answer:
          'You can upscale clips to 1080p Full HD, 2K QHD (1440p), 4K UHD (2160p), or 2× native scale—or keep the original resolution while applying detail sharpening, denoise, and color vibrance.',
      },
      {
        question: 'Can I compare Original vs Enhanced video before exporting?',
        answer:
          'Yes. The interactive Before / After split divider updates in real time while your video plays or pauses so you can inspect sharpening and noise reduction before clicking Export.',
      },
      {
        question: 'Does upscaling preserve my video audio track?',
        answer:
          'Yes. Original audio preservation is turned on by default and works across MP4, WebM, MOV, MKV, AVI, and FLV exports.',
      },
      {
        question: 'Are my videos uploaded to any server while upscaling?',
        answer:
          'No. Every frame is processed locally using your own browser GPU and MediaRecorder with zero server uploads.',
      },
    ],
  },

  'video-subtitle-remover': {
    seoTitle: 'Video Subtitle Remover Online Free — Manual & AI Auto Detect | Toolixoo',
    seoDescription:
      'Remove hardcoded subtitles, captions, and text overlays from videos online for free. Use Manual Box/Brush masking or AI Auto Subtitle Detection with smart inpainting and zero uploads.',
    whatIs:
      'Video Subtitle Remover cleans burned-in subtitles, hardcoded captions, date stamps, and text overlays from your own MP4, WebM, and MOV videos right inside your browser—offering both Manual Mode (draggable boxes, freehand paint brush, eraser, and undo) and AI Multi-Frame Auto Subtitle Detection paired with Multi-Grid Seamless inpainting.',
    whyUse:
      'Cropping out old subtitles ruins your video framing, while cloud editors often force paid credits or upload private clips to remote servers. Toolixoo detects subtitle bands in your recordings and inpaints clean surrounding background pixels locally on your device with live preview and audio preservation.',
    faqs: [
      {
        question: 'How does AI Auto Detect locate subtitles in a video?',
        answer:
          'When you click Detect Subtitles Now, Toolixoo scans keyframes across your video timeline locally, detects high-contrast text-stroke energy in your chosen zone (Bottom, Top + Bottom, or Full Frame), and places tight editable boxes over detected caption regions.',
      },
      {
        question: 'Can I manually paint or draw boxes over custom captions or timestamps?',
        answer:
          'Yes. Switch to Manual Mode to draw multiple resizable boxes, paint irregular shapes with the Brush tool, refine with the Mask Eraser, or press Delete/Backspace to remove any selected box.',
      },
      {
        question: 'What is the difference between Basic and Pro Smooth inpainting?',
        answer:
          'Basic uses fast directional boundary interpolation ideal for clean solid or gradient backgrounds, while Pro Smooth adds multi-pass diffusion and feathered blending for natural transitions over complex video scenes.',
      },
      {
        question: 'Will my exported subtitle-free video keep its original sound?',
        answer:
          'Yes. Keep Audio is enabled by default so your cleaned MP4, WebM, MOV, MKV, AVI, or FLV video exports with synchronized audio.',
      },
    ],
  },

  'video-converter': {
    seoTitle: 'Online Video Converter — Convert MP4, WebM & MOV Free | Toolixoo',
    seoDescription:
      'Convert MP4, WebM, MOV, and OGG videos directly in your browser with resolution, quality, FPS, and audio controls. Zero uploads, zero watermarks.',
    whatIs:
      'Video Converter re-encodes local video clips into modern WebM (VP9/VP8) or MP4 containers directly inside your web browser using HTML5 Canvas and the MediaRecorder API—with clean controls for output resolution, bitrate preset, frame rate, and audio preservation.',
    whyUse:
      'Desktop editors are slow to open and cloud converters force long uploads of private screen recordings or phone clips. Converting locally keeps every frame private on your own device and outputs ready-to-share videos immediately.',
    faqs: [
      {
        question: 'Which output formats are supported by the Video Converter?',
        answer:
          'Toolixoo automatically detects every native codec supported by your browser—including WebM (VP9), WebM (VP8), and MP4 (H.264) where available—so you always get a clean playable file.',
      },
      {
        question: 'Are my videos uploaded to Toolixoo servers during conversion?',
        answer:
          'No. All decoding and re-encoding happens locally inside your browser tab, keeping personal footage and screen demos private on your device.',
      },
      {
        question: 'Can I downscale a 4K or 1080p clip while converting its format?',
        answer:
          'Yes. Pick 1080p, 720p, or 480p in the Resolution selector to convert format and reduce dimensions in a single pass.',
      },
      {
        question: 'Does the converted video include any watermark?',
        answer:
          'Never. Every video exported on Toolixoo is completely clean with zero watermarks or branding overlays.',
      },
    ],
  },

  'video-to-gif': {
    seoTitle: 'Video to GIF Converter Online Free — MP4 to Animated GIF | Toolixoo',
    seoDescription:
      'Convert MP4, WebM, and MOV clips into smooth looping animated GIFs in your browser. Choose start/end times, width, FPS, and dithering with zero uploads.',
    whatIs:
      'Video to GIF turns short video clips (up to 15 seconds) into crisp, looping animated GIF89a files right inside your browser—complete with exact start and end time trimming, width presets (320px to 640px), frame-rate control (8–15 FPS), and smooth color dithering.',
    whyUse:
      'Product demos, UI bug reports, tutorials, and social reaction loops work best as lightweight auto-playing GIFs that embed anywhere without video players. Encoding locally avoids server queues and keeps unreleased screen recordings confidential.',
    faqs: [
      {
        question: 'What FPS and width give the best balance between smoothness and file size?',
        answer:
          '480px width at 10 FPS or 12 FPS produces smooth motion while keeping animated GIF sizes small enough for documentation, GitHub issues, and chat apps.',
      },
      {
        question: 'Why is the clip duration capped at 15 seconds?',
        answer:
          'Animated GIF is an uncompressed-frame format where long clips quickly balloon to dozens of megabytes. Limiting clips to 15 seconds keeps browser encoding responsive and file sizes practical.',
      },
      {
        question: 'Can I choose whether the GIF loops forever?',
        answer:
          'Yes. Keep "Loop infinitely" checked for continuous looping, or uncheck it to play the animation once.',
      },
      {
        question: 'Does the Video to GIF converter add any watermark?',
        answer:
          'No. Your downloaded .gif file is 100% clean, watermark-free, and encoded purely inside your browser.',
      },
    ],
  },

  'extract-audio-from-video': {
    seoTitle: 'Extract Audio from Video Online Free — Video to WAV | Toolixoo',
    seoDescription:
      'Extract clean lossless WAV audio tracks from MP4, WebM, and MOV videos right in your browser. Trim start/end times, preview waveform, and download instantly.',
    whatIs:
      'Extract Audio from Video decodes the audio track directly from your MP4, WebM, or MOV file in browser memory via the Web Audio API, renders a live waveform preview, lets you trim exact start and end timestamps, and exports a clean 16-bit PCM WAV file.',
    whyUse:
      'Pulling voiceovers, lecture audio, podcast snippets, or sound effects out of video files should not require uploading multi-megabyte recordings to unknown websites. Local Web Audio decoding finishes in seconds and keeps your media completely private.',
    faqs: [
      {
        question: 'Why does the tool export lossless 16-bit WAV audio?',
        answer:
          'WAV preserves full uncompressed studio clarity with universal compatibility across video editors, DAWs, transcription tools, and phones—and encodes instantaneously inside the browser.',
      },
      {
        question: 'Can I extract only a specific section of the video audio?',
        answer:
          'Yes. Enter your desired Trim Start and Trim End seconds before clicking Extract Audio to export only the exact segment you need.',
      },
      {
        question: 'How can I make the extracted WAV file half as large?',
        answer:
          'Enable "Downmix to Mono" before extracting. For spoken voiceovers, lectures, and interviews, mono audio cuts WAV file size in half with no loss in speech clarity.',
      },
      {
        question: 'What if my video has no audio track?',
        answer:
          'If a video file is silent or uses a codec the browser cannot decode, Toolixoo displays a clear notice immediately rather than producing an empty file.',
      },
    ],
  },

  'video-compressor': {
    seoTitle: 'Online Video Compressor — Shrink MP4 & WebM | Toolixoo',
    seoDescription:
      'Compress MP4, WebM, and MOV videos directly inside your browser by tuning resolution, bitrate, frame rate, and audio—with zero cloud uploads.',
    whatIs:
      'Video Compressor shrinks local MP4, WebM, and MOV clips directly inside your browser using HTML5 Video, Canvas, Web Audio, and MediaRecorder—giving you direct control over maximum resolution (1080p down to 360p), video bitrate, frame rate, and audio retention.',
    whyUse:
      'Email clients, Slack workspaces, Discord servers, and support ticket portals impose tight attachment limits on screen recordings and phone clips. Compressing locally avoids waiting for slow gigabyte cloud uploads and keeps private recordings on your device.',
    faqs: [
      {
        question: 'Why does browser video compression run at roughly real-time speed?',
        answer:
          'Because MediaRecorder encodes frames live as the video plays internally inside your browser without uploading to remote servers, a 30-second clip compresses in about 30 seconds.',
      },
      {
        question: 'Which settings cut video file size the fastest?',
        answer:
          'Stepping resolution down to 720p or 480p, lowering video bitrate to 0.8–1.5 Mbps, setting 24 FPS, and muting unneeded background audio typically cuts clip weight dramatically.',
      },
      {
        question: 'What format does the compressed video download in?',
        answer:
          'Your browser exports the best natively supported compressed container (WebM VP9/VP8 or MP4 depending on browser codec support) with exact before/after size comparison.',
      },
      {
        question: 'Does Toolixoo upload my screen recordings to compress them?',
        answer:
          'Never. Every video frame is decoded and re-encoded inside your local browser session so private product demos and personal videos stay on your machine.',
      },
    ],
  },

  'mute-video': {
    seoTitle: 'Mute Video Online Free — Remove Audio from Video | Toolixoo',
    seoDescription:
      'Permanently remove sound and background noise from MP4, WebM, and MOV videos directly in your browser. Compare before/after and download clean silent clips.',
    whatIs:
      'Mute Video permanently strips the audio track from any MP4, WebM, or MOV video locally inside your browser—exporting a crisp, silent video-only stream with configurable resolution and bitrate.',
    whyUse:
      'Removing background chatter, wind noise, or copyrighted room music before posting clips to social feeds, documentation, or slide decks takes seconds locally without launching heavy timeline editors.',
    faqs: [
      {
        question: 'Does Mute Video permanently delete the audio track or just lower the volume?',
        answer:
          'It encodes a pure video-only stream with zero audio tracks attached, so the exported file cannot accidentally play sound on any player or platform.',
      },
      {
        question: 'Will muting my video reduce its picture sharpness?',
        answer:
          'Keep Output Resolution on "Keep Original" and set Video Quality Bitrate to 3.0–5.0 Mbps to preserve sharp visual quality while stripping audio.',
      },
      {
        question: 'Can I compare the original and muted video before downloading?',
        answer:
          'Yes. Both the original clip and the freshly muted clip appear side by side in video players so you can verify silence immediately.',
      },
      {
        question: 'Is my video uploaded anywhere when removing audio?',
        answer:
          'No. Every frame is processed locally inside your browser tab with zero server transfers.',
      },
    ],
  },

  'video-watermark': {
    seoTitle: 'Add Watermark to Video Online Free — Text & Logo Stamp | Toolixoo',
    seoDescription:
      'Stamp custom text or transparent PNG logo watermarks onto videos right in your browser. Choose corner, center, or diagonal tiled placement with live preview.',
    whatIs:
      'Video Watermark lets you overlay sharp custom text or a transparent PNG brand logo directly onto MP4, WebM, or MOV clips—offering instant frame preview, corner/center/tiled placement, opacity sliders, and audio preservation inside your browser.',
    whyUse:
      'Protecting client review cuts, branding social media reels, and adding subtle channel handles to tutorials is fast and private when rendered locally without cloud upload waits or third-party branding.',
    faqs: [
      {
        question: 'Can I add a transparent PNG company logo instead of text?',
        answer:
          'Yes. Switch the watermark mode to "Logo Image", upload your transparent PNG or WebP logo, adjust logo width and opacity, and verify placement on the live preview.',
      },
      {
        question: 'What does Diagonal Tiled placement do?',
        answer:
          'Tiled mode repeats your watermark cleanly across the entire video frame at a subtle diagonal angle—ideal for protecting draft proofs and client previews.',
      },
      {
        question: 'Will my video keep its original audio after adding a watermark?',
        answer:
          'Yes. Leave "Keep original audio track" enabled to preserve sound while rendering the watermarked frames.',
      },
      {
        question: 'Can I preview where the watermark lands before rendering the full video?',
        answer:
          'Yes. The Live Watermark Placement Preview updates immediately on an actual frame from your video whenever you change text, color, position, size, or opacity.',
      },
    ],
  },

  'change-video-speed': {
    seoTitle: 'Change Video Speed Online Free — Slow Motion & Time-Lapse | Toolixoo',
    seoDescription:
      'Speed up videos up to 4x or create 0.25x slow-motion clips right in your browser. Preview speed changes live and export locally with zero uploads.',
    whatIs:
      'Change Video Speed adjusts the playback rate of MP4, WebM, and MOV clips from 0.25x smooth slow motion up to 4x fast time-lapse directly inside your browser—showing live speed preview, exact duration math, and local export.',
    whyUse:
      'Speeding up long screen tutorials to 1.5x–2x, turning craft clips into 4x time-lapses, or slowing sports and product moments to 0.5x takes just one click without installing desktop video editing software.',
    faqs: [
      {
        question: 'What speed range does Change Video Speed support?',
        answer:
          'You can slow videos down to 0.25x (4× longer) or accelerate them up to 4.0x (4× faster) using one-click presets or the fine-grained speed slider.',
      },
      {
        question: 'Can I preview the new speed before exporting the video?',
        answer:
          'Yes. The built-in video player immediately plays your clip at the chosen speed so you can dial in the exact pacing before clicking Export.',
      },
      {
        question: 'What happens to audio when speeding up or slowing down?',
        answer:
          'Between 0.5x and 4x you can choose to keep pitch-adjusted audio or mute it cleanly. Below 0.5x extreme slow motion, audio is automatically muted to prevent distortion.',
      },
      {
        question: 'How long does exporting a 2x sped-up video take?',
        answer:
          'Because encoding runs at the new playback rate, a 60-second video sped up to 2x finishes rendering in roughly 30 seconds right inside your browser.',
      },
    ],
  },
};

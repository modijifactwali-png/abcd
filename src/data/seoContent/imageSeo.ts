import type { ToolSeoProfile } from './types';

export type ImageToolSlug =
  | 'image-compressor'
  | 'image-editor'
  | 'image-resizer'
  | 'image-background-remover'
  | 'image-converter'
  | 'image-cropper'
  | 'image-metadata-viewer'
  | 'image-watermark-tool';

export const IMAGE_SEO: Record<ImageToolSlug, ToolSeoProfile> = {
  'image-compressor': {
    seoTitle: 'Compress Image to 100KB Online Free | Toolixoo',
    seoDescription:
      'Compress JPG, PNG, and WebP images to 50KB, 100KB, or 200KB directly in your browser. Reduce file size cleanly with instant preview and zero uploads.',
    whatIs:
      'Image Compressor is a browser-local photo optimization utility that shrinks JPG, PNG, and WebP file sizes using either a manual quality slider or automated target-size presets (50KB, 100KB, 200KB). It runs entirely through the HTML5 Canvas API so original photographs never leave your computer or phone.',
    whyUse:
      'Online job applications, government exam forms, CMS banners, and email attachments routinely reject multi-megabyte smartphone photos. Instead of guessing export settings in desktop software or trusting remote servers with ID scans, you can hit exact kilobyte ceilings in seconds while inspecting visual clarity side by side.',
    faqs: [
      {
        question: 'How does Target File Size mode reach 100KB accurately?',
        answer:
          'When you pick a preset such as 50KB, 100KB, or 200KB, the compressor runs a fast binary search across JPEG or WebP quality levels to find the highest visual fidelity that fits at or below your chosen kilobyte limit.',
      },
      {
        question: 'What happens if a very large photo cannot fit under 100KB at full resolution?',
        answer:
          'If lowering quality alone cannot reach the requested kilobyte target, the tool notifies you and can step down pixel dimensions cleanly so you still receive a sharp, compliant file.',
      },
      {
        question: 'Should I choose WebP or JPEG for smaller image sizes?',
        answer:
          'WebP typically delivers 20% to 35% smaller files than JPEG at comparable visual sharpness for websites and blogs. Choose JPEG when uploading to older exam portals, HR systems, or document forms that strictly require .jpg files.',
      },
      {
        question: 'Does compressing a PNG remove its transparent background?',
        answer:
          'Exporting a transparent PNG as WebP preserves transparency while drastically cutting file size. Exporting to JPEG fills transparent regions with a clean solid white backdrop because the JPEG standard does not support alpha channels.',
      },
      {
        question: 'Are my compressed photos stored or logged anywhere?',
        answer:
          'No. Every pixel is decoded and re-encoded inside your local browser tab, and memory is cleared as soon as you reset the workspace or close the page.',
      },
    ],
  },

  'image-resizer': {
    seoTitle: 'Resize Image Without Losing Quality Online | Toolixoo',
    seoDescription:
      'Resize JPG, PNG, and WebP photos to exact pixel dimensions or social presets with aspect-ratio lock. Fast client-side image scaling with clean output.',
    whatIs:
      'Image Resizer lets you change the exact width and height of any JPG, PNG, or WebP file in pixels or percentage scale. With aspect-ratio locking and high-quality canvas smoothing enabled by default, photos scale cleanly without stretching faces, logos, or product shots.',
    whyUse:
      'Uploading oversized 4000px camera files slows down websites, breaks newsletter layouts, and triggers rejection errors on passport or profile portals. Resizing locally gives you pixel-accurate exports for web pages, slide decks, and marketplaces without installing heavyweight photo editors.',
    faqs: [
      {
        question: 'How do I prevent my photo from looking stretched after resizing?',
        answer:
          'Keep the Lock Aspect Ratio toggle enabled. Whenever you enter a new width, the corresponding height updates automatically in exact proportion to your original image.',
      },
      {
        question: 'Will enlarging a small image add missing detail?',
        answer:
          'Upscaling increases pixel dimensions smoothly for layout compatibility, but no standard resizer can invent photographic detail that was never captured. For crisp print or hero banners, always start from the largest original file available.',
      },
      {
        question: 'What dimensions work best for web hero banners and blog posts?',
        answer:
          'Standard blog feature images usually perform well between 1200px and 1600px wide, while profile avatars and thumbnails rarely need more than 400px to 800px.',
      },
      {
        question: 'Can I resize transparent PNG logos without losing the alpha channel?',
        answer:
          'Yes. Keep the output format set to PNG or WebP when resizing logos, icons, or UI screenshots so transparent backgrounds stay intact.',
      },
    ],
  },

  'image-background-remover': {
    seoTitle: 'Image Background Remover Online Free — Studio Transparent PNG | Toolixoo',
    seoDescription:
      'Remove image backgrounds online for free directly in your browser with studio subject segmentation, before/after compare slider, edge refinement, custom backdrops, and transparent PNG export.',
    whatIs:
      'Image Background Remover uses local browser neural segmentation plus edge-aware refinement, Magic Wand, and Erase/Restore touch-up brushes to separate portraits, hair, products, and logos cleanly from complex backgrounds—exporting crisp transparent PNG or WebP cutouts.',
    whyUse:
      'E-commerce product shots, transparent brand logos, profile headshots, and ID photos need clean transparent, solid, or gradient backdrops. Running 100% locally inside your browser keeps personal portraits and product catalogs completely private with zero paywalls or low-res preview locks.',
    faqs: [
      {
        question: 'Does it work on complex photo backgrounds and hair?',
        answer:
          'Yes. Studio Subject mode runs a local neural cutout model right inside your browser to cleanly isolate people, hair, pets, and products—and you can switch to Ultra Precision HD mode or refine edges with Trim/Expand and Smoothness sliders.',
      },
      {
        question: 'Can I fix small areas that were erased or left behind?',
        answer:
          'Yes. Use the Magic Wand to clear remaining pockets, or switch to the Erase Brush and Restore Brush with adjustable brush size and Undo support directly on the canvas.',
      },
      {
        question: 'Can I replace the removed background with pure white, a gradient, or another photo?',
        answer:
          'Yes. Under Backdrop Replacement, keep Transparent (for PNG/WebP) or pick White, Studio Gray, Dark, Blue, Sunset/Indigo gradients, any custom HEX color, or upload your own background photo.',
      },
      {
        question: 'Are my photos uploaded to external servers to remove the background?',
        answer:
          'No. All background segmentation and canvas rendering runs 100% locally inside your web browser, so your photos never leave your device.',
      },
    ],
  },

  'image-converter': {
    seoTitle: 'Online Image Converter — JPG, PNG & WebP | Toolixoo',
    seoDescription:
      'Convert images between JPG, PNG, and WebP right in your browser. Preserve PNG transparency, control output quality, and download instantly with zero uploads.',
    whatIs:
      'Image Converter translates raster graphics smoothly between JPG, PNG, and WebP inside your web browser. It inspects your source file, lets you tune output quality for lossy formats, and handles transparent backdrops cleanly when moving between alpha and non-alpha formats.',
    whyUse:
      'Designers often receive modern WebP assets that older office applications cannot open, or heavyweight PNG screenshots that inflate web page load times. Converting formats locally eliminates compatibility headaches and avoids waiting in cloud queues.',
    faqs: [
      {
        question: 'When should I convert PNG screenshots to JPG or WebP?',
        answer:
          'Convert large photographic PNGs to WebP for websites (faster Core Web Vitals) or to JPG for email attachments and office presentations where smaller file size matters more than transparency.',
      },
      {
        question: 'Why did my transparent PNG turn white after converting to JPG?',
        answer:
          'The JPEG format does not support transparent pixels. The converter automatically places a clean white background behind transparent artwork so edges do not render black.',
      },
      {
        question: 'Does converting JPG to PNG restore lost compression detail?',
        answer:
          'No. Converting JPG to PNG creates a lossless container that prevents further degradation on future edits, though it cannot reverse artifacts already baked into the original JPEG.',
      },
      {
        question: 'Can I convert WebP images saved from websites back to standard JPG?',
        answer:
          'Yes. Drop any WebP image into the workspace, pick JPG or PNG as the output format, and download a universally compatible file for PowerPoint, Word, or print workflows.',
      },
    ],
  },

  'image-cropper': {
    seoTitle: 'Online Image Cropper — Crop, Rotate & Flip | Toolixoo',
    seoDescription:
      'Crop photos online with square, 16:9, 4:3, portrait, or freeform ratios. Rotate 90 degrees, flip horizontally, and export sharp cropped images locally.',
    whatIs:
      'Image Cropper provides an interactive visual canvas for trimming unwanted margins, reframing subjects, rotating sideways photos, and flipping images horizontally or vertically. You can lock common aspect ratios or drag handles freely to capture the exact frame you need.',
    whyUse:
      'Consistent framing makes product catalogs, team headshots, presentation slides, and social banners look cohesive. Performing quick crops directly in the browser saves office staff and creators from launching heavy desktop graphics suites for routine trimming.',
    faqs: [
      {
        question: 'Which aspect ratio presets are built into the cropper?',
        answer:
          'You can switch between Freeform, 1:1 square for avatars, 16:9 widescreen for thumbnails and decks, 4:3 for classic documents, and 3:4 or 9:16 portrait frames.',
      },
      {
        question: 'Does cropping reduce the sharpness of the kept area?',
        answer:
          'No. The cropper slices directly from your original image resolution rather than screen-capturing the small preview box, preserving full pixel clarity inside your chosen frame.',
      },
      {
        question: 'Can I rotate a sideways phone photo before cropping?',
        answer:
          'Yes. Use the rotate and flip buttons first to orient your photo upright, then position your crop box and export the finished image.',
      },
      {
        question: 'What file format does the cropped photo download in?',
        answer:
          'You can export your cropped frame in clean PNG, JPG, or WebP format depending on whether you prioritize lossless edges or compact file size.',
      },
    ],
  },

  'image-metadata-viewer': {
    seoTitle: 'Image Metadata & EXIF Viewer + Stripper | Toolixoo',
    seoDescription:
      'View JPEG EXIF camera model, date, exposure, and image dimensions locally. Export an EXIF-stripped clean copy in one click to protect photo privacy.',
    whatIs:
      'Image Metadata Viewer inspects the hidden technical headers embedded inside your image files—including pixel dimensions, MIME type, file size, and JPEG EXIF camera records—and lets you generate a freshly stripped copy free of hidden device metadata.',
    whyUse:
      'Smartphone and DSLR photos frequently embed camera serial data, timestamps, software tags, and GPS coordinates inside EXIF headers. Reviewing and stripping metadata locally before publishing real-estate listings, marketplace photos, or public reports protects personal and client privacy.',
    faqs: [
      {
        question: 'Which image formats contain readable EXIF camera tags?',
        answer:
          'Standard JPEG (.jpg and .jpeg) files from cameras and smartphones store EXIF data inside APP1 headers. PNG and WebP uploads still display verified pixel dimensions, aspect ratio, file type, and byte size.',
      },
      {
        question: 'How does Export Clean Copy remove hidden EXIF data?',
        answer:
          'It redraws only the visible pixel bitmap onto a clean HTML5 Canvas and encodes a brand-new image file, leaving behind all EXIF, GPS, camera model, and software headers.',
      },
      {
        question: 'Why do some photos show no EXIF tags at all?',
        answer:
          'Messaging apps, screenshots, and social networks automatically strip EXIF headers when saving images, so files downloaded from chat apps or browsers rarely retain original camera metadata.',
      },
      {
        question: 'Can I copy the parsed metadata for technical documentation?',
        answer:
          'Yes. You can copy the structured metadata readout as clean JSON directly to your clipboard for QA tickets, photography logs, or asset audits.',
      },
    ],
  },

  'image-watermark-tool': {
    seoTitle: 'Add Watermark to Image Online Free | Toolixoo',
    seoDescription:
      'Stamp customizable text watermarks or repeating diagonal tiled marks onto photos in your browser. Adjust opacity, angle, font size, and color live.',
    whatIs:
      'Image Watermark Tool overlays crisp vector-rendered text marks onto JPG, PNG, and WebP images right inside your browser. Choose corner placement, centered branding, or a repeating diagonal tile pattern with real-time control over opacity, color, rotation, and scale.',
    whyUse:
      'Photographers sending client proofs, agencies sharing draft mockups, and small businesses uploading product catalogs need a fast way to attribute ownership and deter unauthorized reuse without uploading unwatermarked originals to external services.',
    faqs: [
      {
        question: 'When should I use a tiled diagonal watermark instead of a corner stamp?',
        answer:
          'Corner stamps keep the subject unobstructed for published blog or catalog graphics. Repeating diagonal tiles work best for draft proofs, ID copies, or sample quotes where you want to prevent cropping out the mark.',
      },
      {
        question: 'What opacity level keeps a watermark visible without ruining the image?',
        answer:
          'For subtle copyright attribution, 25% to 45% opacity in crisp white or dark slate works well. For draft or confidential document stamps, 50% to 70% ensures immediate readability.',
      },
      {
        question: 'Does adding a watermark shrink my original image resolution?',
        answer:
          'No. The canvas renders at your uploaded image’s full native pixel dimensions before applying the text overlay and exporting the watermarked copy.',
      },
      {
        question: 'Can I watermark sensitive document scans like IDs or contracts?',
        answer:
          'Yes. Because all rendering happens inside your local browser memory without uploading files anywhere, it is safe for adding "For Verification Only" marks to personal copies.',
      },
    ],
  },

  'image-editor': {
    seoTitle: 'Online Image Editor Free — Filter, Crop, Resize, Draw, Text & Merge | Toolixoo',
    seoDescription:
      'Edit images free online in your browser with 10 studio tools: Filter, Resize, Crop, Draw, Text, Shapes, Stickers, Frame, Rounded Corners, and Merge. Zero uploads or watermarks.',
    whatIs:
      'Image Editor is a complete browser-local photo studio that brings together 10 essential editing tools in one fast workspace: Filter, Resize, Crop & Rotate, Freehand Draw, Text Overlays, Vector Shapes, Promo Stickers, Photo Frames, Rounded Corners, and Image Merge.',
    whyUse:
      'Instead of jumping across separate websites or installing heavy desktop software, you can color-grade photos, crop to social aspect ratios, add arrows and callout text, frame portraits, round corners for avatars, and combine two photos side-by-side or picture-in-picture—all privately on your device.',
    faqs: [
      {
        question: 'Does editing in Toolixoo Image Editor reduce my photo resolution?',
        answer:
          'No. The studio canvas scales smoothly for responsive live editing while final downloads render at your image’s full pixel resolution unless you intentionally resize or crop it.',
      },
      {
        question: 'Can I drag text, shapes, stickers, and merged images directly on the photo?',
        answer:
          'Yes. Click and drag any text layer, shape, sticker, or Picture-in-Picture overlay right on the canvas to position it precisely, and use Undo or Redo anytime.',
      },
      {
        question: 'How do I keep transparent rounded corners when downloading?',
        answer:
          'Adjust the radius in the Corners tool with Outer Corner Fill set to Transparent, then select PNG or WebP in the export bar before downloading.',
      },
      {
        question: 'Are my photos uploaded to external servers?',
        answer:
          'Never. All 10 editing tools run 100% locally inside your web browser via HTML5 Canvas with zero server uploads and zero watermarks.',
      },
    ],
  },
};

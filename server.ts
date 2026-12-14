import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAiRouter } from './server/aiRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const RETIRED_REDIRECTS: Record<string, string> = {
  '/jpg-to-pdf': '/image-to-pdf/',
  '/compress-image': '/image-compressor/',
  '/resize-image': '/image-resizer/',
  '/remove-background': '/image-background-remover/',
  '/merge-pdf': '/pdf-merger/',
  '/split-pdf': '/pdf-splitter/',
  '/compress-pdf': '/pdf-compressor/',
  '/word-to-pdf': '/pdf-converter/',
  '/pdf-to-word': '/pdf-converter/',
  '/excel-to-pdf': '/pdf-converter/',
  '/pdf-to-excel': '/pdf-converter/',
  '/video-to-audio': '/extract-audio-from-video/',
  '/video-to-mp3': '/extract-audio-from-video/',
  '/compress-video': '/video-compressor/',
  '/format-json': '/json-formatter/',
  '/qr-generator': '/qr-code-generator/',
  '/pdf-unlocker': '/pdf-tools/',
  '/unlock-pdf': '/pdf-tools/',
  '/video-subtitle-remover': '/video-tools/',
  '/remove-video-subtitles': '/video-tools/',
  '/subtitle-remover': '/video-tools/',
  '/guides/clean-subtitles-and-upscale-video-quality-guide': '/guides/',
  '/youtube-title-generator': '/social-media-tools/',
  '/internet-speed-test': '/other-tools/',
  '/video-audio-downloaders': '/all-tools/',
  '/youtube-video-downloader': '/all-tools/',
  '/youtube-audio-downloader': '/all-tools/',
  '/instagram-video-downloader': '/all-tools/',
  '/instagram-reels-downloader': '/all-tools/',
  '/instagram-photo-downloader': '/all-tools/',
  '/facebook-video-downloader': '/all-tools/',
  '/facebook-reels-downloader': '/all-tools/',
  '/tiktok-video-downloader': '/all-tools/',
  '/tiktok-audio-downloader': '/all-tools/',
  '/x-twitter-video-downloader': '/all-tools/',
  '/vimeo-video-downloader': '/all-tools/',
  '/dailymotion-video-downloader': '/all-tools/',
  '/pinterest-video-downloader': '/all-tools/',
  '/reddit-video-downloader': '/all-tools/',
  '/twitch-clip-downloader': '/all-tools/',
  '/soundcloud-audio-downloader': '/all-tools/',
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/ai', createAiRouter());

  // Clean HTTP 301 redirects for retired and high-intent alias routes so Google consolidates equity
  for (const [fromPath, targetPath] of Object.entries(RETIRED_REDIRECTS)) {
    app.get([fromPath, `${fromPath}/`], (_req, res) => {
      res.redirect(301, targetPath);
    });
  }

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false, redirect: false }));

    app.get('*', (req, res) => {
      const reqPath = req.path || '/';

      // Homepage
      if (reqPath === '/') {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }

      // Check for pre-rendered static route HTML (e.g. dist/image-compressor/index.html)
      const normalizedSegs = reqPath.replace(/^\/+|\/+$/g, '');
      const candidateHtml = path.resolve(distDir, normalizedSegs, 'index.html');
      const isInsideDist = candidateHtml.startsWith(distDir + path.sep);

      if (isInsideDist && fs.existsSync(candidateHtml)) {
        // Enforce canonical trailing slash via HTTP 301 to prevent duplicate URLs
        if (!reqPath.endsWith('/')) {
          const qs = req.originalUrl.includes('?')
            ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
            : '';
          res.redirect(301, `/${normalizedSegs}/${qs}`);
          return;
        }
        res.sendFile(candidateHtml);
        return;
      }

      // Return genuine HTTP 404 status for non-existent routes (prevents Soft 404 in Google Search Console)
      res.status(404).sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Toolixoo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Toolixoo server:', err);
  process.exit(1);
});

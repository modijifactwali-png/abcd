import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAiRouter } from './server/aiRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const RETIRED_REDIRECTS: Record<string, string> = {
  '/jpg-to-pdf': '/image-to-pdf/',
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

  // Clean HTTP 301 redirects for retired routes so bookmarks never break
  for (const [fromPath, targetPath] of Object.entries(RETIRED_REDIRECTS)) {
    app.get([fromPath, `${fromPath}/`], (_req, res) => {
      res.redirect(301, targetPath);
    });
  }

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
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
    console.log(`TOOLORA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TOOLORA server:', err);
  process.exit(1);
});

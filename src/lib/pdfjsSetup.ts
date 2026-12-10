import * as pdfjsLib from 'pdfjs-dist';

/**
 * Use a standard `.js` worker path (`/pdf.worker.min.js`) instead of `.mjs`
 * so Apache, Hostinger, cPanel, Nginx, and CDN hosts always serve it with
 * `Content-Type: application/javascript` and never reject dynamic ES module import.
 *
 * The file is automatically served in dev and copied to `dist/pdf.worker.min.js`
 * during `vite build` via `vite.config.ts`.
 */
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

export { pdfjsLib };

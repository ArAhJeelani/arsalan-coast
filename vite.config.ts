import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Absolute URLs for Open Graph need the deployed origin. Set SITE_URL, or let Vercel supply it.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const origin = (process.env.SITE_URL ?? (host ? `https://${host}` : '')).replace(/\/$/, '');

const siteUrl = (): Plugin => ({
  name: 'site-url',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%ORIGIN%', origin)
      .replace(/\s*<!--origin-only-->[^\n]*/g, (line) => (origin ? line.replace('<!--origin-only-->', '') : '')),
});

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), siteUrl()],
  build: { target: 'es2022', assetsInlineLimit: 0, copyPublicDir: !isSsrBuild },
}));

// Erzeugt die App-Icons (SVG → PNG) mit dem Chromium von Playwright.
// Aufruf: npm run icons   (die erzeugten PNG-Dateien liegen im Repository; der Build braucht dieses Skript nicht)
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(out, { recursive: true });

/** Motiv: √x, weiß auf schwarz (dieselben Pfade wie im Icon der Android-App). */
const artwork = `
  <g fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round">
    <path d="M84 276 L128 254 L188 384 L252 138 H436"/>
    <path d="M288 222 L392 366 M392 222 L288 366"/>
  </g>`;

const svg = (kind) => {
  const bg =
    kind === 'rounded'
      ? '<rect width="512" height="512" rx="114" fill="#000"/>'
      : '<rect width="512" height="512" fill="#000"/>';
  // maskierbare Icons: Motiv in die sichere Zone (mittlere 80 %) verkleinern
  const inner = kind === 'maskable' ? `<g transform="translate(256 256) scale(0.78) translate(-256 -256)">${artwork}</g>` : artwork;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${bg}${inner}</svg>`;
};

writeFileSync(join(out, 'icon.svg'), svg('rounded'));

const targets = [
  ['icon-192.png', 'rounded', 192],
  ['icon-512.png', 'rounded', 512],
  ['icon-maskable-192.png', 'maskable', 192],
  ['icon-maskable-512.png', 'maskable', 512],
  ['apple-touch-icon.png', 'square', 180],
];

const browser = await chromium.launch();
for (const [file, kind, size] of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg(kind)}`,
  );
  await page.screenshot({ path: join(out, file), omitBackground: true });
  await page.close();
  console.log('erzeugt:', file);
}
await browser.close();

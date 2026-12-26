/** OGP画像とアイコンを、手元の Chrome で描いて public/ に書き出す。`npm run images` */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { SITE } from '../src/config.ts';
import { LANGS, type Lang } from '../src/lang.ts';
import { sampleQuiz } from '../src/sample.ts';

const out = new URL('../public/', import.meta.url);
mkdirSync(out, { recursive: true });

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="15" fill="#4a2bd6"/>
  <rect x="17" y="13" width="34" height="38" rx="8" fill="#ff9bbd" transform="rotate(12 34 32)"/>
  <rect x="13" y="13" width="36" height="38" rx="8" fill="#fff"/>
  <path d="M22 32.5l6.5 6.5L41 26" fill="none" stroke="#0a7a42" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
writeFileSync(new URL('favicon.svg', out), icon);

const option = (letter: string, text: string, correct = false): string =>
  `<p class="${correct ? 'ok' : ''}"><i>${correct ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l5 5L19.5 7"/></svg>' : letter}</i>${text}</p>`;

const HEADLINE: Record<Lang, { lines: string; size: number; card: number }> = {
  ja: { lines: '何問<br>わかる？', size: 132, card: 35 },
  en: { lines: 'How many<br>can you<br>get?', size: 124, card: 31 },
  id: { lines: 'Bisa<br>jawab<br>berapa?', size: 124, card: 31 },
};

const ogp = (lang: Lang): string => {
  const { lines, size, card } = HEADLINE[lang];
  const { q, a, w } = sampleQuiz(lang).questions[2]!;
  return `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0 }
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; color: #fff; background: #4a2bd6;
    font-family: 'Hiragino Sans', sans-serif; font-weight: 800 }
  .label { position: absolute; left: 72px; top: 64px; font-size: 36px }
  h1 { position: absolute; left: 66px; top: ${lang === 'ja' ? 190 : 140}px; font-size: ${size}px; line-height: 1.22; letter-spacing: -.03em }
  .cards { position: absolute; right: 74px; top: 82px; width: 424px; height: 466px; transform: rotate(-4deg) }
  .back { position: absolute; inset: 0; border-radius: 40px }
  .card { position: absolute; inset: 0; padding: 44px 30px 0; color: #14121f; background: #fff; border-radius: 40px }
  .card b { display: block; margin-bottom: 30px; font-size: ${card}px; text-align: center }
  .card p { display: flex; align-items: center; gap: 18px; height: 88px; margin-bottom: 16px; padding: 0 18px;
    border: 3px solid #cfccd9; border-radius: 44px; font-size: 32px }
  .card i { display: grid; place-items: center; width: 54px; height: 54px; border: 3px solid currentcolor; border-radius: 50%;
    font-size: 25px; font-style: normal }
  .card .ok { color: #fff; background: #0a7a42; border-color: #0a7a42 }
  .card svg { width: 34px; fill: none; stroke: currentcolor; stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round }
</style>
<p class="label">${SITE[lang].title}</p>
<h1>${lines}</h1>
<div class="cards">
  <span class="back" style="background:#ff9bbd;transform:rotate(12deg) translate(16px,4px)"></span>
  <span class="back" style="background:#ffc53d;transform:rotate(6deg) translate(8px,0)"></span>
  <div class="card"><b>${q}</b>${option('A', w[0])}${option('B', a, true)}${option('C', w[1])}</div>
</div>`;
};

const browser = await chromium.launch({ channel: 'chrome' });
async function shot(html: string, width: number, height: number, name: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(name, out).pathname, omitBackground: true });
  await page.close();
}
const iconPage = (size: number, rounded: boolean): string =>
  `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${rounded ? icon : icon.replace('rx="15"', '')}`;
await Promise.all([
  ...LANGS.map((lang) => shot(ogp(lang), 1200, 630, lang === 'ja' ? 'ogp.png' : `ogp-${lang}.png`)),
  shot(iconPage(48, true), 48, 48, 'favicon.png'),
  shot(iconPage(180, false), 180, 180, 'apple-touch-icon.png'),
]);
await browser.close();

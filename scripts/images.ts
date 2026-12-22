/** OGP画像とアイコンを、手元の Chrome で描いて public/ に書き出す。`npm run images` */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { YEAR } from '../src/config.ts';

const out = new URL('../public/', import.meta.url);
mkdirSync(out, { recursive: true });

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#17614a"/>
  <rect x="13" y="10" width="38" height="44" rx="3" fill="#fff"/>
  <path d="M35 17c-11-2-18 5-17 15s9 15 17 14 13-8 12-16-9-14-18-10" fill="none" stroke="#c81f3b" stroke-width="6" stroke-linecap="round"/>
</svg>
`;
writeFileSync(new URL('favicon.svg', out), icon);

const petals = ((): string => {
  const point = (angle: number, radius: number): string =>
    `${(60 + Math.cos(angle) * radius).toFixed(1)} ${(60 + Math.sin(angle) * radius).toFixed(1)}`;
  const step = (2 * Math.PI) / 9;
  let d = `M${point(-Math.PI / 2, 38)}`;
  for (let i = 0; i < 9; i++) {
    const from = -Math.PI / 2 + i * step;
    d += `C${point(from - step * 0.15, 60)} ${point(from + step * 1.15, 60)} ${point(from + step, 38)}`;
  }
  return d;
})();

const ogp = `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0 }
  body { width: 1200px; height: 630px; padding: 44px 60px; color: #1f2a26; background: #17614a;
    font-family: 'Hiragino Maru Gothic ProN', 'Hiragino Sans', sans-serif; font-weight: 700 }
  .paper { position: relative; height: 100%; padding: 34px 56px; background: #fff; border-radius: 8px }
  .label { display: flex; justify-content: space-between; padding-bottom: 14px; border-bottom: 4px solid #1f2a26; font-size: 34px }
  h1 { margin-top: 34px; font-size: 82px; line-height: 1.28; letter-spacing: -.01em }
  .choices { position: absolute; left: 56px; bottom: 44px; display: flex; gap: 22px; font-size: 36px }
  .choices span { position: relative; padding: 14px 30px; border: 3px solid #71857b; border-radius: 12px }
  svg { fill: none; stroke: #c81f3b; stroke-linecap: round; stroke-linejoin: round; position: absolute }
  .flower { right: 44px; bottom: 34px; width: 236px; stroke-width: 4.2 }
  .ring { left: -20px; top: -22px; width: calc(100% + 40px); height: calc(100% + 44px); stroke-width: 7 }
</style><div class="paper">
  <p class="label"><span>${YEAR}年のわたしクイズ</span><span>全5問</span></p>
  <h1>わたしの${YEAR}年、<br>どれだけ知ってる？</h1>
  <div class="choices"><span>家電</span><span>旅行<svg class="ring" viewBox="0 0 200 120" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="M120 8C50 2 8 28 8 62s40 50 98 50 88-26 86-56S140 8 84 14"/></svg></span><span>推し活</span></div>
  <svg class="flower" viewBox="0 0 120 120"><path d="M62 58c-4-5-11 0-9 6s13 7 17-1-3-20-14-19-19 13-15 25 18 18 30 11 15-24 7-34-24-14-35-6"/><path d="${petals}"/></svg>
</div>`;

const browser = await chromium.launch({ channel: 'chrome' });
async function shot(html: string, width: number, height: number, name: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(name, out).pathname, omitBackground: true });
  await page.close();
}
const iconPage = (size: number, rounded: boolean): string =>
  `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${rounded ? icon : icon.replace('rx="14"', '')}`;
await Promise.all([
  shot(ogp, 1200, 630, 'ogp.png'),
  shot(iconPage(48, true), 48, 48, 'favicon.png'),
  shot(iconPage(180, false), 180, 180, 'apple-touch-icon.png'),
]);
await browser.close();

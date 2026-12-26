import { defineConfig, type Plugin } from 'vite';
import { ABACUS_ORIGIN, BASE_PATH, SITE, SITE_ORIGIN, SITE_URL } from './src/config.ts';
import { LANGS, type Lang } from './src/lang.ts';
import { entryPath } from './src/share.ts';

const valuesFor = (lang: Lang): Record<string, string> => ({
  LANG: lang,
  TITLE: SITE[lang].title,
  CARD_TITLE: SITE[lang].card,
  DESCRIPTION: SITE[lang].description,
  LOCALE: SITE[lang].locale,
  NOSCRIPT: SITE[lang].noscript,
  PAGE_URL: SITE_ORIGIN + entryPath(lang),
  OGP_URL: `${SITE_URL}ogp${lang === 'ja' ? '' : `-${lang}`}.png`,
  BASE: BASE_PATH,
});
const values = valuesFor('ja');

/** 書き出した日本語の入口から、題やカードだけが違う、別の言語の入口を作る。 */
function translateEntry(html: string, lang: Lang): string {
  const { LANG, BASE, ...from } = values;
  const to = valuesFor(lang);
  const keys = Object.keys(from).sort((a, b) => from[b]!.length - from[a]!.length);
  const pattern = new RegExp(keys.map((key) => from[key]!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const seen = new Set<string>();
  const result = html.replace(`<html lang="${LANG}"`, `<html lang="${to.LANG}"`).replace(pattern, (text) => {
    const key = keys.find((name) => from[name] === text)!;
    seen.add(key);
    return to[key]!;
  });
  const missing = keys.filter((key) => !seen.has(key));
  if (missing.length) throw new Error(`入口に見つからない文: ${missing.join()}`);
  return result;
}

/** 許すのは自分のファイルと回数カウンターへの通信だけ。仮に文字がHTMLとして混ざっても動かない。 */
const csp = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  `connect-src ${ABACUS_ORIGIN}`,
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function html(): Plugin {
  let isBuild = false;
  return {
    name: 'site-html',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    transformIndexHtml: {
      order: 'pre',
      handler(source) {
        const filled = source.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
          const value = values[key];
          if (value === undefined) throw new Error(`未定義の置き換え: ${key}`);
          return value;
        });
        return isBuild
          ? filled.replace('<meta charset="utf-8" />', `$&\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`)
          : filled;
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = bundle['index.html'];
        if (entry?.type !== 'asset') throw new Error('index.html がない');
        for (const lang of LANGS) {
          if (lang === 'ja') continue;
          this.emitFile({ type: 'asset', fileName: `${lang}/index.html`, source: translateEntry(String(entry.source), lang) });
        }
      },
    },
  };
}

export default defineConfig({
  base: BASE_PATH,
  plugins: [html()],
  build: {
    target: ['es2020', 'safari14', 'chrome87', 'firefox78'],
    modulePreload: { polyfill: false },
    rolldownOptions: { input: { index: 'index.html', stats: 'stats.html' } },
  },
});

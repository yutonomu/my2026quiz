import { defineConfig, type Plugin } from 'vite';
import { ABACUS_ORIGIN, BASE_PATH, CARD_TITLE, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from './src/config.ts';

const values: Record<string, string> = {
  TITLE: SITE_TITLE,
  CARD_TITLE,
  DESCRIPTION: SITE_DESCRIPTION,
  SITE_URL,
  BASE: BASE_PATH,
};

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

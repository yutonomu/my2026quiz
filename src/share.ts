import { BASE_PATH } from './config.ts';
import type { Lang } from './lang.ts';

/**
 * リンクのカードは、開いた人の言語では出し分けられない（アプリがページを読むだけのため）。
 * そこで、送る人の言語の入口を使う。中身はどの入口でも同じで、画面は開いた人の言語になる。
 */
export const entryPath = (lang: Lang): string => (lang === 'ja' ? BASE_PATH : `${BASE_PATH}${lang}/`);

export function quizUrl(origin: string, hash: string, lang: Lang): string {
  return `${origin}${entryPath(lang)}#${hash}`;
}

/** https://developers.line.biz/en/docs/line-login/using-line-url-scheme/ */
export function lineShareUrl(text: string, url: string): string {
  return `https://line.me/R/share?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

/** https://faq.whatsapp.com/5913398998672934 */
export function whatsappShareUrl(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

/** https://docs.x.com/x-for-websites/post-button/guides/web-intent */
export function xShareUrl(text: string, url: string): string {
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

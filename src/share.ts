import { BASE_PATH, SITE_TITLE, YEAR } from './config.ts';

/** 共有文に入れるのは名前と点数だけ。質問・正解・はずれは引数に取らない。 */
export function inviteText(name: string): string {
  return `${YEAR}年の「${name}」クイズを作ったよ。全5問、何問わかる？`;
}

export function resultText(name: string, score: number): string {
  return `${YEAR}年の「${name}」クイズ、5問中${score}問正解でした！ あなたは何問わかる？ #${SITE_TITLE}`;
}

export function quizUrl(origin: string, hash: string): string {
  return `${origin}${BASE_PATH}?s=quiz#${hash}`;
}

/** https://developers.line.biz/en/docs/line-login/using-line-url-scheme/ */
export function lineShareUrl(text: string, url: string): string {
  return `https://line.me/R/share?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

/** https://docs.x.com/x-for-websites/post-button/guides/web-intent */
export function xShareUrl(text: string, url: string): string {
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

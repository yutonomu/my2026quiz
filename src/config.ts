/** 年・公開先・計測先の設定は、すべてこのファイルにまとめる。 */
import type { Lang } from './lang.ts';

export const YEAR = 2026;

export const SITE_ORIGIN = 'https://yutonomu.github.io';
export const BASE_PATH = '/my2026quiz/';
export const SITE_URL = SITE_ORIGIN + BASE_PATH;

interface SiteText {
  title: string;
  /** リンクのカードに出る題 */
  card: string;
  description: string;
  /** Open Graph の言語の書き方 */
  locale: string;
  noscript: string;
}

/** ページの題と、検索結果やリンクのカードに出る文。 */
export const SITE: Record<Lang, SiteText> = {
  ja: {
    title: `${YEAR}年のわたしクイズ`,
    card: `何問わかる？｜${YEAR}年のわたしクイズ`,
    description: `${YEAR}年の自分を5問のクイズにして、友達に出題。`,
    locale: 'ja_JP',
    noscript: 'JavaScriptを有効にしてください。',
  },
  en: {
    title: `My ${YEAR} Quiz`,
    card: `How many can you get? | My ${YEAR} Quiz`,
    description: `Turn your ${YEAR} into a 5-question quiz for your friends.`,
    locale: 'en_US',
    noscript: 'Please turn on JavaScript.',
  },
  id: {
    title: `Kuis ${YEAR}-ku`,
    card: `Bisa jawab berapa? | Kuis ${YEAR}-ku`,
    description: `Jadikan ${YEAR}-mu kuis 5 soal untuk teman-temanmu.`,
    locale: 'id_ID',
    noscript: 'Aktifkan JavaScript dulu, ya.',
  },
};

/** 回数カウンター。名前空間は推測されにくいよう、末尾をランダムな英数字にしている。 */
export const ABACUS_ORIGIN = 'https://abacus.jasoncameron.dev';
export const ABACUS_NAMESPACE = 'my2026quiz-egrmwi';

/** 集計の開始日（日本時間）。公開日を1日目として7日間を「届け方」の判定に使う。 */
export const LAUNCH_DATE = '20261222';
/** 投稿ごとの入口と「どこでやめたか」を数え始めた日。これより前の日は数えていない。 */
export const DETAIL_SINCE = '20261227';
/** 制作の開始と、公開の時刻。技術の判定に使う。 */
export const STARTED_AT = '2026-12-22T13:14:23+09:00';
export const PUBLISHED_AT: string | null = '2026-12-22T13:29:33+09:00';

/** 文字数は JavaScript の length（UTF-16）で数える。input の maxlength と同じ数え方。 */
export const LIMITS = {
  questions: 5,
  name: 12,
  question: 40,
  choice: 20,
  /** リンクの # 以降の長さ */
  hash: 6000,
  /** 展開後のバイト数 */
  bytes: 4096,
} as const;

/** 英語とインドネシア語は1文字の幅が狭く、同じ内容でも字数が増えるので、上限を広げる。 */
export const LATIN_LIMITS = { name: 20, question: 60, choice: 30 } as const;
export type TextLimits = { readonly [K in keyof typeof LATIN_LIMITS]: number };

export const limitsFor = (lang: Lang): TextLimits => (lang === 'ja' ? LIMITS : LATIN_LIMITS);

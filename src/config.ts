/** 年・公開先・計測先の設定は、すべてこのファイルにまとめる。 */
export const YEAR = 2026;

export const SITE_ORIGIN = 'https://yutonomu.github.io';
export const BASE_PATH = '/my2026quiz/';
export const SITE_URL = SITE_ORIGIN + BASE_PATH;

export const SITE_TITLE = `${YEAR}年のわたしクイズ`;
/** 検索結果とリンクのカードに出る文。 */
export const CARD_TITLE = `何問わかる？｜${SITE_TITLE}`;
export const SITE_DESCRIPTION = '友達クイズで1年を振り返ろう。料金は¥0。登録もいりません。';

/** 回数カウンター。名前空間は推測されにくいよう、末尾をランダムな英数字にしている。 */
export const ABACUS_ORIGIN = 'https://abacus.jasoncameron.dev';
export const ABACUS_NAMESPACE = 'my2026quiz-egrmwi';

/** 集計の開始日（日本時間）。公開日を1日目として7日間を「届け方」の判定に使う。 */
export const LAUNCH_DATE = '20261222';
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

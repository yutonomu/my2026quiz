/**
 * 短い文字の並びを、できるだけ少ない文字数の英数字にする。
 *
 * 出やすさ（重み）の決まった選択を順に1つの大きな整数へ積む（rANS という符号化を BigInt で行う）。
 * 積んだ整数は62進の英数字で書く。記号を使わないので、LINE や X が URL の終わりを誤らない。
 *
 * ここにある重みと文字の表は、公開したリンクを読むのに使う。1つでも変えると読めなくなるので、
 * 直すときは codec.ts の版番号を上げ、古い表を残す。
 */
import type { Lang } from './lang.ts';

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export function toBase62(value: bigint): string {
  let text = '';
  for (let rest = value; rest > 0n; rest /= 62n) text = DIGITS[Number(rest % 62n)]! + text;
  return text || '0';
}

export function fromBase62(text: string): bigint {
  let value = 0n;
  for (const char of text) {
    const digit = DIGITS.indexOf(char);
    if (digit < 0) throw new Error('base62');
    value = value * 62n + BigInt(digit);
  }
  return value;
}

const sum = (weights: readonly number[]): number => weights.reduce((total, weight) => total + weight, 0);

export class Packer {
  private steps: [start: number, size: number, total: number][] = [];

  /** total 通りのうちの value 番目。どれも同じ出やすさ。 */
  even(value: number, total: number): void {
    if (!(value >= 0 && value < total)) throw new Error('pack');
    this.steps.push([value, 1, total]);
  }

  weighted(value: number, weights: readonly number[]): void {
    this.steps.push([sum(weights.slice(0, value)), weights[value]!, sum(weights)]);
  }

  /** 後ろから積むと、読むときに前から順に取り出せる。 */
  finish(): bigint {
    let state = 0n;
    for (const [start, size, total] of this.steps.reverse()) {
      const width = BigInt(size);
      state = (state / width) * BigInt(total) + (state % width) + BigInt(start);
    }
    return state;
  }
}

export class Unpacker {
  private state: bigint;
  constructor(state: bigint) {
    this.state = state;
  }

  even(total: number): number {
    const value = this.state % BigInt(total);
    this.state /= BigInt(total);
    return Number(value);
  }

  weighted(weights: readonly number[]): number {
    const total = BigInt(sum(weights));
    const point = Number(this.state % total);
    let start = 0;
    let value = 0;
    while (start + weights[value]! <= point) start += weights[value++]!;
    this.state = BigInt(weights[value]!) * (this.state / total) + BigInt(point - start);
    return value;
  }

  /** 全部を読み終えたか。余りがあれば、作ったときと違う中身。 */
  get empty(): boolean {
    return this.state === 0n;
  }
}

/* ---------- 文字 ---------- */

/** JIS 第1水準の漢字（2965字）。ブラウザが持つ変換表から作る。 */
let kanjiList: string[] | undefined;
let kanjiIndex: Map<string, number> | undefined;
function kanji(): { list: string[]; index: Map<string, number> } {
  if (!kanjiList || !kanjiIndex) {
    const bytes: number[] = [];
    for (let row = 0xb0; row <= 0xcf; row++) {
      for (let cell = 0xa1; cell <= (row === 0xcf ? 0xd3 : 0xfe); cell++) bytes.push(row, cell);
    }
    kanjiList = Array.from(new TextDecoder('euc-jp').decode(new Uint8Array(bytes)));
    kanjiIndex = new Map(kanjiList.map((char, i) => [char, i]));
  }
  return { list: kanjiList, index: kanjiIndex };
}

const LOWER = ' abcdefghijklmnopqrstuvwxyz';
/** 英語とインドネシア語の文字の出やすさを混ぜたもの。先頭は空白。 */
const LOWER_WEIGHTS = [120, 130, 22, 20, 32, 90, 10, 28, 30, 72, 8, 36, 38, 34, 82, 45, 26, 2, 52, 52, 56, 44, 5, 10, 2, 16, 3];
const PUNCTUATION = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';

/** 文字の種類。END は文の終わり。 */
const END = 0;
const KINDS = {
  hiragana: { id: 1, from: 0x3041, size: 86 },
  katakana: { id: 2, from: 0x30a1, size: 92 },
  upper: { id: 5, from: 0x41, size: 26 },
  digit: { id: 6, from: 0x30, size: 10 },
  emoji: { id: 8, from: 0x1f300, size: 0x800 },
  any: { id: 9, from: 0, size: 0x110000 },
} as const;
const KANJI = 3;
const LOWER_KIND = 4;
const PUNCTUATION_KIND = 7;

/** 種類の出やすさ。並びは [終わり, ひらがな, カタカナ, 漢字, 英小文字, 英大文字, 数字, 記号, 絵文字, その他]。 */
const FIRST: Record<'ja' | 'latin', readonly number[]> = {
  ja: [1, 28, 22, 34, 4, 6, 6, 2, 4, 3],
  latin: [1, 1, 1, 1, 40, 40, 8, 2, 4, 2],
};
/** 直前の文字の種類ごとに見る。 */
const NEXT: readonly (readonly number[])[] = [
  [],
  [28, 50, 3, 13, 1, 1, 1, 3, 1, 1],
  [22, 8, 62, 6, 1, 1, 1, 1, 1, 1],
  [34, 28, 3, 32, 1, 1, 1, 1, 1, 1],
  [12, 1, 1, 1, 78, 3, 1, 2, 1, 1],
  [12, 1, 1, 1, 60, 22, 3, 2, 1, 1],
  [20, 3, 3, 12, 12, 2, 40, 6, 1, 1],
  [40, 12, 8, 8, 14, 8, 6, 8, 3, 3],
  [60, 4, 4, 4, 4, 2, 1, 2, 20, 5],
  [35, 8, 8, 8, 5, 3, 2, 3, 8, 20],
];

const firstWeights = (lang: Lang): readonly number[] => FIRST[lang === 'ja' ? 'ja' : 'latin'];

export function packText(packer: Packer, text: string, lang: Lang): void {
  let weights = firstWeights(lang);
  for (const char of text) {
    const code = char.codePointAt(0)!;
    const kanjiAt = kanji().index.get(char);
    const range = Object.values(KINDS).find(({ from, size }) => code >= from && code < from + size)!;
    const kind =
      kanjiAt !== undefined ? KANJI : LOWER.includes(char) ? LOWER_KIND : PUNCTUATION.includes(char) ? PUNCTUATION_KIND : range.id;
    packer.weighted(kind, weights);
    if (kind === KANJI) packer.even(kanjiAt!, kanji().list.length);
    else if (kind === LOWER_KIND) packer.weighted(LOWER.indexOf(char), LOWER_WEIGHTS);
    else if (kind === PUNCTUATION_KIND) packer.even(PUNCTUATION.indexOf(char), PUNCTUATION.length);
    else packer.even(code - range.from, range.size);
    weights = NEXT[kind]!;
  }
  packer.weighted(END, weights);
}

/** 長さ（UTF-16）が max を超えたら、そこで止めて失敗にする。 */
export function unpackText(unpacker: Unpacker, lang: Lang, max: number): string {
  let weights = firstWeights(lang);
  let text = '';
  for (;;) {
    const kind = unpacker.weighted(weights);
    if (kind === END) return text;
    if (kind === KANJI) text += kanji().list[unpacker.even(kanji().list.length)]!;
    else if (kind === LOWER_KIND) text += LOWER[unpacker.weighted(LOWER_WEIGHTS)]!;
    else if (kind === PUNCTUATION_KIND) text += PUNCTUATION[unpacker.even(PUNCTUATION.length)]!;
    else {
      const { from, size } = Object.values(KINDS).find(({ id }) => id === kind)!;
      text += String.fromCodePoint(from + unpacker.even(size));
    }
    if (text.length > max) throw new Error('too long');
    weights = NEXT[kind]!;
  }
}

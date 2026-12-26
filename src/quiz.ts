import { LIMITS, type TextLimits } from './config.ts';
import type { Lang } from './lang.ts';

export interface Question {
  /** 質問文 */
  q: string;
  /** 正解 */
  a: string;
  /** はずれ */
  w: [string, string];
}

export interface Quiz {
  /** 用意した質問と答えがどの言語で入っているか */
  lang: Lang;
  name: string;
  questions: Question[];
}

/**
 * 表示に使う文字を整える。改行・制御文字・文字の向きを変える記号・見えない文字を取り除く。
 * 絵文字の結合に使う U+200D だけは残す。
 */
export function cleanText(value: string): string {
  const text = value
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Zl}\p{Zp}\p{Zs}]+/gu, ' ')
    .replace(/(?!\u200d)[\p{Cf}\p{Cs}\p{Co}\u115f\u1160\u3164\uffa0]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  return /[^\u200d\ufe0e\ufe0f\s]/u.test(text) ? text : '';
}

/** 選択肢が同じかどうかを比べるための形（全角半角・大文字小文字・空白の違いを無視）。 */
export function compareKey(value: string): string {
  return cleanText(value).normalize('NFKC').toLowerCase().replace(/\s/g, '');
}

export function hasDuplicate(values: string[]): boolean {
  return new Set(values.map(compareKey)).size !== values.length;
}

/** 外から来た値をクイズとして受け取れるか確かめる。だめなら null。 */
export function validateQuiz(lang: Lang, name: unknown, questions: unknown, limits: TextLimits): Quiz | null {
  const text = (value: unknown, max: number): string | null => {
    if (typeof value !== 'string' || value.length > max) return null;
    return cleanText(value) || null;
  };
  const cleanName = text(name, limits.name);
  if (!cleanName || !Array.isArray(questions) || questions.length !== LIMITS.questions) return null;
  const result: Question[] = [];
  for (const item of questions as unknown[]) {
    if (!Array.isArray(item) || item.length !== 4) return null;
    const q = text(item[0], limits.question);
    const a = text(item[1], limits.choice);
    const w1 = text(item[2], limits.choice);
    const w2 = text(item[3], limits.choice);
    if (!q || !a || !w1 || !w2 || hasDuplicate([a, w1, w2])) return null;
    result.push({ q, a, w: [w1, w2] });
  }
  return { lang, name: cleanName, questions: result };
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** 答えの番号。0 が正解、1 と 2 がはずれ。言語を切り替えても変わらない。 */
export type Pick = 0 | 1 | 2;

export const answerText = ({ a, w }: Question, pick: Pick): string => [a, ...w][pick]!;

/** 選択肢を並べる順番。 */
export const choiceOrder = (random?: () => number): Pick[] => shuffle([0, 1, 2], random);

export const scoreOf = (picks: readonly Pick[]): number => picks.filter((pick) => pick === 0).length;

/** 候補の残りから、はずれを2つ選ぶ。 */
export function pickWrongs(candidates: readonly string[], answer: string, random?: () => number): [string, string] {
  const [first, second] = shuffle(
    candidates.filter((text) => compareKey(text) !== compareKey(answer)),
    random,
  );
  return [first ?? '', second ?? ''];
}

/** 丸いアイコンに出す1文字。絵文字も途中で切らない。 */
export function initialOf(name: string): string {
  if (typeof Intl.Segmenter === 'function') {
    for (const { segment } of new Intl.Segmenter('ja').segment(name)) return segment;
  }
  return Array.from(name)[0] ?? '';
}

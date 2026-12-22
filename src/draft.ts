import { LIMITS } from './config.ts';
import { cleanText, compareKey, pickWrongs, type Quiz } from './quiz.ts';
import type { Store } from './storage.ts';
import { DEFAULT_TEMPLATE_IDS, templateById } from './templates.ts';

export interface DraftItem {
  /** 用意した質問の番号。自分で書いた質問なら null */
  t: number | null;
  q: string;
  /** 正解。まだなら空 */
  a: string;
  w: [string, string];
}

export interface Draft {
  items: DraftItem[];
  name: string;
  /** できあがったリンクの # 以降。作りかけなら null */
  hash: string | null;
  /** 「リンクができた」を数えたか。直して作り直しても1回だけ数える */
  counted: boolean;
}

/** 最初の版とは中身の形が違うので、別のキーに保存する。 */
const KEY = 'draft2';

export function itemFromTemplate(id: number): DraftItem {
  return { t: id, q: templateById(id)!.text, a: '', w: ['', ''] };
}

export function newDraft(): Draft {
  return { items: DEFAULT_TEMPLATE_IDS.map(itemFromTemplate), name: '', hash: null, counted: false };
}

export function saveDraft(store: Store, draft: Draft): void {
  store.set(KEY, JSON.stringify(draft));
}

export function clearDraft(store: Store): void {
  store.remove(KEY);
}

export function loadDraft(store: Store): Draft | null {
  try {
    const data = JSON.parse(store.get(KEY) ?? 'null') as Partial<Draft> | null;
    if (!data || !Array.isArray(data.items) || data.items.length !== LIMITS.questions) return null;
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');
    const items = data.items.map((item): DraftItem => {
      const template = templateById(typeof item?.t === 'number' ? item.t : null);
      return {
        t: template?.id ?? null,
        q: template?.text ?? text(item?.q, LIMITS.question),
        a: text(item?.a, LIMITS.choice),
        w: [text(item?.w?.[0], LIMITS.choice), text(item?.w?.[1], LIMITS.choice)],
      };
    });
    if (items.some((item) => !item.q)) return null;
    return {
      items,
      name: text(data.name, LIMITS.name),
      hash: typeof data.hash === 'string' ? data.hash : null,
      counted: data.counted === true,
    };
  } catch {
    return null;
  }
}

/** まだ答えていない最初の質問。全部答えていれば質問の数を返す。 */
export function nextStep(draft: Draft): number {
  const index = draft.items.findIndex((item) => !item.a);
  return index < 0 ? draft.items.length : index;
}

/** 画面に並べる答えの候補。自分で書いた質問では、入力した3つを並べる。 */
export function candidatesOf(item: DraftItem): string[] {
  return templateById(item.t)?.choices ?? [item.a, ...item.w].sort();
}

/** 正解を決め、はずれを候補の残りから自動で選ぶ。同じ正解を選び直したときは、はずれを変えない。 */
export function answerItem(item: DraftItem, answer: string, random?: () => number): DraftItem {
  const a = cleanText(answer);
  if (a === item.a) return item;
  return { ...item, a, w: pickWrongs(candidatesOf(item), a, random) };
}

/** 3つの答えの、直すべき最初の場所。問題がなければ null。 */
export function checkAnswers(answers: readonly string[]): { index: number; message: string } | null {
  const keys = answers.map(compareKey);
  const blank = keys.findIndex((key) => !key);
  if (blank >= 0) return { index: blank, message: '答えを入力してください' };
  const same = keys.findIndex((key, i) => keys.indexOf(key) !== i);
  return same >= 0 ? { index: same, message: '同じ答えがあります' } : null;
}

export function draftToQuiz(draft: Draft): Quiz {
  return {
    name: cleanText(draft.name),
    questions: draft.items.map(({ q, a, w }) => ({ q: cleanText(q), a: cleanText(a), w: [cleanText(w[0]), cleanText(w[1])] })),
  };
}

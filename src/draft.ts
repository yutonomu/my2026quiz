import { LATIN_LIMITS, LIMITS } from './config.ts';
import { isLang, type Lang } from './lang.ts';
import { cleanText, compareKey, pickWrongs, type Quiz } from './quiz.ts';
import type { Store } from './storage.ts';
import { DEFAULT_TEMPLATE_IDS, templateById } from './templates.ts';
import { translateQuestion } from './translate.ts';

export interface DraftItem {
  /** 用意した質問の番号。自分で書いた質問なら null */
  t: number | null;
  q: string;
  /** 正解。まだなら空 */
  a: string;
  w: [string, string];
}

export interface Draft {
  /** 用意した質問と答えがどの言語で入っているか */
  lang: Lang;
  items: DraftItem[];
  name: string;
  /** できあがったリンクの # 以降。作りかけなら null */
  hash: string | null;
  /** 「リンクができた」を数えたか。直して作り直しても1回だけ数える */
  counted: boolean;
}

/** 最初の版とは中身の形が違うので、別のキーに保存する。 */
const KEY = 'draft2';

export function itemFromTemplate(id: number, lang: Lang): DraftItem {
  return { t: id, q: templateById(id)!.text[lang], a: '', w: ['', ''] };
}

export function newDraft(lang: Lang): Draft {
  return { lang, items: DEFAULT_TEMPLATE_IDS.map((id) => itemFromTemplate(id, lang)), name: '', hash: null, counted: false };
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
    // 言語の項目がないのは、日本語だけだったころの保存内容。
    const lang = isLang(data.lang) ? data.lang : 'ja';
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');
    const items = data.items.map((item): DraftItem => {
      const template = templateById(typeof item?.t === 'number' ? item.t : null);
      return {
        t: template?.id ?? null,
        q: template?.text[lang] ?? text(item?.q, LATIN_LIMITS.question),
        a: text(item?.a, LATIN_LIMITS.choice),
        w: [text(item?.w?.[0], LATIN_LIMITS.choice), text(item?.w?.[1], LATIN_LIMITS.choice)],
      };
    });
    if (items.some((item) => !item.q)) return null;
    return {
      lang,
      items,
      name: text(data.name, LATIN_LIMITS.name),
      hash: typeof data.hash === 'string' ? data.hash : null,
      counted: data.counted === true,
    };
  } catch {
    return null;
  }
}

/** 表示の言語に合わせる。中身は同じなので、できあがったリンクはそのまま使える。 */
export function translateDraft(draft: Draft, lang: Lang): Draft {
  return { ...draft, lang, items: draft.items.map((item) => translateQuestion(item, draft.lang, lang)) };
}

/** まだ答えていない最初の質問。全部答えていれば質問の数を返す。 */
export function nextStep(draft: Draft): number {
  const index = draft.items.findIndex((item) => !item.a);
  return index < 0 ? draft.items.length : index;
}

/** 画面に並べる答えの候補。自分で書いた質問では、入力した3つを並べる。 */
export function candidatesOf(item: DraftItem, lang: Lang): string[] {
  return templateById(item.t)?.choices[lang] ?? [item.a, ...item.w].sort();
}

/** 正解を決め、はずれを候補の残りから自動で選ぶ。同じ正解を選び直したときは、はずれを変えない。 */
export function answerItem(item: DraftItem, answer: string, lang: Lang, random?: () => number): DraftItem {
  const a = cleanText(answer);
  if (a === item.a) return item;
  return { ...item, a, w: pickWrongs(candidatesOf(item, lang), a, random) };
}

/** 3つの答えの、直すべき最初の場所。問題がなければ null。 */
export function checkAnswers(answers: readonly string[]): { index: number; problem: 'blank' | 'same' } | null {
  const keys = answers.map(compareKey);
  const blank = keys.findIndex((key) => !key);
  if (blank >= 0) return { index: blank, problem: 'blank' };
  const same = keys.findIndex((key, i) => keys.indexOf(key) !== i);
  return same >= 0 ? { index: same, problem: 'same' } : null;
}

export function draftToQuiz(draft: Draft): Quiz {
  return {
    lang: draft.lang,
    name: cleanText(draft.name),
    questions: draft.items.map(({ q, a, w }) => ({ q: cleanText(q), a: cleanText(a), w: [cleanText(w[0]), cleanText(w[1])] })),
  };
}

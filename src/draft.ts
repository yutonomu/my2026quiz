import { LIMITS } from './config.ts';
import { hasDuplicate, cleanText, type Quiz } from './quiz.ts';
import type { Store } from './storage.ts';
import { DEFAULT_TEMPLATE_IDS, templateById } from './templates.ts';

export interface DraftItem {
  /** ひな形の番号。自由な質問なら null */
  t: number | null;
  q: string;
  a: string;
  w1: string;
  w2: string;
}

export interface Draft {
  name: string;
  items: DraftItem[];
  /** 質問を選び終えたか */
  picked: boolean;
  /** 次に開く問題 */
  step: number;
  /** できあがったリンクの # 以降。作りかけなら null */
  hash: string | null;
  /** 「リンクができた」を数えたか。直して作り直しても1回だけ数える */
  counted: boolean;
}

const KEY = 'draft';

export function blankItem(t: number | null, q: string): DraftItem {
  return { t, q, a: '', w1: '', w2: '' };
}

export function itemFromTemplate(id: number): DraftItem {
  return blankItem(id, templateById(id)!.text);
}

export function newDraft(name: string): Draft {
  return {
    name,
    items: DEFAULT_TEMPLATE_IDS.map(itemFromTemplate),
    picked: false,
    step: 0,
    hash: null,
    counted: false,
  };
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
    if (!data || typeof data.name !== 'string' || !Array.isArray(data.items)) return null;
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');
    const items = data.items.slice(0, LIMITS.questions).map((item): DraftItem => {
      const template = templateById(typeof item?.t === 'number' ? item.t : null);
      return {
        t: template?.id ?? null,
        q: template?.text ?? text(item?.q, LIMITS.question),
        a: text(item?.a, LIMITS.choice),
        w1: text(item?.w1, LIMITS.choice),
        w2: text(item?.w2, LIMITS.choice),
      };
    });
    if (items.length !== LIMITS.questions || items.some((item) => !item.q)) return null;
    return {
      name: text(data.name, LIMITS.name),
      items,
      picked: data.picked === true,
      step: Math.min(Math.max(Math.trunc(Number(data.step)) || 0, 0), LIMITS.questions - 1),
      hash: typeof data.hash === 'string' ? data.hash : null,
      counted: data.counted === true,
    };
  } catch {
    return null;
  }
}

export type FieldName = 'a' | 'w1' | 'w2';

/** 入力もれと重複を見つける。問題がなければ null。 */
export function checkItem(item: DraftItem): { field: FieldName; message: string } | null {
  if (!cleanText(item.a)) return { field: 'a', message: '正解を入れてください。' };
  if (!cleanText(item.w1)) return { field: 'w1', message: 'はずれを2つ入れてください。' };
  if (!cleanText(item.w2)) return { field: 'w2', message: 'はずれをもう1つ入れてください。' };
  if (hasDuplicate([item.a, item.w1])) return { field: 'w1', message: '正解と同じです。別の答えにしてください。' };
  if (hasDuplicate([item.a, item.w1, item.w2]))
    return { field: 'w2', message: '同じ選択肢があります。別の答えにしてください。' };
  return null;
}

export function draftToQuiz(draft: Draft): Quiz {
  return {
    name: cleanText(draft.name),
    questions: draft.items.map((item) => ({
      q: cleanText(item.q),
      a: cleanText(item.a),
      w: [cleanText(item.w1), cleanText(item.w2)],
    })),
  };
}

import { choiceOrder, type Pick, type Quiz } from './quiz.ts';
import type { Store } from './storage.ts';

export type PlayKind = 'sample' | 'mine' | 'received';

export interface Play {
  hash: string;
  kind: PlayKind;
  quiz: Quiz;
  /** 問題ごとの、選択肢を並べる順番 */
  orders: Pick[][];
  picks: Pick[];
}

const KEY = 'play';

/** 読み込み直しても続きから答えられるよう、選んだ答えを端末に残す。 */
export function savePlay(store: Store, { hash, picks }: Play): void {
  store.set(KEY, JSON.stringify({ hash, picks }));
}

export function newPlay(store: Store, hash: string, kind: PlayKind, quiz: Quiz): Play {
  return { hash, kind, quiz, orders: quiz.questions.map(() => choiceOrder()), picks: loadPicks(store, hash, quiz.questions.length) };
}

function loadPicks(store: Store, hash: string, max: number): Pick[] {
  try {
    const data = JSON.parse(store.get(KEY) ?? 'null') as { hash?: unknown; picks?: unknown } | null;
    if (!data || data.hash !== hash || !Array.isArray(data.picks)) return [];
    const picks = data.picks as unknown[];
    const valid = picks.length <= max && picks.every((pick) => pick === 0 || pick === 1 || pick === 2);
    return valid ? (picks as Pick[]) : [];
  } catch {
    return [];
  }
}

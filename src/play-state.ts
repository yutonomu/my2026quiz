import { choicesOf, type Quiz } from './quiz.ts';
import type { Store } from './storage.ts';

export type PlayKind = 'sample' | 'mine' | 'received';

export interface Play {
  hash: string;
  kind: PlayKind;
  quiz: Quiz;
  choices: string[][];
  picks: string[];
}

const KEY = 'play';

/** 読み込み直しても続きから答えられるよう、選んだ答えを端末に残す。 */
export function savePlay(store: Store, { hash, picks }: Play): void {
  store.set(KEY, JSON.stringify({ hash, picks }));
}

export function newPlay(store: Store, hash: string, kind: PlayKind, quiz: Quiz): Play {
  const choices = quiz.questions.map((question) => choicesOf(question));
  return { hash, kind, quiz, choices, picks: loadPicks(store, hash, choices) };
}

function loadPicks(store: Store, hash: string, choices: string[][]): string[] {
  try {
    const data = JSON.parse(store.get(KEY) ?? 'null') as { hash?: unknown; picks?: unknown } | null;
    if (!data || data.hash !== hash || !Array.isArray(data.picks)) return [];
    const picks = data.picks as unknown[];
    const valid = picks.length <= choices.length && picks.every((pick, i) => choices[i]!.includes(pick as string));
    return valid ? (picks as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * localStorage の薄い包み。使えない環境（保存を禁止した設定など）ではメモリに置く。
 * github.io の同じ保存領域を他のページと分けるため、キーに接頭辞を付ける。
 */
const PREFIX = 'my2026quiz:';

export interface Store {
  /** 閉じても残るかどうか */
  readonly persistent: boolean;
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export function createStore(open: () => Storage): Store {
  const memory = new Map<string, string>();
  let storage: Storage | null = null;
  try {
    storage = open();
    storage.setItem(`${PREFIX}test`, '1');
    storage.removeItem(`${PREFIX}test`);
  } catch {
    storage = null;
  }
  return {
    persistent: storage !== null,
    get(key) {
      if (memory.has(key)) return memory.get(key)!;
      try {
        return storage?.getItem(PREFIX + key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        if (!storage) throw new Error('no storage');
        storage.setItem(PREFIX + key, value);
        memory.delete(key);
      } catch {
        memory.set(key, value);
      }
    },
    remove(key) {
      memory.delete(key);
      try {
        storage?.removeItem(PREFIX + key);
      } catch {
        /* 消せなくても動作には影響しない */
      }
    },
  };
}

/** 文字列の配列を、新しいものから max 件だけ覚える。 */
export function readList(store: Store, key: string): string[] {
  try {
    const value: unknown = JSON.parse(store.get(key) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function addToList(store: Store, key: string, item: string, max = 200): void {
  const list = readList(store, key).filter((other) => other !== item);
  store.set(key, JSON.stringify([...list, item].slice(-max)));
}

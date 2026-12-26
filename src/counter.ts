/** Abacus から日別の回数を読む。画面とターミナルの両方で使う。 */
import { ABACUS_NAMESPACE } from './config.ts';
import { counterUrl, EVENTS, isMeasured, type EventName } from './events.ts';
import { addDays } from './jst.ts';

/** null は「取得できず」。0 とは区別する。 */
export type Cell = number | null;
export type Table = Record<string, Record<EventName, Cell>>;

/** 上限は1つのIPから10秒に30回。訪問の計測と重なっても超えないよう少し控える。 */
export const BATCH_SIZE = 28;
export const BATCH_INTERVAL_MS = 10_500;
const MAX_ATTEMPTS = 3;
const FETCH_TIMEOUT_MS = 6_000;

/** 判定に使うものから先に読む。時間切れになっても判定が残りやすい。 */
const READ_ORDER: EventName[] = [
  'visitor',
  'make_start',
  'open',
  'made',
  'answered',
  'loop',
  'pv',
  ...EVENTS.filter((event) => !['visitor', 'make_start', 'open', 'made', 'answered', 'loop', 'pv'].includes(event)),
];

export type Cache = Record<string, number>;

export interface ReadOptions {
  days: string[];
  today: string;
  /** 終わった日の値。もう変わらないので読み直さない。読めた分はここに書き足される。 */
  cache?: Cache;
  namespace?: string;
  /** この時間を過ぎたら新しい読み取りを始めず、残りは「取得できず」にする。 */
  deadlineMs?: number;
  fetchFn?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  onProgress?: (table: Table, done: number, total: number) => void;
}

/** 日付が変わる前後に送られた分を取りこぼさないよう、覚えるのは一昨日までにする。 */
export function isSettled(day: string, today: string): boolean {
  return day <= addDays(today, -2);
}

async function readOne(fetchFn: typeof fetch, url: string): Promise<Cell> {
  try {
    const response = await fetchFn(url, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (response.status === 404) return 0;
    if (!response.ok) return null;
    const value = ((await response.json()) as { value?: unknown }).value;
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

export async function readTable(options: ReadOptions): Promise<Table> {
  const {
    days,
    today,
    cache = {},
    namespace = ABACUS_NAMESPACE,
    deadlineMs = Infinity,
    fetchFn = fetch,
    now = Date.now,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    onProgress,
  } = options;

  const table: Table = {};
  for (const day of days) {
    table[day] = Object.fromEntries(EVENTS.map((event) => [event, cache[`${event}_${day}`] ?? (isMeasured(event, day) ? null : 0)])) as Record<
      EventName,
      Cell
    >;
  }
  let queue = READ_ORDER.flatMap((event) =>
    days.filter((day) => table[day]![event] === null).map((day) => ({ event, day, attempt: 1 })),
  );
  const total = queue.length;
  const startedAt = now();
  let batchAt = -Infinity;

  while (queue.length > 0) {
    const nextAt = Math.max(now(), batchAt + BATCH_INTERVAL_MS);
    if (nextAt - startedAt > deadlineMs) break;
    if (nextAt > now()) await sleep(nextAt - now());
    batchAt = now();
    const batch = queue.splice(0, BATCH_SIZE);
    const retry: typeof queue = [];
    await Promise.all(
      batch.map(async (job) => {
        const value = await readOne(fetchFn, counterUrl('get', namespace, job.event, job.day));
        if (value === null) {
          if (job.attempt < MAX_ATTEMPTS) retry.push({ ...job, attempt: job.attempt + 1 });
          return;
        }
        table[job.day]![job.event] = value;
        if (isSettled(job.day, today)) cache[`${job.event}_${job.day}`] = value;
      }),
    );
    queue = [...retry, ...queue];
    onProgress?.(table, total - queue.length, total);
  }
  return table;
}

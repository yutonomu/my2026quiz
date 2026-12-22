/**
 * 利用回数の計測。送るのは「出来事の名前」と「日付」だけ。
 * クイズの中身を受け取る引数を持たないので、ここから中身が漏れることはない。
 */
import { ABACUS_NAMESPACE, BASE_PATH, SITE_ORIGIN } from './config.ts';
import { counterUrl, EVENTS, type EventName } from './events.ts';
import { jstDate } from './jst.ts';
import { addToList, readList, type Store } from './storage.ts';

export interface TrackEnv {
  origin: string;
  pathname: string;
  search: string;
  webdriver: boolean;
  store: Store;
  now: () => number;
  send: (url: string) => void;
}

export type BlockReason = 'host' | 'notrack' | 'webdriver';

/** 数えない理由。null なら数える。`?notrack=1` は一度付けて開けば、以後そのブラウザで有効。 */
export function blockReason(env: TrackEnv): BlockReason | null {
  if (new URLSearchParams(env.search).get('notrack') === '1') env.store.set('notrack', '1');
  if (env.store.get('notrack') === '1') return 'notrack';
  if (env.webdriver) return 'webdriver';
  if (env.origin !== SITE_ORIGIN || !env.pathname.startsWith(BASE_PATH)) return 'host';
  return null;
}

export function sourceEvent(search: string, hasQuiz: boolean): EventName {
  const source = new URLSearchParams(search).get('s');
  if (hasQuiz || source === 'quiz') return 'src_quiz';
  if (source === 'x') return 'src_x';
  if (source === 'line') return 'src_line';
  return 'src_other';
}

export function createTracker(env: TrackEnv) {
  const blocked = blockReason(env) !== null;

  function hit(event: EventName): void {
    if (blocked || !EVENTS.includes(event)) return;
    try {
      env.send(counterUrl('hit', ABACUS_NAMESPACE, event, jstDate(env.now())));
    } catch {
      /* 計測の失敗で画面を止めない */
    }
  }

  return {
    blocked,
    hit,

    /** 訪問を数える。保存できないブラウザでは初回かどうか分からないので、数えない。 */
    visit(hasQuiz: boolean): void {
      if (blocked || !env.store.persistent) return;
      const today = jstDate(env.now());
      const first = env.store.get('firstVisit');
      if (!first) {
        env.store.set('firstVisit', today);
        hit('visitor');
        hit(sourceEvent(env.search, hasQuiz));
      } else if (first !== today && env.store.get('lastReturn') !== today) {
        env.store.set('lastReturn', today);
        hit('return');
      }
    },

    /** 同じクイズを開き直しても、1つのブラウザで1回だけ数える。 */
    opened(quizKey: string): void {
      if (readList(env.store, 'opened').includes(quizKey)) return;
      addToList(env.store, 'opened', quizKey);
      hit('open');
    },

    answered(quizKey: string): void {
      if (readList(env.store, 'answered').includes(quizKey)) return;
      addToList(env.store, 'answered', quizKey);
      env.store.set('loopPending', '1');
      hit('answered');
    },

    /** クイズを作り終えた。答えたあとに作ったのなら、作り返しとしても1回数える。 */
    made(): void {
      hit('made');
      if (env.store.get('loopPending') !== '1') return;
      env.store.remove('loopPending');
      hit('loop');
    },
  };
}

export type Tracker = ReturnType<typeof createTracker>;

/** 応答は読まない。画面が切り替わっても送り終えるよう keepalive を付ける。 */
export function sendHit(url: string): void {
  void fetch(url, {
    keepalive: true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  }).catch(() => undefined);
}

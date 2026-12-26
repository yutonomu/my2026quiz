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
  /** リンク元の URL。X から来たかを見るだけで、どこにも送らない */
  referrer: string;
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
  // 印は投稿に載せる人が自分で付けるものなので、クイズのリンクでも印を優先する。
  if (source === 'x') return 'src_x';
  if (source === 'x2') return 'src_x2';
  if (source === 'x3') return 'src_x3';
  if (source === 'line') return 'src_line';
  if (hasQuiz || source === 'quiz') return 'src_quiz';
  return 'src_other';
}

/** X の投稿のリンクは t.co を通る。アプリによってはリンク元が渡らないので、実際より少なめに出る。 */
export function isFromX(referrer: string): boolean {
  try {
    return /^(t\.co|((www|mobile)\.)?(x|twitter)\.com)$/.test(new URL(referrer).hostname);
  } catch {
    return false;
  }
}

const PLAY_EVENTS: readonly EventName[] = ['play_1', 'play_2', 'play_3', 'play_4'];
const MAKE_EVENTS: readonly EventName[] = ['make_1', 'make_2', 'make_3', 'make_4', 'make_5'];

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
        if (isFromX(env.referrer)) hit('ref_x');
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

    /** step 問目（1〜）に答えた。同じクイズを解き直しても増えない。5問目は answered で数える。 */
    played(quizKey: string, step: number): void {
      const event = PLAY_EVENTS[step - 1];
      const key = `${quizKey}:${step}`;
      if (!event || readList(env.store, 'answered').includes(quizKey) || readList(env.store, 'played').includes(key)) return;
      addToList(env.store, 'played', key);
      hit(event);
    },

    makeStarted(): void {
      env.store.set('makeStep', '0');
      hit('make_start');
    },

    /** step 問目（1〜）の答えを決めた。戻って選び直しても増えない。 */
    makeStepped(step: number): void {
      const reached = env.store.get('makeStep');
      // 数え始める前からの作りかけは、始めた数に入っていないので数えない。
      if (reached === null || step <= Number(reached)) return;
      env.store.set('makeStep', String(step));
      const event = MAKE_EVENTS[step - 1];
      if (event) hit(event);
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

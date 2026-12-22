import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABACUS_NAMESPACE, BASE_PATH, SITE_ORIGIN } from '../src/config.ts';
import { EVENTS, type EventName } from '../src/events.ts';
import { createStore, type Store } from '../src/storage.ts';
import { blockReason, createTracker, sourceEvent, type TrackEnv } from '../src/track.ts';
import { memoryStorage } from './helpers.ts';

const DAY1 = Date.parse('2026-12-22T12:00:00+09:00');
const HOUR = 3_600_000;

function setup(options: Partial<TrackEnv> = {}): { env: TrackEnv; urls: string[]; events: () => string[] } {
  const urls: string[] = [];
  const env: TrackEnv = {
    origin: SITE_ORIGIN,
    pathname: BASE_PATH,
    search: '',
    webdriver: false,
    store: createStore(memoryStorage),
    now: () => DAY1,
    send: (url) => urls.push(url),
    ...options,
  };
  return { env, urls, events: () => urls.map((url) => url.split('/').pop()!.replace(/_\d{8}$/, '')) };
}

test('計測を止める条件', () => {
  const reason = (options: Partial<TrackEnv>): string | null => blockReason(setup(options).env);
  assert.equal(reason({}), null);
  assert.equal(reason({ origin: 'http://localhost:5173' }), 'host');
  assert.equal(reason({ origin: 'http://127.0.0.1:4173' }), 'host');
  assert.equal(reason({ origin: 'https://preview.example.com' }), 'host');
  assert.equal(reason({ origin: 'http://yutonomu.github.io' }), 'host');
  assert.equal(reason({ pathname: '/another/' }), 'host');
  assert.equal(reason({ webdriver: true }), 'webdriver');
  assert.equal(reason({ search: '?notrack=1' }), 'notrack');
  assert.equal(reason({ search: '?notrack=0' }), null);
});

test('?notrack=1 は一度開けば、次からも効く', () => {
  const storage = memoryStorage();
  blockReason(setup({ search: '?notrack=1', store: createStore(() => storage) }).env);
  const { env, urls } = setup({ store: createStore(() => storage) });
  const tracker = createTracker(env);
  tracker.visit(false);
  tracker.hit('pv');
  tracker.opened('a');
  tracker.answered('a');
  tracker.made();
  assert.deepEqual(urls, []);
});

test('止めている間は、何も送らない', () => {
  for (const options of [{ webdriver: true }, { origin: 'http://localhost:5173' }]) {
    const { env, urls } = setup(options);
    const tracker = createTracker(env);
    tracker.visit(true);
    for (const event of EVENTS) tracker.hit(event);
    assert.deepEqual(urls, []);
  }
});

test('送る URL は、決まった出来事と日付だけでできている', () => {
  const secret = 'ひみつの答え';
  const { env, urls } = setup({ search: `?s=${encodeURIComponent(secret)}&name=${encodeURIComponent(secret)}` });
  const tracker = createTracker(env);
  tracker.visit(true);
  for (const event of EVENTS) tracker.hit(event);
  tracker.opened(secret);
  tracker.answered(secret);
  tracker.made();
  const allowed = new RegExp(`^https://abacus\\.jasoncameron\\.dev/hit/${ABACUS_NAMESPACE}/(${EVENTS.join('|')})_20261222$`);
  assert.ok(urls.length >= EVENTS.length);
  for (const url of urls) assert.match(url, allowed);
  const before = urls.length;
  tracker.hit(secret as EventName);
  tracker.hit(`pv/${secret}` as EventName);
  assert.equal(urls.length, before, '決めていない名前は送らない');
});

test('キーと名前空間は Abacus の決まり（英数字と _-. で3〜64文字）に合う', () => {
  assert.match(ABACUS_NAMESPACE, /^my2026quiz-[a-z0-9]{6}$/);
  for (const text of [ABACUS_NAMESPACE, ...EVENTS.map((event) => `${event}_20261222`)]) {
    assert.match(text, /^[A-Za-z0-9_\-.]{3,64}$/);
  }
});

test('初回訪問は1回、再訪は日本時間で別の日に1日1回', () => {
  const store = createStore(memoryStorage);
  const at = (now: number, search = ''): string[] => {
    const { env, events } = setup({ store, now: () => now, search });
    createTracker(env).visit(false);
    return events();
  };
  assert.deepEqual(at(DAY1, '?s=x'), ['visitor', 'src_x']);
  assert.deepEqual(at(DAY1 + 11 * HOUR), [], '同じ日');
  assert.deepEqual(at(DAY1 + 12 * HOUR, '?s=line'), ['return'], '日本時間で日付が変わった');
  assert.deepEqual(at(DAY1 + 20 * HOUR), [], '同じ日の2回目');
  assert.deepEqual(at(DAY1 + 40 * HOUR), ['return']);
});

test('入口の分け方', () => {
  assert.equal(sourceEvent('?s=x', false), 'src_x');
  assert.equal(sourceEvent('?s=line', false), 'src_line');
  assert.equal(sourceEvent('?s=quiz', false), 'src_quiz');
  assert.equal(sourceEvent('', true), 'src_quiz');
  assert.equal(sourceEvent('?s=x', true), 'src_quiz');
  assert.equal(sourceEvent('', false), 'src_other');
  assert.equal(sourceEvent('?s=pv', false), 'src_other');
});

test('同じクイズは1回だけ数え、作り返しは答えたあとの1回だけ', () => {
  const { env, events } = setup();
  const tracker = createTracker(env);
  tracker.made();
  tracker.opened('a');
  tracker.opened('a');
  tracker.answered('a');
  tracker.answered('a');
  tracker.made();
  tracker.made();
  assert.deepEqual(events(), ['made', 'open', 'answered', 'made', 'loop', 'made']);
});

test('保存できないブラウザでは、訪問を数えない（毎回「初回」になるのを防ぐ）', () => {
  const store = createStore(() => {
    throw new Error('SecurityError');
  });
  const { env, events } = setup({ store });
  const tracker = createTracker(env);
  tracker.visit(false);
  tracker.hit('pv');
  assert.deepEqual(events(), ['pv']);
});

test('送信が失敗しても例外を外に出さない', () => {
  const { env } = setup({
    send: () => {
      throw new Error('offline');
    },
  });
  const tracker = createTracker(env);
  assert.doesNotThrow(() => {
    tracker.visit(false);
    tracker.hit('pv');
    tracker.made();
  });
});

test('保存先が途中で書き込めなくなっても動く', () => {
  const storage = memoryStorage();
  const store: Store = createStore(() => storage);
  storage.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  store.set('a', '1');
  assert.equal(store.get('a'), '1');
  store.remove('a');
  assert.equal(store.get('a'), null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BATCH_INTERVAL_MS, isSettled, readTable, type Cache, type Table } from '../src/counter.ts';
import { EVENTS, isMeasured, type EventName } from '../src/events.ts';
import { addDays, dayRange, daysBetween, jstDate } from '../src/jst.ts';
import { formatDayCell, funnelsOf, judge, sumCells, totalsOf, verdictLabel, type Judgement } from '../src/stats-core.ts';

const LAUNCH = '20261222';

function tableOf(rows: Record<string, Partial<Record<EventName, number | null>>>): Table {
  return Object.fromEntries(
    Object.entries(rows).map(([day, row]) => [
      day,
      Object.fromEntries(EVENTS.map((event) => [event, event in row ? row[event]! : 0])) as Table[string],
    ]),
  );
}
function run(table: Table, today = LAUNCH): Record<Judgement['id'], Judgement> {
  const result = judge({
    table,
    today,
    launchDate: LAUNCH,
    startedAt: '2026-12-22T13:00:00+09:00',
    publishedAt: '2026-12-22T14:30:00+09:00',
  });
  return Object.fromEntries(result.map((judgement) => [judgement.id, judgement])) as never;
}

test('日付は日本時間で区切る', () => {
  assert.equal(jstDate(Date.parse('2026-12-22T14:59:59Z')), '20261222');
  assert.equal(jstDate(Date.parse('2026-12-22T15:00:00Z')), '20261223');
  assert.equal(jstDate(Date.parse('2026-12-31T15:00:00Z')), '20270101');
});

test('日付の計算は、月と年をまたげる', () => {
  assert.equal(addDays('20261231', 1), '20270101');
  assert.equal(addDays('20270101', -1), '20261231');
  assert.equal(addDays('20280228', 1), '20280229');
  assert.deepEqual(dayRange('20261230', '20270102'), ['20261230', '20261231', '20270101', '20270102']);
  assert.deepEqual(dayRange('20261223', '20261222'), []);
  assert.equal(daysBetween('20261222', '20270101'), 10);
});

test('合計：取得できなかった分は0とみなさず、抜けがあると示す', () => {
  assert.deepEqual(sumCells([1, 2, 0]), { value: 3, complete: true });
  assert.deepEqual(sumCells([1, null, 2]), { value: 3, complete: false });
  const totals = totalsOf(tableOf({ '20261222': { pv: 5 }, '20261223': { pv: null, made: 2 } }));
  assert.deepEqual(totals.pv, { value: 5, complete: false });
  assert.deepEqual(totals.made, { value: 2, complete: true });
});

test('届け方：公開から7日間だけを数え、100人で合格', () => {
  const day = (n: number): string => addDays(LAUNCH, n);
  assert.equal(run(tableOf({ [day(0)]: { visitor: 99 } })).reach.verdict, 'pending');
  assert.equal(run(tableOf({ [day(0)]: { visitor: 100 } })).reach.verdict, 'pass');
  const week = tableOf({ [day(0)]: { visitor: 60 }, [day(6)]: { visitor: 39 }, [day(7)]: { visitor: 50 } });
  assert.equal(run(week, day(6)).reach.verdict, 'pending', '7日目はまだ終わっていない');
  assert.equal(run(week, day(7)).reach.verdict, 'fail', '8日目の訪問は入れない');
  assert.equal(run(week, day(7)).reach.value, 99);
  assert.equal(run(tableOf({ [day(0)]: { visitor: null } }), day(9)).reach.verdict, 'unknown');
  assert.equal(run(tableOf({ [day(0)]: { visitor: null }, [day(1)]: { visitor: 100 } }), day(9)).reach.verdict, 'pass');
});

test('どこでやめたか：数え始めた日からの分だけで、前の段階との差を出す', () => {
  const table = tableOf({
    '20261226': { open: 50, answered: 20 },
    '20261227': { open: 6, play_1: 5, play_2: 5, play_3: 3, play_4: 3, answered: 2, make_start: 4, make_1: null },
    '20261228': { open: 4, play_1: 3, play_2: 1, play_3: 1, play_4: 1, answered: 1 },
  });
  const [play, make] = funnelsOf(table, '20261227');
  assert.deepEqual(play!.steps.map(({ sum }) => sum.value), [10, 8, 6, 4, 4, 3]);
  assert.deepEqual(play!.steps.map(({ lost }) => lost), [null, 2, 2, 2, 0, 1]);
  assert.deepEqual(make!.steps.slice(1, 3).map(({ lost }) => lost), [null, null], '取得できなかった段階の前後は差を出さない');
});

test('案：30%で合格、分母0なら判定しない、100人未満は参考', () => {
  const idea = (row: Partial<Record<EventName, number | null>>): Judgement => run(tableOf({ [LAUNCH]: row })).idea;
  assert.equal(idea({}).verdict, 'pending');
  assert.equal(idea({}).text, 'まだ判定できない');
  const pass = idea({ made: 1, answered: 2, make_start: 4, open: 6, visitor: 100 });
  assert.equal(pass.value, 0.3);
  assert.equal(verdictLabel(pass), '合格');
  assert.equal(verdictLabel(idea({ made: 1, answered: 2, make_start: 4, open: 6, visitor: 99 })), '合格（参考）');
  assert.equal(idea({ made: 1, answered: 1, make_start: 4, open: 6, visitor: 100 }).verdict, 'fail');
  assert.equal(idea({ made: null, answered: 1, make_start: 4, open: 6 }).verdict, 'unknown');
});

test('広がり：合格ラインを置かない', () => {
  const spread = run(tableOf({ [LAUNCH]: { loop: 1, answered: 4, visitor: 200 } })).spread;
  assert.equal(spread.value, 0.25);
  assert.equal(spread.verdict, 'info');
  assert.equal(run(tableOf({ [LAUNCH]: {} })).spread.verdict, 'pending');
});

test('稼ぎ方：1,000表示あたり100〜300円の幅で、仮の数字と明記する', () => {
  const revenue = run(tableOf({ [LAUNCH]: { pv: 2500 } })).revenue;
  assert.deepEqual(revenue.value, [250, 750]);
  assert.match(revenue.note, /広告を付けていた場合の推定/);
  assert.match(revenue.note, /仮の数字/);
});

test('技術：公開までの時間と月額0円', () => {
  assert.match(run(tableOf({ [LAUNCH]: {} })).tech.text, /1時間30分.*0円/);
});

/** 10秒30回の上限をまねた偽のサーバー。 */
function fakeServer(respond: (key: string) => Response | Promise<Response>) {
  let clock = 0;
  const log: { at: number; url: string }[] = [];
  return {
    log,
    options: {
      now: () => clock,
      sleep: async (ms: number) => {
        clock += ms;
      },
      fetchFn: (async (url: string) => {
        log.push({ at: clock, url });
        return respond(url.split('/').pop()!);
      }) as unknown as typeof fetch,
    },
    clock: () => clock,
  };
}
const value = (n: unknown): Response => new Response(JSON.stringify({ value: n }));

test('読み取り：404は0、それ以外の失敗は「取得できず」', async () => {
  const server = fakeServer((key) => {
    if (key.startsWith('pv_')) return value(7);
    if (key.startsWith('made_')) return new Response('{}', { status: 500 });
    if (key.startsWith('open_')) return new Response('{}', { status: 429 });
    if (key.startsWith('share_')) return value('7');
    if (key.startsWith('loop_')) return Promise.reject(new TypeError('offline'));
    return new Response('{"error":"Key not found"}', { status: 404 });
  });
  const table = await readTable({ days: [LAUNCH], today: LAUNCH, ...server.options });
  const row = table[LAUNCH]!;
  assert.equal(row.pv, 7);
  assert.equal(row.visitor, 0);
  for (const event of ['made', 'open', 'share', 'loop'] as const) assert.equal(row[event], null, event);
});

test('読み取り：どの10秒間でも30回を超えず、公開から7日分は1分以内に終わる', async () => {
  const server = fakeServer(() => value(1));
  const days = dayRange(LAUNCH, addDays(LAUNCH, 6));
  const table = await readTable({ days, today: days[6]!, deadlineMs: 45_000, ...server.options });
  assert.equal(server.log.length, days.flatMap((day) => EVENTS.filter((event) => isMeasured(event, day))).length);
  assert.equal(table[LAUNCH]!.play_1, 0, '数えていなかった日は読みに行かない');
  assert.equal(formatDayCell(table, 'play_1', LAUNCH), '−');
  assert.equal(formatDayCell(table, 'pv', LAUNCH), '1');
  for (const { at } of server.log) {
    assert.ok(server.log.filter((other) => other.at >= at && other.at < at + 10_000).length <= 30);
  }
  assert.ok(server.clock() < 60_000);
  assert.ok(totalsOf(table).pv.complete);
  assert.ok(BATCH_INTERVAL_MS > 10_000);
});

test('読み取り：期限が来たら残りは「取得できず」、次回は続きから読む', async () => {
  const days = dayRange(LAUNCH, addDays(LAUNCH, 29));
  const today = days[29]!;
  const cache: Cache = {};
  const first = fakeServer(() => value(1));
  const partial = await readTable({ days, today, cache, deadlineMs: 45_000, ...first.options });
  assert.ok(first.clock() <= 45_000);
  assert.equal(totalsOf(partial).src_other.complete, false);
  assert.equal(totalsOf(partial).visitor.complete, true, '判定に使うものから先に読む');
  let rounds = 1;
  let table = partial;
  while (!EVENTS.every((event) => totalsOf(table)[event].complete)) {
    assert.ok(rounds++ < 6);
    table = await readTable({ days, today, cache, deadlineMs: 45_000, ...fakeServer(() => value(1)).options });
  }
  const last = fakeServer(() => value(1));
  await readTable({ days, today, cache, ...last.options });
  assert.equal(last.log.length, 2 * EVENTS.length, '読み直すのは今日と昨日だけ');
});

test('覚えるのは一昨日まで。失敗は覚えない', async () => {
  assert.equal(isSettled('20261220', LAUNCH), true);
  assert.equal(isSettled('20261221', LAUNCH), false);
  const cache: Cache = {};
  const server = fakeServer((key) => (key.startsWith('pv') ? new Response('', { status: 500 }) : value(3)));
  await readTable({ days: ['20261220', '20261221', LAUNCH], today: LAUNCH, cache, ...server.options });
  assert.equal(cache['made_20261220'], 3);
  assert.ok(Object.keys(cache).every((key) => key.endsWith('_20261220') && !key.startsWith('pv')));
});

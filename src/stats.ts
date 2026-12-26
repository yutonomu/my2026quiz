import './stats.css';
import { ABACUS_NAMESPACE, DETAIL_SINCE, LAUNCH_DATE, PUBLISHED_AT, STARTED_AT } from './config.ts';
import { readTable, type Cache, type Table } from './counter.ts';
import { h } from './dom.ts';
import { EVENT_LABELS, EVENTS, type EventName } from './events.ts';
import { dayRange, formatDay, jstDate } from './jst.ts';
import { formatDayCell, formatSum, funnelsOf, judge, totalsOf, verdictLabel, type Judgement } from './stats-core.ts';
import { createStore } from './storage.ts';

const root = document.getElementById('stats')!;
const store = createStore(() => window.localStorage);
const CACHE_KEY = `stats:${ABACUS_NAMESPACE}`;

function readCache(): Cache {
  try {
    const data: unknown = JSON.parse(store.get(CACHE_KEY) ?? '{}');
    return data !== null && typeof data === 'object' && !Array.isArray(data) ? (data as Cache) : {};
  } catch {
    return {};
  }
}

const today = jstDate(Date.now());
const days = dayRange(LAUNCH_DATE, today);
const cache = readCache();
const status = h('p', { class: 'scroll-hint', role: 'status' });
const body = h('div', { class: 'stats-body' });

function judgementCard(judgement: Judgement): HTMLElement {
  return h(
    'div',
    { class: 'judgement' },
    h(
      'div',
      { class: 'judgement-head' },
      h('h3', {}, judgement.title),
      h('span', { class: `verdict verdict-${judgement.verdict}` }, verdictLabel(judgement)),
    ),
    h('p', { class: 'judgement-value' }, judgement.text),
    h('p', { class: 'help' }, judgement.note),
  );
}

function draw(table: Table): void {
  const totals = totalsOf(table, days);
  const cell = (event: EventName, day: string): HTMLElement =>
    h('td', { class: table[day]![event] === null ? 'missing' : '' }, formatDayCell(table, event, day));
  body.replaceChildren(
    h(
      'section',
      {},
      h('h2', {}, '判定'),
      h(
        'div',
        { class: 'judgements' },
        ...judge({ table, today, launchDate: LAUNCH_DATE, startedAt: STARTED_AT, publishedAt: PUBLISHED_AT }).map(
          judgementCard,
        ),
      ),
    ),
    h(
      'section',
      {},
      h('h2', {}, 'どこでやめたか'),
      h('p', { class: 'help' }, `${formatDay(DETAIL_SINCE)}から数えています。かっこの中は、前の段階から減った数です。`),
      ...funnelsOf(table, DETAIL_SINCE).map(({ title, steps }) =>
        h(
          'div',
          { class: 'table-scroll', tabindex: 0, role: 'region', 'aria-label': `どこでやめたか：${title}` },
          h(
            'table',
            {},
            h('caption', { class: 'sr' }, title),
            h(
              'tbody',
              {},
              ...steps.map(({ event, sum, lost }) =>
                h(
                  'tr',
                  {},
                  h('th', { scope: 'row' }, EVENT_LABELS[event]),
                  h('td', { class: sum.complete ? '' : 'missing' }, `${formatSum(sum)}${lost ? `（-${lost}）` : ''}`),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
    h(
      'section',
      {},
      h('h2', {}, '合計'),
      h(
        'div',
        { class: 'table-scroll', tabindex: 0, role: 'region', 'aria-label': '合計の表' },
        h(
          'table',
          {},
          h('caption', { class: 'sr' }, '開始日から今日までの合計'),
          h(
            'tbody',
            {},
            ...EVENTS.map((event) =>
              h(
                'tr',
                {},
                h('th', { scope: 'row' }, EVENT_LABELS[event]),
                h('td', { class: totals[event].complete ? '' : 'missing' }, formatSum(totals[event])),
              ),
            ),
          ),
        ),
      ),
    ),
    h(
      'section',
      {},
      h('h2', {}, '日別'),
      h('p', { class: 'scroll-hint' }, '横にスクロールできます。日付は日本時間です。'),
      h(
        'div',
        { class: 'table-scroll', tabindex: 0, role: 'region', 'aria-label': '日別の表' },
        h(
          'table',
          {},
          h('caption', { class: 'sr' }, '日別の回数'),
          h(
            'thead',
            {},
            h('tr', {}, h('th', { scope: 'col' }, '日付'), ...EVENTS.map((event) => h('th', { scope: 'col' }, EVENT_LABELS[event]))),
          ),
          h(
            'tbody',
            {},
            ...[...days]
              .reverse()
              .map((day) => h('tr', {}, h('th', { scope: 'row' }, formatDay(day)), ...EVENTS.map((event) => cell(event, day)))),
          ),
        ),
      ),
    ),
  );
}

async function load(): Promise<void> {
  status.textContent = '読み込み中…';
  const table = await readTable({
    days,
    today,
    cache,
    onProgress: (partial, done, total) => {
      store.set(CACHE_KEY, JSON.stringify(cache));
      status.textContent = `読み込み中… ${done} / ${total}（1回に読める数に限りがあるため、日数が多いと時間がかかります）`;
      draw(partial);
    },
  });
  draw(table);
  const time = new Date().toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' });
  const complete = EVENTS.every((event) => totalsOf(table, days)[event].complete);
  status.textContent = complete ? `${time} に読み込みました。` : `${time} に読み込みましたが、一部を取得できませんでした。`;
}

root.replaceChildren(h('h1', {}, '利用回数'), status, body);
if (days.length === 0) status.textContent = 'まだ集計の開始日になっていません。';
else void load();

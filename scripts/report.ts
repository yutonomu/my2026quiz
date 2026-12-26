/**
 * 利用回数をターミナルに出す。`npm run report`、`npm run report -- --json`
 * 終わった日の回数は .cache/ に覚え、次からは読み直さない。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ABACUS_NAMESPACE, DETAIL_SINCE, LAUNCH_DATE, PUBLISHED_AT, STARTED_AT } from '../src/config.ts';
import { readTable, type Cache } from '../src/counter.ts';
import { EVENT_LABELS, EVENTS } from '../src/events.ts';
import { dayRange, formatDay, jstDate } from '../src/jst.ts';
import { formatDayCell, formatSum, funnelsOf, judge, totalsOf, verdictLabel } from '../src/stats-core.ts';

/** 1分以内に終えるための期限。最後の読み取りが時間切れになるまでの分も含めて収まる。 */
const DEADLINE_MS = 45_000;
const cacheDir = new URL('../.cache/', import.meta.url);
const cacheFile = new URL(`${ABACUS_NAMESPACE}.json`, cacheDir);
const asJson = process.argv.includes('--json');

function loadCache(): Cache {
  try {
    return JSON.parse(readFileSync(cacheFile, 'utf8')) as Cache;
  } catch {
    return {};
  }
}

const now = Date.now();
const today = jstDate(now);
const days = dayRange(LAUNCH_DATE, today);
const cache = loadCache();
const table = await readTable({
  days,
  today,
  cache,
  deadlineMs: DEADLINE_MS,
  onProgress: (_, done, total) => {
    if (done < total) process.stderr.write(`読み込み中 ${done}/${total}\n`);
  },
});
mkdirSync(cacheDir, { recursive: true });
writeFileSync(cacheFile, JSON.stringify(cache));

const totals = totalsOf(table, days);
const complete = EVENTS.every((event) => totals[event].complete);
const funnels = funnelsOf(table, DETAIL_SINCE);
const judgements = judge({ table, today, launchDate: LAUNCH_DATE, startedAt: STARTED_AT, publishedAt: PUBLISHED_AT });

if (asJson) {
  const report = {
    generatedAt: new Date(now).toISOString(),
    namespace: ABACUS_NAMESPACE,
    launchDate: LAUNCH_DATE,
    today,
    complete,
    days: days.map((date) => ({ date, ...table[date] })),
    totals,
    detailSince: DETAIL_SINCE,
    funnels,
    judgements: judgements.map((judgement) => ({ ...judgement, verdictLabel: verdictLabel(judgement) })),
  };
  console.log(JSON.stringify(report, null, 2));
} else {
  // 全角は2桁分として幅をそろえる。
  const width = (text: string): number => [...text].reduce((sum, char) => sum + (char.charCodeAt(0) > 0xff ? 2 : 1), 0);
  const right = (text: string, size: number): string => ' '.repeat(Math.max(size - width(text), 0)) + text;
  const left = (text: string, size: number): string => text + ' '.repeat(Math.max(size - width(text), 0));

  console.log(`\n利用回数  ${formatDay(LAUNCH_DATE)}〜${formatDay(today)}（日本時間）\n`);
  console.log('■ 判定');
  for (const judgement of judgements) {
    console.log(`  ${left(judgement.title, 8)} ${left(verdictLabel(judgement), 24)} ${judgement.text}`);
    console.log(`  ${' '.repeat(8)} ${judgement.note}`);
  }
  console.log(`\n■ どこでやめたか（${formatDay(DETAIL_SINCE)}から）`);
  for (const { title, steps } of funnels) {
    console.log(`  ${title}`);
    for (const { event, sum, lost } of steps) {
      console.log(`    ${left(EVENT_LABELS[event], 20)} ${right(formatSum(sum), 6)}${lost ? `  （-${lost}）` : ''}`);
    }
  }
  console.log('\n■ 合計');
  for (const event of EVENTS) {
    console.log(`  ${left(EVENT_LABELS[event], 22)} ${left(event, 11)} ${right(formatSum(totals[event]), 8)}`);
  }
  console.log('\n■ 日別');
  const size = (event: (typeof EVENTS)[number]): number =>
    Math.max(event.length, ...days.map((day) => width(formatDayCell(table, event, day))));
  console.log(`  ${left('日付', 6)} ${EVENTS.map((event) => right(event, size(event))).join('  ')}`);
  for (const day of days) {
    console.log(`  ${left(formatDay(day), 6)} ${EVENTS.map((event) => right(formatDayCell(table, event, day), size(event))).join('  ')}`);
  }
  if (!complete) console.log('\n一部を取得できませんでした。もう一度実行すると、終わった日の分は続きから読みます。');
}

/** 集計と判定。stats.html と `npm run report` が同じ関数を使う。 */
import type { Cell, Table } from './counter.ts';
import { EVENTS, FUNNELS, isMeasured, type EventName } from './events.ts';
import { addDays, daysBetween } from './jst.ts';

export const REACH_DAYS = 7;
export const REACH_GOAL = 100;
export const IDEA_GOAL = 0.3;
/** 広告1,000表示あたりの収入（円）。実績ではなく仮の数字。 */
export const AD_YEN_PER_1000 = [100, 300] as const;
export const MONTHLY_COST_YEN = 0;

export interface Sum {
  value: number;
  /** false なら、取得できなかった分が抜けている */
  complete: boolean;
}

export type Totals = Record<EventName, Sum>;

export function sumCells(cells: Cell[]): Sum {
  return {
    value: cells.reduce<number>((total, cell) => total + (cell ?? 0), 0),
    complete: cells.every((cell) => cell !== null),
  };
}

export function totalsOf(table: Table, days = Object.keys(table)): Totals {
  return Object.fromEntries(
    EVENTS.map((event) => [event, sumCells(days.map((day) => table[day]?.[event] ?? null))]),
  ) as Totals;
}

export interface FunnelStep {
  event: EventName;
  sum: Sum;
  /** 前の段階からここまでに減った数。取得できなかった分があれば null */
  lost: number | null;
}

/** どこでやめたか。段階ごとに数え始めた日より前は、分母だけが増えてしまうので入れない。 */
export function funnelsOf(table: Table, since: string): { title: string; steps: FunnelStep[] }[] {
  const totals = totalsOf(table, Object.keys(table).filter((day) => day >= since));
  return FUNNELS.map(({ title, steps }) => ({
    title,
    steps: steps.map((event, i) => {
      const sum = totals[event];
      const before = i > 0 ? totals[steps[i - 1]!] : null;
      return { event, sum, lost: before?.complete && sum.complete ? Math.max(before.value - sum.value, 0) : null };
    }),
  }));
}

export type Verdict = 'pass' | 'fail' | 'pending' | 'unknown' | 'info';

export interface Judgement {
  id: 'reach' | 'idea' | 'spread' | 'revenue' | 'tech';
  title: string;
  verdict: Verdict;
  /** 数の少ないうちの値 */
  provisional: boolean;
  value: number | [number, number] | null;
  text: string;
  note: string;
}

export interface JudgeInput {
  table: Table;
  today: string;
  launchDate: string;
  startedAt: string;
  publishedAt: string | null;
}

export const VERDICT_LABELS: Record<Verdict, string> = {
  pass: '合格',
  fail: '未達',
  pending: 'まだ判定できない',
  unknown: '取得できず',
  info: '合格ラインなし',
};

const percent = (ratio: number): string => `${(ratio * 100).toFixed(1)}%`;
const number = (value: number): string => value.toLocaleString('ja-JP');
const MISSING = '取得できなかった回数があるため、計算していません。';

export function judge({ table, today, launchDate, startedAt, publishedAt }: JudgeInput): Judgement[] {
  const totals = totalsOf(table);
  const lastReachDay = addDays(launchDate, REACH_DAYS - 1);
  const reachDays = Object.keys(table).filter((day) => day >= launchDate && day <= lastReachDay);
  const reach = sumCells(reachDays.map((day) => table[day]!.visitor));
  const provisional = totals.visitor.value < REACH_GOAL;

  return [
    judgeReach(reach, today, lastReachDay),
    judgeRatio('idea', '案', [totals.made, totals.answered], [totals.make_start, totals.open], IDEA_GOAL, provisional),
    judgeRatio('spread', '広がり', [totals.loop], [totals.answered], null, provisional),
    judgeRevenue(totals.pv),
    judgeTech(startedAt, publishedAt),
  ];
}

function judgeReach(reach: Sum, today: string, lastDay: string): Judgement {
  const base = { id: 'reach', title: '届け方', provisional: false, value: reach.value } as const;
  const note = `公開から${REACH_DAYS}日間の「初めての訪問」の合計。合格は${REACH_GOAL}人。`;
  const text = `${number(reach.value)}人 / ${REACH_GOAL}人`;
  // 抜けがあっても、読めた分だけで届いていれば合格は確定する。
  if (reach.value >= REACH_GOAL) return { ...base, verdict: 'pass', text, note };
  if (!reach.complete) return { ...base, verdict: 'unknown', text: `${number(reach.value)}人以上`, note: note + MISSING };
  if (today > lastDay) return { ...base, verdict: 'fail', text, note };
  return { ...base, verdict: 'pending', text, note: `${note}今日を含めてあと${daysBetween(today, lastDay) + 1}日。` };
}

function judgeRatio(
  id: 'idea' | 'spread',
  title: string,
  top: Sum[],
  bottom: Sum[],
  goal: number | null,
  provisional: boolean,
): Judgement {
  const numerator = top.reduce((total, sum) => total + sum.value, 0);
  const denominator = bottom.reduce((total, sum) => total + sum.value, 0);
  const note =
    id === 'idea'
      ? '（リンクができた＋答え終えた）÷（始めるを押した＋クイズを開いた）。合格は30%。'
      : '作り返した ÷ 答え終えた。合格ラインは置いていない。';
  const base = { id, title, provisional } as const;
  if (![...top, ...bottom].every((sum) => sum.complete)) {
    return { ...base, verdict: 'unknown', value: null, text: '取得できず', note: note + MISSING };
  }
  if (denominator === 0) {
    return { ...base, verdict: 'pending', value: null, text: 'まだ判定できない', note: `${note}まだ分母が0。` };
  }
  const ratio = numerator / denominator;
  return {
    ...base,
    verdict: goal === null ? 'info' : ratio >= goal ? 'pass' : 'fail',
    value: ratio,
    text: `${percent(ratio)}（${number(numerator)} ÷ ${number(denominator)}）`,
    note,
  };
}

function judgeRevenue(pv: Sum): Judgement {
  const [low, high] = AD_YEN_PER_1000;
  const base = { id: 'revenue', title: '稼ぎ方', provisional: false } as const;
  const note = `広告を付けていた場合の推定。1,000表示あたり${low}〜${high}円は仮の数字で、実績ではない。実際の収入は0円。`;
  if (!pv.complete) return { ...base, verdict: 'unknown', value: null, text: '取得できず', note: note + MISSING };
  const range: [number, number] = [(pv.value / 1000) * low, (pv.value / 1000) * high];
  const yen = (value: number): string => value.toLocaleString('ja-JP', { maximumFractionDigits: 1 });
  return {
    ...base,
    verdict: 'info',
    value: range,
    text: `推定 ${yen(range[0])}〜${yen(range[1])}円（${number(pv.value)}表示）`,
    note,
  };
}

function judgeTech(startedAt: string, publishedAt: string | null): Judgement {
  const base = { id: 'tech', title: '技術', provisional: false } as const;
  const cost = `月額費用 ${MONTHLY_COST_YEN}円`;
  if (!publishedAt) {
    return { ...base, verdict: 'pending', value: null, text: cost, note: '公開の時刻が未設定。' };
  }
  const minutes = Math.round((Date.parse(publishedAt) - Date.parse(startedAt)) / 60_000);
  const hours = Math.floor(minutes / 60);
  const duration = hours > 0 ? `${hours}時間${minutes % 60}分` : `${minutes}分`;
  return { ...base, verdict: 'info', value: minutes, text: `公開まで ${duration}、${cost}`, note: '制作の開始から公開までの時間。' };
}

export function verdictLabel({ id, verdict, provisional }: Judgement): string {
  if (id === 'revenue' && verdict === 'info') return '推定';
  if (id === 'tech' && verdict === 'info') return '記録';
  return VERDICT_LABELS[verdict] + (provisional ? '（参考）' : '');
}

export function formatCell(cell: Cell): string {
  return cell === null ? '取得できず' : number(cell);
}

/** 日別の表の1マス。まだ数えていなかった日は、0 と区別して「−」にする。 */
export function formatDayCell(table: Table, event: EventName, day: string): string {
  return isMeasured(event, day) ? formatCell(table[day]![event]) : '−';
}

export function formatSum(sum: Sum): string {
  return sum.complete ? number(sum.value) : `${number(sum.value)}以上（一部取得できず）`;
}

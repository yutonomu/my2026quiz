/** 日付はすべて日本時間の YYYYMMDD で扱う。日本には夏時間がないので、+9時間で足りる。 */
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export function jstDate(ms: number): string {
  return new Date(ms + 9 * HOUR).toISOString().slice(0, 10).replace(/-/g, '');
}

function toUtc(day: string): number {
  return Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8));
}

export function addDays(day: string, n: number): string {
  return new Date(toUtc(day) + n * DAY).toISOString().slice(0, 10).replace(/-/g, '');
}

/** from から to まで（両端を含む）。from が後なら空。 */
export function dayRange(from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY);
}

export function formatDay(day: string): string {
  return `${+day.slice(4, 6)}/${+day.slice(6, 8)}`;
}

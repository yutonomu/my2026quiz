import { ABACUS_ORIGIN } from './config.ts';

/** 数える出来事。これ以外の文字は計測先に送られない。 */
export const EVENTS = [
  'pv',
  'visitor',
  'return',
  'make_start',
  'made',
  'share',
  'open',
  'answered',
  'loop',
  'src_x',
  'src_line',
  'src_quiz',
  'src_other',
] as const;

export type EventName = (typeof EVENTS)[number];

export const EVENT_LABELS: Record<EventName, string> = {
  pv: '画面の表示',
  visitor: '初めての訪問',
  return: '別の日の再訪',
  make_start: '始めるを押した',
  made: 'リンクができた',
  share: '送るボタン',
  open: 'クイズを開いた',
  answered: '答え終えた',
  loop: '作り返した',
  src_x: '入口：X',
  src_line: '入口：LINE',
  src_quiz: '入口：クイズ',
  src_other: '入口：その他',
};

export function counterUrl(action: 'hit' | 'get', namespace: string, event: EventName, day: string): string {
  return `${ABACUS_ORIGIN}/${action}/${namespace}/${event}_${day}`;
}

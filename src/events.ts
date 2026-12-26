import { ABACUS_ORIGIN, DETAIL_SINCE } from './config.ts';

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
  'src_x2',
  'src_x3',
  'ref_x',
  'make_1',
  'make_2',
  'make_3',
  'make_4',
  'make_5',
  'play_1',
  'play_2',
  'play_3',
  'play_4',
] as const;

export type EventName = (typeof EVENTS)[number];

/** DETAIL_SINCE から数え始めた出来事。 */
const DETAIL_EVENTS: readonly EventName[] = EVENTS.slice(EVENTS.indexOf('src_x2'));

/** その日に数えていたか。数えていなかった日の値は、読みに行かない。 */
export const isMeasured = (event: EventName, day: string): boolean => day >= DETAIL_SINCE || !DETAIL_EVENTS.includes(event);

/** 作る・答えるの各段階を、進む順に並べたもの。前の段階との差が、そこでやめた数になる。 */
export const FUNNELS: { title: string; steps: EventName[] }[] = [
  { title: '答える', steps: ['open', 'play_1', 'play_2', 'play_3', 'play_4', 'answered'] },
  { title: '作る', steps: ['make_start', 'make_1', 'make_2', 'make_3', 'make_4', 'make_5', 'made'] },
];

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
  src_x: '入口：X（自分の投稿）',
  src_line: '入口：LINE',
  src_quiz: '入口：クイズ',
  src_other: '入口：その他',
  src_x2: '入口：X（投稿2）',
  src_x3: '入口：X（投稿3）',
  ref_x: 'Xのリンクから来た',
  make_1: '作る：1問目まで',
  make_2: '作る：2問目まで',
  make_3: '作る：3問目まで',
  make_4: '作る：4問目まで',
  make_5: '作る：5問目まで',
  play_1: '答える：1問目まで',
  play_2: '答える：2問目まで',
  play_3: '答える：3問目まで',
  play_4: '答える：4問目まで',
};

export function counterUrl(action: 'hit' | 'get', namespace: string, event: EventName, day: string): string {
  return `${ABACUS_ORIGIN}/${action}/${namespace}/${event}_${day}`;
}

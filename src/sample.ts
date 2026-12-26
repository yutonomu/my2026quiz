import type { Lang } from './lang.ts';
import type { Quiz } from './quiz.ts';
import { translateQuiz } from './translate.ts';

/** 見本のクイズ。架空の人物。答えは、どの言語でも出せるよう用意した候補から選ぶ。 */
export const SAMPLE_QUIZ: Quiz = {
  lang: 'ja',
  name: 'みなみ',
  questions: [
    { q: '今年いちばん高かった買い物は？', a: 'パソコン', w: ['旅行', '服'] },
    { q: '今年ハマった食べ物は？', a: '麻辣湯', w: ['ドバイチョコ', 'ラーメン'] },
    { q: '休みの日、何してる？', a: '寝てる', w: ['ゲーム', 'カフェ'] },
    { q: '口ぐせは？', a: 'それな', w: ['やばい', '眠い'] },
    { q: '来年やりたいことは？', a: '貯金', w: ['旅行', '筋トレ'] },
  ],
};

export function sampleQuiz(lang: Lang): Quiz {
  return { ...translateQuiz(SAMPLE_QUIZ, lang), name: lang === 'ja' ? SAMPLE_QUIZ.name : 'Minami' };
}

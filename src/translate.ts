import type { Lang } from './lang.ts';
import { hasDuplicate, type Question, type Quiz } from './quiz.ts';
import { templateById, templateIdByText } from './templates.ts';

/**
 * 用意した質問と候補を、別の言語の同じものに置き換える。自分で書いた文字はそのまま残す。
 * 訳した答えが自由に書いた答えと重なるとき（「スマホ」と Phone など）は、答えを訳さない。
 */
export function translateQuestion<T extends Question>(question: T, from: Lang, to: Lang): T {
  const template = templateById(templateIdByText(question.q, from) ?? null);
  if (from === to || !template) return question;
  const translate = (text: string): string => template.choices[to][template.choices[from].indexOf(text)] ?? text;
  const a = translate(question.a);
  const w: [string, string] = [translate(question.w[0]), translate(question.w[1])];
  const q = template.text[to];
  return hasDuplicate([a, ...w].filter(Boolean)) ? { ...question, q } : { ...question, q, a, w };
}

export function translateQuiz(quiz: Quiz, to: Lang): Quiz {
  return { ...quiz, lang: to, questions: quiz.questions.map((question) => translateQuestion(question, quiz.lang, to)) };
}

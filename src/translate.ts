import { lookUp } from './dictionary.ts';
import type { Lang } from './lang.ts';
import { hasDuplicate, type Question, type Quiz } from './quiz.ts';
import { templateById, templateIdByText } from './templates.ts';

type Translate = (text: string, from: Lang, to: Lang) => string | undefined;

/**
 * 用意した質問と候補を、別の言語の同じものに置き換える。自分で入力した答えは other で訳し、訳せなければそのまま残す。
 * 訳した答えどうしが重なるときは、入力した答え、候補の順に、訳すのをやめる。
 * 自分で書いた質問は訳せないので、答えもそのままにする（ペットの名前の「もち」を食べ物として訳さないため）。
 */
export function translateQuestion<T extends Question>(question: T, from: Lang, to: Lang, other: Translate = () => undefined): T {
  const template = templateById(templateIdByText(question.q, from) ?? null);
  if (from === to || !template) return question;
  const candidate = (text: string): string | undefined => template.choices[to][template.choices[from].indexOf(text)];
  const attempts = [(text: string) => candidate(text) ?? other(text, from, to) ?? text, (text: string) => candidate(text) ?? text];
  for (const translate of attempts) {
    const [a, w1, w2] = [question.a, ...question.w].map(translate) as [string, string, string];
    if (!hasDuplicate([a, w1, w2].filter(Boolean))) return { ...question, q: template.text[to], a, w: [w1, w2] };
  }
  return { ...question, q: template.text[to] };
}

/** 答える人に見せるクイズを、その人の言語にする。作る人の下書きには、入力した言葉が変わらないよう使わない。 */
export function translateQuiz(quiz: Quiz, to: Lang): Quiz {
  return { ...quiz, lang: to, questions: quiz.questions.map((question) => translateQuestion(question, quiz.lang, to, lookUp)) };
}

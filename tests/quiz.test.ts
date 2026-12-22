import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITS } from '../src/config.ts';
import { checkItem, draftToQuiz, loadDraft, newDraft, saveDraft, type Draft } from '../src/draft.ts';
import { callName, choicesOf, cleanText, scoreComment, scoreQuiz, shuffle, validateQuiz } from '../src/quiz.ts';
import { SAMPLE_QUIZ } from '../src/sample.ts';
import { inviteText, lineShareUrl, resultText, xShareUrl } from '../src/share.ts';
import { createStore } from '../src/storage.ts';
import { DEFAULT_TEMPLATE_IDS, TEMPLATES } from '../src/templates.ts';
import { memoryStorage } from './helpers.ts';

test('採点：正解の数を数える', () => {
  const answers = SAMPLE_QUIZ.questions.map((question) => question.a);
  assert.equal(scoreQuiz(SAMPLE_QUIZ, answers), 5);
  assert.equal(scoreQuiz(SAMPLE_QUIZ, SAMPLE_QUIZ.questions.map((question) => question.w[0])), 0);
  assert.equal(scoreQuiz(SAMPLE_QUIZ, [answers[0]!, 'x', answers[2]!]), 2);
  assert.equal(scoreQuiz(SAMPLE_QUIZ, []), 0);
});

test('選択肢：3つがそろい、正解の位置が偏らない', () => {
  const question = SAMPLE_QUIZ.questions[0]!;
  const positions = [0, 0, 0];
  for (let i = 0; i < 3000; i++) {
    const choices = choicesOf(question);
    assert.deepEqual([...choices].sort(), [question.a, ...question.w].sort());
    positions[choices.indexOf(question.a)]!++;
  }
  for (const count of positions) assert.ok(count > 800 && count < 1200, String(positions));
  const source = [1, 2, 3];
  shuffle(source);
  assert.deepEqual(source, [1, 2, 3], '元の配列は変えない');
});

test('点数ごとに別の一言がある', () => {
  const comments = [0, 1, 2, 3, 4, 5].map((score) => scoreComment(score, 'たろう'));
  assert.equal(new Set(comments).size, 6);
  assert.ok(comments.every((comment) => comment.length > 0));
});

test('敬称を重ねない', () => {
  assert.equal(callName('たろう'), 'たろうさん');
  assert.equal(callName('たろうくん'), 'たろうくん');
  assert.equal(callName('山田先生'), '山田先生');
});

test('質問のひな形：20問以上、番号と文が重ならず、上限に収まり、おまかせの候補が足りる', () => {
  assert.ok(TEMPLATES.length >= 20);
  assert.equal(new Set(TEMPLATES.map(({ id }) => id)).size, TEMPLATES.length);
  assert.equal(new Set(TEMPLATES.map(({ text }) => text)).size, TEMPLATES.length);
  assert.equal(DEFAULT_TEMPLATE_IDS.length, LIMITS.questions);
  for (const { text, wrongs, example } of TEMPLATES) {
    assert.equal(cleanText(text), text);
    assert.ok(text.length <= LIMITS.question, text);
    assert.ok(new Set([example, ...wrongs]).size >= 5, text);
    for (const wrong of wrongs) assert.ok(wrong.length > 0 && wrong.length <= LIMITS.choice, wrong);
  }
});

test('見本のクイズは、受け取れる形になっている', () => {
  const rows = SAMPLE_QUIZ.questions.map(({ q, a, w }) => [q, a, ...w]);
  assert.deepEqual(validateQuiz(SAMPLE_QUIZ.name, rows), SAMPLE_QUIZ);
});

test('入力もれと、同じ選択肢を見つける', () => {
  const item = { t: 1, q: '質問', a: '', w1: '', w2: '' };
  assert.equal(checkItem(item)?.field, 'a');
  assert.equal(checkItem({ ...item, a: '　' })?.field, 'a');
  assert.equal(checkItem({ ...item, a: 'あ' })?.field, 'w1');
  assert.equal(checkItem({ ...item, a: 'あ', w1: 'い' })?.field, 'w2');
  assert.equal(checkItem({ ...item, a: 'ABC', w1: 'ａｂｃ', w2: 'い' })?.field, 'w1');
  assert.equal(checkItem({ ...item, a: 'あ', w1: 'い', w2: ' い ' })?.field, 'w2');
  assert.equal(checkItem({ ...item, a: 'あ', w1: 'い', w2: 'う' }), null);
});

test('作りかけは保存され、壊れた保存内容は無視する', () => {
  const storage = memoryStorage();
  const draft: Draft = { ...newDraft('たろう'), picked: true, step: 2 };
  draft.items[0]!.a = '旅行';
  saveDraft(createStore(() => storage), draft);
  assert.deepEqual(loadDraft(createStore(() => storage)), draft);
  for (const broken of ['', '{', 'null', '[]', '{"name":1}', '{"name":"a","items":[]}', '{"name":"a","items":[1,2,3,4,5]}']) {
    storage.setItem('my2026quiz:draft', broken);
    assert.equal(loadDraft(createStore(() => storage)), null, broken);
  }
});

test('共有文に、質問も正解もはずれも入らない', () => {
  const draft = newDraft('たろう');
  draft.items.forEach((item, i) => Object.assign(item, { a: `ひみつ${i}`, w1: `うそ${i}`, w2: `だまし${i}` }));
  const quiz = draftToQuiz(draft);
  for (const text of [inviteText(quiz.name), resultText(quiz.name, 3)]) {
    for (const { q, a, w } of quiz.questions) {
      for (const secret of [q, a, ...w]) assert.ok(!text.includes(secret));
    }
  }
});

test('LINE と X に渡す URL は、# を含めて正しく符号化される', () => {
  const url = 'https://yutonomu.github.io/my2026quiz/?s=quiz#1dabc-_0';
  const line = new URL(lineShareUrl('文&#', url));
  assert.equal(line.origin + line.pathname, 'https://line.me/R/share');
  assert.equal(line.searchParams.get('text'), `文&#\n${url}`);
  assert.equal(line.hash, '');
  const x = new URL(xShareUrl('文&#', url));
  assert.equal(x.searchParams.get('text'), '文&#');
  assert.equal(x.searchParams.get('url'), url);
  assert.equal(x.hash, '');
});

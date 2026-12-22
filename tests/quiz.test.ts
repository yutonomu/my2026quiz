import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  answerItem,
  candidatesOf,
  checkAnswers,
  draftToQuiz,
  itemFromTemplate,
  loadDraft,
  newDraft,
  nextStep,
  saveDraft,
  type Draft,
} from '../src/draft.ts';
import { newPlay, savePlay } from '../src/play-state.ts';
import { callName, choicesOf, cleanText, initialOf, pickWrongs, scoreComment, scoreQuiz, shuffle, validateQuiz } from '../src/quiz.ts';
import { SAMPLE_QUIZ } from '../src/sample.ts';
import { inviteText, lineShareUrl, resultText, xShareUrl } from '../src/share.ts';
import { createStore } from '../src/storage.ts';
import { DEFAULT_TEMPLATE_IDS, questionTextById, TEMPLATES } from '../src/templates.ts';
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

test('点数の一言は3段階', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(scoreComment), ['イマイチ', 'イマイチ', 'イイネ!', 'イイネ!', '最高!', '最高!']);
});

test('はずれは、候補の残りから正解と違うものを2つ選ぶ', () => {
  const candidates = ['スマホ', '洗濯機', '自転車', 'コート', 'ソファ', 'ゲーム機'];
  const seen = new Set<string>();
  for (let i = 0; i < 300; i++) {
    const [first, second] = pickWrongs(candidates, 'スマホ');
    assert.ok(first !== second && first !== 'スマホ' && second !== 'スマホ');
    assert.ok(candidates.includes(first) && candidates.includes(second));
    seen.add(first).add(second);
  }
  assert.equal(seen.size, 5, '残りのどれも選ばれる');
  assert.ok(!pickWrongs(['ＡＢＣ', 'い', 'う'], 'abc').includes('ＡＢＣ'), '全角と半角の違いだけの答えは選ばない');
});

test('丸いアイコンの1文字は、絵文字も途中で切れない', () => {
  assert.equal(initialOf('たろう'), 'た');
  assert.equal(initialOf('👨‍👩‍👧家'), '👨‍👩‍👧');
});

test('敬称を重ねない', () => {
  assert.equal(callName('たろう'), 'たろうさん');
  assert.equal(callName('たろうくん'), 'たろうくん');
  assert.equal(callName('山田先生'), '山田先生');
});

test('質問：20問以上、番号と文が重ならず、候補は6つで上限に収まる', () => {
  assert.ok(TEMPLATES.length >= 20);
  assert.equal(new Set(TEMPLATES.map(({ id }) => id)).size, TEMPLATES.length);
  assert.equal(new Set(TEMPLATES.map(({ text }) => text)).size, TEMPLATES.length);
  for (const { text, phrases, choices } of TEMPLATES) {
    assert.equal(phrases.join(''), text);
    assert.ok(phrases.every((phrase) => phrase.length <= 9), text);
    assert.equal(cleanText(text), text);
    assert.ok(text.length <= 18, text);
    assert.equal(choices.length, 6, text);
    assert.equal(checkAnswers(choices), null, text);
    for (const choice of choices) assert.ok(cleanText(choice) === choice && choice.length <= 12, choice);
  }
  assert.ok(TEMPLATES.filter(({ text }) => text.includes('今年いちばん')).length <= 1, '同じ言い回しを続けない');
});

test('最初の5問', () => {
  assert.deepEqual(DEFAULT_TEMPLATE_IDS.map((id) => questionTextById(id)), [
    '今年いちばん高かった買い物は？',
    '今年ハマった食べ物は？',
    '休みの日、何してる？',
    '口ぐせは？',
    '来年やりたいことは？',
  ]);
});

test('最初の版の番号（1〜24）は使い回さず、質問の文も残っている', () => {
  assert.ok(TEMPLATES.every(({ id }) => id > 24));
  for (let id = 1; id <= 24; id++) assert.ok(questionTextById(id), String(id));
  assert.equal(questionTextById(1), '今年いちばんお金を使ったものは？');
  assert.equal(questionTextById(24), '来年いちばんやりたいことは？');
});

test('見本のクイズは、受け取れる形になっている', () => {
  const rows = SAMPLE_QUIZ.questions.map(({ q, a, w }) => [q, a, ...w]);
  assert.deepEqual(validateQuiz(SAMPLE_QUIZ.name, rows), SAMPLE_QUIZ);
});

test('答えを1つ選ぶだけで、はずれまで決まる', () => {
  const item = answerItem(itemFromTemplate(25), 'スマホ');
  assert.equal(item.a, 'スマホ');
  assert.equal(checkAnswers([item.a, ...item.w]), null);
  assert.equal(answerItem(item, 'スマホ'), item, '同じ答えを選び直しても、はずれは変わらない');
  const typed = answerItem(itemFromTemplate(25), ' カメラ ');
  assert.equal(typed.a, 'カメラ');
  assert.ok(typed.w.every((text) => candidatesOf(typed).includes(text)));
});

test('自分で書いた質問は、3つの中から正解を選び直せる', () => {
  const own = { t: null, q: '質問', a: 'あ', w: ['い', 'う'] as [string, string] };
  assert.deepEqual(candidatesOf(own), ['あ', 'い', 'う']);
  const changed = answerItem(own, 'う');
  assert.equal(changed.a, 'う');
  assert.deepEqual([...changed.w].sort(), ['あ', 'い']);
});

test('入力もれと、同じ答えを見つける', () => {
  assert.equal(checkAnswers(['', '', ''])?.index, 0);
  assert.equal(checkAnswers(['あ', '　', 'う'])?.index, 1);
  assert.equal(checkAnswers(['ABC', 'い', 'ａｂｃ'])?.index, 2);
  assert.equal(checkAnswers(['あ', 'い', 'う']), null);
});

test('作りかけは保存され、続きの場所が分かる。壊れた保存内容は無視する', () => {
  const storage = memoryStorage();
  const draft: Draft = newDraft();
  assert.equal(nextStep(draft), 0);
  draft.items[0] = answerItem(draft.items[0]!, 'スマホ');
  draft.items[1] = answerItem(draft.items[1]!, 'カレーうどん');
  saveDraft(createStore(() => storage), draft);
  const loaded = loadDraft(createStore(() => storage))!;
  assert.deepEqual(loaded, draft);
  assert.equal(nextStep(loaded), 2);
  draft.items = draft.items.map((item) => answerItem(item, 'なにか'));
  assert.equal(nextStep(draft), 5);
  for (const broken of ['', '{', 'null', '[]', '{"name":1}', '{"items":[]}', '{"items":[1,2,3,4,5]}', '{"items":[null,null,null,null,null]}']) {
    storage.setItem('my2026quiz:draft2', broken);
    assert.equal(loadDraft(createStore(() => storage)), null, broken);
  }
});

test('答えている途中で読み込み直しても、続きから答えられる', () => {
  const store = createStore(memoryStorage);
  const play = newPlay(store, 'abc', 'received', SAMPLE_QUIZ);
  play.picks.push(play.choices[0]![1]!, play.choices[1]![0]!);
  savePlay(store, play);
  assert.deepEqual(newPlay(store, 'abc', 'received', SAMPLE_QUIZ).picks, play.picks);
  assert.deepEqual(newPlay(store, 'other', 'received', SAMPLE_QUIZ).picks, [], '別のクイズには持ち込まない');
  for (const broken of ['{', '{"hash":"abc","picks":["ない答え"]}', '{"hash":"abc","picks":[1]}', '{"hash":"abc","picks":5}']) {
    store.set('play', broken);
    assert.deepEqual(newPlay(store, 'abc', 'received', SAMPLE_QUIZ).picks, []);
  }
});

test('共有文に、質問も正解もはずれも入らない', () => {
  const draft = { ...newDraft(), name: 'たろう' };
  draft.items.forEach((item, i) => Object.assign(item, { a: `ひみつ${i}`, w: [`うそ${i}`, `だまし${i}`] }));
  const quiz = draftToQuiz(draft);
  assert.equal(inviteText(quiz.name), 'たろうの2026年クイズ、何問わかる？');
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

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  translateDraft,
  type Draft,
} from '../src/draft.ts';
import { newPlay, savePlay } from '../src/play-state.ts';
import { LATIN_LIMITS, SITE } from '../src/config.ts';
import { LANGS, pickLang } from '../src/lang.ts';
import { callName, MESSAGES } from '../src/messages.ts';
import { answerText, choiceOrder, cleanText, initialOf, pickWrongs, scoreOf, shuffle, validateQuiz, type Pick } from '../src/quiz.ts';
import { SAMPLE_QUIZ, sampleQuiz } from '../src/sample.ts';
import { lineShareUrl, whatsappShareUrl, xShareUrl } from '../src/share.ts';
import { dictionaryLines, lookUp } from '../src/dictionary.ts';
import { createStore } from '../src/storage.ts';
import { DEFAULT_TEMPLATE_IDS, questionTextById, TEMPLATES } from '../src/templates.ts';
import { translateQuestion, translateQuiz } from '../src/translate.ts';
import { memoryStorage } from './helpers.ts';

test('採点：正解の数を数える', () => {
  assert.equal(scoreOf([0, 0, 0, 0, 0]), 5);
  assert.equal(scoreOf([1, 2, 1, 2, 1]), 0);
  assert.equal(scoreOf([0, 1, 0]), 2);
  assert.equal(scoreOf([]), 0);
});

test('選択肢：3つがそろい、正解の位置が偏らない', () => {
  const question = SAMPLE_QUIZ.questions[0]!;
  assert.deepEqual(([0, 1, 2] as Pick[]).map((pick) => answerText(question, pick)), [question.a, ...question.w]);
  const positions = [0, 0, 0];
  for (let i = 0; i < 3000; i++) {
    const order = choiceOrder();
    assert.deepEqual([...order].sort(), [0, 1, 2]);
    positions[order.indexOf(0)]!++;
  }
  for (const count of positions) assert.ok(count > 800 && count < 1200, String(positions));
  const source = [1, 2, 3];
  shuffle(source);
  assert.deepEqual(source, [1, 2, 3], '元の配列は変えない');
});

test('点数の一言は3段階', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(MESSAGES.ja.comment), ['イマイチ', 'イマイチ', 'イイネ!', 'イイネ!', '最高!', '最高!']);
});

test('はずれは、候補の残りから正解と違うものを2つ選ぶ', () => {
  const candidates = ['スマホ', 'パソコン', 'ゲーム機', '服', 'バッグ', '旅行'];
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
  for (const { text, phrases } of TEMPLATES) {
    assert.equal(phrases.join(''), text.ja);
    assert.ok(phrases.every((phrase) => phrase.length <= 9), text.ja);
  }
  for (const lang of LANGS) {
    const max = lang === 'ja' ? { text: 18, choice: 12 } : { text: 40, choice: 21 };
    assert.equal(new Set(TEMPLATES.map(({ text }) => text[lang])).size, TEMPLATES.length);
    for (const { text, choices } of TEMPLATES) {
      assert.equal(cleanText(text[lang]), text[lang]);
      assert.ok(text[lang].length <= max.text, text[lang]);
      assert.equal(choices[lang].length, 6, text[lang]);
      assert.equal(checkAnswers(choices[lang]), null, text[lang]);
      for (const choice of choices[lang]) {
        assert.ok(cleanText(choice) === choice && choice.length <= max.choice, choice);
        if (lang !== 'ja') assert.ok(choice.split(' ').every((word) => word.length <= 12), `${choice}: 幅320で語の途中で折れる`);
      }
    }
  }
  assert.ok(TEMPLATES.filter(({ text }) => text.ja.includes('今年いちばん')).length <= 1, '同じ言い回しを続けない');
});

test('公開した番号と候補の並びは変わっていない', () => {
  // 失敗したら、送信ずみのリンクの答えが変わってしまう。候補を直したいときは、新しい番号で足す。
  const published = TEMPLATES.filter(({ id }) => id <= 50).map(({ id, text, choices }) => [id, text.ja, choices.ja]);
  assert.equal(createHash('sha256').update(JSON.stringify(published)).digest('hex').slice(0, 16), 'b0e893ec422806a1');
});

test('最初の5問', () => {
  assert.deepEqual(DEFAULT_TEMPLATE_IDS.map((id) => questionTextById(id, 'ja')), [
    '今年いちばん高かった買い物は？',
    '今年ハマった食べ物は？',
    '休みの日、何してる？',
    '口ぐせは？',
    '来年やりたいことは？',
  ]);
});

test('最初の版の番号（1〜24）は使い回さず、質問の文も残っている', () => {
  assert.ok(TEMPLATES.every(({ id }) => id > 24));
  for (let id = 1; id <= 24; id++) assert.ok(questionTextById(id, 'ja'), String(id));
  assert.equal(questionTextById(1, 'ja'), '今年いちばんお金を使ったものは？');
  assert.equal(questionTextById(24, 'ja'), '来年いちばんやりたいことは？');
});

test('見本のクイズは、受け取れる形になっている', () => {
  const rows = SAMPLE_QUIZ.questions.map(({ q, a, w }) => [q, a, ...w]);
  assert.deepEqual(validateQuiz('ja', SAMPLE_QUIZ.name, rows, LATIN_LIMITS), SAMPLE_QUIZ);
});

test('答えを1つ選ぶだけで、はずれまで決まる', () => {
  const item = answerItem(itemFromTemplate(25, 'ja'), 'スマホ', 'ja');
  assert.equal(item.a, 'スマホ');
  assert.equal(checkAnswers([item.a, ...item.w]), null);
  assert.equal(answerItem(item, 'スマホ', 'ja'), item, '同じ答えを選び直しても、はずれは変わらない');
  const typed = answerItem(itemFromTemplate(25, 'ja'), ' カメラ ', 'ja');
  assert.equal(typed.a, 'カメラ');
  assert.ok(typed.w.every((text) => candidatesOf(typed, 'ja').includes(text)));
});

test('自分で書いた質問は、3つの中から正解を選び直せる', () => {
  const own = { t: null, q: '質問', a: 'あ', w: ['い', 'う'] as [string, string] };
  assert.deepEqual(candidatesOf(own, 'ja'), ['あ', 'い', 'う']);
  const changed = answerItem(own, 'う', 'ja');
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
  const draft: Draft = newDraft('ja');
  assert.equal(nextStep(draft), 0);
  draft.items[0] = answerItem(draft.items[0]!, 'スマホ', 'ja');
  draft.items[1] = answerItem(draft.items[1]!, 'カレーうどん', 'ja');
  saveDraft(createStore(() => storage), draft);
  const loaded = loadDraft(createStore(() => storage))!;
  assert.deepEqual(loaded, draft);
  assert.equal(nextStep(loaded), 2);
  draft.items = draft.items.map((item) => answerItem(item, 'なにか', 'ja'));
  assert.equal(nextStep(draft), 5);
  for (const broken of ['', '{', 'null', '[]', '{"name":1}', '{"items":[]}', '{"items":[1,2,3,4,5]}', '{"items":[null,null,null,null,null]}']) {
    storage.setItem('my2026quiz:draft2', broken);
    assert.equal(loadDraft(createStore(() => storage)), null, broken);
  }
});

test('答えている途中で読み込み直しても、続きから答えられる', () => {
  const store = createStore(memoryStorage);
  const play = newPlay(store, 'abc', 'received', SAMPLE_QUIZ);
  play.picks.push(play.orders[0]![1]!, play.orders[1]![0]!);
  savePlay(store, play);
  assert.deepEqual(newPlay(store, 'abc', 'received', SAMPLE_QUIZ).picks, play.picks);
  assert.deepEqual(newPlay(store, 'other', 'received', SAMPLE_QUIZ).picks, [], '別のクイズには持ち込まない');
  for (const broken of ['{', '{"hash":"abc","picks":["ない答え"]}', '{"hash":"abc","picks":[3]}', '{"hash":"abc","picks":[0,0,0,0,0,0]}', '{"hash":"abc","picks":5}']) {
    store.set('play', broken);
    assert.deepEqual(newPlay(store, 'abc', 'received', SAMPLE_QUIZ).picks, []);
  }
});

test('共有文に、質問も正解もはずれも入らない', () => {
  const draft = { ...newDraft('ja'), name: 'たろう' };
  draft.items.forEach((item, i) => Object.assign(item, { a: `ひみつ${i}`, w: [`うそ${i}`, `だまし${i}`] }));
  const quiz = draftToQuiz(draft);
  assert.equal(MESSAGES.ja.invite(quiz.name), 'たろうの2026年クイズ、何問わかる？');
  for (const text of LANGS.flatMap((lang) => [MESSAGES[lang].invite(quiz.name), MESSAGES[lang].resultShare(quiz.name, 3)])) {
    for (const { q, a, w } of quiz.questions) {
      for (const secret of [q, a, ...w]) assert.ok(!text.includes(secret));
    }
  }
});

test('LINE と WhatsApp と X に渡す URL は、# を含めて正しく符号化される', () => {
  const url = 'https://yutonomu.github.io/my2026quiz/id/#2abc0';
  const line = new URL(lineShareUrl('文&#', url));
  assert.equal(line.origin + line.pathname, 'https://line.me/R/share');
  assert.equal(line.searchParams.get('text'), `文&#\n${url}`);
  assert.equal(line.hash, '');
  const whatsapp = new URL(whatsappShareUrl('文&#', url));
  assert.equal(whatsapp.origin + whatsapp.pathname, 'https://wa.me/');
  assert.equal(whatsapp.searchParams.get('text'), `文&#\n${url}`);
  const x = new URL(xShareUrl('文&#', url));
  assert.equal(x.searchParams.get('text'), '文&#');
  assert.equal(x.searchParams.get('url'), url);
  assert.equal(x.hash, '');
});

test('端末の言語の優先順で選ぶ。対応していない言語だけなら英語', () => {
  assert.equal(pickLang(['ja-JP', 'en-US']), 'ja');
  assert.equal(pickLang(['id-ID', 'en-US']), 'id');
  assert.equal(pickLang(['in']), 'id', '古い Android のインドネシア語');
  assert.equal(pickLang(['ko-KR', 'ja']), 'ja');
  assert.equal(pickLang(['fr-FR']), 'en');
  assert.equal(pickLang([]), 'en');
});

test('訳：用意した質問と答えだけが替わり、行って戻ると元どおり', () => {
  const quiz = { ...SAMPLE_QUIZ, questions: SAMPLE_QUIZ.questions.map((question, i) => (i ? question : { ...question, a: '謎の壺' })) };
  const translated = translateQuiz(quiz, 'id');
  assert.equal(translated.lang, 'id');
  assert.deepEqual(translated.questions[0], { q: 'Belanja termahalku tahun ini?', a: '謎の壺', w: ['Liburan', 'Baju'] });
  assert.deepEqual(translateQuiz(translated, 'ja'), quiz);
  const own = { q: '飼ってる犬の名前は？', a: 'スマホ', w: ['もち', '服'] as [string, string] };
  assert.equal(translateQuestion(own, 'ja', 'en'), own, '自分で書いた質問は、答えも訳さない');
});

test('訳すと答えが重なるときは、答えを訳さない', () => {
  const question = { q: '今年いちばん高かった買い物は？', a: 'スマホ', w: ['phone', '服'] as [string, string] };
  assert.deepEqual(translateQuestion(question, 'ja', 'en'), { ...question, q: 'My priciest buy this year?' });
});

test('作りかけを別の言語で開いても、選んだ答えが残る', () => {
  const draft = newDraft('ja');
  draft.items[0] = { ...draft.items[0]!, a: 'スマホ', w: ['服', '旅行'] };
  const { lang, items } = translateDraft(draft, 'en');
  assert.equal(lang, 'en');
  assert.deepEqual(items[0], { t: 25, q: 'My priciest buy this year?', a: 'Phone', w: ['Clothes', 'A trip'] });
  assert.deepEqual(items[1], itemFromTemplate(26, 'en'), 'まだ答えていない質問も訳される');
  assert.deepEqual(translateDraft({ ...draft, lang, items }, 'ja').items, draft.items);
});

test('言語の項目がない、前の版の作りかけは日本語として読む', () => {
  const store = createStore(memoryStorage);
  const { lang: _, ...old } = newDraft('ja');
  store.set('draft2', JSON.stringify(old));
  assert.deepEqual(loadDraft(store), newDraft('ja'));
});

test('どの言語にも、同じ数の文と、別の言語が混ざらない文がある', () => {
  for (const lang of LANGS) {
    const quiz = sampleQuiz(lang);
    const texts = [...Object.values(SITE[lang]), ...Object.values(MESSAGES[lang]).flat().filter((value) => typeof value === 'string')];
    assert.equal(MESSAGES[lang].privacyNotes.length, MESSAGES.ja.privacyNotes.length);
    texts.push(...quiz.questions.flatMap(({ q, a, w }) => [q, a, ...w]), quiz.name);
    for (const text of texts) {
      assert.ok(text, lang);
      if (lang !== 'ja') assert.doesNotMatch(text, /[\u3040-\u30ff\u4e00-\u9fff]/, text);
    }
  }
});

test('自分で入力した答えも、辞書にあれば開いた人の言語で出る', () => {
  const quiz = {
    ...SAMPLE_QUIZ,
    questions: SAMPLE_QUIZ.questions.map((question, i) => (i ? question : { ...question, a: '洗濯機', w: ['チャリ', 'スマホ'] as [string, string] })),
  };
  assert.deepEqual(translateQuiz(quiz, 'id').questions[0], { q: 'Belanja termahalku tahun ini?', a: 'Mesin cuci', w: ['Sepeda', 'HP'] });
  assert.equal(lookUp('まあいっか！', 'ja', 'en'), 'Oh well');
  assert.equal(lookUp('mesin cuci', 'id', 'ja'), '洗濯機');
  assert.equal(lookUp('fridge', 'en', 'id'), 'Kulkas');
  assert.equal(lookUp('謎の壺', 'ja', 'id'), undefined);
  assert.equal(lookUp('？', 'ja', 'id'), undefined);
  // 下書きは、自分で入力した言葉を変えない。
  const draft = newDraft('ja');
  draft.items[0] = { ...draft.items[0]!, a: 'チャリ', w: ['服', '旅行'] };
  assert.equal(translateDraft(draft, 'id').items[0]!.a, 'チャリ');
});

test('辞書で訳すと答えが重なるときは、入力した答えだけ訳さない', () => {
  const quiz = { ...SAMPLE_QUIZ, questions: SAMPLE_QUIZ.questions.map((question, i) => (i === 3 ? { ...question, a: 'ヤバい', w: ['やばい', '眠い'] as [string, string] } : question)) };
  assert.deepEqual(translateQuiz(quiz, 'en').questions[3], { q: 'What do I always say?', a: 'ヤバい', w: ['OMG', "I'm sleepy"] });
});

test('辞書：3つの言語がそろい、同じ書き方が2か所にない', () => {
  const seen = new Set<string>();
  for (const line of dictionaryLines()) {
    const parts = line.split('|').map((part) => part.split('/'));
    assert.equal(parts.length, 3, line);
    for (const text of parts.flat()) assert.ok(text && cleanText(text) === text && text.length <= LATIN_LIMITS.choice, line);
    for (const text of parts[0]!) {
      assert.ok(!seen.has(text), `${text} が2か所にある`);
      seen.add(text);
    }
    for (const text of parts.slice(1).flat()) assert.doesNotMatch(text, /[\u3040-\u30ff\u4e00-\u9fff]/, line);
  }
});

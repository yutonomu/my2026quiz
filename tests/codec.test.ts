import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync, constants } from 'node:zlib';
import { decodeQuiz, encodeQuiz, fromBase64Url, shortenHash } from '../src/codec.ts';
import { LATIN_LIMITS, LIMITS } from '../src/config.ts';
import { inflateRaw } from '../src/inflate.ts';
import { LANGS, type Lang } from '../src/lang.ts';
import { fromBase62, toBase62 } from '../src/pack.ts';
import type { Quiz } from '../src/quiz.ts';
import { quizUrl } from '../src/share.ts';
import { DEFAULT_TEMPLATE_IDS, questionTextById, TEMPLATES } from '../src/templates.ts';

const quiz: Quiz = {
  lang: 'ja',
  name: 'たろう',
  questions: [
    { q: '今年いちばんお金を使ったものは？', a: '旅行', w: ['家電', '推し活'] },
    { q: '今年ハマった食べ物は？', a: 'スパイスカレー', w: ['麻辣湯', 'グミ'] },
    { q: '今年つけたあだ名は？', a: 'もちもち', w: ['ぽんた', 'まる'] },
    { q: '今年の口ぐせは？', a: '明日やる', w: ['眠い', 'なるほど'] },
    { q: '今年よく使った絵文字は？', a: '🥹', w: ['😂', '🙏'] },
  ],
};
const SITE = 'https://yutonomu.github.io';

function roundTrip(value: Quiz): void {
  const hash = encodeQuiz(value);
  assert.match(hash, /^2[A-Za-z0-9]+$/, '記号を使わない');
  assert.deepEqual(decodeQuiz(`#${hash}`), { ok: true, quiz: value });
}

const fnv = (text: string): number => {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return hash & 0xffffff;
};
/** 検査用文字まで正しい、版1のリンクを作る。 */
const v1 = (method: 'd' | 'p', bytes: Uint8Array): string => {
  const body = `1${method}${Buffer.from(bytes).toString('base64url')}`;
  return body + fnv(body).toString(36).padStart(5, '0');
};
const rebuild = (value: unknown): string => v1('p', new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value)));
const sealV2 = (body: string): string => body + toBase62(BigInt(fnv(body) % 62 ** 3)).padStart(3, '0');
const row = (q: unknown = '質問', a: unknown = 'あ', w1: unknown = 'い', w2: unknown = 'う'): unknown[] => [q, a, w1, w2];

test('リンクの往復：ふつうのクイズ', () => roundTrip(quiz));

test('リンクの往復：絵文字、結合文字、記号、いろいろな文字', () => {
  roundTrip({
    lang: 'ja',
    name: '👨‍👩‍👧‍👦家',
    questions: quiz.questions.map((question, i) => ({ ...question, q: `“${i}” <b>&"\\'?`, a: '👩🏽‍🚀', w: ['🇯🇵', '☕️'] })),
  });
  const samples = ['ゔゖヵヶヽヾー・', '々〆〇髙﨑𠮷野家', 'Ａｂ１！？', 'éàñøß', '한국어', 'Привет', '~`^|{}[]\\/', 'a B c-D_e.F', '100%', '𝒳'];
  for (const lang of LANGS) {
    for (const text of samples) {
      roundTrip({ lang, name: text, questions: quiz.questions.map(() => ({ q: text, a: text, w: [`${text}1`, 'ほか'] })) });
    }
  }
});

test('リンクの往復：用意した質問と答えは、どの言語でも全部', () => {
  for (const lang of LANGS) {
    for (const { text, choices } of TEMPLATES) {
      const [a, b, c, d, e, f] = choices[lang] as [string, string, string, string, string, string];
      const q = text[lang];
      roundTrip({ lang, name: 'Meli', questions: [[a, b, c], [d, e, f], [f, a, 'own'], ['own', d, c], [b, c, e]].map(([x, y, z]) => ({ q, a: x!, w: [y!, z!] })) });
    }
  }
});

test('リンクの往復：上限いっぱいの長さでも、X と LINE に渡せる長さに収まる', () => {
  const pools = ['春夏秋冬朝昼夜雨雪風花鳥月星空海山川森林火水木金土日犬猫魚虫本紙筆机椅子窓扉鍵傘靴帽服糸布針薬皿箸鍋釜米麦豆芋肉卵乳茶酒塩', '한국어조선말글사람하늘바다나무꽃별달해물불흙'];
  for (const pool of pools.map((text) => [...text])) {
    const text = (length: number, seed: number): string =>
      Array.from({ length }, (_, i) => pool[(i * 17 + seed * 31 + i * i * seed) % pool.length]).join('');
    const long: Quiz = {
      lang: 'ja',
      name: text(LATIN_LIMITS.name, 1),
      questions: quiz.questions.map((_, i) => ({
        q: text(LATIN_LIMITS.question, i + 2),
        a: `0${text(LATIN_LIMITS.choice - 1, i + 11)}`,
        w: [`1${text(LATIN_LIMITS.choice - 1, i + 23)}`, `2${text(LATIN_LIMITS.choice - 1, i + 37)}`],
      })),
    };
    roundTrip(long);
    assert.ok(encodeQuiz(long).length < LIMITS.hash);
    assert.ok(quizUrl(SITE, encodeQuiz(long), 'ja').length < 4000);
  }
});

test('リンクの長さ', () => {
  const picked = (lang: Lang): Quiz => ({
    lang,
    name: 'meli',
    questions: TEMPLATES.slice(0, 5).map(({ text, choices }) => ({ q: text[lang], a: choices[lang][1]!, w: [choices[lang][0]!, choices[lang][5]!] })),
  });
  // 候補から選んだだけなら、サイトの場所（38文字）も入れて70文字以内。
  for (const lang of LANGS) assert.ok(quizUrl(SITE, encodeQuiz(picked(lang)), lang).length <= 70, lang);
  assert.ok(quizUrl(SITE, encodeQuiz(quiz), 'ja').length < 150, 'ほとんどを自分で書いたとき');
});

test('公開した版2のリンクは、これからも開ける', () => {
  // この文字列は変えない。読めなくなったら、送信ずみのリンクが壊れたということ。
  const published: [string, Quiz][] = [
    ['27QVxAs7jGpjZikMlt4oip1yDBLhHCodnfRzybUmlsvMxexvuwSTvWTYc0tjgGnNeF3k6TdecCSxfub5g85VzYb4ZWUshefpttA4NN', { ...quiz, name: 'Taro 太郎2', questions: [...quiz.questions.slice(0, 3), { q: '口ぐせは？', a: 'やばい', w: ['まあいっか', '眠い'] }, { q: '寝るのはだいたい何時？', a: '2時', w: ['0時', '驫々 A-1'] }] }],
    ['2KrpYFASVIjU5773Dxjnl6TjORFb8GOnYAVYDviykgow8dMhQwoIhbMaAgNp', { lang: 'id', name: 'Meli', questions: [
      { q: 'Belanja termahalku tahun ini?', a: 'Mesin cuci', w: ['HP', 'Sepeda'] },
      { q: 'Ramen favoritku rasa apa?', a: 'Miso', w: ['Shio', 'Kari'] },
      { q: 'Kalau libur, aku ngapain?', a: 'Tidur', w: ['Main game', 'Belanja'] },
      { q: 'Nama kucingku?', a: 'Mochi', w: ['Kopi', 'Susu'] },
      { q: 'Tahun depan aku mau apa?', a: 'Nabung', w: ['Liburan', 'Diet'] },
    ] }],
  ];
  for (const [hash, expected] of published) {
    assert.equal(encodeQuiz(expected), hash);
    assert.deepEqual(decodeQuiz(hash), { ok: true, quiz: expected });
  }
});

test('公開した版1のリンクは、これからも開ける', () => {
  // この文字列は変えない。読めなくなったら、送信ずみのリンクが壊れたということ。
  const published = '1dJY_LDsFQEIbfZdZnw8LLNH2YmWLh3liUkJQgcQsWjaQOXubXgxWP4ExtZv75880tIHAK6YKbZIKgYsgljde8Q4aKw_k9sV643hqcuMxSaIKqIUiOKIYsVcgO0R7R1XPvi33dFy4_kjInRKk20MO2ijwDL8GxLmMBz4qBX3n8XNOS9c78H7XkG2ToyVLfIW0dU_N3jHouWUHqahl6TmfgegltvQO24I2iFf_FN13lpGkkZRr3KQzDHw8whpt';
  assert.deepEqual(decodeQuiz(published), { ok: true, quiz });
});

test('版1の長いリンクは、同じ中身の短いリンクに置き換えられる', () => {
  const texts = [...DEFAULT_TEMPLATE_IDS].map((id) => questionTextById(id, 'ja')!);
  const value: Quiz = { lang: 'ja', name: 'はな', questions: texts.map((q) => ({ q, a: 'あ', w: ['い', 'う'] })) };
  const packed = deflateRawSync(JSON.stringify([value.name, value.questions.map(({ a, w }, i) => [DEFAULT_TEMPLATE_IDS[i], a, ...w])]));
  const long = v1('d', packed);
  assert.deepEqual(decodeQuiz(long), { ok: true, quiz: value });
  const short = shortenHash(long);
  assert.ok(short.startsWith('2') && short.length < long.length / 1.5);
  assert.deepEqual(decodeQuiz(short), { ok: true, quiz: value });
  assert.equal(shortenHash(short), short);
  assert.equal(shortenHash('1こわれた'), '1こわれた');
});

test('知らない新しい版のリンクは「壊れた」と区別する', () => {
  const hash = encodeQuiz(quiz);
  for (const version of ['3', '9']) assert.deepEqual(decodeQuiz(version + hash.slice(1)), { ok: false, reason: 'version' });
});

test('壊れた入力は、例外を出さずに「壊れた」になる', () => {
  const hash = encodeQuiz(quiz);
  const broken = [
    '', '#', '#1', '#1d', '#2', '#2000', '#20000', 'あいう', '#%E3%81%82', '#constructor', '#__proto__00000', '#1p00000', '#1d00000',
    'A'.repeat(100_000), '2'.repeat(100_000), sealV2('2'), sealV2('20'), sealV2('2-_'), sealV2(`2${'z'.repeat(5000)}`),
    hash.slice(0, -1), hash.slice(0, 40), `1${hash.slice(1)}`,
    hash.slice(0, 20) + (hash[20] === 'A' ? 'B' : 'A') + hash.slice(21),
  ];
  for (const value of broken) assert.deepEqual(decodeQuiz(value), { ok: false, reason: 'broken' }, value.slice(0, 50));
  for (let length = 0; length < hash.length; length++) assert.equal(decodeQuiz(hash.slice(0, length)).ok, false);
  // 検査用文字だけ正しい、でたらめな中身。
  for (let seed = 1; seed < 2000; seed++) {
    const result = decodeQuiz(sealV2(`2${toBase62(BigInt(seed) ** 37n)}`));
    if (result.ok) assert.ok(result.quiz.questions.every(({ q, a, w }) => q && a && w[0] && w[1]));
  }
});

test('リンクの後ろに句点や空白が付いても開ける', () => {
  const hash = encodeQuiz(quiz);
  for (const tail of ['%E3%80%82', '。', ' ', '&fbclid=x']) assert.equal(decodeQuiz(`#${hash}${tail}`).ok, true, tail);
});

test('検査用文字が正しくても、形や長さがおかしい中身は受け取らない', () => {
  const five = [row(), row(), row(), row(), row()];
  assert.equal(decodeQuiz(rebuild(['な', five])).ok, true);
  const bad: unknown[] = [
    'null', '{}', '[]', '[[]]', '{"0":"a"}', '[1,2]', 'これはJSONではない',
    ['な', five.slice(1)], ['な', [...five, row()]], ['', five], [1, five], ['な'.repeat(13), five], ['な', five, 1],
    ['な', [...five.slice(1), row('質'.repeat(41))]], ['な', [...five.slice(1), row('質問', '長'.repeat(21))]],
    ['な', [...five.slice(1), row('質問', 'あ', 'あ')]], ['な', [...five.slice(1), row('質問', 'Ａ', 'a')]],
    ['な', [...five.slice(1), row(9999)]], ['な', [...five.slice(1), row(-1)]], ['な', [...five.slice(1), row(null)]],
    ['な', [...five.slice(1), row('質問', '\u200b\u200d')]], ['な', [...five.slice(1), row('質問', { toString: 1 })]],
    ['な', [...five.slice(1), ['質問', 'あ', 'い']]],
  ];
  for (const value of bad) assert.equal(decodeQuiz(rebuild(value)).ok, false, JSON.stringify(value).slice(0, 80));
});

test('改行や文字の向きを変える記号は取り除く', () => {
  const result = decodeQuiz(rebuild(['な\u202eま\nえ', [row('質\u0000問'), row(), row(), row(), row()]]));
  assert.ok(result.ok);
  assert.equal(result.quiz.name, 'なま え');
  assert.equal(result.quiz.questions[0]!.q, '質 問');
});

test('base64url は Node の実装と同じ結果になる', () => {
  for (let length = 0; length < 70; length++) {
    const bytes = Uint8Array.from({ length }, (_, i) => (i * 97 + length * 13) & 255);
    const text = Buffer.from(bytes).toString('base64url');
    assert.deepEqual(fromBase64Url(text), bytes);
  }
});

test('自前の展開は zlib の出力を元に戻し、上限を超えたら止まる', () => {
  const samples = ['', 'a', 'あいうえお'.repeat(100), JSON.stringify(TEMPLATES)];
  for (const sample of samples) {
    const bytes = new Uint8Array(Buffer.from(sample));
    for (const strategy of [constants.Z_DEFAULT_STRATEGY, constants.Z_FIXED, constants.Z_HUFFMAN_ONLY]) {
      for (const level of [0, 1, 9]) {
        const packed = new Uint8Array(deflateRawSync(bytes, { level, strategy }));
        assert.deepEqual(inflateRaw(packed, 100_000), bytes);
      }
    }
  }
  const bomb = new Uint8Array(deflateRawSync(Buffer.alloc(5_000_000)));
  assert.throws(() => inflateRaw(bomb, LIMITS.bytes));
  for (let seed = 1; seed < 500; seed++) {
    const noise = Uint8Array.from({ length: 60 }, (_, i) => (Math.imul(seed * 7919 + i, 2654435761) >>> 24) & 255);
    try {
      assert.ok(inflateRaw(noise, 1000).length <= 1000);
    } catch (error) {
      assert.equal((error as Error).message, 'inflate');
    }
  }
});

test('62進は行って戻ると元どおり', () => {
  for (const value of [0n, 1n, 61n, 62n, 2n ** 200n + 12345n]) assert.equal(fromBase62(toBase62(value)), value);
  assert.throws(() => fromBase62('a-b'));
});

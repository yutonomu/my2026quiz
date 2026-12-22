import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync, constants } from 'node:zlib';
import { decodeQuiz, encodeQuiz, fromBase64Url, toBase64Url } from '../src/codec.ts';
import { LIMITS } from '../src/config.ts';
import { inflateRaw } from '../src/inflate.ts';
import type { Quiz } from '../src/quiz.ts';
import { quizUrl } from '../src/share.ts';
import { DEFAULT_TEMPLATE_IDS, questionTextById, TEMPLATES } from '../src/templates.ts';

const quiz: Quiz = {
  name: 'たろう',
  questions: [
    { q: '今年いちばんお金を使ったものは？', a: '旅行', w: ['家電', '推し活'] },
    { q: '今年ハマった食べ物は？', a: 'スパイスカレー', w: ['麻辣湯', 'グミ'] },
    { q: '今年つけたあだ名は？', a: 'もちもち', w: ['ぽんた', 'まる'] },
    { q: '今年の口ぐせは？', a: '明日やる', w: ['眠い', 'なるほど'] },
    { q: '今年よく使った絵文字は？', a: '🥹', w: ['😂', '🙏'] },
  ],
};
const noCompression = async (): Promise<null> => null;

async function roundTrip(value: Quiz): Promise<void> {
  for (const compress of [undefined, noCompression]) {
    const hash = await encodeQuiz(value, compress);
    assert.match(hash, /^[A-Za-z0-9_-]+$/);
    assert.match(hash, /[A-Za-z0-9]$/, '末尾は英数字');
    assert.deepEqual(decodeQuiz(`#${hash}`), { ok: true, quiz: value });
  }
}

const rebuild = async (value: unknown): Promise<string> => {
  // 検査用文字まで正しいが、中身がおかしいリンクを作る。
  const bytes = new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value));
  const body = `1p${toBase64Url(bytes)}`;
  let hash = 0x811c9dc5;
  for (const char of body) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return body + (hash & 0xffffff).toString(36).padStart(5, '0');
};
const row = (q: unknown = '質問', a: unknown = 'あ', w1: unknown = 'い', w2: unknown = 'う'): unknown[] => [q, a, w1, w2];

test('リンクの往復：ふつうのクイズ（圧縮あり・なし）', () => roundTrip(quiz));

test('リンクの往復：絵文字、結合文字、記号', () =>
  roundTrip({
    name: '👨‍👩‍👧‍👦家',
    questions: quiz.questions.map((question, i) => ({ ...question, q: `“${i}” <b>&"\\'?`, a: '👩🏽‍🚀', w: ['🇯🇵', '☕️'] })),
  }));

test('リンクの往復：上限いっぱいの長さでも、X と LINE に渡せる長さに収まる', async () => {
  const pool = [...'春夏秋冬朝昼夜雨雪風花鳥月星空海山川森林火水木金土日犬猫魚虫本紙筆机椅子窓扉鍵傘靴帽服糸布針薬皿箸鍋釜米麦豆芋肉卵乳茶酒塩'];
  const text = (length: number, seed: number): string =>
    Array.from({ length }, (_, i) => pool[(i * 17 + seed * 31 + i * i * seed) % pool.length]).join('');
  const long: Quiz = {
    name: text(LIMITS.name, 1),
    questions: quiz.questions.map((_, i) => ({
      q: text(LIMITS.question, i + 2),
      a: text(LIMITS.choice, i + 11),
      w: [text(LIMITS.choice, i + 23), text(LIMITS.choice, i + 37)],
    })),
  };
  await roundTrip(long);
  const plain = await encodeQuiz(long, noCompression);
  assert.ok(plain.length < LIMITS.hash);
  assert.ok(quizUrl('https://yutonomu.github.io', plain).length < 4000);
});

test('ふつうのクイズのリンクは500文字以内', async () => {
  assert.ok(quizUrl('https://yutonomu.github.io', await encodeQuiz(quiz)).length < 500);
});

test('公開した版1のリンクは、これからも開ける', () => {
  // この文字列は変えない。読めなくなったら、送信ずみのリンクが壊れたということ。
  const published = '1dJY_LDsFQEIbfZdZnw8LLNH2YmWLh3liUkJQgcQsWjaQOXubXgxWP4ExtZv75880tIHAK6YKbZIKgYsgljde8Q4aKw_k9sV643hqcuMxSaIKqIUiOKIYsVcgO0R7R1XPvi33dFy4_kjInRKk20MO2ijwDL8GxLmMBz4qBX3n8XNOS9c78H7XkG2ToyVLfIW0dU_N3jHouWUHqahl6TmfgegltvQO24I2iFf_FN13lpGkkZRr3KQzDHw8whpt';
  assert.deepEqual(decodeQuiz(published), { ok: true, quiz });
});

test('用意した質問は番号で入り、元の文に戻る', async () => {
  const texts = [...DEFAULT_TEMPLATE_IDS, 30, 39, 50].map((id) => questionTextById(id)!);
  for (let i = 0; i + 5 <= texts.length; i++) {
    const value: Quiz = { name: 'はな', questions: texts.slice(i, i + 5).map((q) => ({ q, a: 'あ', w: ['い', 'う'] })) };
    await roundTrip(value);
    assert.ok((await encodeQuiz(value)).length < 120, '質問の文はリンクに入らない');
  }
});

test('知らない版のリンクは「壊れた」と区別する', async () => {
  const hash = await encodeQuiz(quiz);
  for (const version of ['0', '2', 'z']) {
    const body = version + hash.slice(1, -5);
    let check = 0x811c9dc5;
    for (const char of body) check = Math.imul(check ^ char.charCodeAt(0), 0x01000193);
    const relabeled = body + (check & 0xffffff).toString(36).padStart(5, '0');
    assert.deepEqual(decodeQuiz(relabeled), { ok: false, reason: 'version' });
  }
});

test('壊れた入力は、例外を出さずに「壊れた」になる', async () => {
  const hash = await encodeQuiz(quiz);
  const broken = [
    '', '#', '#1', '#1d', 'あいう', '#%E3%81%82', '#constructor', '#__proto__00000', '#1p00000', '#1d00000',
    'A'.repeat(100_000),
    hash.slice(0, -1), hash.slice(0, 40), hash.slice(1), `1p${hash.slice(2)}`,
    hash.slice(0, 20) + (hash[20] === 'A' ? 'B' : 'A') + hash.slice(21),
  ];
  for (const value of broken) assert.deepEqual(decodeQuiz(value), { ok: false, reason: 'broken' }, value.slice(0, 50));
  for (let length = 0; length < hash.length; length++) assert.equal(decodeQuiz(hash.slice(0, length)).ok, false);
});

test('リンクの後ろに句点や空白が付いても開ける', async () => {
  const hash = await encodeQuiz(quiz);
  for (const tail of ['%E3%80%82', '。', ' ', '&fbclid=x']) assert.equal(decodeQuiz(`#${hash}${tail}`).ok, true, tail);
});

test('検査用文字が正しくても、形や長さがおかしい中身は受け取らない', async () => {
  const five = [row(), row(), row(), row(), row()];
  assert.equal(decodeQuiz(await rebuild(['な', five])).ok, true);
  const bad: unknown[] = [
    'null', '{}', '[]', '[[]]', '{"0":"a"}', '[1,2]', 'これはJSONではない',
    ['な', five.slice(1)], ['な', [...five, row()]], ['', five], [1, five], ['な'.repeat(13), five], ['な', five, 1],
    ['な', [...five.slice(1), row('質'.repeat(41))]], ['な', [...five.slice(1), row('質問', '長'.repeat(21))]],
    ['な', [...five.slice(1), row('質問', 'あ', 'あ')]], ['な', [...five.slice(1), row('質問', 'Ａ', 'a')]],
    ['な', [...five.slice(1), row(9999)]], ['な', [...five.slice(1), row(-1)]], ['な', [...five.slice(1), row(null)]],
    ['な', [...five.slice(1), row('質問', '\u200b\u200d')]], ['な', [...five.slice(1), row('質問', { toString: 1 })]],
    ['な', [...five.slice(1), ['質問', 'あ', 'い']]],
  ];
  for (const value of bad) assert.equal(decodeQuiz(await rebuild(value)).ok, false, JSON.stringify(value).slice(0, 80));
});

test('改行や文字の向きを変える記号は取り除く', async () => {
  const result = decodeQuiz(await rebuild(['な\u202eま\nえ', [row('質\u0000問'), row(), row(), row(), row()]]));
  assert.ok(result.ok);
  assert.equal(result.quiz.name, 'なま え');
  assert.equal(result.quiz.questions[0]!.q, '質 問');
});

test('base64url は Node の実装と同じ結果になる', () => {
  for (let length = 0; length < 70; length++) {
    const bytes = Uint8Array.from({ length }, (_, i) => (i * 97 + length * 13) & 255);
    const text = Buffer.from(bytes).toString('base64url');
    assert.equal(toBase64Url(bytes), text);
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

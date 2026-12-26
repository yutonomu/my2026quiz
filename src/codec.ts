/**
 * クイズ ⇔ リンクの # 以降の文字。先頭の1字が版番号。
 *
 * 版2（いまの形式）: 版番号(1字) 本体(62進) 検査用(62進3字)
 *   用意した質問と答えは番号、自由に書いた文字は pack.ts の詰め方で、1つの整数に積む。
 *   作った人の言語も入る。使う文字は英数字だけ。
 *
 * 版1（読むだけ）: 版番号(1字) 方式(1字) 本体(base64url) 検査用(36進5字)
 *   方式は d = raw deflate、p = 圧縮なし。本体は [名前, [[質問, 正解, はずれ, はずれ], ...]] の JSON。
 *   質問がひな形なら番号、自由な質問なら文字列が入る。言語は日本語だけ。
 *
 * 形式を変えるときは版番号を上げ、古い版の読み取りは DECODERS に残す。
 */
import { LATIN_LIMITS, LIMITS } from './config.ts';
import { inflateRaw } from './inflate.ts';
import { LANGS, type Lang } from './lang.ts';
import { fromBase62, Packer, packText, toBase62, Unpacker, unpackText } from './pack.ts';
import { cleanText, validateQuiz, type Quiz } from './quiz.ts';
import { DEFAULT_TEMPLATE_IDS, questionIdByText, questionTextById, templateById } from './templates.ts';

export const CURRENT_VERSION = '2';

export type DecodeResult = { ok: true; quiz: Quiz } | { ok: false; reason: 'broken' | 'version' };

/** 途中で切れたリンクや打ち間違いを見つけるための検査用の値（FNV-1a の下位24ビット）。 */
function checksum(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash & 0xffffff;
}

/* ---------- 版2 ---------- */

/** 言語と質問番号の数の枠。増やす余地を残してある。 */
const LANG_SLOTS = 8;
const QUESTION_SLOTS = 128;
/** 質問：その位置の最初の質問のまま、別の用意した質問、自由な質問 */
const QUESTION_WEIGHTS = [12, 6, 3];
/** 答え：用意した候補、自由な答え */
const ANSWER_WEIGHTS = [3, 2];

const checkV2 = (body: string): string => toBase62(BigInt(checksum(body) % 62 ** 3)).padStart(3, '0');

export function encodeQuiz({ lang, name, questions }: Quiz): string {
  const packer = new Packer();
  packer.even(LANGS.indexOf(lang), LANG_SLOTS);
  packText(packer, cleanText(name), lang);
  questions.forEach(({ q, a, w }, i) => {
    const text = cleanText(q);
    const id = questionIdByText(text, lang);
    packer.weighted(id === undefined ? 2 : id === DEFAULT_TEMPLATE_IDS[i] ? 0 : 1, QUESTION_WEIGHTS);
    if (id === undefined) packText(packer, text, lang);
    else if (id !== DEFAULT_TEMPLATE_IDS[i]) packer.even(id, QUESTION_SLOTS);
    const candidates = templateById(id ?? null)?.choices[lang];
    for (const answer of [a, ...w].map(cleanText)) {
      const at = candidates?.indexOf(answer) ?? -1;
      if (candidates) packer.weighted(at >= 0 ? 0 : 1, ANSWER_WEIGHTS);
      if (candidates && at >= 0) packer.even(at, candidates.length);
      else packText(packer, answer, lang);
    }
  });
  const body = CURRENT_VERSION + toBase62(packer.finish());
  return body + checkV2(body);
}

function decodeV2(text: string): Quiz | null {
  const body = text.slice(0, -3);
  if (body.length < 2 || checkV2(body) !== text.slice(-3)) return null;
  const unpacker = new Unpacker(fromBase62(body.slice(1)));
  const lang: Lang | undefined = LANGS[unpacker.even(LANG_SLOTS)];
  if (!lang) return null;
  const name = unpackText(unpacker, lang, LATIN_LIMITS.name);
  const questions = DEFAULT_TEMPLATE_IDS.map((defaultId) => {
    const kind = unpacker.weighted(QUESTION_WEIGHTS);
    const id = kind === 0 ? defaultId : kind === 1 ? unpacker.even(QUESTION_SLOTS) : null;
    const q = id === null ? unpackText(unpacker, lang, LATIN_LIMITS.question) : questionTextById(id, lang);
    const candidates = templateById(id)?.choices[lang];
    const answer = (): string =>
      candidates && unpacker.weighted(ANSWER_WEIGHTS) === 0
        ? candidates[unpacker.even(candidates.length)]!
        : unpackText(unpacker, lang, LATIN_LIMITS.choice);
    return [q, answer(), answer(), answer()];
  });
  return unpacker.empty ? validateQuiz(lang, name, questions, LATIN_LIMITS) : null;
}

/* ---------- 版1 ---------- */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function fromBase64Url(text: string): Uint8Array {
  if (text.length % 4 === 1) throw new Error('base64url');
  const bytes = new Uint8Array(Math.floor((text.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let pos = 0;
  for (const char of text) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) throw new Error('base64url');
    buffer = ((buffer << 6) | value) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[pos++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes;
}

function decodeV1(text: string): Quiz | null {
  const body = text.slice(0, -5);
  if (body.length <= 2 || checksum(body).toString(36).padStart(5, '0') !== text.slice(-5)) return null;
  const bytes = fromBase64Url(body.slice(2));
  const method = body[1];
  let plain: Uint8Array;
  if (method === 'd') plain = inflateRaw(bytes, LIMITS.bytes);
  else if (method === 'p' && bytes.length <= LIMITS.bytes) plain = bytes;
  else return null;
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain));
  if (!Array.isArray(data) || data.length !== 2 || !Array.isArray(data[1])) return null;
  const questions = (data[1] as unknown[]).map((item) =>
    Array.isArray(item) && typeof item[0] === 'number'
      ? [questionTextById(item[0], 'ja'), ...(item as unknown[]).slice(1)]
      : item,
  );
  return validateQuiz('ja', data[0], questions, LIMITS);
}

/* ---------- 読み取り ---------- */

const DECODERS = new Map<string, (text: string) => Quiz | null>([
  ['1', decodeV1],
  ['2', decodeV2],
]);

export function decodeQuiz(hash: string): DecodeResult {
  const text = /^#?([A-Za-z0-9_-]*)/.exec(hash)?.[1] ?? '';
  const broken: DecodeResult = { ok: false, reason: 'broken' };
  if (!text || text.length > LIMITS.hash) return broken;
  const decoder = DECODERS.get(text[0]!);
  // 開いているページより新しい形式のリンク。読み込み直せば開ける。
  if (!decoder) return /^[3-9]/.test(text) ? { ok: false, reason: 'version' } : broken;
  try {
    const quiz = decoder(text);
    return quiz ? { ok: true, quiz } : broken;
  } catch {
    return broken;
  }
}

/** 古い版の長いリンクを、同じ中身の短いものに置き換える。 */
export function shortenHash(hash: string): string {
  if (hash.startsWith(CURRENT_VERSION)) return hash;
  const decoded = decodeQuiz(hash);
  return decoded.ok ? encodeQuiz(decoded.quiz) : hash;
}

/**
 * クイズ ⇔ リンクの # 以降の文字。
 *
 *   版番号(1字) 方式(1字) 本体(base64url) 検査用(36進5字)
 *
 * 方式は d = raw deflate、p = 圧縮なし。本体は [名前, [[質問, 正解, はずれ, はずれ], ...]] の JSON。
 * 質問がひな形なら番号、自由な質問なら文字列が入る。
 * 使う文字は A-Z a-z 0-9 - _ だけ。末尾は必ず英数字なので、LINE や X が URL の終わりを誤らない。
 * 形式を変えるときは版番号を上げ、古い版の読み取りは DECODERS に残す。
 */
import { LIMITS } from './config.ts';
import { inflateRaw } from './inflate.ts';
import { cleanText, validateQuiz, type Quiz } from './quiz.ts';
import { questionTextById, templateIdByText } from './templates.ts';

export const CURRENT_VERSION = '1';
const CHECK_LENGTH = 5;

export type DecodeResult = { ok: true; quiz: Quiz } | { ok: false; reason: 'broken' | 'version' };
export type Compress = (data: Uint8Array) => Promise<Uint8Array | null>;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function toBase64Url(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const size = Math.min(bytes.length - i, 3) + 1;
    for (let j = 0; j < size; j++) text += ALPHABET[(n >> (18 - 6 * j)) & 63];
  }
  return text;
}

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

/** 途中で切れたリンクや打ち間違いを見つけるための検査用文字（FNV-1a の下位24ビット）。 */
function checkCode(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash & 0xffffff).toString(36).padStart(CHECK_LENGTH, '0');
}

/** 圧縮できない環境では null を返す（圧縮なしの形式に切り替わる）。 */
export const compressWithStream: Compress = async (data) => {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
};

export async function encodeQuiz(quiz: Quiz, compress: Compress = compressWithStream): Promise<string> {
  const questions = quiz.questions.map(({ q, a, w }) => [
    templateIdByText(q) ?? cleanText(q),
    cleanText(a),
    cleanText(w[0]),
    cleanText(w[1]),
  ]);
  const plain = new TextEncoder().encode(JSON.stringify([cleanText(quiz.name), questions]));
  const packed = await compress(plain);
  const usePacked = packed !== null && packed.length < plain.length;
  const body = CURRENT_VERSION + (usePacked ? 'd' : 'p') + toBase64Url(usePacked ? packed : plain);
  return body + checkCode(body);
}

function decodeV1(body: string): Quiz | null {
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
      ? [questionTextById(item[0]), ...(item as unknown[]).slice(1)]
      : item,
  );
  return validateQuiz(data[0], questions);
}

const DECODERS = new Map<string, (body: string) => Quiz | null>([['1', decodeV1]]);

export function decodeQuiz(hash: string): DecodeResult {
  const text = /^#?([A-Za-z0-9_-]*)/.exec(hash)?.[1] ?? '';
  const broken: DecodeResult = { ok: false, reason: 'broken' };
  if (text.length <= CHECK_LENGTH + 2 || text.length > LIMITS.hash) return broken;
  const body = text.slice(0, -CHECK_LENGTH);
  if (checkCode(body) !== text.slice(-CHECK_LENGTH)) return broken;
  const decoder = DECODERS.get(body[0]!);
  if (!decoder) return { ok: false, reason: 'version' };
  try {
    const quiz = decoder(body);
    return quiz ? { ok: true, quiz } : broken;
  } catch {
    return broken;
  }
}

/**
 * raw deflate（RFC 1951）の展開。
 * DecompressionStream がない端末でもリンクを開けるように自前で持つ。
 * 出力の上限を超えた時点で止めるので、膨らむデータを送られても重くならない。
 */
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CODE_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

interface Huffman {
  count: number[];
  symbol: number[];
}

function buildHuffman(lengths: number[]): Huffman {
  const count = new Array<number>(16).fill(0);
  for (const len of lengths) count[len]!++;
  count[0] = 0;
  const offset = new Array<number>(16).fill(0);
  for (let i = 1; i < 16; i++) offset[i] = offset[i - 1]! + count[i - 1]!;
  const symbol: number[] = [];
  lengths.forEach((len, sym) => {
    if (len) symbol[offset[len]!++] = sym;
  });
  return { count, symbol };
}

export function inflateRaw(src: Uint8Array, maxOut: number): Uint8Array {
  const out = new Uint8Array(maxOut);
  let outPos = 0;
  let pos = 0;
  let bitBuf = 0;
  let bitCount = 0;

  const fail = (): never => {
    throw new Error('inflate');
  };
  const bits = (n: number): number => {
    while (bitCount < n) {
      if (pos >= src.length) fail();
      bitBuf |= src[pos++]! << bitCount;
      bitCount += 8;
    }
    const value = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return value;
  };
  const push = (byte: number): void => {
    if (outPos >= maxOut) fail();
    out[outPos++] = byte;
  };
  const decode = (h: Huffman): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len < 16; len++) {
      code |= bits(1);
      const count = h.count[len]!;
      if (code - count < first) return h.symbol[index + code - first] ?? fail();
      index += count;
      first = (first + count) << 1;
      code <<= 1;
    }
    return fail();
  };
  const codes = (lit: Huffman, dist: Huffman): void => {
    for (;;) {
      const sym = decode(lit);
      if (sym < 256) {
        push(sym);
      } else if (sym === 256) {
        return;
      } else {
        const l = sym - 257;
        const len = (LEN_BASE[l] ?? fail()) + bits(LEN_EXTRA[l]!);
        const d = decode(dist);
        const back = (DIST_BASE[d] ?? fail()) + bits(DIST_EXTRA[d]!);
        if (back > outPos) fail();
        for (let i = 0; i < len; i++) push(out[outPos - back]!);
      }
    }
  };

  let last = 0;
  while (!last) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      bitBuf = 0;
      bitCount = 0;
      const len = bits(16);
      const inverse = bits(16);
      if ((len ^ inverse) !== 0xffff) fail();
      for (let i = 0; i < len; i++) push(bits(8));
    } else if (type === 1) {
      const lit = Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
      codes(buildHuffman(lit), buildHuffman(new Array<number>(30).fill(5)));
    } else if (type === 2) {
      const nLit = bits(5) + 257;
      const nDist = bits(5) + 1;
      const nCode = bits(4) + 4;
      const codeLengths = new Array<number>(19).fill(0);
      for (let i = 0; i < nCode; i++) codeLengths[CODE_ORDER[i]!] = bits(3);
      const codeHuffman = buildHuffman(codeLengths);
      const lengths: number[] = [];
      while (lengths.length < nLit + nDist) {
        const sym = decode(codeHuffman);
        if (sym < 16) {
          lengths.push(sym);
        } else {
          const value = sym === 16 ? (lengths[lengths.length - 1] ?? fail()) : 0;
          const repeat = sym === 16 ? 3 + bits(2) : sym === 17 ? 3 + bits(3) : 11 + bits(7);
          for (let i = 0; i < repeat; i++) lengths.push(value);
        }
      }
      if (lengths.length > nLit + nDist) fail();
      codes(buildHuffman(lengths.slice(0, nLit)), buildHuffman(lengths.slice(nLit)));
    } else {
      fail();
    }
  }
  return out.slice(0, outPos);
}

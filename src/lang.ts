/** 表示する言語。並び順の番号がリンクに入るので、追加は末尾に。順番は変えない。 */
export const LANGS = ['ja', 'en', 'id'] as const;
export type Lang = (typeof LANGS)[number];

/** 言語を選ぶ画面に出す、その言語での呼び名。 */
export const LANG_NAMES: Record<Lang, string> = { ja: '日本語', en: 'English', id: 'Bahasa Indonesia' };

export const isLang = (value: unknown): value is Lang => (LANGS as readonly unknown[]).includes(value);

/**
 * 端末で優先されている順に見て、最初に対応している言語を使う。どれもなければ英語。
 * 古い Android などは、インドネシア語を in と返す。
 */
export function pickLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const code = tag.toLowerCase().split(/[-_]/)[0]!;
    const lang = code === 'in' ? 'id' : code;
    if (isLang(lang)) return lang;
  }
  return 'en';
}

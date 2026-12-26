import { LANGS, type Lang } from './lang.ts';

export interface Template {
  /** リンクに入る番号。公開後は変えない・使い回さない（古いリンクの質問が変わってしまうため）。 */
  id: number;
  text: Record<Lang, string>;
  /** 日本語の見出しで、改行してよい位置で区切った文 */
  phrases: string[];
  /** タップで選ぶ答えの候補。はずれも、残りの候補から選ぶ。言語が違っても、同じ位置は同じ意味。 */
  choices: Record<Lang, string[]>;
}

/** 言語ごとに [質問, 候補（、で区切る）]。日本語の質問の | は、見出しで改行してよい位置。 */
const t = (id: number, source: Record<Lang, [text: string, choices: string]>): Template => {
  const byLang = <T>(read: (lang: Lang) => T): Record<Lang, T> =>
    Object.fromEntries(LANGS.map((lang) => [lang, read(lang)])) as Record<Lang, T>;
  return {
    id,
    text: byLang((lang) => source[lang][0].replace(/\|/g, '')),
    phrases: source.ja[0].split('|'),
    choices: byLang((lang) => source[lang][1].split('、')),
  };
};

/**
 * 追加は末尾に新しい番号で。文を直したいときも新しい番号にする。
 * 候補も、何番目かがリンクに入る。公開後は、数、順番、意味を変えない（訳の言い回しだけは直してよい）。
 */
export const TEMPLATES: readonly Template[] = [
  t(25, {
    ja: ['今年いちばん|高かった|買い物は？', 'スマホ、パソコン、ゲーム機、服、バッグ、旅行'],
    en: ['My priciest buy this year?', 'Phone、Computer、Game console、Clothes、Bag、A trip'],
    id: ['Belanja termahalku tahun ini?', 'HP、Laptop、Konsol game、Baju、Tas、Liburan'],
  }),
  t(26, {
    ja: ['今年ハマった|食べ物は？', '麻辣湯、ドバイチョコ、韓国料理、ラーメン、グミ、アイス'],
    en: ['Food I got hooked on this year?', 'Malatang、Dubai chocolate、Korean food、Ramen、Gummies、Ice cream'],
    id: ['Makanan yang bikin ketagihan tahun ini?', 'Malatang、Cokelat Dubai、Makanan Korea、Ramen、Permen gummy、Es krim'],
  }),
  t(27, {
    ja: ['休みの日、|何してる？', '動画を見てる、ゲーム、寝てる、買い物、散歩、カフェ'],
    en: ['What do I do on my days off?', 'Watch videos、Play games、Sleep、Go shopping、Take a walk、Go to cafes'],
    id: ['Kalau libur, aku ngapain?', 'Nonton video、Main game、Tidur、Belanja、Jalan santai、Ke kafe'],
  }),
  t(28, {
    ja: ['口ぐせは？', 'やばい、たしかに、それな、眠い、めんどくさい、おなかすいた'],
    en: ['What do I always say?', "OMG、True、For real、I'm sleepy、Can't be bothered、I'm hungry"],
    id: ['Aku sering bilang apa?', 'Gila sih、Bener juga、Nah, itu dia、Ngantuk、Males banget、Laper'],
  }),
  t(29, {
    ja: ['来年|やりたいことは？', '旅行、貯金、筋トレ、ダイエット、資格の勉強、推し活'],
    en: ['What do I want to do next year?', 'Travel、Save money、Work out、Lose weight、Get certified、Follow my faves'],
    id: ['Tahun depan aku mau apa?', 'Liburan、Nabung、Nge-gym、Diet、Ambil sertifikasi、Dukung idola'],
  }),
  t(30, {
    ja: ['つい頼む|飲み物は？', 'カフェラテ、ミルクティー、コーラ、お茶、レモンサワー、ビール'],
    en: ["What's my go-to drink?", 'Latte、Milk tea、Cola、Tea、Lemon sour、Beer'],
    id: ['Minuman yang selalu aku pesan?', 'Kafe latte、Teh susu、Kola、Teh、Lemon sour、Bir'],
  }),
  t(31, {
    ja: ['朝ごはんは|何派？', 'ごはん、パン、ヨーグルト、シリアル、飲み物だけ、食べない'],
    en: ["What's my usual breakfast?", 'Rice、Bread、Yogurt、Cereal、Just a drink、I skip it'],
    id: ['Sarapanku biasanya apa?', 'Nasi、Roti、Yogurt、Sereal、Minum saja、Nggak sarapan'],
  }),
  t(32, {
    ja: ['寝るのは|だいたい何時？', '22時、23時、0時、1時、2時、3時すぎ'],
    en: ['When do I usually go to bed?', '10 PM、11 PM、Midnight、1 AM、2 AM、After 3 AM'],
    id: ['Biasanya aku tidur jam berapa?', '10 malam、11 malam、12 malam、1 pagi、2 pagi、Lewat 3 pagi'],
  }),
  t(33, {
    ja: ['スマホで|長く見てるのは？', '動画、SNS、ゲーム、マンガ、ニュース、ネット通販'],
    en: ['What do I use my phone for most?', 'Videos、Social media、Games、Comics、News、Online shopping'],
    id: ['Di HP, aku paling lama buka apa?', 'Video、Medsos、Game、Komik、Berita、Belanja online'],
  }),
  t(34, {
    ja: ['カラオケの|1曲目は？', '流行りの曲、アニソン、ボカロ、K-POP、平成の曲、推しの曲'],
    en: ["What's my first karaoke song?", "A current hit、Anime song、Vocaloid、K-pop、90s–2000s hit、My fave's song"],
    id: ['Lagu pertamaku saat karaoke?', 'Lagu hits、Lagu anime、Vocaloid、K-pop、Lagu 90–2000-an、Lagu idolaku'],
  }),
  t(35, {
    ja: ['実は|ニガテなものは？', '虫、早起き、電話、人前で話す、人混み、高い所'],
    en: ['What am I secretly bad with?', 'Bugs、Early mornings、Phone calls、Public speaking、Crowds、Heights'],
    id: ['Diam-diam, aku nggak kuat sama apa?', 'Serangga、Bangun pagi、Telepon、Bicara di depan umum、Keramaian、Ketinggian'],
  }),
  t(36, {
    ja: ['コンビニで|つい買うのは？', 'グミ、アイス、スイーツ、からあげ、おにぎり、スナック菓子'],
    en: ['My usual convenience store buy?', 'Gummies、Ice cream、Sweets、Fried chicken、Rice balls、Chips'],
    id: ['Yang selalu kubeli di minimarket?', 'Permen gummy、Es krim、Kue manis、Ayam goreng、Onigiri、Keripik'],
  }),
  t(37, {
    ja: ['今年を|漢字1字で|表すと？', '楽、推、忙、金、眠、笑'],
    en: ['My year in one word?', 'Fun、Faves、Busy、Money、Sleep、Laughter'],
    id: ['Tahunku dalam satu kata?', 'Seru、Idola、Sibuk、Uang、Tidur、Tawa'],
  }),
  t(38, {
    ja: ['よく使う|絵文字は？', '😭、‼️、💦、🤣、🥹、🙏'],
    en: ["What's my most-used emoji?", '😭、‼️、💦、🤣、🥹、🙏'],
    id: ['Emoji yang sering kupakai?', '😭、‼️、💦、🤣、🥹、🙏'],
  }),
  t(39, {
    ja: ['これだけは|譲れない！', '趣味、推し活、睡眠、美容、おいしいごはん、ひとりの時間'],
    en: ['What will I never give up?', 'Hobbies、My faves、Sleep、Beauty care、Good food、Time alone'],
    id: ['Yang nggak bisa aku korbankan?', 'Hobi、Idola、Tidur、Perawatan diri、Makanan enak、Waktu sendiri'],
  }),
  t(40, {
    ja: ['最近いちばん|笑ったのは？', '友達との会話、ショート動画、お笑い番組、自分の失敗、家族のひとこと、ペット'],
    en: ['What made me laugh lately?', 'Chatting with friends、Short videos、Comedy shows、My own mistakes、Family remarks、Pets'],
    id: ['Akhir-akhir ini ketawa karena apa?', 'Ngobrol sama teman、Video pendek、Acara komedi、Ulah sendiri、Celetukan keluarga、Peliharaan'],
  }),
  t(41, {
    ja: ['ラーメンなら|何味？', 'しょうゆ、みそ、塩、とんこつ、家系、担々麺'],
    en: ["What's my favorite ramen?", 'Soy sauce、Miso、Salt、Tonkotsu、Iekei、Tantanmen'],
    id: ['Ramen favoritku rasa apa?', 'Shoyu、Miso、Shio、Tonkotsu、Iekei、Tantanmen'],
  }),
  t(42, {
    ja: ['旅行するなら|どこ？', '北海道、沖縄、東京、大阪、韓国、台湾'],
    en: ['Where would I go on a trip?', 'Hokkaido、Okinawa、Tokyo、Osaka、Korea、Taiwan'],
    id: ['Kalau liburan, aku mau ke mana?', 'Hokkaido、Okinawa、Tokyo、Osaka、Korea、Taiwan'],
  }),
  t(43, {
    ja: ['今年|始めたことは？', '筋トレ、ランニング、投資、ポイ活、推し活、自炊'],
    en: ['What did I start this year?', 'Working out、Running、Investing、Earning points、Following faves、Cooking'],
    id: ['Hal baru yang kumulai tahun ini?', 'Nge-gym、Lari、Investasi、Kumpulkan poin、Dukung idola、Masak sendiri'],
  }),
  t(44, {
    ja: ['三日坊主|だったのは？', 'ダイエット、筋トレ、勉強、早起き、ランニング、日記'],
    en: ['What did I give up right away?', 'Dieting、Working out、Studying、Waking up early、Running、Journaling'],
    id: ['Apa yang cepat aku tinggalkan?', 'Diet、Nge-gym、Belajar、Bangun pagi、Lari、Menulis diari'],
  }),
  t(45, {
    ja: ['なくしがちな|ものは？', '傘、イヤホン、スマホ、充電器、カギ、財布'],
    en: ['What do I keep losing?', 'Umbrella、Earphones、Phone、Charger、Keys、Wallet'],
    id: ['Barang yang sering kuhilangkan?', 'Payung、Earphone、HP、Charger、Kunci、Dompet'],
  }),
  t(46, {
    ja: ['ストレス|解消法は？', '寝る、食べる、友達と話す、カラオケ、推し活、ゲーム'],
    en: ['How do I beat stress?', 'Sleep、Eat、Talk to friends、Karaoke、Enjoy my faves、Play games'],
    id: ['Caraku menghilangkan stres?', 'Tidur、Makan、Curhat ke teman、Karaoke、Lihat idola、Main game'],
  }),
  t(47, {
    ja: ['冬の|楽しみは？', '鍋、こたつ、クリスマス、イルミ、温泉、スノボ'],
    en: ['What do I love about winter?', 'Hot pot、Kotatsu、Christmas、Winter lights、Hot springs、Snowboarding'],
    id: ['Yang kusuka dari musim dingin?', 'Hot pot、Kotatsu、Natal、Lampu hias、Onsen、Snowboard'],
  }),
  t(48, {
    ja: ['待ち合わせ、|いつ着く？', '15分前、10分前、5分前、ぴったり、5分遅れ、10分遅れ'],
    en: ['When do I show up to meet you?', '15 min early、10 min early、5 min early、Right on time、5 min late、10 min late'],
    id: ['Kalau janjian, aku datang kapan?', '15 menit lebih awal、10 menit lebih awal、5 menit lebih awal、Tepat waktu、Telat 5 menit、Telat 10 menit'],
  }),
  t(49, {
    ja: ['自分への|ごほうびは？', 'スイーツ、焼肉、服、推しグッズ、マッサージ、旅行'],
    en: ['How do I treat myself?', 'Sweets、BBQ、Clothes、Fave merch、A massage、A trip'],
    id: ['Hadiah untuk diriku sendiri?', 'Makanan manis、Yakiniku、Baju、Merch idola、Pijat、Liburan'],
  }),
  t(50, {
    ja: ['最近の|悩みは？', '金欠、将来のこと、仕事や勉強、恋愛、寝不足、運動不足'],
    en: ['What am I worried about lately?', 'Money、The future、Work or school、Love life、Lack of sleep、Lack of exercise'],
    id: ['Akhir-akhir ini galau soal apa?', 'Uang、Masa depan、Kerja atau kuliah、Cinta、Kurang tidur、Kurang gerak'],
  }),
];

/** 最初の版で使っていた質問。新しく選ぶことはできないが、送信ずみのリンクを開くために残す。 */
const RETIRED = new Map<number, string>([
  [1, '今年いちばんお金を使ったものは？'],
  [2, '今年ハマった食べ物は？'],
  [3, '今年いちばん行った場所は？'],
  [4, '今年はじめて挑戦したことは？'],
  [5, '今年いちばん買ってよかったものは？'],
  [6, '今年の口ぐせは？'],
  [7, '今年いちばんうれしかったことは？'],
  [8, '今年いちばん飲んだものは？'],
  [9, '今年の休みの日、だいたい何をしてた？'],
  [10, '今年の自分を漢字1字で表すと？'],
  [11, '今年よく使った絵文字は？'],
  [12, '今年いちばん後悔したことは？'],
  [13, '今年いちばん遠くまで行った場所は？'],
  [14, '今年よく聴いた音楽は？'],
  [15, '今年いちばん続いたことは？'],
  [16, '今年やめたこと・続かなかったことは？'],
  [17, '今年いちばん笑ったできごとは？'],
  [18, '今年いちばん泣いたのは、どんなとき？'],
  [19, '今年いちばんがんばったことは？'],
  [20, '今年の自分へのごほうびは？'],
  [21, '今年のお昼ごはん、いちばん多かったのは？'],
  [22, '今年、だいたい何時に寝てた？'],
  [23, '今年いちばんなくしたもの・忘れたものは？'],
  [24, '来年いちばんやりたいことは？'],
]);

/** 最初に出る5問。 */
export const DEFAULT_TEMPLATE_IDS = [25, 26, 27, 28, 29];

export function templateById(id: number | null): Template | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

/** 最初の版の質問は日本語だけ。 */
export function questionTextById(id: number, lang: Lang): string | undefined {
  return templateById(id)?.text[lang] ?? RETIRED.get(id);
}

/** 文から番号を引く。最初の版の質問も含む。 */
export function questionIdByText(text: string, lang: Lang): number | undefined {
  return templateIdByText(text, lang) ?? [...RETIRED].find(([, retired]) => retired === text)?.[0];
}

export function templateIdByText(text: string, lang: Lang): number | undefined {
  return TEMPLATES.find((template) => template.text[lang] === text)?.id;
}

export function phrasesOf(text: string): string[] {
  return TEMPLATES.find((template) => template.text.ja === text)?.phrases ?? [text];
}

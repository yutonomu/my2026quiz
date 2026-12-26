/**
 * 自分で入力した答えを、開いた人の言語で出すための辞書。
 * クイズの中身を外の翻訳サービスに送らないよう、よく使われる言葉をここに持つ。載っていない言葉はそのまま出る。
 *
 * 1行が1つの言葉で、「日本語|英語|インドネシア語」。/ は同じ意味の書き方で、訳すときは先頭を使う。
 * リンクには入らないので、公開したあとも自由に足したり直したりしてよい。
 */
import { LANGS, type Lang } from './lang.ts';
import { compareKey } from './quiz.ts';
import { TEMPLATES } from './templates.ts';

const WORDS = `
洗濯機|Washing machine|Mesin cuci
冷蔵庫|Refrigerator/Fridge|Kulkas
電子レンジ/レンジ|Microwave|Microwave
炊飯器|Rice cooker|Rice cooker
掃除機|Vacuum cleaner/Vacuum|Penyedot debu
ドライヤー|Hair dryer|Pengering rambut
エアコン/クーラー|Air conditioner|AC
テレビ/TV|TV|TV
家電|Home appliances|Peralatan elektronik
家具|Furniture|Furnitur
ベッド|Bed|Tempat tidur
マットレス|Mattress|Kasur
布団|Futon|Kasur futon
ソファ/ソファー|Sofa|Sofa
机/デスク|Desk|Meja
椅子/いす/イス|Chair|Kursi
自転車/チャリ/ちゃり|Bicycle/Bike|Sepeda
電動自転車|Electric bike/E-bike|Sepeda listrik
バイク|Motorcycle/Motorbike|Motor/Sepeda motor
車/くるま/クルマ|Car|Mobil
家|House|Rumah
家賃|Rent|Sewa rumah
引っ越し/引越し|Moving house|Pindahan
カメラ|Camera|Kamera
タブレット|Tablet|Tablet
ノートパソコン/ノートPC|Laptop|Laptop
ヘッドホン/ヘッドフォン|Headphones|Headphone
イヤホン/ワイヤレスイヤホン|Earphones/Earbuds|Earphone
腕時計/時計|Watch|Jam tangan
スマートウォッチ|Smartwatch|Smartwatch
アクセサリー|Jewelry|Perhiasan
指輪|Ring|Cincin
ネックレス|Necklace|Kalung
ピアス/イヤリング|Earrings|Anting
靴/くつ|Shoes|Sepatu
スニーカー|Sneakers|Sneakers
コート|Coat|Mantel
ジャケット/上着|Jacket|Jaket
ダウン|Down jacket|Jaket bulu angsa
着物|Kimono|Kimono
スーツ|Suit|Setelan jas
ドレス|Dress|Gaun
帽子|Hat|Topi
眼鏡/めがね/メガネ|Glasses|Kacamata
コンタクト|Contact lenses|Lensa kontak
財布|Wallet|Dompet
化粧品/コスメ|Makeup/Cosmetics|Kosmetik/Makeup
スキンケア|Skincare|Skincare
香水|Perfume|Parfum
美容院|Hair salon|Salon rambut
脱毛|Hair removal|Hair removal
歯の矯正/歯列矯正/矯正|Braces|Behel
本|Books/Book|Buku
漫画/マンガ/まんが|Manga/Comics|Komik
楽器|Musical instrument/Instrument|Alat musik
ギター|Guitar|Gitar
ピアノ|Piano|Piano
ドラム|Drums|Drum
チケット|Tickets/Ticket|Tiket
ライブ/ライブのチケット|Concerts/Concert|Konser
飛行機代/航空券|Plane tickets/Plane ticket|Tiket pesawat
学費|Tuition|Uang kuliah
プレゼント|Gifts/Gift/Present|Hadiah/Kado
おもちゃ|Toys/Toy|Mainan
カード|Cards|Kartu
フィギュア|Figures|Figurine
ぬいぐるみ/ぬい|Plushies/Plushie|Boneka
グッズ|Merch|Merchandise
課金|In-game purchases|Top up game
保険|Insurance|Asuransi
ペット|Pet|Hewan peliharaan
生ハム|Prosciutto|Prosciutto
ハム|Ham|Ham
ベーコン|Bacon|Bacon
ソーセージ/ウインナー|Sausage|Sosis
寿司/すし/お寿司|Sushi|Sushi
刺身/お刺身|Sashimi|Sashimi
うどん|Udon|Udon
そば/蕎麦|Soba|Soba
パスタ|Pasta|Pasta
ピザ|Pizza|Pizza
カレー|Curry|Kari
スパイスカレー|Spice curry|Kari rempah
カレーうどん|Curry udon|Udon kari
オムライス|Omelet rice|Omurice
チャーハン/炒飯|Fried rice|Nasi goreng
餃子/ぎょうざ|Gyoza|Gyoza
小籠包|Soup dumplings|Xiaolongbao
焼肉|Yakiniku|Yakiniku
焼き鳥/やきとり|Yakitori|Yakitori
ステーキ|Steak|Steak
ハンバーグ|Hamburg steak|Steak hamburg
ハンバーガー/バーガー|Hamburger/Burger|Burger
ポテト/フライドポテト|French fries/Fries|Kentang goreng
ポテチ/ポテトチップス|Potato chips|Keripik kentang
唐揚げ/からあげ/から揚げ|Karaage|Karaage
天ぷら|Tempura|Tempura
とんかつ|Tonkatsu|Tonkatsu
お好み焼き|Okonomiyaki|Okonomiyaki
たこ焼き|Takoyaki|Takoyaki
もんじゃ|Monjayaki|Monjayaki
しゃぶしゃぶ|Shabu-shabu|Shabu-shabu
すき焼き|Sukiyaki|Sukiyaki
もつ鍋|Offal hot pot|Hot pot jeroan
おでん|Oden|Oden
サムギョプサル|Samgyeopsal|Samgyeopsal
キムチ|Kimchi|Kimchi
トッポギ/トッポッキ|Tteokbokki|Tteokbokki
チーズ|Cheese|Keju
卵/たまご/玉子|Eggs/Egg|Telur
納豆|Natto|Natto
豆腐|Tofu|Tahu
肉/お肉|Meat|Daging
牛肉|Beef|Daging sapi
豚肉|Pork|Daging babi
鶏肉/チキン|Chicken|Ayam
魚/お魚|Fish|Ikan
野菜|Vegetables|Sayuran/Sayur
サラダ|Salad|Salad
果物/フルーツ|Fruit|Buah/Buah-buahan
りんご/リンゴ|Apple|Apel
バナナ|Banana|Pisang
いちご/イチゴ/苺|Strawberry|Stroberi
みかん|Mandarin orange|Jeruk mandarin
ぶどう/シャインマスカット|Grapes|Anggur
桃/もも|Peach|Persik
すいか/スイカ|Watermelon|Semangka
マンゴー|Mango|Mangga
アボカド|Avocado|Alpukat
トマト|Tomato|Tomat
きのこ|Mushrooms|Jamur
さつまいも/焼き芋|Sweet potato|Ubi
お菓子/おかし|Snacks|Camilan/Cemilan
チョコ/チョコレート|Chocolate|Cokelat/Coklat
クッキー|Cookies|Kue kering
ケーキ|Cake|Kue
チーズケーキ|Cheesecake|Cheesecake
ドーナツ|Donuts|Donat
プリン|Custard pudding|Puding
パンケーキ|Pancakes|Pancake
クレープ|Crepe|Crepe
マカロン|Macarons|Macaron
タピオカ|Bubble tea/Boba|Boba
抹茶|Matcha|Matcha
和菓子|Japanese sweets|Kue Jepang
餅/おもち|Mochi|Mochi
ご飯/お米/白米|Rice|Nasi
おにぎり|Onigiri|Onigiri
サンドイッチ|Sandwich|Roti lapis
オートミール|Oatmeal|Oatmeal
カップ麺/カップラーメン|Cup noodles|Mi cup
インスタントラーメン|Instant noodles|Mi instan
つけ麺|Tsukemen|Tsukemen
まぜそば|Mazesoba|Mazesoba
冷麺|Cold noodles|Mi dingin
豚骨醤油|Tonkotsu shoyu|Tonkotsu shoyu
味噌/みそ|Miso|Miso
醤油/しょうゆ|Soy sauce|Shoyu/Kecap asin
火鍋|Chinese hot pot|Hot pot Tiongkok
中華/中華料理|Chinese food|Makanan Tionghoa
イタリアン|Italian food|Makanan Italia
和食|Japanese food|Makanan Jepang
タイ料理|Thai food|Makanan Thailand
インドネシア料理|Indonesian food|Makanan Indonesia
ナシゴレン|Nasi goreng|Nasi goreng
ミーゴレン|Mie goreng|Mie goreng
サテ|Satay|Sate
激辛/辛いもの/辛い物|Spicy food|Makanan pedas
甘いもの/甘い物|Sweet things|Makanan manis
水/お水|Water|Air putih/Air
白湯|Hot water|Air hangat
コーヒー|Coffee|Kopi
ブラックコーヒー|Black coffee|Kopi hitam
紅茶|Black tea|Teh hitam
緑茶|Green tea|Teh hijau
麦茶|Barley tea|Teh barley
ウーロン茶/烏龍茶|Oolong tea|Teh oolong
ジャスミン茶|Jasmine tea|Teh melati
抹茶ラテ|Matcha latte|Matcha latte
ココア|Hot chocolate|Cokelat panas
牛乳/ミルク|Milk|Susu
豆乳|Soy milk|Susu kedelai
ジュース|Juice|Jus
オレンジジュース|Orange juice|Jus jeruk
りんごジュース|Apple juice|Jus apel
炭酸水|Sparkling water|Air soda
サイダー/ソーダ|Soda|Soda
レモネード|Lemonade|Limun
エナジードリンク/エナドリ|Energy drink|Minuman berenergi
スムージー|Smoothie|Smoothie
味噌汁/みそ汁|Miso soup|Sup miso
スープ|Soup|Sup
お酒/酒|Alcohol|Alkohol
日本酒|Sake|Sake
ワイン|Wine|Wine
ハイボール|Whisky highball|Highball
カクテル|Cocktail|Koktail
梅酒|Plum wine|Minuman plum
昼まで寝てる/昼まで寝る|Sleep till noon|Tidur sampai siang
一日中寝てる/一日中寝る/ずっと寝てる|Sleep all day|Tidur seharian
寝る/睡眠/ねる|Sleep|Tidur
昼寝/お昼寝|Take a nap/Nap|Tidur siang
二度寝|Go back to sleep|Tidur lagi
ごろごろ/ゴロゴロ/だらだら/ダラダラ|Laze around|Rebahan
何もしない|Do nothing|Nggak ngapa-ngapain
引きこもり/家から出ない/家にいる|Stay home|Di rumah aja
散歩|Take a walk|Jalan santai
犬の散歩|Walk the dog|Jalan sama anjing
料理|Cooking|Memasak/Masak
お菓子作り|Baking|Bikin kue
掃除|Cleaning|Bersih-bersih
洗濯|Laundry|Cuci baju
家事|Housework|Pekerjaan rumah
読書/本を読む|Reading|Membaca/Baca buku
勉強|Study|Belajar
仕事|Work|Kerja
残業|Overtime|Lembur
バイト/アルバイト|Part-time job|Kerja paruh waktu
部活|Club activities|Ekskul
学校|School|Sekolah
大学|University|Kampus
宿題/課題|Homework|PR
映画/映画を見る/映画鑑賞|Movies/Watch movies|Nonton film
映画館|Movie theater|Bioskop
ドラマ/ドラマを見る|TV dramas|Nonton drama
アニメ/アニメを見る|Anime|Anime
音楽/音楽を聴く/音楽鑑賞|Music/Listen to music|Musik/Dengar musik
お絵描き/お絵かき/絵を描く/イラスト|Drawing|Menggambar
写真/写真を撮る|Photography|Fotografi
編み物|Knitting|Merajut
ガーデニング|Gardening|Berkebun
釣り|Fishing|Memancing
キャンプ|Camping|Berkemah
登山/山登り/ハイキング|Hiking|Naik gunung
ドライブ|Go for a drive|Jalan-jalan naik mobil
サイクリング|Cycling|Bersepeda
ツーリング|Motorcycle touring|Touring motor
筋トレ/ジム|Work out/Gym|Nge-gym
運動/スポーツ|Exercise/Sports|Olahraga
ヨガ|Yoga|Yoga
ピラティス|Pilates|Pilates
ダンス|Dance|Menari/Dance
水泳/プール|Swimming|Berenang/Renang
サッカー|Soccer/Football|Sepak bola
フットサル|Futsal|Futsal
野球|Baseball|Bisbol
テニス|Tennis|Tenis
バスケ/バスケットボール|Basketball|Basket
バレー/バレーボール|Volleyball|Voli
バドミントン|Badminton|Bulu tangkis/Badminton
卓球|Table tennis|Tenis meja
ゴルフ|Golf|Golf
スキー|Skiing|Main ski
スケート|Ice skating|Ice skating
マラソン|Marathon|Maraton
サウナ|Sauna|Sauna
温泉|Hot springs/Onsen|Onsen
お風呂/風呂|Take a bath|Mandi berendam
カフェ巡り|Cafe hopping|Keliling kafe
食べ歩き/外食|Eating out|Makan di luar
飲み会/飲みに行く|Go for drinks|Minum bareng teman
友達と遊ぶ/友達と会う|Hang out with friends|Main sama teman
デート|Go on a date|Kencan
家族と過ごす|Time with family|Bareng keluarga
電話|Phone call|Telepon
配信/配信を見る|Watch livestreams|Nonton livestream
カラオケ|Karaoke|Karaoke
美術館|Art museum|Museum seni
水族館|Aquarium|Akuarium
動物園|Zoo|Kebun binatang
遊園地/テーマパーク|Theme park|Taman hiburan
ディズニー/ディズニーランド|Disneyland/Disney|Disneyland
ユニバ/USJ|Universal Studios|Universal Studios
海/ビーチ|The beach/The sea|Pantai
山|The mountains|Gunung
公園|The park|Taman
図書館|The library|Perpustakaan
パチンコ|Pachinko|Pachinko
競馬|Horse racing|Pacuan kuda
まあいっか/まぁいっか/まあいいか/まあいいや/ま、いっか|Oh well|Ya sudahlah
なるほど|I see|Oh, begitu
たしかに/確かに|True|Bener juga
それな|For real|Nah, itu dia
やばい/ヤバい/ヤバイ/やば/やっば|OMG|Gila sih
うける/ウケる/わろた/草/笑える|LOL|Wkwk
まじ/まじで/マジ/マジで/まじか/マジか|Seriously?|Serius?
ほんと/本当/ほんとに/本当に|Really?|Beneran?
すごい/すげー/すごっ|Wow|Keren
かわいい/可愛い|So cute|Lucu banget
おいしい/美味しい/うまい/うまっ|Yummy|Enak
楽しい|This is fun|Seru
疲れた/つかれた|I'm tired|Capek
眠い/ねむい/ねむ|I'm sleepy|Ngantuk
お腹すいた/おなかすいた/お腹空いた/腹減った|I'm hungry|Laper
帰りたい|I want to go home|Pengen pulang
寒い/さむい|It's cold|Dingin
暑い/あつい|It's hot|Panas
面倒くさい/めんどくさい/めんどい/だるい|Can't be bothered|Males banget
無理/むり/ムリ|No way|Nggak bisa
わかる/分かる/わかりみ|I get it|Relate
わからん/わからない/分からない|I don't know|Nggak tahu
知らんけど|But who knows|Tapi nggak tahu deh
ごめん/ごめんね/すみません/すいません|Sorry|Maaf
ありがとう/ありがと|Thank you|Makasih
大丈夫/だいじょうぶ|It's okay|Nggak apa-apa
明日やる/明日から/明日やろう|I'll do it tomorrow|Besok aja
あとでやる/後でやる|I'll do it later|Nanti aja
なんとかなる|It'll work out|Pasti beres
頑張る/がんばる/頑張ろう|I'll do my best|Semangat
とりあえず|For now|Pokoknya
ちょっと待って/待って|Wait|Tunggu
えー/え/えっ|What?|Hah?
おはよう|Good morning|Selamat pagi
お疲れ/お疲れさま/おつかれ/お疲れ様|Good work today|Kerja bagus
一人暮らし/ひとり暮らし|Live alone|Tinggal sendiri
結婚|Get married|Menikah
恋人を作る/彼氏を作る/彼女を作る|Find a partner|Cari pacar
転職|Change jobs|Ganti kerja
就活/就職|Job hunting|Cari kerja
起業|Start a business|Buka usaha
副業|Side job|Kerja sampingan
留学|Study abroad|Kuliah di luar negeri
海外旅行|Travel abroad|Liburan ke luar negeri
国内旅行|Travel within Japan|Liburan dalam negeri
一人旅/ひとり旅|Travel solo|Solo traveling
世界一周|Travel the world|Keliling dunia
英語/英語の勉強/英会話|Learn English|Belajar bahasa Inggris
韓国語|Learn Korean|Belajar bahasa Korea
日本語|Learn Japanese|Belajar bahasa Jepang
インドネシア語|Learn Indonesian|Belajar bahasa Indonesia
プログラミング|Programming|Pemrograman
免許/車の免許/運転免許|Driver's license|SIM
資格/資格を取る|Get certified|Ambil sertifikasi
習い事|Take lessons|Ikut les
早起き|Wake up early|Bangun pagi
早寝早起き|Early to bed & rise|Tidur & bangun awal
禁煙|Quit smoking|Berhenti merokok
禁酒|Quit drinking|Berhenti minum alkohol
断捨離|Declutter|Beres-beres barang
家計簿|Budgeting|Catat keuangan
節約|Save on spending|Berhemat
健康|Health|Kesehatan
お金|Money|Uang
時間|Time|Waktu
友達/友だち/ともだち|Friends|Teman
家族|Family|Keluarga
恋人|Partner|Pacar
彼氏|Boyfriend|Pacar laki-laki
彼女|Girlfriend|Pacar perempuan
お母さん/ママ/母|Mom|Ibu/Mama
お父さん/パパ/父|Dad|Ayah/Papa
子ども/子供|Kids|Anak
赤ちゃん|Baby|Bayi
犬/いぬ/イヌ|Dog|Anjing
猫/ねこ/ネコ|Cat|Kucing
うさぎ/ウサギ|Rabbit|Kelinci
ハムスター|Hamster|Hamster
鳥|Birds/Bird|Burung
ゴキブリ|Cockroaches|Kecoak
蜘蛛/クモ/くも|Spiders|Laba-laba
蛇/ヘビ/へび|Snakes|Ular
幽霊/お化け/おばけ|Ghosts|Hantu
ホラー/ホラー映画/怖い話|Horror|Horor
雷|Thunder|Petir
注射|Injections|Disuntik
歯医者|The dentist|Dokter gigi
病院|The hospital|Rumah sakit
数学|Math|Matematika
満員電車|Packed trains|Kereta penuh
暗い所/暗いところ|The dark|Tempat gelap
狭い所/狭いところ|Tight spaces|Tempat sempit
高い所/高いところ/高所|Heights|Ketinggian
パクチー|Cilantro|Daun ketumbar
ピーマン|Green peppers|Paprika hijau
なす/ナス|Eggplant|Terong
セロリ|Celery|Seledri
わさび|Wasabi|Wasabi
牡蠣/カキ|Oysters|Tiram
人間関係|Relationships|Hubungan sosial
将来/進路|The future|Masa depan
受験|Entrance exams|Ujian masuk
テスト/試験|Exams|Ujian
体重/太った|My weight|Berat badan
肌荒れ|Skin problems|Masalah kulit
肩こり|Stiff shoulders|Bahu pegal
頭痛|Headaches|Sakit kepala
なし/ない/特になし/特にない|Nothing|Nggak ada
全部/ぜんぶ|All of them|Semuanya
ひみつ/秘密/内緒|It's a secret|Rahasia
YouTube/ユーチューブ|YouTube|YouTube
Instagram/インスタ|Instagram|Instagram
TikTok/ティックトック|TikTok|TikTok
X/Twitter/ツイッター|X|X
LINE/ライン|LINE|LINE
Netflix/ネトフリ|Netflix|Netflix
音楽アプリ|Music apps|Aplikasi musik
地図/マップ|Maps|Peta
目覚まし/アラーム|Alarm|Alarm
家の鍵/鍵/かぎ/カギ|Keys|Kunci
リップ/リップクリーム|Lip balm|Lip balm
ヘアゴム|Hair ties|Ikat rambut
ハンカチ|Handkerchief|Saputangan
靴下|Socks|Kaus kaki
手袋|Gloves|Sarung tangan
ペン|Pens/Pen|Pulpen
定期/定期券|Commuter pass|Kartu langganan kereta
リモコン|Remote control|Remote TV
マスク|Masks|Masker
雪|Snow|Salju
雪だるま|Snowmen|Manusia salju
お正月/正月|New Year|Tahun Baru
年末年始|Year-end holidays|Libur akhir tahun
初詣|First shrine visit|Doa tahun baru di kuil
お年玉|New Year's money|Angpau tahun baru
みかんとこたつ|Kotatsu & mandarins|Kotatsu dan jeruk
京都|Kyoto|Kyoto
奈良|Nara|Nara
福岡|Fukuoka|Fukuoka
名古屋|Nagoya|Nagoya
横浜|Yokohama|Yokohama
広島|Hiroshima|Hiroshima
仙台|Sendai|Sendai
金沢|Kanazawa|Kanazawa
箱根|Hakone|Hakone
富士山|Mt. Fuji|Gunung Fuji
日本|Japan|Jepang
海外|Abroad|Luar negeri
インドネシア|Indonesia|Indonesia
バリ/バリ島|Bali|Bali
ジャカルタ|Jakarta|Jakarta
ソウル|Seoul|Seoul
タイ|Thailand|Thailand
バンコク|Bangkok|Bangkok
ベトナム|Vietnam|Vietnam
シンガポール|Singapore|Singapura
マレーシア|Malaysia|Malaysia
フィリピン|Philippines|Filipina
中国|China|Tiongkok
香港|Hong Kong|Hong Kong
インド|India|India
オーストラリア|Australia|Australia
アメリカ|USA|Amerika
ハワイ|Hawaii|Hawaii
ニューヨーク|New York|New York
イギリス|UK|Inggris
ロンドン|London|London
フランス|France|Prancis
パリ|Paris|Paris
イタリア|Italy|Italia
スペイン|Spain|Spanyol
ドイツ|Germany|Jerman
トルコ|Turkey|Turki
ヨーロッパ|Europe|Eropa
春|Spring|Musim semi
夏|Summer|Musim panas
秋|Autumn/Fall|Musim gugur
冬|Winter|Musim dingin
朝|Morning|Pagi
昼|Noon|Siang
夜|Night|Malam
21時/午後9時|9 PM|9 malam
4時/朝4時|4 AM|4 pagi
5時/朝5時|5 AM|5 pagi
朝まで起きてる/寝ない|I stay up all night|Begadang sampai pagi
赤|Red|Merah
青|Blue|Biru
黄色|Yellow|Kuning
緑|Green|Hijau
ピンク|Pink|Pink
紫|Purple|Ungu
黒|Black|Hitam
白|White|Putih
`;

type Index = Record<Lang, Map<string, Record<Lang, string>>>;
let index: Index | undefined;

/** 「やばい！」と「やばい」のような、文の終わりの記号の違いは無視する。 */
const keyOf = (text: string): string => {
  const key = compareKey(text);
  return key.replace(/[!?.。…、~〜]+$/u, '') || key;
};

/** 用意した候補の訳も辞書として使う。初めて訳すときに1回だけ作る。 */
function buildIndex(): Index {
  const result = Object.fromEntries(LANGS.map((lang) => [lang, new Map()])) as Index;
  const add = (spellings: Record<Lang, string[]>): void => {
    const word = Object.fromEntries(LANGS.map((lang) => [lang, spellings[lang][0]!])) as Record<Lang, string>;
    for (const lang of LANGS) {
      for (const text of spellings[lang]) if (!result[lang].has(keyOf(text))) result[lang].set(keyOf(text), word);
    }
  };
  for (const line of WORDS.trim().split('\n')) {
    const [ja, en, id] = line.split('|').map((part) => part.split('/')) as [string[], string[], string[]];
    add({ ja, en, id });
  }
  for (const { choices } of TEMPLATES) {
    choices.ja.forEach((_, i) => add({ ja: [choices.ja[i]!], en: [choices.en[i]!], id: [choices.id[i]!] }));
  }
  return result;
}

/** 自分で入力した言葉を訳す。辞書になければ undefined。 */
export function lookUp(text: string, from: Lang, to: Lang): string | undefined {
  index ??= buildIndex();
  return index[from].get(keyOf(text))?.[to];
}

/** 辞書の行。書き方の確認に使う。 */
export const dictionaryLines = (): string[] => WORDS.trim().split('\n');

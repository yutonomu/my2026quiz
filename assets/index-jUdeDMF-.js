import{C as e,D as t,E as n,_ as r,a as i,d as a,f as o,g as s,h as c,l,m as u,o as d,p as f,x as p,y as m}from"./jst-Caq7TnJx.js";var h=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],ee=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],te=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],ne=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],re=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];function g(e){let t=Array(16).fill(0);for(let n of e)t[n]++;t[0]=0;let n=Array(16).fill(0);for(let e=1;e<16;e++)n[e]=n[e-1]+t[e-1];let r=[];return e.forEach((e,t)=>{e&&(r[n[e]++]=t)}),{count:t,symbol:r}}function ie(e,t){let n=new Uint8Array(t),r=0,i=0,a=0,o=0,s=()=>{throw Error(`inflate`)},c=t=>{for(;o<t;)i>=e.length&&s(),a|=e[i++]<<o,o+=8;let n=a&(1<<t)-1;return a>>>=t,o-=t,n},l=e=>{r>=t&&s(),n[r++]=e},u=e=>{let t=0,n=0,r=0;for(let i=1;i<16;i++){t|=c(1);let a=e.count[i];if(t-a<n)return e.symbol[r+t-n]??s();r+=a,n=n+a<<1,t<<=1}return s()},d=(e,t)=>{for(;;){let i=u(e);if(i<256)l(i);else if(i===256)return;else{let e=i-257,a=(h[e]??s())+c(ee[e]),o=u(t),d=(te[o]??s())+c(ne[o]);d>r&&s();for(let e=0;e<a;e++)l(n[r-d])}}},f=0;for(;!f;){f=c(1);let e=c(2);if(e===0){o=a=0;let e=c(16);(e^c(16))!==65535&&s();for(let t=0;t<e;t++)l(c(8))}else if(e===1)d(g(Array.from({length:288},(e,t)=>t<144?8:t<256?9:t<280?7:8)),g(Array(30).fill(5)));else if(e===2){let e=c(5)+257,t=c(5)+1,n=c(4)+4,r=Array(19).fill(0);for(let e=0;e<n;e++)r[re[e]]=c(3);let i=g(r),a=[];for(;a.length<e+t;){let e=u(i);if(e<16)a.push(e);else{let t=e===16?a[a.length-1]??s():0,n=e===16?3+c(2):e===17?3+c(3):11+c(7);for(let e=0;e<n;e++)a.push(t)}}a.length>e+t&&s(),d(g(a.slice(0,e)),g(a.slice(e)))}else s()}return n.slice(0,r)}var _=[`ja`,`en`,`id`],ae={ja:`日本語`,en:`English`,id:`Bahasa Indonesia`},v=e=>_.includes(e);function oe(e){for(let t of e){let e=t.toLowerCase().split(/[-_]/)[0],n=e===`in`?`id`:e;if(v(n))return n}return`en`}function y(e){"@babel/helpers - typeof";return y=typeof Symbol==`function`&&typeof Symbol.iterator==`symbol`?function(e){return typeof e}:function(e){return e&&typeof Symbol==`function`&&e.constructor===Symbol&&e!==Symbol.prototype?`symbol`:typeof e},y(e)}function se(e,t){if(y(e)!=`object`||!e)return e;var n;if(typeof Symbol<`u`&&(n=e[Symbol.toPrimitive])!==void 0){var r=n.call(e,t||`default`);if(y(r)!=`object`)return r;throw TypeError(`@@toPrimitive must return a primitive value.`)}return(t===`string`?String:Number)(e)}function ce(e,t,n){return(t=function(e){var t=se(e,`string`);return y(t)==`symbol`?t:t+``}(t))in e?Object.defineProperty(e,t,{value:n,enumerable:!0,configurable:!0,writable:!0}):e[t]=n,e}var le=`0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz`;function ue(e){let t=``;for(let n=e;n>0n;n/=62n)t=le[Number(n%62n)]+t;return t||`0`}function de(e){let t=0n;for(let n of e){let e=le.indexOf(n);if(e<0)throw Error(`base62`);t=t*62n+BigInt(e)}return t}var et=e=>e.reduce((e,t)=>e+t,0),tt=class{constructor(){ce(this,`steps`,[])}even(e,t){if(!(e>=0&&e<t))throw Error(`pack`);this.steps.push([e,1,t])}weighted(e,t){this.steps.push([et(t.slice(0,e)),t[e],et(t)])}finish(){let e=0n;for(let[t,n,r]of this.steps.reverse()){let i=BigInt(n);e=e/i*BigInt(r)+e%i+BigInt(t)}return e}},nt=class{constructor(e){ce(this,`state`,void 0),this.state=e}even(e){let t=this.state%BigInt(e);return this.state/=BigInt(e),Number(t)}weighted(e){let t=BigInt(et(e)),n=Number(this.state%t),r=0,i=0;for(;r+e[i]<=n;)r+=e[i++];return this.state=BigInt(e[i])*(this.state/t)+BigInt(n-r),i}get empty(){return this.state===0n}},b,rt;function x(){if(!b||!rt){let e=[];for(let t=176;t<=207;t++)for(let n=161;n<=(t===207?211:254);n++)e.push(t,n);b=Array.from(new TextDecoder(`euc-jp`).decode(new Uint8Array(e))),rt=new Map(b.map((e,t)=>[e,t]))}return{list:b,index:rt}}var it=` abcdefghijklmnopqrstuvwxyz`,at=[120,130,22,20,32,90,10,28,30,72,8,36,38,34,82,45,26,2,52,52,56,44,5,10,2,16,3],ot=`!"#$%&'()*+,-./:;<=>?@[\\]^_\`{|}~`,st=0,ct={hiragana:{id:1,from:12353,size:86},katakana:{id:2,from:12449,size:92},upper:{id:5,from:65,size:26},digit:{id:6,from:48,size:10},emoji:{id:8,from:127744,size:2048},any:{id:9,from:0,size:1114112}},lt=3,ut=4,dt=7,en={ja:[1,28,22,34,4,6,6,2,4,3],latin:[1,1,1,1,40,40,8,2,4,2]},tn=[[],[28,50,3,13,1,1,1,3,1,1],[22,8,62,6,1,1,1,1,1,1],[34,28,3,32,1,1,1,1,1,1],[12,1,1,1,78,3,1,2,1,1],[12,1,1,1,60,22,3,2,1,1],[20,3,3,12,12,2,40,6,1,1],[40,12,8,8,14,8,6,8,3,3],[60,4,4,4,4,2,1,2,20,5],[35,8,8,8,5,3,2,3,8,20]],nn=e=>en[e===`ja`?`ja`:`latin`];function rn(e,t,n){let r=nn(n);for(let n of t){let t=n.codePointAt(0),i=x().index.get(n),a=Object.values(ct).find(({from:e,size:n})=>t>=e&&t<e+n),o=i===void 0?it.includes(n)?ut:ot.includes(n)?dt:a.id:lt;e.weighted(o,r),o===lt?e.even(i,x().list.length):o===ut?e.weighted(it.indexOf(n),at):o===dt?e.even(ot.indexOf(n),32):e.even(t-a.from,a.size),r=tn[o]}e.weighted(st,r)}function an(e,t,n){let r=nn(t),i=``;for(;;){let t=e.weighted(r);if(t===st)return i;if(t===lt)i+=x().list[e.even(x().list.length)];else if(t===ut)i+=it[e.weighted(at)];else if(t===dt)i+=ot[e.even(32)];else{let{from:n,size:r}=Object.values(ct).find(({id:e})=>e===t);i+=String.fromCodePoint(n+e.even(r))}if(i.length>n)throw Error(`too long`);r=tn[t]}}function S(e){let t=e.normalize(`NFC`).replace(/[\p{Cc}\p{Zl}\p{Zp}\p{Zs}]+/gu,` `).replace(/(?!\u200d)[\p{Cf}\p{Cs}\p{Co}\u115f\u1160\u3164\uffa0]/gu,``).replace(/ {2,}/g,` `).trim();return/[^\u200d\ufe0e\ufe0f\s]/u.test(t)?t:``}function C(e){return S(e).normalize(`NFKC`).toLowerCase().replace(/\s/g,``)}function on(e){return new Set(e.map(C)).size!==e.length}function sn(e,t,n,r){let i=(e,t)=>typeof e!=`string`||e.length>t?null:S(e)||null,a=i(t,r.name);if(!a||!Array.isArray(n)||n.length!==p.questions)return null;let o=[];for(let e of n){if(!Array.isArray(e)||e.length!==4)return null;let t=i(e[0],r.question),n=i(e[1],r.choice),a=i(e[2],r.choice),s=i(e[3],r.choice);if(!t||!n||!a||!s||on([n,a,s]))return null;o.push({q:t,a:n,w:[a,s]})}return{lang:e,name:a,questions:o}}function cn(e,t=Math.random){let n=[...e];for(let e=n.length-1;e>0;e--){let r=Math.floor(t()*(e+1));[n[e],n[r]]=[n[r],n[e]]}return n}var ln=({a:e,w:t},n)=>[e,...t][n],un=e=>cn([0,1,2],e),dn=e=>e.filter(e=>e===0).length;function w(e){if(typeof Intl.Segmenter==`function`)for(let{segment:t}of new Intl.Segmenter(`ja`).segment(e))return t;return Array.from(e)[0]??``}var T=(e,t)=>{let n=e=>Object.fromEntries(_.map(t=>[t,e(t)]));return{id:e,text:n(e=>t[e][0].replace(/\|/g,``)),phrases:t.ja[0].split(`|`),choices:n(e=>t[e][1].split(`、`))}},E=[T(25,{ja:[`今年いちばん|高かった|買い物は？`,`スマホ、パソコン、ゲーム機、服、バッグ、旅行`],en:[`My priciest buy this year?`,`Phone、Computer、Game console、Clothes、Bag、A trip`],id:[`Belanja termahalku tahun ini?`,`HP、Laptop、Konsol game、Baju、Tas、Liburan`]}),T(26,{ja:[`今年ハマった|食べ物は？`,`麻辣湯、ドバイチョコ、韓国料理、ラーメン、グミ、アイス`],en:[`Food I got hooked on this year?`,`Malatang、Dubai chocolate、Korean food、Ramen、Gummies、Ice cream`],id:[`Makanan yang bikin ketagihan tahun ini?`,`Malatang、Cokelat Dubai、Makanan Korea、Ramen、Permen gummy、Es krim`]}),T(27,{ja:[`休みの日、|何してる？`,`動画を見てる、ゲーム、寝てる、買い物、散歩、カフェ`],en:[`What do I do on my days off?`,`Watch videos、Play games、Sleep、Go shopping、Take a walk、Go to cafes`],id:[`Kalau libur, aku ngapain?`,`Nonton video、Main game、Tidur、Belanja、Jalan santai、Ke kafe`]}),T(28,{ja:[`口ぐせは？`,`やばい、たしかに、それな、眠い、めんどくさい、おなかすいた`],en:[`What do I always say?`,`OMG、True、For real、I'm sleepy、Can't be bothered、I'm hungry`],id:[`Aku sering bilang apa?`,`Gila sih、Bener juga、Nah, itu dia、Ngantuk、Males banget、Laper`]}),T(29,{ja:[`来年|やりたいことは？`,`旅行、貯金、筋トレ、ダイエット、資格の勉強、推し活`],en:[`What do I want to do next year?`,`Travel、Save money、Work out、Lose weight、Get certified、Follow my faves`],id:[`Tahun depan aku mau apa?`,`Liburan、Nabung、Nge-gym、Diet、Ambil sertifikasi、Dukung idola`]}),T(30,{ja:[`つい頼む|飲み物は？`,`カフェラテ、ミルクティー、コーラ、お茶、レモンサワー、ビール`],en:[`What's my go-to drink?`,`Latte、Milk tea、Cola、Tea、Lemon sour、Beer`],id:[`Minuman yang selalu aku pesan?`,`Kafe latte、Teh susu、Kola、Teh、Lemon sour、Bir`]}),T(31,{ja:[`朝ごはんは|何派？`,`ごはん、パン、ヨーグルト、シリアル、飲み物だけ、食べない`],en:[`What's my usual breakfast?`,`Rice、Bread、Yogurt、Cereal、Just a drink、I skip it`],id:[`Sarapanku biasanya apa?`,`Nasi、Roti、Yogurt、Sereal、Minum saja、Nggak sarapan`]}),T(32,{ja:[`寝るのは|だいたい何時？`,`22時、23時、0時、1時、2時、3時すぎ`],en:[`When do I usually go to bed?`,`10 PM、11 PM、Midnight、1 AM、2 AM、After 3 AM`],id:[`Biasanya aku tidur jam berapa?`,`10 malam、11 malam、12 malam、1 pagi、2 pagi、Lewat 3 pagi`]}),T(33,{ja:[`スマホで|長く見てるのは？`,`動画、SNS、ゲーム、マンガ、ニュース、ネット通販`],en:[`What do I use my phone for most?`,`Videos、Social media、Games、Comics、News、Online shopping`],id:[`Di HP, aku paling lama buka apa?`,`Video、Medsos、Game、Komik、Berita、Belanja online`]}),T(34,{ja:[`カラオケの|1曲目は？`,`流行りの曲、アニソン、ボカロ、K-POP、平成の曲、推しの曲`],en:[`What's my first karaoke song?`,`A current hit、Anime song、Vocaloid、K-pop、90s–2000s hit、My fave's song`],id:[`Lagu pertamaku saat karaoke?`,`Lagu hits、Lagu anime、Vocaloid、K-pop、Lagu 90–2000-an、Lagu idolaku`]}),T(35,{ja:[`実は|ニガテなものは？`,`虫、早起き、電話、人前で話す、人混み、高い所`],en:[`What am I secretly bad with?`,`Bugs、Early mornings、Phone calls、Public speaking、Crowds、Heights`],id:[`Diam-diam, aku nggak kuat sama apa?`,`Serangga、Bangun pagi、Telepon、Bicara di depan umum、Keramaian、Ketinggian`]}),T(36,{ja:[`コンビニで|つい買うのは？`,`グミ、アイス、スイーツ、からあげ、おにぎり、スナック菓子`],en:[`My usual convenience store buy?`,`Gummies、Ice cream、Sweets、Fried chicken、Rice balls、Chips`],id:[`Yang selalu kubeli di minimarket?`,`Permen gummy、Es krim、Kue manis、Ayam goreng、Onigiri、Keripik`]}),T(37,{ja:[`今年を|漢字1字で|表すと？`,`楽、推、忙、金、眠、笑`],en:[`My year in one word?`,`Fun、Faves、Busy、Money、Sleep、Laughter`],id:[`Tahunku dalam satu kata?`,`Seru、Idola、Sibuk、Uang、Tidur、Tawa`]}),T(38,{ja:[`よく使う|絵文字は？`,`😭、‼️、💦、🤣、🥹、🙏`],en:[`What's my most-used emoji?`,`😭、‼️、💦、🤣、🥹、🙏`],id:[`Emoji yang sering kupakai?`,`😭、‼️、💦、🤣、🥹、🙏`]}),T(39,{ja:[`これだけは|譲れない！`,`趣味、推し活、睡眠、美容、おいしいごはん、ひとりの時間`],en:[`What will I never give up?`,`Hobbies、My faves、Sleep、Beauty care、Good food、Time alone`],id:[`Yang nggak bisa aku korbankan?`,`Hobi、Idola、Tidur、Perawatan diri、Makanan enak、Waktu sendiri`]}),T(40,{ja:[`最近いちばん|笑ったのは？`,`友達との会話、ショート動画、お笑い番組、自分の失敗、家族のひとこと、ペット`],en:[`What made me laugh lately?`,`Chatting with friends、Short videos、Comedy shows、My own mistakes、Family remarks、Pets`],id:[`Akhir-akhir ini ketawa karena apa?`,`Ngobrol sama teman、Video pendek、Acara komedi、Ulah sendiri、Celetukan keluarga、Peliharaan`]}),T(41,{ja:[`ラーメンなら|何味？`,`しょうゆ、みそ、塩、とんこつ、家系、担々麺`],en:[`What's my favorite ramen?`,`Soy sauce、Miso、Salt、Tonkotsu、Iekei、Tantanmen`],id:[`Ramen favoritku rasa apa?`,`Shoyu、Miso、Shio、Tonkotsu、Iekei、Tantanmen`]}),T(42,{ja:[`旅行するなら|どこ？`,`北海道、沖縄、東京、大阪、韓国、台湾`],en:[`Where would I go on a trip?`,`Hokkaido、Okinawa、Tokyo、Osaka、Korea、Taiwan`],id:[`Kalau liburan, aku mau ke mana?`,`Hokkaido、Okinawa、Tokyo、Osaka、Korea、Taiwan`]}),T(43,{ja:[`今年|始めたことは？`,`筋トレ、ランニング、投資、ポイ活、推し活、自炊`],en:[`What did I start this year?`,`Working out、Running、Investing、Earning points、Following faves、Cooking`],id:[`Hal baru yang kumulai tahun ini?`,`Nge-gym、Lari、Investasi、Kumpulkan poin、Dukung idola、Masak sendiri`]}),T(44,{ja:[`三日坊主|だったのは？`,`ダイエット、筋トレ、勉強、早起き、ランニング、日記`],en:[`What did I give up right away?`,`Dieting、Working out、Studying、Waking up early、Running、Journaling`],id:[`Apa yang cepat aku tinggalkan?`,`Diet、Nge-gym、Belajar、Bangun pagi、Lari、Menulis diari`]}),T(45,{ja:[`なくしがちな|ものは？`,`傘、イヤホン、スマホ、充電器、カギ、財布`],en:[`What do I keep losing?`,`Umbrella、Earphones、Phone、Charger、Keys、Wallet`],id:[`Barang yang sering kuhilangkan?`,`Payung、Earphone、HP、Charger、Kunci、Dompet`]}),T(46,{ja:[`ストレス|解消法は？`,`寝る、食べる、友達と話す、カラオケ、推し活、ゲーム`],en:[`How do I beat stress?`,`Sleep、Eat、Talk to friends、Karaoke、Enjoy my faves、Play games`],id:[`Caraku menghilangkan stres?`,`Tidur、Makan、Curhat ke teman、Karaoke、Lihat idola、Main game`]}),T(47,{ja:[`冬の|楽しみは？`,`鍋、こたつ、クリスマス、イルミ、温泉、スノボ`],en:[`What do I love about winter?`,`Hot pot、Kotatsu、Christmas、Winter lights、Hot springs、Snowboarding`],id:[`Yang kusuka dari musim dingin?`,`Hot pot、Kotatsu、Natal、Lampu hias、Onsen、Snowboard`]}),T(48,{ja:[`待ち合わせ、|いつ着く？`,`15分前、10分前、5分前、ぴったり、5分遅れ、10分遅れ`],en:[`When do I show up to meet you?`,`15 min early、10 min early、5 min early、Right on time、5 min late、10 min late`],id:[`Kalau janjian, aku datang kapan?`,`15 menit lebih awal、10 menit lebih awal、5 menit lebih awal、Tepat waktu、Telat 5 menit、Telat 10 menit`]}),T(49,{ja:[`自分への|ごほうびは？`,`スイーツ、焼肉、服、推しグッズ、マッサージ、旅行`],en:[`How do I treat myself?`,`Sweets、BBQ、Clothes、Fave merch、A massage、A trip`],id:[`Hadiah untuk diriku sendiri?`,`Makanan manis、Yakiniku、Baju、Merch idola、Pijat、Liburan`]}),T(50,{ja:[`最近の|悩みは？`,`金欠、将来のこと、仕事や勉強、恋愛、寝不足、運動不足`],en:[`What am I worried about lately?`,`Money、The future、Work or school、Love life、Lack of sleep、Lack of exercise`],id:[`Akhir-akhir ini galau soal apa?`,`Uang、Masa depan、Kerja atau kuliah、Cinta、Kurang tidur、Kurang gerak`]})],er=new Map([[1,`今年いちばんお金を使ったものは？`],[2,`今年ハマった食べ物は？`],[3,`今年いちばん行った場所は？`],[4,`今年はじめて挑戦したことは？`],[5,`今年いちばん買ってよかったものは？`],[6,`今年の口ぐせは？`],[7,`今年いちばんうれしかったことは？`],[8,`今年いちばん飲んだものは？`],[9,`今年の休みの日、だいたい何をしてた？`],[10,`今年の自分を漢字1字で表すと？`],[11,`今年よく使った絵文字は？`],[12,`今年いちばん後悔したことは？`],[13,`今年いちばん遠くまで行った場所は？`],[14,`今年よく聴いた音楽は？`],[15,`今年いちばん続いたことは？`],[16,`今年やめたこと・続かなかったことは？`],[17,`今年いちばん笑ったできごとは？`],[18,`今年いちばん泣いたのは、どんなとき？`],[19,`今年いちばんがんばったことは？`],[20,`今年の自分へのごほうびは？`],[21,`今年のお昼ごはん、いちばん多かったのは？`],[22,`今年、だいたい何時に寝てた？`],[23,`今年いちばんなくしたもの・忘れたものは？`],[24,`来年いちばんやりたいことは？`]]),D=[25,26,27,28,29];function O(e){return E.find(t=>t.id===e)}function tr(e,t){var n;return((n=O(e))==null?void 0:n.text[t])??er.get(e)}function nr(e,t){var n;return(n=E.find(n=>n.text[t]===e))==null?void 0:n.id}function rr(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return t&0xffffff}var ir=8,ar=128,or=[12,6,3],sr=[3,2],cr=e=>ue(BigInt(rr(e)%62**3)).padStart(3,`0`);function lr({lang:e,name:t,questions:n}){let r=new tt;r.even(_.indexOf(e),ir),rn(r,S(t),e),n.forEach(({q:t,a:n,w:i},a)=>{var o;let s=S(t),c=function(e,t){var n;return nr(e,t)??((n=[...er].find(([,t])=>t===e))==null?void 0:n[0])}(s,e);r.weighted(c===void 0?2:c===D[a]?0:1,or),c===void 0?rn(r,s,e):c!==D[a]&&r.even(c,ar);let l=(o=O(c??null))==null?void 0:o.choices[e];for(let t of[n,...i].map(S)){let n=(l==null?void 0:l.indexOf(t))??-1;l&&r.weighted(n>=0?0:1,sr),l&&n>=0?r.even(n,l.length):rn(r,t,e)}});let i=`2`+ue(r.finish());return i+cr(i)}var ur=`ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_`;function dr(e){if(e.length%4==1)throw Error(`base64url`);let t=new Uint8Array(Math.floor(e.length*3/4)),n=0,r=0,i=0;for(let a of e){let e=ur.indexOf(a);if(e<0)throw Error(`base64url`);n=(n<<6|e)&65535,(r+=6)>=8&&(r-=8,t[i++]=n>>r&255)}return t}var ei=new Map([[`1`,function(e){let t=e.slice(0,-5);if(t.length<=2||rr(t).toString(36).padStart(5,`0`)!==e.slice(-5))return null;let n=dr(t.slice(2)),r=t[1],i;if(r===`d`)i=ie(n,p.bytes);else if(r===`p`&&n.length<=p.bytes)i=n;else return null;let a=JSON.parse(new TextDecoder(`utf-8`,{fatal:!0}).decode(i));if(!Array.isArray(a)||a.length!==2||!Array.isArray(a[1]))return null;let o=a[1].map(e=>Array.isArray(e)&&typeof e[0]==`number`?[tr(e[0],`ja`),...e.slice(1)]:e);return sn(`ja`,a[0],o,p)}],[`2`,function(e){let t=e.slice(0,-3);if(t.length<2||cr(t)!==e.slice(-3))return null;let n=new nt(de(t.slice(1))),r=_[n.even(ir)];if(!r)return null;let i=an(n,r,m.name),a=D.map(e=>{var t;let i=n.weighted(or),a=i===0?e:i===1?n.even(ar):null,o=a===null?an(n,r,m.question):tr(a,r),s=(t=O(a))==null?void 0:t.choices[r],c=()=>s&&n.weighted(sr)===0?s[n.even(s.length)]:an(n,r,m.choice);return[o,c(),c(),c()]});return n.empty?sn(r,i,a,m):null}]]);function ti(e){var t;let n=((t=/^#?([A-Za-z0-9_-]*)/.exec(e))==null?void 0:t[1])??``,r={ok:!1,reason:`broken`};if(!n||n.length>p.hash)return r;let i=ei.get(n[0]);if(!i)return/^[3-9]/.test(n)?{ok:!1,reason:`version`}:r;try{let e=i(n);return e?{ok:!0,quiz:e}:r}catch{return r}}function ni(e){if(e.startsWith(`2`))return e;let t=ti(e);return t.ok?lr(t.quiz):e}var ri=`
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
`,ii,ai=e=>{let t=C(e);return t.replace(/[!?.。…、~〜]+$/u,``)||t};function oi(){let e=Object.fromEntries(_.map(e=>[e,new Map])),t=t=>{let n=Object.fromEntries(_.map(e=>[e,t[e][0]]));for(let r of _)for(let i of t[r])e[r].has(ai(i))||e[r].set(ai(i),n)};for(let e of ri.trim().split(`
`)){let[n,r,i]=e.split(`|`).map(e=>e.split(`/`));t({ja:n,en:r,id:i})}for(let{choices:e}of E)e.ja.forEach((n,r)=>t({ja:[e.ja[r]],en:[e.en[r]],id:[e.id[r]]}));return e}function si(e,t,n){var r;return ii??(ii=oi()),(r=ii[t].get(ai(e)))==null?void 0:r[n]}function ci(e,t,n,r=()=>void 0){let i=O(nr(e.q,t)??null);if(t===n||!i)return e;let a=e=>i.choices[n][i.choices[t].indexOf(e)],o=[e=>a(e)??r(e,t,n)??e,e=>a(e)??e];for(let t of o){let[r,a,o]=[e.a,...e.w].map(t);if(!on([r,a,o].filter(Boolean)))return{...e,q:i.text[n],a:r,w:[a,o]}}return{...e,q:i.text[n]}}function li(e,t){return{...e,lang:t,questions:e.questions.map(n=>ci(n,e.lang,t,si))}}var ui=`draft2`;function di(e,t){return{t:e,q:O(e).text[t],a:``,w:[``,``]}}function k(e,t){e.set(ui,JSON.stringify(t))}function ea(e){try{let t=JSON.parse(e.get(ui)??`null`);if(!t||!Array.isArray(t.items)||t.items.length!==p.questions)return null;let n=v(t.lang)?t.lang:`ja`,r=(e,t)=>typeof e==`string`?e.slice(0,t):``,i=t.items.map(e=>{var t,i;let a=O(typeof(e==null?void 0:e.t)==`number`?e.t:null);return{t:(a==null?void 0:a.id)??null,q:(a==null?void 0:a.text[n])??r(e==null?void 0:e.q,m.question),a:r(e==null?void 0:e.a,m.choice),w:[r(e==null||(t=e.w)==null?void 0:t[0],m.choice),r(e==null||(i=e.w)==null?void 0:i[1],m.choice)]}});return i.some(e=>!e.q)?null:{lang:n,items:i,name:r(t.name,m.name),hash:typeof t.hash==`string`?t.hash:null,counted:t.counted===!0}}catch{return null}}function A(e){let t=e.items.findIndex(e=>!e.a);return t<0?e.items.length:t}function ta(e,t){var n;return((n=O(e.t))==null?void 0:n.choices[t])??[e.a,...e.w].sort()}function na(e,t,n,r){let i=S(t);return i===e.a?e:{...e,a:i,w:function(e,t,n){let[r,i]=cn(e.filter(e=>C(e)!==C(t)),n);return[r??``,i??``]}(ta(e,n),i,r)}}function ra(e){let t=e.map(C),n=t.findIndex(e=>!e);if(n>=0)return{index:n,problem:`blank`};let r=t.findIndex((e,n)=>t.indexOf(e)!==n);return r>=0?{index:r,problem:`same`}:null}var j=p.questions;function ia(e){return/(さん|ちゃん|くん|さま|様|君|氏|先生|先輩)$/.test(e)?e:`${e}さん`}var aa=(e,t,n)=>r=>r<=1?e:r<=3?t:n,oa={ja:{back:`戻る`,close:`閉じる`,next:`次へ`,done:`完了`,language:`言語`,privacy:`プライバシー`,privacyNotes:[`クイズの中身は保存しません。`,`利用回数だけを外部の回数カウンター（Abacus）で数えています。`,`リンクを知っている人は中身を読めます。`,`本名や連絡先は書かないでください。`,`作りかけのクイズはこの端末に残ります。`],topTitle:[`私のこと、`,`何問わかる？`],topSub:`${n}年の自分を${j}問のクイズに`,create:`友達に出題する`,resume:`続きから`,restart:`最初から`,myQuiz:`作ったクイズ`,seeSample:`見本を見る`,questionNumber:e=>`質問${e}/${j} `,change:`変更`,changeQuestion:`質問を変更`,writeQuestion:`自分で質問を作る`,ownAnswer:`自分で入力`,answer:`答え`,placeholder:e=>`${e}を入力...`,writeTitle:`質問を作る`,question:`質問`,correctAnswer:`正解`,wrongAnswer:e=>`はずれ${e}`,add:`追加`,needQuestion:`質問を入力してください`,sameQuestion:`同じ質問があります`,blank:`答えを入力してください`,same:`同じ答えがあります`,nameTitle:`名前を入力`,name:`名前`,nameHelp:`ニックネームでもOK`,needName:`名前を入力してください`,madeTitle:`クイズが完成しました`,share:`シェア`,edit:`編集`,preview:`プレビュー`,copyLink:[`リンクを`,`コピー`],copied:`リンクをコピーしました`,copyByHand:`リンクを長押ししてコピー`,shareFailed:`シェアできませんでした`,other:`その他`,quizLink:`クイズのリンク`,linkNote:`リンクを知っている人は中身を読めます。`,invite:e=>`${e}の${n}年クイズ、何問わかる？`,resultShare:(e,t)=>`${e}の${n}年クイズ、${j}問中${t}問正解。何問わかる？`,brokenTitle:[`このクイズは`,`ご利用いただけません`],brokenLink:`リンクに問題がある可能性があります。`,brokenVersion:`ページを再読み込みしてください。`,person:ia,yearTitle:e=>[ia(e),`の${n}年`],sample:`見本`,introSub:`3択クイズ 全${j}問`,start:`スタート`,correct:`正解`,wrong:`不正解`,wrongIs:e=>`不正解。正解は${e}`,points:`問正解`,comment:aa(`イマイチ`,`イイネ!`,`最高!`),yourTurn:`次は自分が出題する`,shareResult:`結果をシェア`,review:`答え合わせ`,picked:`選んだ答え：`},en:{back:`Back`,close:`Close`,next:`Next`,done:`Done`,language:`Language`,privacy:`Privacy`,privacyNotes:[`We don’t store what’s in your quiz.`,`We only count visits and clicks, using an outside counter (Abacus).`,`Anyone with the link can read the quiz.`,`Please don’t include your full name or contact details.`,`Unfinished quizzes stay on this device.`],topTitle:[`How well do`,`you know me?`],topSub:`A ${j}-question quiz about your ${n}`,create:`Quiz my friends`,resume:`Continue`,restart:`Start over`,myQuiz:`My quiz`,seeSample:`See an example`,questionNumber:e=>`Question ${e} of ${j} `,change:`Change`,changeQuestion:`Change question`,writeQuestion:`Write my own question`,ownAnswer:`Type my own`,answer:`Answer`,placeholder:e=>`${e}...`,writeTitle:`Write a question`,question:`Question`,correctAnswer:`Correct answer`,wrongAnswer:e=>`Wrong answer ${e}`,add:`Add`,needQuestion:`Please enter a question`,sameQuestion:`You already have this question`,blank:`Please enter an answer`,same:`Two answers are the same`,nameTitle:`What’s your name?`,name:`Name`,nameHelp:`A nickname is fine`,needName:`Please enter a name`,madeTitle:`Your quiz is ready`,share:`Share`,edit:`Edit`,preview:`Preview`,copyLink:[`Copy `,`link`],copied:`Link copied`,copyByHand:`Press and hold the link to copy it`,shareFailed:`Couldn’t share`,other:`More`,quizLink:`Quiz link`,linkNote:`Anyone with the link can read the quiz.`,invite:e=>`${e}’s ${n} quiz: how many can you get?`,resultShare:(e,t)=>`I got ${t}/${j} on ${e}’s ${n} quiz. How many can you get?`,brokenTitle:[`This quiz`,`isn’t available`],brokenLink:`There may be a problem with the link.`,brokenVersion:`Please reload the page.`,person:e=>e,yearTitle:e=>[`${e}’s`,String(n)],sample:`Example`,introSub:`${j} questions, 3 choices each`,start:`Start`,correct:`Correct`,wrong:`Wrong`,wrongIs:e=>`Wrong. The answer is ${e}`,points:` correct`,comment:aa(`Oof`,`Nice!`,`Amazing!`),yourTurn:`Make my own quiz`,shareResult:`Share my score`,review:`See the answers`,picked:`You picked: `},id:{back:`Kembali`,close:`Tutup`,next:`Lanjut`,done:`Selesai`,language:`Bahasa`,privacy:`Privasi`,privacyNotes:[`Isi kuismu tidak kami simpan.`,`Kami hanya menghitung jumlah pemakaian lewat penghitung luar (Abacus).`,`Siapa pun yang punya tautannya bisa membaca isi kuis.`,`Jangan tulis nama lengkap atau kontakmu, ya.`,`Kuis yang belum selesai tersimpan di perangkat ini.`],topTitle:[`Seberapa kenal`,`kamu sama aku?`],topSub:`Jadikan ${n}-mu kuis ${j} soal`,create:`Buat kuis untuk teman`,resume:`Lanjutkan`,restart:`Mulai dari awal`,myQuiz:`Kuisku`,seeSample:`Lihat contoh`,questionNumber:e=>`Pertanyaan ${e} dari ${j} `,change:`Ganti`,changeQuestion:`Ganti pertanyaan`,writeQuestion:`Tulis pertanyaan sendiri`,ownAnswer:`Tulis sendiri`,answer:`Jawaban`,placeholder:e=>`${e}...`,writeTitle:`Tulis pertanyaan`,question:`Pertanyaan`,correctAnswer:`Jawaban benar`,wrongAnswer:e=>`Jawaban salah ${e}`,add:`Tambah`,needQuestion:`Isi pertanyaannya dulu, ya`,sameQuestion:`Pertanyaan ini sudah ada`,blank:`Isi jawabannya dulu, ya`,same:`Ada jawaban yang sama`,nameTitle:`Siapa namamu?`,name:`Nama`,nameHelp:`Nama panggilan juga boleh`,needName:`Isi namamu dulu, ya`,madeTitle:`Kuismu sudah jadi`,share:`Bagikan`,edit:`Edit`,preview:`Pratinjau`,copyLink:[`Salin `,`tautan`],copied:`Tautan disalin`,copyByHand:`Tekan lama tautannya untuk menyalin`,shareFailed:`Gagal membagikan`,other:`Lainnya`,quizLink:`Tautan kuis`,linkNote:`Siapa pun yang punya tautannya bisa membaca isi kuis.`,invite:e=>`Kuis ${n} ${e}: bisa jawab berapa?`,resultShare:(e,t)=>`Aku benar ${t}/${j} di kuis ${n} ${e}. Kamu bisa jawab berapa?`,brokenTitle:[`Kuis ini`,`tidak tersedia`],brokenLink:`Mungkin ada masalah dengan tautannya.`,brokenVersion:`Muat ulang halamannya, ya.`,person:e=>e,yearTitle:e=>[`Tahun ${n}`,e],sample:`Contoh`,introSub:`${j} soal, masing-masing 3 pilihan`,start:`Mulai`,correct:`Benar`,wrong:`Salah`,wrongIs:e=>`Salah. Jawabannya ${e}`,points:` benar`,comment:aa(`Waduh`,`Lumayan!`,`Keren!`),yourTurn:`Buat kuisku sendiri`,shareResult:`Bagikan hasilku`,review:`Lihat jawaban`,picked:`Pilihanmu: `}},sa=`play`;function ca(e,{hash:t,picks:n}){e.set(sa,JSON.stringify({hash:t,picks:n}))}function la(e,t,n,r){return{hash:t,kind:n,quiz:r,orders:r.questions.map(()=>un()),picks:ua(e,t,r.questions.length)}}function ua(e,t,n){try{let r=JSON.parse(e.get(sa)??`null`);if(!r||r.hash!==t||!Array.isArray(r.picks))return[];let i=r.picks;return i.length<=n&&i.every(e=>e===0||e===1||e===2)?i:[]}catch{return[]}}var da={lang:`ja`,name:`みなみ`,questions:[{q:`今年いちばん高かった買い物は？`,a:`パソコン`,w:[`旅行`,`服`]},{q:`今年ハマった食べ物は？`,a:`麻辣湯`,w:[`ドバイチョコ`,`ラーメン`]},{q:`休みの日、何してる？`,a:`寝てる`,w:[`ゲーム`,`カフェ`]},{q:`口ぐせは？`,a:`それな`,w:[`やばい`,`眠い`]},{q:`来年やりたいことは？`,a:`貯金`,w:[`旅行`,`筋トレ`]}]};function eo(e){return{...li(da,e),name:e===`ja`?da.name:`Minami`}}var to=e=>e===`ja`?r:`${r}${e}/`;function no(e,t,n){return`${e}${to(n)}#${t}`}function ro(e){return new URLSearchParams(e.search).get(`notrack`)===`1`&&e.store.set(`notrack`,`1`),e.store.get(`notrack`)===`1`?`notrack`:e.webdriver?`webdriver`:e.origin!==`https://yutonomu.github.io`||!e.pathname.startsWith(`/my2026quiz/`)?`host`:null}var io=[`play_1`,`play_2`,`play_3`,`play_4`],ao=[`make_1`,`make_2`,`make_3`,`make_4`,`make_5`],M=[`pink`,`green`,`orange`,`blue`,`purple`],N=(...e)=>u(`h1`,{tabindex:-1},...e),P=e=>u(`span`,{class:`nb`},e);function F(e){let t=function(e){var t;return((t=E.find(t=>t.text.ja===e))==null?void 0:t.phrases)??[e]}(e);return t.length===1?e:u(`span`,{class:`keep`},...t.flatMap((e,t)=>t?[u(`wbr`),e]:[e]))}var I=e=>u(`span`,{class:`sr`},e);function L(e,t,n,r={}){return u(`button`,{type:`button`,class:t,click:n,...r},...Array.isArray(e)?e:[e])}function R(e,t,n){return L(c(e),`icon-button`,n,{"aria-label":t})}function oo(e,t){return u(`div`,{class:`bars`,"aria-hidden":`true`},...Array.from({length:e},(e,n)=>u(`span`,{class:n<t?`done`:n===t?`now`:``})))}function so(e){return u(`span`,{class:`avatar`,"aria-hidden":`true`},e)}function z(e,t,...n){let r=u(`dialog`,{class:`sheet`,"aria-label":e},u(`div`,{class:`sheet-body`},u(`div`,{class:`sheet-head`},u(`h2`,{tabindex:-1,autofocus:!0},e),R(`close`,t,()=>i())),...n)),i=()=>{typeof r.close==`function`?r.close():r.remove()};return r.addEventListener(`close`,()=>r.remove()),r.addEventListener(`click`,e=>{e.target===r&&i()}),document.body.append(r),typeof r.showModal==`function`?r.showModal():r.setAttribute(`open`,``),{close:i}}var co=280,lo=1e3,B=p.questions,uo=document.getElementById(`app`),V=o(()=>window.localStorage),H=function(e){let t=ro(e)!==null;function n(n){if(!t&&d.includes(n))try{e.send(l(`hit`,s,n,i(e.now())))}catch{}}return{blocked:t,hit:n,visit(r){if(t||!e.store.persistent)return;let a=i(e.now()),o=e.store.get(`firstVisit`);o?o!==a&&e.store.get(`lastReturn`)!==a&&(e.store.set(`lastReturn`,a),n(`return`)):(e.store.set(`firstVisit`,a),n(`visitor`),n(function(e,t){let n=new URLSearchParams(e).get(`s`);return n===`x`?`src_x`:n===`x2`?`src_x2`:n===`x3`?`src_x3`:n===`line`?`src_line`:t||n===`quiz`?`src_quiz`:`src_other`}(e.search,r)),function(e){try{return/^(t\.co|((www|mobile)\.)?(x|twitter)\.com)$/.test(new URL(e).hostname)}catch{return!1}}(e.referrer)&&n(`ref_x`))},opened(t){f(e.store,`opened`).includes(t)||(a(e.store,`opened`,t),n(`open`))},played(t,r){let i=io[r-1],o=`${t}:${r}`;!i||f(e.store,`answered`).includes(t)||f(e.store,`played`).includes(o)||(a(e.store,`played`,o),n(i))},makeStarted(){e.store.set(`makeStep`,`0`),n(`make_start`)},makeStepped(t){let r=e.store.get(`makeStep`);if(r===null||t<=Number(r))return;e.store.set(`makeStep`,String(t));let i=ao[t-1];i&&n(i)},answered(t){f(e.store,`answered`).includes(t)||(a(e.store,`answered`,t),e.store.set(`loopPending`,`1`),n(`answered`))},made(){n(`made`),e.store.get(`loopPending`)===`1`&&(e.store.remove(`loopPending`),n(`loop`))}}}({origin:location.origin,pathname:location.pathname,search:location.search,referrer:document.referrer,webdriver:navigator.webdriver===!0,store:V,now:Date.now,send:function(e){fetch(e,{keepalive:!0,credentials:`omit`,referrerPolicy:`no-referrer`,cache:`no-store`}).catch(()=>void 0)}}),U=null,es=``,ts=0,W,G;function ns(){var t;let n=V.get(`lang`);W=v(n)?n:oe(navigator.languages??[navigator.language]),G=oa[W],document.documentElement.lang=W,document.title=e[W].title,(t=document.querySelector(`meta[name="description"]`))==null||t.setAttribute(`content`,e[W].description)}var rs=()=>W===`ja`?``:` `,is=e=>e.flatMap((e,t)=>t?[rs(),P(e)]:[P(e)]),as=e=>G.yearTitle(e).join(rs());function os(){z(G.language,G.close,u(`ul`,{class:`rows`},..._.map(e=>u(`li`,{},L([ae[e],e===W&&c(`check`)],`row`,()=>{V.set(`lang`,e),ns(),Y()},{lang:e,"aria-current":e===W&&`true`})))))}function ss(){let e=ea(V);return e?(e.hash&&!e.hash.startsWith(`2`)&&A(e)===B&&S(e.name)&&lc(e),function(e,t){return{...e,lang:t,items:e.items.map(n=>ci(n,e.lang,t))}}(e,W)):null}var cs=()=>location.hash.length>1,K=e=>`${e.length}${e.slice(-5)}`,ls=()=>history.state??{view:`top`};function q(e,t=r){history.pushState({...e,depth:(ls().depth??0)+1},``,t),Y()}function J(e){if(ls().depth)return history.back();history.replaceState(e,``,r),Y()}function Y(){window.clearTimeout(ts),function(){for(let e of document.querySelectorAll(`dialog`))e.remove()}();let{view:e,step:t}=ls();if(cs())return nl(t);if(e===`sample`)return il(eo(W),``,`sample`,t);let n=ss();if(e===`top`||!n)return tc(n);let r=A(n);if(e===`make`||e===`write`){let i=Math.min(t??r,r,B-1);return e===`make`?rc(n,i):sc(n,i)}if(r<B)return rc(n,r);if(e===`name`||!n.hash)return cc(n);if(e===`edit`)return dc(n);if(e===`edit-item`)return el(n,Math.min(t??0,B-1));uc(n,n.hash)}function X(e,t,...n){var r,i;let a=es===``;e!==es&&H.hit(`pv`),es=e,document.body.dataset.tone=t,uo.replaceChildren(u(`main`,{class:`screen screen-${e}`},...n)),(r=document.querySelector(`meta[name="theme-color"]`))==null||r.setAttribute(`content`,getComputedStyle(document.body).getPropertyValue(`--tone`).trim()),a||(window.scrollTo(0,0),(i=uo.querySelector(`h1`))==null||i.focus({preventScroll:!0}))}var us=()=>window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;function ds(){k(V,function(e){return{lang:e,items:D.map(t=>di(t,e)),name:``,hash:null,counted:!1}}(W)),H.makeStarted(),q({view:`make`,step:0})}var ec=(e,t=ds)=>L([e,c(`next`)],`btn btn-main`,t);function Z(){return u(`footer`,{},L([c(`globe`),ae[W]],`link`,os,{"aria-label":`${G.language}: ${ae[W]}`}),L(G.privacy,`link`,()=>{z(G.privacy,G.close,u(`ul`,{class:`notes`},...G.privacyNotes.map(e=>u(`li`,{},e))))}))}function tc(t){let n=t!==null&&t.hash===null,r=(t==null?void 0:t.hash)??null;X(`top`,`violet`,u(`p`,{class:`site-name`},e[W].title),u(`div`,{class:`fill`},nc()),u(`div`,{class:`stack`},N(...G.topTitle.flatMap((e,t)=>t?[u(`br`),P(e)]:[P(e)])),u(`p`,{class:`sub`},G.topSub),n?ec(G.resume,()=>{let e=A(t);q(e<B?{view:`make`,step:e}:{view:`name`})}):ec(G.create),n?L(G.restart,`btn btn-sub`,ds):r?L(G.myQuiz,`btn btn-sub`,()=>q({view:`done`})):L(G.seeSample,`btn btn-sub`,()=>q({view:`sample`}))),Z())}function nc(){let{q:e,a:t,w:n}=eo(W).questions[2];return u(`div`,{class:`mock`,"aria-hidden":`true`},u(`span`,{class:`mock-back mock-back-1`}),u(`span`,{class:`mock-back mock-back-2`}),u(`div`,{class:`mock-card`},u(`b`,{},F(e)),...[n[0],t,n[1]].map((e,t)=>u(`span`,{class:t===1?`is-correct`:``},u(`i`,{},t===1?c(`check`):`ABC`[t]),e))))}function rc(e,t){let n=e.items[t],r=ta(n,W),i=n.a!==``&&!r.includes(n.a),a=r=>{e.items[t]=na(n,r,W),e.items[t]!==n&&(e.hash=null),k(V,e),H.makeStepped(t+1),q(t+1<B?{view:`make`,step:t+1}:{view:`name`})},o=r.map(e=>{let t=L(e,`card`,()=>{if(!s.classList.contains(`is-chosen`)){s.classList.add(`is-chosen`);for(let e of o)e.setAttribute(`aria-pressed`,String(e===t));ts=window.setTimeout(()=>a(e),co)}},{"aria-pressed":String(n.a===e)});return t}),s=u(`div`,{class:`cards`},...o);X(`make`,M[t],u(`div`,{class:`bar`},oo(B,t),u(`div`,{class:`bar-row`},R(`back`,G.back,()=>J(t>0?{view:`make`,step:t-1}:{view:`top`})),L([c(`swap`),G.change],`chip`,()=>ac(e,t),{"aria-label":G.changeQuestion}))),u(`div`,{class:`fill`},N(I(G.questionNumber(t+1)),F(n.q))),s,ic(i?n.a:``,a))}function ic(e,n){let r=u(`div`,{class:`own`}),i=(e,i)=>{let a=Q(e,t(W).choice,G.placeholder(G.answer),G.answer);r.replaceChildren(u(`form`,{class:`own-form`,submit:e=>{e.preventDefault(),S(a.value)?n(a.value):a.focus()}},a,u(`button`,{type:`submit`,class:`btn-next`},G.next))),i&&a.focus()};return e?i(e,!1):r.append(L([c(`pen`),G.ownAnswer],`btn btn-sub`,()=>i(``,!0))),r}function Q(e,t,n,r){let i=u(`input`,{type:`text`,maxlength:t,autocomplete:`off`,enterkeyhint:`done`,placeholder:n,"aria-label":r});return i.value=e,i}function ac(e,t){let n=new Set(e.items.map(e=>e.q)),r=z(G.changeQuestion,G.close,u(`ul`,{class:`rows`},...E.filter(({text:e})=>!n.has(e[W])).map(({id:n,text:i})=>u(`li`,{},L(i[W],`row`,()=>{e.items[t]=di(n,W),e.hash=null,k(V,e),r.close(),rc(e,t)}))),u(`li`,{},L([c(`plus`),G.writeQuestion],`row row-add`,()=>q({view:`write`,step:t})))))}function oc(e,t,n,r){let i=u(`p`,{class:`error`,role:`alert`,id:`form-error`}),a=n.fields.map(({label:e,value:t,max:n})=>{let r=Q(t,n,G.placeholder(e),e);return r.setAttribute(`aria-describedby`,`form-error`),r.addEventListener(`input`,()=>{r.removeAttribute(`aria-invalid`),i.textContent=``}),r});X(e,t,u(`div`,{class:`bar`},u(`div`,{class:`bar-row`},R(`back`,G.back,()=>J(n.fallback)))),N(F(n.title)),u(`form`,{class:`panel`,novalidate:!0,submit:e=>{e.preventDefault();let t=r(a.map(e=>S(e.value)));if(!t)return;i.textContent=t.message;let n=a[t.index];n.setAttribute(`aria-invalid`,`true`),n.focus()}},...n.fields.map(({label:e},t)=>u(`label`,{class:`field`},u(`span`,{},e),a[t])),i,u(`button`,{type:`submit`,class:`btn btn-ink`},n.action)))}function sc(e,n){let r=e.items[n],i=t(W),a=r.t===null?r:{q:``,a:``,w:[``,``]};oc(`write`,M[n],{title:G.writeTitle,fields:[{label:G.question,value:a.q,max:i.question},{label:G.correctAnswer,value:a.a,max:i.choice},{label:G.wrongAnswer(1),value:a.w[0],max:i.choice},{label:G.wrongAnswer(2),value:a.w[1],max:i.choice}],action:G.add,fallback:{view:`make`,step:n}},([t=``,r=``,i=``,a=``])=>{if(!t)return{index:0,message:G.needQuestion};if(e.items.some((e,r)=>r!==n&&e.q===t))return{index:0,message:G.sameQuestion};let o=ra([r,i,a]);return o?{index:o.index+1,message:G[o.problem]}:(e.items[n]={t:nr(t,W)??null,q:t,a:r,w:[i,a]},e.hash=null,k(V,e),H.makeStepped(n+1),q(n+1<B?{view:`make`,step:n+1}:{view:`name`}),null)})}function cc(e){let n=Q(e.name,t(W).name,G.name,G.name),r=u(`p`,{class:`error`,role:`alert`,id:`name-error`});n.classList.add(`name-input`),n.setAttribute(`aria-describedby`,`name-help name-error`),n.addEventListener(`input`,()=>{r.textContent=``,e.name=n.value,e.hash=null,k(V,e)}),X(`name`,`violet`,u(`div`,{class:`bar`},u(`div`,{class:`bar-row`},R(`back`,G.back,()=>J({view:`make`,step:B-1})))),u(`form`,{class:`name-form`,novalidate:!0,submit:t=>{t.preventDefault(),S(n.value)?(lc(e),q({view:`done`})):(r.textContent=G.needName,n.focus())}},u(`div`,{class:`fill`},N(G.nameTitle),u(`p`,{class:`sub`,id:`name-help`},G.nameHelp),n,r),u(`button`,{type:`submit`,class:`btn btn-main`},G.done))),n.focus({preventScroll:!0})}function lc(e){let t=lr({lang:e.lang,name:S(e.name),questions:e.items.map(({q:e,a:t,w:n})=>({q:S(e),a:S(t),w:[S(n[0]),S(n[1])]}))});a(V,`mine`,K(t)),e.counted||H.made(),k(V,Object.assign(e,{hash:t,counted:!0}))}function uc(e,t){let n=no(location.origin,t,W);X(`done`,`violet`,u(`div`,{class:`bar`},u(`div`,{class:`bar-row`},R(`close`,G.close,()=>q({view:`top`})))),u(`div`,{class:`fill`},u(`div`,{class:`cover`,"aria-hidden":`true`},oo(B,0),so(w(e.name)),u(`b`,{},as(S(e.name))),u(`span`,{},G.start))),u(`div`,{class:`stack`},N(G.madeTitle),L([c(`share`),G.share],`btn btn-main`,()=>tl(G.invite(S(e.name)),n,()=>H.hit(`share`))),u(`div`,{class:`pair`},L(G.edit,`btn btn-sub`,()=>q({view:`edit`})),L(G.preview,`btn btn-sub`,()=>{U=null,V.remove(`play`),q({view:`quiz`},n)}))),Z())}function dc(e){X(`edit`,`violet`,u(`div`,{class:`bar`},u(`div`,{class:`bar-row`},R(`back`,G.back,()=>J({view:`done`})))),N(G.edit),u(`ul`,{class:`panel rows`},...e.items.map((e,t)=>u(`li`,{},L([u(`span`,{class:`row-text`},u(`small`,{},e.q),e.a),c(`next`)],`row`,()=>q({view:`edit-item`,step:t}))))),L(G.done,`btn btn-main push`,()=>J({view:`done`})))}function el(e,n){let r=e.items[n],i=t(W);oc(`edit-item`,M[n],{title:r.q,fields:[{label:G.correctAnswer,value:r.a,max:i.choice},{label:G.wrongAnswer(1),value:r.w[0],max:i.choice},{label:G.wrongAnswer(2),value:r.w[1],max:i.choice}],action:G.done,fallback:{view:`edit`}},t=>{let i=ra(t);if(i)return{index:i.index,message:G[i.problem]};let[a=``,o=``,s=``]=t;return e.items[n]={...r,a,w:[o,s]},lc(e),J({view:`edit`}),null})}function tl(e,t,n){let r=u(`p`,{class:`toast`,role:`status`}),i=u(`input`,{type:`text`,readonly:!0,class:`manual-link`,"aria-label":G.quizLink});i.value=t,i.hidden=!0;let a=(e,t)=>[u(`span`,{class:`circle`},c(e)),u(`span`,{},...t)],o=(e,t,r)=>u(`a`,{href:r,target:`_blank`,rel:`noopener noreferrer`,class:`share-item`,click:n},...a(e,[t]));async function s(){n();try{await navigator.clipboard.writeText(t),r.textContent=G.copied}catch{i.hidden=!1,i.focus(),i.select(),r.textContent=G.copyByHand}}async function l(){n();try{await navigator.share({text:e,url:t})}catch(e){e.name!==`AbortError`&&(r.textContent=G.shareFailed)}}z(G.share,G.close,u(`div`,{class:`share-row`},W===`ja`?o(`chat`,`LINE`,function(e,t){return`https://line.me/R/share?text=${encodeURIComponent(`${e}
${t}`)}`}(e,t)):o(`chat`,`WhatsApp`,function(e,t){return`https://wa.me/?text=${encodeURIComponent(`${e}
${t}`)}`}(e,t)),o(`pen`,`X`,function(e,t){return`https://x.com/intent/tweet?text=${encodeURIComponent(e)}&url=${encodeURIComponent(t)}`}(e,t)),L(a(`link`,[G.copyLink[0],u(`wbr`),G.copyLink[1]]),`share-item`,()=>void s()),typeof navigator.share==`function`&&L(a(`more`,[G.other]),`share-item`,()=>void l())),i,r,u(`p`,{class:`sheet-note`},G.linkNote))}function nl(e){let t=location.hash.slice(1),n=ti(t);if(!n.ok)return rl(n.reason);let r=f(V,`mine`).includes(K(t));r||H.opened(K(t)),il(li(n.quiz,W),t,r?`mine`:`received`,e)}function rl(e){X(`broken`,`violet`,u(`div`,{class:`fill`},N(...is(G.brokenTitle)),u(`p`,{class:`sub`},e===`version`?G.brokenVersion:G.brokenLink)),ec(G.create),Z())}function $(e,t){q({view:e.kind===`sample`?`sample`:`quiz`,step:t},e.hash?no(``,e.hash,W):r)}function il(e,t,n,r){if(((U==null?void 0:U.hash)!==t||U.kind!==n)&&(U=la(V,t,n,e)),U.quiz=e,r===void 0)return al(U);let i=Math.min(r,U.picks.length);i>=B?sl(U):ol(U,i)}function al(e){let{quiz:t,kind:n,picks:r}=e,i=r.length>0&&r.length<B;X(`intro`,`violet`,u(`div`,{class:`fill`},n!==`received`&&u(`p`,{class:`tag`},n===`sample`?G.sample:G.preview),so(w(t.name)),N(...is(G.yearTitle(t.name))),u(`p`,{class:`sub`},G.introSub)),L(i?G.resume:G.start,`btn btn-main`,()=>{i||(V.remove(`play`),U=la(V,e.hash,n,t)),$(U,i?r.length:0)}),Z())}function ol(e,t){let{quiz:n,orders:r,picks:i,kind:a,hash:o}=e,s=n.questions[t],l=u(`p`,{class:`sr`,role:`status`}),d=L(G.next,`btn btn-main`,()=>$(e,t+1)),f=r[t].map((e,t)=>{let n=u(`i`,{},`ABC`[t]);return{choice:e,mark:n,element:L([n,u(`span`,{},ln(s,e))],`option`,t=>m(e,t))}});function p(){for(let{choice:e,mark:n,element:r}of f){let a=e===0,o=!a&&e===i[t];r.classList.add(a?`is-correct`:o?`is-wrong`:`is-rest`),r.setAttribute(`aria-disabled`,`true`),(a||o)&&n.replaceChildren(c(a?`check`:`close`),I(a?G.correct:G.wrong))}}function m(n,r){i.length>t||(i.push(n),ca(V,e),a===`received`&&(i.length===B?H.answered(K(o)):H.played(K(o),i.length)),p(),l.textContent=n===0?G.correct:G.wrongIs(s.a),r.detail===0||us()?(d.hidden=!1,d.focus()):ts=window.setTimeout(()=>$(e,t+1),lo))}let h=i.length>t;h&&p(),d.hidden=!h;let ee=t>0?n.questions[t-1]:null;X(`question`,M[t],u(`div`,{class:`bar`},oo(B,t),u(`div`,{class:`bar-row`},u(`p`,{class:`who`},so(w(n.name)),u(`b`,{},G.person(n.name))),R(`close`,G.close,()=>$(e)))),u(`div`,{class:`fill`},u(`div`,{class:`sticker`},N(ee&&I(`${i[t-1]===0?G.correct:G.wrongIs(ee.a)}${W===`ja`?`。`:`. `}`),I(`${t+1}/${B} `),F(s.q)),u(`div`,{class:`options`},...f.map(({element:e})=>e)))),u(`div`,{class:`next-slot`},d),l)}function sl(e){let{quiz:t,picks:n,kind:r,hash:i}=e,o=dn(n),s=()=>{let e=ni(i);return r===`mine`&&a(V,`mine`,K(e)),no(location.origin,e,W)},l=u(`section`,{class:`review`},u(`h2`,{tabindex:-1},G.review),u(`ol`,{class:`panel rows`},...t.questions.map((e,t)=>{let r=n[t]===0;return u(`li`,{class:`review-item`},u(`span`,{class:`mark ${r?`is-correct`:`is-wrong`}`},c(r?`check`:`close`),I(r?G.correct:G.wrong)),u(`span`,{class:`row-text`},u(`small`,{},e.q),e.a,!r&&u(`small`,{},I(G.picked),u(`s`,{},ln(e,n[t])))))})),Z());X(`result`,o<=1?`blue`:o<=3?`orange`:`pink`,u(`section`,{class:`result`},N(u(`span`,{class:`result-who`},as(t.name)),u(`span`,{class:`score`},u(`b`,{},String(o)),u(`span`,{},`/${B}`),I(G.points)),u(`span`,{class:`comment`},G.comment(o))),u(`div`,{class:`stack`},r===`mine`?L([c(`share`),G.share],`btn btn-main`,()=>tl(G.invite(t.name),s(),()=>H.hit(`share`))):L(r===`sample`?[G.create,c(`next`)]:G.yourTurn,`btn btn-main`,cl),r===`received`&&L(G.shareResult,`btn btn-sub`,()=>tl(G.resultShare(t.name,o),s(),()=>void 0))),L([G.review,c(`down`)],`link`,()=>{l.scrollIntoView({behavior:us()?`auto`:`smooth`}),l.querySelector(`h2`).focus({preventScroll:!0})})),l)}function cl(){let e=ss();if(!e||e.hash!==null)return ds();let t=A(e);q(t<B?{view:`make`,step:t}:{view:`name`})}H.visit(cs()),location.search&&history.replaceState(history.state,``,cs()?location.pathname+location.hash:r),ns(),window.addEventListener(`popstate`,Y),Y();
# 2026年のわたしクイズ

今年の自分の3択クイズを作って、リンクで友達に送るサイト。
答えは候補から選ぶだけ。入力は名前の1回。

https://yutonomu.github.io/my2026quiz/

## 仕組み

- TypeScript と Vite で作った静的ファイルだけで動く。実行時の依存はない。
- クイズの中身は圧縮して URL の `#` 以降に入れる。`#` 以降はサーバーに送られない。形式は [`src/codec.ts`](src/codec.ts) の先頭に書いてある。
- 正解も URL に入っているので、読み解けば見える。
- 質問と答えの候補は [`src/templates.ts`](src/templates.ts) にある。番号はリンクに入るので、公開後は変えない。
- 年、公開先、計測先の設定は [`src/config.ts`](src/config.ts) にまとめてある。

## 開発

Node.js 22.18 以上と Google Chrome を使う。通しの確認には WebKit も使う（`npx playwright-core install webkit`）。

```sh
npm install
npm run dev            # 手元で動かす
npm test               # 単体テスト
npm run build          # 型の確認と書き出し
npm run e2e            # 書き出した dist/ を Chrome と WebKit で通しで確かめる
npm run e2e -- --live  # 公開版を通しで確かめる
npm run images         # OGP画像とアイコンを描き直す
npm run publish:pages  # dist/ を gh-pages ブランチに置く
```

`npm run e2e` は回数カウンターへの通信を偽の応答に差し替えるので、本番の数字は変わらない。

## 利用回数の計測

回数だけを [Abacus](https://jasoncameron.dev/abacus/) で数えている。送るのは出来事の名前と日付だけで、名前、質問、答え、URL の中身は送らない。

```sh
npm run report            # 日別の回数、合計、判定
npm run report -- --json  # 同じ内容を JSON で
```

数え方の決まりは次のとおり。

| 出来事 | 数えるとき |
| --- | --- |
| `pv` | 画面が切り替わったとき（問題から次の問題への移動は数えない） |
| `visitor` / `return` | そのブラウザの初回訪問／初回と別の日の再訪（1日1回） |
| `make_start` | 作り始めるボタンを押した（続きから開いたときは数えない） |
| `made` | リンクができた（1つのクイズにつき1回。編集しても増えない） |
| `share` | できたクイズを送るボタンを押した（結果の共有は含めない） |
| `open` / `answered` | 送られたクイズを開いた／5問答え終えた（1つのブラウザで同じクイズは1回） |
| `loop` | 答えた人が、そのあと自分のクイズを作り終えた |
| `src_*` | 初回訪問の入口。`?s=x`、`?s=line`、クイズのリンク、その他 |

- 自分が作ったクイズを自分で解いた分と、見本のクイズは `open` と `answered` に入れない。
- localhost などの公開先以外、自動操作のブラウザ、`?notrack=1` を一度付けて開いたブラウザは数えない。
- 保存を禁止したブラウザは初回かどうか分からないので、訪問と入口を数えない。
- 2026-12-22 に作る流れを変えた。`make_start` は、最初の版では名前を入れたときに数えていた。
- Abacus の回数は、最後に使われてから6か月で消える。

最初の版は、タグ `v1` に残してある。

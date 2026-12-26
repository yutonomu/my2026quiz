/**
 * 実際のブラウザ（Chrome と WebKit）で一通り動かす。
 *   npm run e2e            … 公開URLへの通信を dist/ に差し替えて確かめる（公開前）
 *   npm run e2e -- --live  … 公開ずみのサイトをそのまま確かめる
 * どちらも回数カウンターへの通信は偽の応答に差し替えるので、本番の数字は変わらない。
 * WebKit は `npx playwright-core install webkit` で入れる。
 */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { chromium, webkit, type Browser, type BrowserContext, type BrowserContextOptions, type Locator, type Page } from 'playwright-core';
import { decodeQuiz, encodeQuiz } from '../src/codec.ts';
import { ABACUS_NAMESPACE, ABACUS_ORIGIN, BASE_PATH, LAUNCH_DATE, SITE, SITE_ORIGIN, SITE_URL } from '../src/config.ts';
import { EVENTS } from '../src/events.ts';
import type { Lang } from '../src/lang.ts';
import { jstDate } from '../src/jst.ts';
import { MESSAGES } from '../src/messages.ts';
import { DEFAULT_TEMPLATE_IDS, templateById } from '../src/templates.ts';

const live = process.argv.includes('--live');
const shots = new URL(`../.artifacts/v4/${live ? 'live' : 'local'}/`, import.meta.url);
rmSync(shots, { recursive: true, force: true });
mkdirSync(shots, { recursive: true });
const axeSource = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const types: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png' };

const SIZES = {
  '320': { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true },
  // iPhone の Safari で、上下のバーを除いて見える高さ
  '390': { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true },
  pc: { viewport: { width: 1280, height: 800 } },
} satisfies Record<string, BrowserContextOptions>;

interface Session {
  context: BrowserContext;
  page: Page;
  hits: string[];
  errors: string[];
}
interface SessionOptions extends BrowserContextOptions {
  /** true なら、自動操作の印（navigator.webdriver）を外して計測ありの動きを見る */
  counted?: boolean;
  counter?: 'ok' | 'down';
  init?: () => void;
}

async function open(browser: Browser, { counted = false, counter = 'ok', init, ...options }: SessionOptions = {}): Promise<Session> {
  const context = await browser.newContext({ ...SIZES['390'], locale: 'ja-JP', ...options });
  const hits: string[] = [];
  const errors: string[] = [];
  if (!live) {
    await context.route(`${SITE_ORIGIN}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname.replace(BASE_PATH, '').replace(/(^|\/)$/, '$1index.html');
      try {
        const body = readFileSync(new URL(`../dist/${path}`, import.meta.url));
        await route.fulfill({ body, contentType: types[path.split('.').pop()!] ?? 'application/octet-stream' });
      } catch {
        await route.fulfill({ status: 404, body: 'not found' });
      }
    });
  }
  await context.route(`${ABACUS_ORIGIN}/**`, async (route) => {
    hits.push(route.request().url());
    if (counter === 'down') await route.abort('connectionfailed');
    else await route.fulfill({ json: { value: 1 }, headers: { 'access-control-allow-origin': '*' } });
  });
  // 送る先のアプリは開かない。開こうとした URL だけを見る。
  await context.route(/^https:\/\/(line\.me|wa\.me|x\.com)\//, (route) => route.fulfill({ body: 'stub' }));
  await context.addInitScript((value) => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => value });
  }, !counted);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && counter === 'ok' && !inspecting.has(page)) errors.push(message.text());
  });
  page.on('dialog', (dialog) => {
    errors.push(`dialog: ${dialog.message()}`);
    void dialog.dismiss();
  });
  return { context, page, hits, errors };
}

/** 撮影と検査の道具が自分のスタイルを差し込み、CSP に止められたという警告が出る。その間の分は数えない。 */
const inspecting = new WeakSet<Page>();
const events = (hits: string[]): string[] => hits.map((url) => url.split('/').pop()!.replace(/_\d{8}$/, ''));
const byName = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true });
const press = (page: Page, name: string): Promise<void> => byName(page, name).click();
const closeSheet = (page: Page): Promise<void> => page.locator('dialog').getByRole('button', { name: '閉じる' }).click();
const titled = (page: Page, text: string): Promise<void> => page.locator('h1').filter({ hasText: text }).waitFor();
const xLink = async (page: Page): Promise<URL> => new URL((await page.getByRole('link', { name: 'X' }).getAttribute('href'))!);

const QUESTIONS = ['今年いちばん高かった買い物は？', '今年ハマった食べ物は？', '休みの日、何してる？', '口ぐせは？', '来年やりたいことは？'];
/** 前の版（版1）で作られた長いリンク。 */
const MELI =
  '1dNY5NCsIwFITvknVWgn9nKV26EPQQrxGK7UIERUW0YvGvoC1VkNqqhxka6y1MAu6GmW_eG4v1O70u45ZVq3MmbzP5juUpYJzBySDWEEulKzeq8m2Ve8zmVq3B2feRV69QZrEBEwjd-EwCiBHExlBNdW4ayvNJJXJegF6gQxmvQHs4vumlEMUfb2ljAEpAAx1q3FEaFIIMTh4oUhq0MH5gem217urKjXpwKf1hWdz13jT-umP9ePcsF0dm2_YP1dbnw';
const ANSWERS = ['パソコン', 'グミ', '寝てる', 'それな', '旅行'];

/** 1画面に収まるか、はみ出し、押せる大きさ、読み上げとコントラストを確かめて撮る。 */
async function inspect(page: Page, name: string, fits: 'fits' | 'scrolls' = 'fits'): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  inspecting.add(page);
  await page.screenshot({ path: new URL(`${name}.png`, shots).pathname });
  if (fits === 'scrolls') await page.screenshot({ path: new URL(`${name}-full.png`, shots).pathname, fullPage: true });
  const size = await page.evaluate(() => {
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement;
    return { x: scrollWidth - clientWidth, y: scrollHeight - clientHeight };
  });
  assert.equal(size.x, 0, `${name}: 横にはみ出している`);
  if (fits === 'fits') assert.ok(size.y <= 0, `${name}: 1画面に収まらない（${size.y}px）`);
  if (!name.includes('stats')) {
    const text = await page.evaluate(() => document.documentElement.outerHTML);
    assert.doesNotMatch(text, /0円|[¥￥]0|料金|無料|登録/, `${name}: 料金や登録の話が残っている`);
  }
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, input')]
      .filter((element) => element.getBoundingClientRect().height > 0 && element.getBoundingClientRect().height < 40)
      .map((element) => element.textContent),
  );
  assert.deepEqual(small, [], `${name}: 押す所が小さい`);
  await page.evaluate(axeSource); // CSP があるので、スクリプトのタグではなく直接評価する
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe;
    return (await axe.run()).violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
  });
  inspecting.delete(page);
  assert.deepEqual(violations, [], `${name}: アクセシビリティ`);
}

async function make(page: Page, name: string, onEach?: (step: number) => Promise<void>): Promise<void> {
  for (const [step, question] of QUESTIONS.entries()) {
    await titled(page, question);
    await onEach?.(step);
    await press(page, ANSWERS[step]!);
  }
  await titled(page, '名前を入力');
  await onEach?.(5);
  await page.getByLabel('名前', { exact: true }).fill(name);
  await press(page, '完了');
  await titled(page, 'クイズが完成しました');
}

/** シートを開いて、X に渡すリンクから共有する URL を読む。シートは開いたままにする。 */
async function openShare(page: Page): Promise<string> {
  await press(page, 'シェア');
  return (await xLink(page)).searchParams.get('url')!;
}

async function answer(page: Page, answers: string[], onEach?: (step: number, when: 'before' | 'after') => Promise<void>): Promise<void> {
  await press(page, 'スタート');
  for (const [step, choice] of answers.entries()) {
    await page.locator('.bars .done').nth(step - 1).waitFor({ state: step ? 'attached' : 'detached' });
    const option = page.locator('.option:not([aria-disabled])').filter({ hasText: choice }).first();
    await option.waitFor();
    await onEach?.(step, 'before');
    await option.click();
    await onEach?.(step, 'after');
  }
  await page.locator('.score').waitFor();
}

type Test = (browser: Browser, engine: string) => Promise<void>;

/** 作る→シェア→答える→作り返す。画面の大きさごとに全画面を撮る。 */
const fullFlow =
  (size: keyof typeof SIZES): Test =>
  async (browser, engine) => {
    const id = `${engine}-${size}`;
    const { page, hits, errors } = await open(browser, { ...SIZES[size], counted: true });
    await page.goto(SITE_URL);
    await inspect(page, `${id}-01-top`);
    const lines = await page.locator('h1 .nb').evaluateAll((all) => all.map((part) => [part.textContent, part.getClientRects().length, part.getBoundingClientRect().top] as const));
    assert.deepEqual(lines.map(([text, rects]) => [text, rects]), [['私のこと、', 1], ['何問わかる？', 1]]);
    assert.ok(lines[0]![2] < lines[1]![2], '見出しは意味の切れ目で2行になる');
    assert.equal(await page.locator('meta[name=description]').getAttribute('content'), '2026年の自分を5問のクイズにして、友達に出題。');
    await press(page, 'プライバシー');
    await page.getByText('クイズの中身は保存しません。').waitFor();
    await inspect(page, `${id}-02-privacy`);
    await closeSheet(page);
    await press(page, '友達に出題する');
    await make(page, 'たろう', async (step) => {
      await inspect(page, `${id}-03-make-${step + 1}`);
      if (step !== 1) return;
      await press(page, '質問を変更');
      await page.getByText('ラーメンなら何味？').waitFor();
      await inspect(page, `${id}-04-swap`);
      await closeSheet(page);
      await press(page, '自分で入力');
      await inspect(page, `${id}-05-own`);
    });
    await inspect(page, `${id}-06-done`);
    const url = await openShare(page);
    await inspect(page, `${id}-07-share`);
    const decoded = decodeQuiz(new URL(url).hash);
    assert.ok(decoded.ok);
    assert.equal(decoded.quiz.name, 'たろう');
    assert.deepEqual(decoded.quiz.questions.map(({ q }) => q), QUESTIONS);
    assert.deepEqual(decoded.quiz.questions.map(({ a }) => a), ANSWERS);
    const line = (await page.getByRole('link', { name: 'LINE' }).getAttribute('href'))!;
    assert.equal(new URL(line).searchParams.get('text'), `たろうの2026年クイズ、何問わかる？\n${url}`);
    const popup = page.waitForEvent('popup');
    await page.getByRole('link', { name: 'LINE' }).click();
    await (await popup).close();
    await closeSheet(page);
    await press(page, '編集');
    await titled(page, '編集');
    await inspect(page, `${id}-08-edit`);
    await page.getByRole('button', { name: '口ぐせは？' }).click();
    await titled(page, '口ぐせは？');
    await inspect(page, `${id}-09-edit-item`);
    assert.deepEqual(events(hits).filter((event) => event !== 'pv'), ['visitor', 'src_other', 'make_start', 'make_1', 'make_2', 'make_3', 'make_4', 'make_5', 'made', 'share']);

    const friend = await open(browser, { ...SIZES[size], counted: true });
    await friend.page.goto(url);
    await titled(friend.page, 'たろうさんの2026年');
    await inspect(friend.page, `${id}-10-intro`);
    const picks = ANSWERS.map((text, i) => (i === 1 ? decoded.quiz.questions[1]!.w[0] : text));
    await answer(friend.page, picks, async (step, when) => {
      if (step > 1) return;
      if (when === 'before') {
        const attributes = await friend.page.locator('.option').evaluateAll((all) => all.map((element) => element.getAttributeNames().join() + element.className));
        assert.equal(new Set(attributes).size, 1, '答える前は、正解のボタンだけ違うということがない');
        const html = await friend.page.content();
        assert.ok(!html.includes(ANSWERS[step + 1]!), '先の問題の答えが HTML にない');
        await inspect(friend.page, `${id}-11-question-${step + 1}`);
      } else {
        assert.equal(await friend.page.locator('.option.is-correct').innerText().then((text) => text.includes(ANSWERS[step]!)), true);
        assert.equal(await friend.page.locator('.option.is-wrong').count(), step);
        inspecting.add(friend.page);
        await friend.page.waitForTimeout(350); // 色の変わり目を撮らない
        await friend.page.screenshot({ path: new URL(`${id}-12-reveal-${step + 1}.png`, shots).pathname });
        inspecting.delete(friend.page);
      }
    });
    assert.match(await friend.page.locator('h1').innerText().then((text) => text.replace(/\s/g, '')), /^たろうさんの2026年4\/5問正解最高!$/);
    await inspect(friend.page, `${id}-13-result`, 'scrolls');
    const join = await byName(friend.page, '次は自分が出題する').boundingBox();
    assert.ok(join!.y + join!.height <= SIZES[size].viewport.height, '結果の主ボタンが最初の画面に収まる');
    await press(friend.page, '結果をシェア');
    const shared = (await xLink(friend.page)).searchParams.get('text')!;
    assert.equal(shared, 'たろうの2026年クイズ、5問中4問正解。何問わかる？');
    assert.equal((await xLink(friend.page)).searchParams.get('url'), url);
    await closeSheet(friend.page);
    await press(friend.page, '次は自分が出題する');
    await make(friend.page, 'はな');
    assert.deepEqual(events(friend.hits).filter((event) => event !== 'pv'), ['visitor', 'src_quiz', 'open', 'play_1', 'play_2', 'play_3', 'play_4', 'answered', 'make_start', 'make_1', 'make_2', 'make_3', 'make_4', 'make_5', 'made', 'loop']);

    const allowed = new RegExp(`^${ABACUS_ORIGIN}/hit/${ABACUS_NAMESPACE}/(${EVENTS.join('|')})_\\d{8}$`);
    for (const hit of [...hits, ...friend.hits]) assert.match(hit, allowed);
    assert.deepEqual([...errors, ...friend.errors], []);
  };

/** 端末の言語で出る。作ったクイズは、開いた人の言語に訳されて出る。 */
const translated =
  (lang: Exclude<Lang, 'ja'>, locale: string): Test =>
  async (browser, engine) => {
    const m = MESSAGES[lang];
    const id = `${engine}-320-${lang}`;
    const { page, errors } = await open(browser, { ...SIZES['320'], locale });
    const noJapanese = async (where: string): Promise<void> => {
      const text = await page.evaluate(() => document.body.innerText.replace('日本語', ''));
      assert.doesNotMatch(text, /[\u3040-\u30ff\u4e00-\u9fff]/, `${where}: 日本語が残っている`);
    };
    const check = async (name: string, fits?: 'scrolls'): Promise<void> => {
      await inspect(page, `${id}-${name}`, fits);
      await noJapanese(name);
    };
    await page.goto(SITE_URL);
    assert.equal(await page.evaluate(() => document.documentElement.lang), lang);
    assert.equal(await page.title(), SITE[lang].title);
    await check('01-top');
    await press(page, m.privacy);
    await check('02-privacy');
    await page.locator('dialog').getByRole('button', { name: m.close }).click();
    await press(page, m.create);
    for (const [step, templateId] of DEFAULT_TEMPLATE_IDS.entries()) {
      const { text, choices } = templateById(templateId)!;
      await titled(page, text[lang]);
      await check(`03-make-${step + 1}`);
      if (step === 0) {
        await press(page, m.changeQuestion);
        await check('04-swap');
        await page.locator('dialog').getByRole('button', { name: m.close }).click();
      }
      await press(page, choices[lang][0]!);
    }
    await titled(page, m.nameTitle);
    await page.getByLabel(m.name, { exact: true }).fill('Meli');
    await check('05-name');
    await press(page, m.done);
    await titled(page, m.madeTitle);
    await check('06-done');
    await press(page, m.share);
    await check('07-share');
    const url = (await xLink(page)).searchParams.get('url')!;
    assert.ok(url.startsWith(`${SITE_URL}${lang}/#2`) && url.length <= 70, url);
    const whatsapp = new URL((await page.getByRole('link', { name: 'WhatsApp' }).getAttribute('href'))!);
    assert.equal(whatsapp.searchParams.get('text'), `${m.invite('Meli')}\n${url}`);

    // 日本語の端末で開くと日本語で出る。途中で言語を替えても、答えた分は残る。
    const friend = await open(browser);
    await friend.page.goto(url);
    await titled(friend.page, 'Meliさんの2026年');
    await answer(friend.page, DEFAULT_TEMPLATE_IDS.map((templateId) => templateById(templateId)!.choices.ja[0]!));
    await friend.page.getByRole('button', { name: /^言語/ }).click();
    await friend.page.locator(`dialog [lang=${lang}]`).click();
    await friend.page.locator('h1').filter({ hasText: m.yearTitle('Meli')[0]! }).waitFor();
    assert.match(await friend.page.locator('.score').innerText(), /5/);
    assert.ok((await friend.page.locator('.review').innerText()).includes(templateById(25)!.choices[lang][0]!));
    await friend.page.reload();
    await friend.page.locator('h1').filter({ hasText: m.yearTitle('Meli')[0]! }).waitFor();

    // 日本語で作られた、前の版の長いリンクを開く。
    await page.goto('about:blank');
    await page.goto(`${SITE_URL}?s=quiz#${MELI}`);
    await page.locator('h1').filter({ hasText: m.yearTitle('meli')[0]! }).waitFor();
    await check('08-intro');
    await press(page, m.start);
    await titled(page, templateById(25)!.text[lang]);
    for (let step = 0; step < 5; step++) {
      await page.locator('.bars .done').nth(step - 1).waitFor({ state: step ? 'attached' : 'detached' });
      await check(`09-question-${step + 1}`); // 自分で入力した答えも、辞書で訳される
      await page.locator('.option:not([aria-disabled])').first().click();
    }
    await page.locator('.score').waitFor();
    await check('10-result', 'scrolls');
    await press(page, m.shareResult);
    const shared = (await xLink(page)).searchParams.get('url')!;
    assert.ok(shared.length < 110 && shared.includes('#2'), '長いリンクで開いても、送るのは短いリンク');
    assert.deepEqual(decodeQuiz(new URL(shared).hash), decodeQuiz(MELI));
    assert.deepEqual([...errors, ...friend.errors], []);
  };

const tests: Record<string, Test> = {
  '英語（幅320）': translated('en', 'en-US'),
  'インドネシア語（幅320）': translated('id', 'id-ID'),

  '前の版で作ったクイズは、シェアを開くと短いリンクになる': async (browser) => {
    const { page, errors } = await open(browser);
    await page.goto(SITE_URL);
    const decoded = decodeQuiz(MELI);
    assert.ok(decoded.ok);
    const { name, questions } = decoded.quiz;
    const old = { items: questions.map((question, i) => ({ t: DEFAULT_TEMPLATE_IDS[i], ...question })), name, hash: MELI, counted: true };
    await page.evaluate((value) => localStorage.setItem('my2026quiz:draft2', value), JSON.stringify(old));
    await page.reload();
    await press(page, '作ったクイズ');
    const url = await openShare(page);
    assert.ok(url.length < 110, url);
    assert.deepEqual(decodeQuiz(new URL(url).hash), decoded);
    await page.goto(url);
    await page.getByText('プレビュー').waitFor();
    assert.deepEqual(errors, []);
  },

  '通し：幅320': fullFlow('320'),
  '通し：幅390': fullFlow('390'),
  '通し：パソコン': fullFlow('pc'),

  '戻る、続きから、最初から、選び直し': async (browser) => {
    const { page, errors } = await open(browser);
    await page.goto(SITE_URL);
    await press(page, '友達に出題する');
    await titled(page, QUESTIONS[0]!);
    await press(page, 'バッグ');
    await titled(page, QUESTIONS[1]!);
    await press(page, 'グミ');
    await titled(page, QUESTIONS[2]!);
    await page.goBack();
    await titled(page, QUESTIONS[1]!);
    assert.equal(await byName(page, 'グミ').getAttribute('aria-pressed'), 'true', '戻ると選んだ答えが残っている');
    await press(page, '戻る');
    await titled(page, QUESTIONS[0]!);
    await page.goBack();
    await titled(page, '何問わかる？');
    // 閉じて開き直しても続きから。
    await page.goto('about:blank');
    await page.goto(SITE_URL);
    await press(page, '続きから');
    await titled(page, QUESTIONS[2]!);
    await page.reload();
    await titled(page, QUESTIONS[2]!);
    await press(page, '戻る');
    await titled(page, '何問わかる？');
    await press(page, '最初から');
    await titled(page, QUESTIONS[0]!);
    assert.equal(await page.locator('.card[aria-pressed=true]').count(), 0);
    assert.deepEqual(errors, []);
  },

  '自分で入力、質問の変更、自分で質問を作る、編集': async (browser, engine) => {
    const { page, errors } = await open(browser);
    await page.goto(SITE_URL);
    await press(page, '友達に出題する');
    await press(page, '自分で入力');
    await page.getByLabel('答え').fill('カメラ');
    await press(page, '次へ');
    await titled(page, QUESTIONS[1]!);
    await press(page, '質問を変更');
    await press(page, 'ラーメンなら何味？');
    await titled(page, 'ラーメンなら何味？');
    await press(page, 'みそ');
    await titled(page, QUESTIONS[2]!);
    await press(page, '質問を変更');
    await press(page, '自分で質問を作る');
    await titled(page, '質問を作る');
    await press(page, '追加');
    await page.getByText('質問を入力してください').waitFor();
    await page.getByLabel('質問').fill('飼ってる犬の名前は？');
    await page.getByLabel('正解').fill('もち');
    await page.getByLabel('はずれ1').fill('もち');
    await page.getByLabel('はずれ2').fill('きなこ');
    await press(page, '追加');
    await page.getByText('同じ答えがあります').waitFor();
    await inspect(page, `${engine}-390-14-write`);
    await page.getByLabel('はずれ1').fill('あんこ');
    await press(page, '追加');
    await titled(page, QUESTIONS[3]!);
    await press(page, '眠い');
    await titled(page, QUESTIONS[4]!);
    await press(page, '貯金');
    await titled(page, '名前を入力');
    await press(page, '完了');
    await page.getByText('名前を入力してください').waitFor();
    await page.getByLabel('名前', { exact: true }).fill('じぶん');
    await page.keyboard.press('Enter');
    await titled(page, 'クイズが完成しました');
    await press(page, '編集');
    await page.getByRole('button', { name: '口ぐせは？' }).click();
    await page.getByLabel('はずれ1').fill('おはよう');
    await press(page, '完了');
    await titled(page, '編集');
    await press(page, '完了');
    await titled(page, 'クイズが完成しました');
    const decoded = decodeQuiz(new URL(await openShare(page)).hash);
    assert.ok(decoded.ok);
    assert.deepEqual(decoded.quiz.questions.map(({ a }) => a), ['カメラ', 'みそ', 'もち', '眠い', '貯金']);
    assert.equal(decoded.quiz.questions[3]!.w[0], 'おはよう');
    await closeSheet(page);
    // 自分のクイズを解いても、送られたクイズとしては数えない。
    await press(page, 'プレビュー');
    await page.getByText('プレビュー').waitFor();
    assert.deepEqual(errors, []);
  },

  '答える途中の読み込み直しと戻る': async (browser) => {
    const { page, errors } = await open(browser);
    const hash = encodeQuiz({ lang: 'ja', name: 'みお', questions: QUESTIONS.map((q) => ({ q, a: 'あ', w: ['い', 'う'] })) });
    await page.goto(`${SITE_URL}?s=quiz#${hash}`);
    await press(page, 'スタート');
    await page.locator('.option').filter({ hasText: 'あ' }).click();
    await titled(page, QUESTIONS[1]!);
    await page.reload();
    await titled(page, QUESTIONS[1]!);
    await page.goBack();
    await titled(page, QUESTIONS[0]!);
    assert.equal(await page.locator('.option.is-correct').count(), 1, '答えた問題は、答えたまま見える');
    await press(page, '次へ');
    await titled(page, QUESTIONS[1]!);
    await page.goto('about:blank');
    await page.goto(`${SITE_URL}?s=quiz#${hash}`);
    await press(page, '続きから');
    await titled(page, QUESTIONS[1]!);
    assert.deepEqual(errors, []);
  },

  '最初の版のリンクも開ける': async (browser) => {
    const { page, errors } = await open(browser);
    const golden = /const published = '([^']+)'/.exec(readFileSync(new URL('../tests/codec.test.ts', import.meta.url), 'utf8'))![1]!;
    await page.goto(`${SITE_URL}?s=quiz#${golden}`);
    await titled(page, 'たろうさんの2026年');
    await answer(page, ['旅行', 'スパイスカレー', 'もちもち', '明日やる', '🥹']);
    assert.match(await page.locator('.score').innerText(), /5/);
    assert.deepEqual(errors, []);
  },

  '長い文字でもはみ出さない（幅320）': async (browser, engine) => {
    const { page, errors } = await open(browser, SIZES['320']);
    const wide = 'WWWWWWWWWWWWWWWWWWWW';
    const hash = encodeQuiz({
      lang: 'ja',
      name: 'WWWWWWWWWWWW',
      questions: Array.from({ length: 5 }, (_, i) => ({ q: `${'長い質問'.repeat(9)}${i}`, a: wide, w: ['長'.repeat(20), '🥹'.repeat(10)] })),
    });
    await page.goto(`${SITE_URL}?s=quiz#${hash}`);
    await inspect(page, `${engine}-320-15-long-intro`);
    await answer(page, [wide, '長長', wide, '長長', wide], async (step, when) => {
      if (step === 0 && when === 'before') await inspect(page, `${engine}-320-16-long-question`, 'scrolls');
    });
    await inspect(page, `${engine}-320-17-long-result`, 'scrolls');
    assert.deepEqual(errors, []);
  },

  '投稿ごとの入口と、X のリンク元': async (browser) => {
    const { page, hits, errors } = await open(browser, { counted: true });
    await page.goto(`${SITE_URL}?s=x2`, { referer: 'https://t.co/abc' });
    await byName(page, '友達に出題する').waitFor();
    assert.deepEqual(events(hits).sort(), ['pv', 'ref_x', 'src_x2', 'visitor']);
    assert.equal(page.url(), SITE_URL);
    assert.deepEqual(errors, []);
  },

  '数えない条件と、カウンターの停止': async (browser) => {
    const robot = await open(browser);
    await robot.page.goto(SITE_URL);
    await press(robot.page, '友達に出題する');
    await make(robot.page, 'ろぼ');
    assert.deepEqual(robot.hits, []);
    const muted = await open(browser, { counted: true });
    await muted.page.goto(`${SITE_URL}?notrack=1`);
    assert.equal(muted.page.url(), SITE_URL);
    await muted.page.goto(SITE_URL);
    await press(muted.page, '友達に出題する');
    await titled(muted.page, QUESTIONS[0]!);
    assert.deepEqual(muted.hits, []);
    const down = await open(browser, { counted: true, counter: 'down' });
    await down.page.goto(SITE_URL);
    await press(down.page, '友達に出題する');
    await make(down.page, 'おちてる');
    assert.ok(down.hits.length > 0);
    assert.deepEqual(down.errors, []);
  },

  '壊れたリンクと、HTMLに見える文字': async (browser, engine) => {
    const { page, errors } = await open(browser);
    for (const hash of ['1dこわれた', 'x', '1dAAAA', '2abcdef', '%', '<img src=x onerror=alert(1)>']) {
      await page.goto('about:blank');
      await page.goto(`${SITE_URL}?s=quiz#${hash}`);
      await titled(page, 'ご利用いただけません');
    }
    await inspect(page, `${engine}-390-18-broken`);
    await press(page, '友達に出題する');
    await titled(page, QUESTIONS[0]!);
    // 同じタブに別のクイズを貼り付けても切り替わる。
    const nasty = '<img src=x onerror=alert(1)>';
    const hash = encodeQuiz({
      lang: 'ja',
      name: '<b>x</b>',
      questions: Array.from({ length: 5 }, () => ({ q: nasty, a: '<script>alert(1)', w: ['https://example.com', 'javascript:alert(1)'] })),
    });
    await page.evaluate((value) => void (location.hash = value), hash);
    await titled(page, '<b>x</b>さん');
    await answer(page, Array.from({ length: 5 }, () => 'https://example.com'));
    assert.match(await page.locator('.review').innerText(), /<img src=x onerror=alert\(1\)>/);
    assert.equal(await page.locator('main img, main script, main a').count(), 0);
    assert.deepEqual(errors, []);
  },

  '古いブラウザ：圧縮、共有、コピー、保存、dialog が使えなくても動く': async (browser) => {
    const { page, errors } = await open(browser, {
      init: () => {
        for (const name of ['CompressionStream', 'DecompressionStream']) Reflect.deleteProperty(globalThis, name);
        for (const name of ['showModal', 'close']) Reflect.deleteProperty(HTMLDialogElement.prototype, name);
        Reflect.deleteProperty(Intl, 'Segmenter');
        Object.defineProperty(navigator, 'share', { value: undefined });
        Object.defineProperty(navigator, 'clipboard', { value: undefined });
        Object.defineProperty(window, 'localStorage', {
          get: () => {
            throw new DOMException('blocked', 'SecurityError');
          },
        });
      },
    });
    await page.goto(SITE_URL);
    await press(page, '友達に出題する');
    await make(page, 'むかし');
    const link = await openShare(page);
    assert.ok(link.length <= 70, link);
    assert.equal(await byName(page, 'その他').count(), 0);
    await press(page, 'リンクをコピー');
    assert.equal(await page.getByLabel('クイズのリンク').inputValue(), link);
    await closeSheet(page);
    await page.goto('about:blank');
    await page.goto(link);
    await answer(page, ANSWERS);
    assert.match(await page.locator('.score').innerText(), /5/);
    assert.deepEqual(errors, []);
  },

  '共有とコピー': async (browser, engine) => {
    const { page } = await open(browser, {
      init: () => {
        Object.defineProperty(navigator, 'share', { value: async (data: unknown) => void Object.assign(window, { shared: data }) });
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) } });
      },
    });
    await page.goto(SITE_URL);
    await press(page, '友達に出題する');
    await make(page, 'おくる');
    const link = await openShare(page);
    await press(page, 'その他');
    await press(page, 'リンクをコピー');
    await page.getByText('リンクをコピーしました').waitFor();
    await inspect(page, `${engine}-390-19-copied`);
    assert.equal(await page.evaluate(() => (window as unknown as { shared: { url: string } }).shared.url), link);
    assert.equal(await page.evaluate(() => (window as unknown as { copied: string }).copied), link);
  },

  'キーボードだけで見本を解ける。勝手に進まない': async (browser, engine) => {
    const { page } = await open(browser, { ...SIZES.pc });
    // WebKit の Tab は、既定では入力欄だけを回る（macOS の設定と同じ）。Alt を足すとボタンにも止まる。
    const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    const tabTo = async (name: string): Promise<void> => {
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press(tab);
        if ((await page.evaluate(() => document.activeElement?.textContent)) === name) return;
      }
      assert.fail(`Tab で「${name}」に届かない`);
    };
    await page.goto(SITE_URL);
    await tabTo('見本を見る');
    await page.keyboard.press('Enter');
    await titled(page, 'みなみさんの2026年');
    await tabTo('スタート');
    await page.keyboard.press('Enter');
    for (const question of QUESTIONS) {
      await titled(page, question);
      assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1', '問題文から読み上げられる');
      await page.keyboard.press(tab);
      await page.keyboard.press(tab);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1300);
      assert.equal(await page.evaluate(() => document.activeElement?.textContent), '次へ', '正解を見せたまま待つ');
      await page.keyboard.press('Enter');
    }
    await page.locator('.score').waitFor();
    assert.equal(await byName(page, '友達に出題する').count(), 1);
  },

  '動きを減らす設定では、動かず、勝手に進まない': async (browser) => {
    const { page } = await open(browser, { reducedMotion: 'reduce' });
    await page.goto(SITE_URL);
    await press(page, '見本を見る');
    await press(page, 'スタート');
    await page.locator('.option').first().click();
    await page.waitForTimeout(1300);
    await titled(page, QUESTIONS[0]!);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await press(page, '次へ');
    await titled(page, QUESTIONS[1]!);
  },

  '集計の画面': async (browser, engine) => {
    const { page, context, errors, hits } = await open(browser, { viewport: { width: 360, height: 740 } });
    const today = jstDate(Date.now());
    await context.route(`${ABACUS_ORIGIN}/get/**`, async (route) => {
      const url = route.request().url();
      hits.push(url);
      const headers = { 'access-control-allow-origin': '*' };
      if (url.includes('/return_')) return route.fulfill({ status: 500, body: '{}', headers });
      if (url.includes('/src_x_')) return route.fulfill({ status: 404, body: '{"error":"Key not found"}', headers });
      return route.fulfill({ json: { value: url.includes('/pv_') ? 1234 : 12 }, headers });
    });
    // 上限を守るための待ち時間（1回10.5秒）は、ページの時計を進めて飛ばす。
    await page.clock.install();
    await page.goto(`${SITE_URL}stats.html`);
    const finished = page.getByText('一部を取得できませんでした');
    for (let i = 0; i < 20 && !(await finished.isVisible()); i++) {
      await page.waitForTimeout(150);
      await page.clock.fastForward(11_000);
    }
    await finished.waitFor();
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex, nofollow');
    const text = await page.locator('main').innerText();
    for (const part of ['1,234', '取得できず', '仮の数字', '月額費用 0円', '参考', '始めるを押した', 'どこでやめたか', '答える：1問目まで']) assert.ok(text.includes(part), part);
    for (const day of new Set(hits.map((url) => url.slice(-8)))) assert.ok(day >= LAUNCH_DATE && day <= today);
    assert.ok(hits.every((url) => url.includes('/get/')), '集計の画面は回数を増やさない');
    await inspect(page, `${engine}-360-stats`, 'scrolls');
    errors.splice(0); // 500 と 404 の応答は、ブラウザがコンソールに出す
  },
};

const started = Date.now();
const only = process.argv.find((value) => value.startsWith('--only='))?.slice(7);
const browsers = { chrome: await chromium.launch({ channel: 'chrome' }), webkit: await webkit.launch() };
const jobs = Object.entries(browsers).flatMap(([engine, browser]) =>
  Object.entries(tests)
    .filter(([name]) => !only || name.includes(only))
    .map(([name, run]) => async (): Promise<boolean> => {
      try {
        await run(browser, engine);
        console.log(`✔ [${engine}] ${name}`);
        return true;
      } catch (error) {
        console.log(`✖ [${engine}] ${name}\n${(error as Error).stack}`);
        return false;
      }
    }),
);
// 同時に動かしすぎると、重さで時間切れになる。
const results: boolean[] = [];
await Promise.all(
  Array.from({ length: Math.max(4, Math.min(12, availableParallelism() - 2)) }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) results.push(await job());
  }),
);
await Promise.all(Object.values(browsers).map((browser) => browser.close()));
const failed = results.filter((ok) => !ok).length;
console.log(`${results.length - failed} / ${results.length} 件成功（${live ? '公開版' : '手元の dist'}、${Math.round((Date.now() - started) / 1000)}秒）`);
process.exit(failed ? 1 : 0);

/**
 * 実際の Chrome で一通り動かす。
 *   npm run e2e            … 公開URLへの通信を dist/ に差し替えて確かめる（公開前）
 *   npm run e2e -- --live  … 公開ずみのサイトをそのまま確かめる
 * どちらも回数カウンターへの通信は偽の応答に差し替えるので、本番の数字は変わらない。
 */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from 'playwright-core';
import { decodeQuiz, encodeQuiz } from '../src/codec.ts';
import { ABACUS_NAMESPACE, ABACUS_ORIGIN, BASE_PATH, LAUNCH_DATE, SITE_ORIGIN, SITE_URL } from '../src/config.ts';
import { EVENTS } from '../src/events.ts';
import { addDays, jstDate } from '../src/jst.ts';

const live = process.argv.includes('--live');
const shots = new URL(`../.artifacts/${live ? 'live' : 'local'}/`, import.meta.url);
mkdirSync(shots, { recursive: true });
const axeSource = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const types: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png' };

interface Session {
  context: BrowserContext;
  page: Page;
  hits: string[];
  errors: string[];
}
interface SessionOptions extends BrowserContextOptions {
  counter?: 'ok' | 'down';
  init?: () => void;
}

async function open(browser: Browser, { counter = 'ok', init, ...options }: SessionOptions = {}): Promise<Session> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ja-JP', ...options });
  const hits: string[] = [];
  const errors: string[] = [];
  if (!live) {
    await context.route(`${SITE_ORIGIN}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname.replace(BASE_PATH, '') || 'index.html';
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
  await context.route(/^https:\/\/(line\.me|x\.com)\//, (route) => route.fulfill({ body: 'stub' }));
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && counter === 'ok') errors.push(message.text());
  });
  page.on('dialog', (dialog) => {
    errors.push(`dialog: ${dialog.message()}`);
    void dialog.dismiss();
  });
  return { context, page, hits, errors };
}

const events = (hits: string[]): string[] => hits.map((url) => url.split('/').pop()!.replace(/_\d{8}$/, ''));
const press = (page: Page, name: string | RegExp): Promise<void> => page.getByRole('button', { name }).click();
const headingOf = (page: Page): Promise<string> => page.locator('h1').innerText().then((text) => text.replace(/\s/g, ''));

/** 画面ごとに、横のはみ出しと、読み上げ・コントラスト・押せる大きさを確かめて撮る。 */
async function inspect(page: Page, name: string): Promise<void> {
  // 赤ペンの動きが終わってから撮る。
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  await page.screenshot({ path: new URL(`${name}.png`, shots).pathname, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(overflow, 0, `${name}: 横にはみ出している`);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, input, summary')]
      .filter((element) => element.checkVisibility() && element.getBoundingClientRect().height < 44)
      .map((element) => element.textContent),
  );
  assert.deepEqual(small, [], `${name}: 押す所が小さい`);
  // CSP があるので、ページのスクリプトとしてではなく直接評価する。
  await page.evaluate(axeSource);
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe;
    return (await axe.run()).violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
  });
  assert.deepEqual(violations, [], `${name}: アクセシビリティ`);
}

async function fillQuestion(page: Page, answer: string, wrongs?: [string, string]): Promise<void> {
  await page.getByLabel('正解', { exact: true }).fill(answer);
  if (wrongs) {
    await page.getByLabel('はずれ 1').fill(wrongs[0]);
    await page.getByLabel('はずれ 2').fill(wrongs[1]);
  } else {
    await press(page, 'はずれをおまかせで入れる');
  }
}

async function make(page: Page, name: string, onEach?: (step: number) => Promise<void>): Promise<string> {
  await page.getByLabel('なまえ').fill(name);
  await press(page, 'クイズを作る');
  await press(page, 'この5問で作る');
  for (let step = 0; step < 5; step++) {
    await page.getByText(`第${step + 1}問`).first().waitFor();
    await onEach?.(step);
    await fillQuestion(page, `正解${step}`, step % 2 ? [`うそ${step}`, `だまし${step}`] : undefined);
    await press(page, step === 4 ? 'リンクを作る' : '次の問題へ');
  }
  await page.getByText('クイズができました').waitFor();
  return new URL((await page.getByRole('link', { name: 'Xに投稿' }).getAttribute('href'))!).searchParams.get('url')!;
}

async function answer(page: Page, pick: (step: number) => string | RegExp): Promise<void> {
  await press(page, '答える');
  for (let step = 0; step < 5; step++) {
    await page.getByText(`第${step + 1}問`).first().waitFor();
    await page.locator('.choice').filter({ hasText: pick(step) }).first().click();
  }
  await page.getByText('答え合わせ').waitFor();
}

const tests: Record<string, (browsers: { normal: Browser; automated: Browser }) => Promise<void>> = {
  '作る→リンク→答える→作り返す（計測つき、390px）': async ({ normal }) => {
    const maker = await open(normal);
    await maker.page.goto(SITE_URL);
    await inspect(maker.page, '390-01-top');
    await maker.page.getByRole('button', { name: 'クイズを作る' }).click();
    await maker.page.getByText('ニックネームを入れてください').waitFor();

    const link = await make(maker.page, 'たろう', async (step) => {
      if (step === 0) {
        await maker.page.goBack();
        await inspect(maker.page, '390-02-pick');
        await press(maker.page, 'この5問で作る');
        await press(maker.page, '次の問題へ');
        await maker.page.getByText('正解を入れてください').waitFor();
      }
      if (step === 1) {
        await maker.page.getByText('この質問を変える').click();
        await maker.page.getByLabel('自分で質問を書く').fill('今年つけたあだ名は？');
        await press(maker.page, '変える');
        assert.equal(await headingOf(maker.page), '今年つけたあだ名は？');
        assert.equal(await maker.page.getByRole('button', { name: 'はずれをおまかせで入れる' }).count(), 0);
      }
      if (step === 2) {
        // 入力の途中で閉じても消えない。
        await maker.page.getByLabel('正解', { exact: true }).fill('途中まで');
        await maker.page.reload();
        assert.equal(await maker.page.getByLabel('正解', { exact: true }).inputValue(), '途中まで');
        await maker.page.goto('about:blank');
        await maker.page.goto(SITE_URL);
        await inspect(maker.page, '390-03-resume');
        await press(maker.page, '第3問から続ける');
        assert.equal(await maker.page.getByLabel('正解', { exact: true }).inputValue(), '途中まで');
        await press(maker.page, 'はずれをおまかせで入れる');
        await inspect(maker.page, '390-04-edit');
      }
    });
    await inspect(maker.page, '390-05-share');
    assert.match(link, /^https:\/\/yutonomu\.github\.io\/my2026quiz\/\?s=quiz#[A-Za-z0-9_-]+$/);
    const decoded = decodeQuiz(new URL(link).hash);
    assert.ok(decoded.ok);
    assert.equal(decoded.quiz.questions[1]!.q, '今年つけたあだ名は？');

    const lineHref = (await maker.page.getByRole('link', { name: 'LINEで送る' }).getAttribute('href'))!;
    assert.ok(new URL(lineHref).searchParams.get('text')!.endsWith(link));
    const popup = maker.page.waitForEvent('popup');
    await maker.page.getByRole('link', { name: 'LINEで送る' }).click();
    await (await popup).close();
    // 自分のクイズを自分で解いても、回数には入らない。
    await press(maker.page, '自分で解いてみる');
    await maker.page.getByText('これは、あなたが作ったクイズです').waitFor();
    await answer(maker.page, (step) => `正解${step}`);
    assert.deepEqual(events(maker.hits).filter((event) => event !== 'pv'), ['visitor', 'src_other', 'make_start', 'made', 'share']);

    const friend = await open(normal);
    await friend.page.goto(link);
    await inspect(friend.page, '390-06-intro');
    await press(friend.page, '答える');
    const html = await friend.page.content();
    const attributes = await friend.page.locator('.choice').evaluateAll((elements) => elements.map((element) => element.getAttributeNames().join()));
    assert.equal(new Set(attributes).size, 1, '正解のボタンだけ印が違う、ということがない');
    assert.ok(!html.includes('正解1') && !html.includes('data-'), '先の問題の答えが HTML にない');
    await inspect(friend.page, '390-07-question');
    await friend.page.goBack().catch(() => undefined);
    await friend.page.goto(link);
    await answer(friend.page, (step) => (step === 3 ? 'うそ3' : `正解${step}`));
    assert.match(await headingOf(friend.page), /たろうさんクイズの結果4/);
    await inspect(friend.page, '390-08-result');
    const shared = new URL((await friend.page.getByRole('link', { name: 'Xに投稿' }).getAttribute('href'))!).searchParams.get('text')!;
    assert.match(shared, /5問中4問正解/);
    for (const { q, a, w } of decoded.quiz.questions) for (const text of [q, a, ...w]) assert.ok(!shared.includes(text));

    await press(friend.page, '自分のクイズを作って送り返す');
    await friend.page.getByText('たろうさんに送り返そう').waitFor();
    assert.equal(friend.page.url(), SITE_URL);
    await inspect(friend.page, '390-09-reply');
    // 戻ると結果が残っている。
    await friend.page.goBack();
    assert.match(await headingOf(friend.page), /結果4/);
    await friend.page.goForward();
    const back = await make(friend.page, 'はな');
    assert.notEqual(back, link);
    assert.deepEqual(events(friend.hits).filter((event) => event !== 'pv'), ['visitor', 'src_quiz', 'open', 'answered', 'make_start', 'made', 'loop']);

    const allowed = new RegExp(`^${ABACUS_ORIGIN}/hit/${ABACUS_NAMESPACE}/(${EVENTS.join('|')})_\\d{8}$`);
    for (const url of [...maker.hits, ...friend.hits]) assert.match(url, allowed);
    assert.deepEqual([...maker.errors, ...friend.errors], []);
  },

  '幅320pxで、長い文字でもはみ出さない': async ({ automated }) => {
    const { page, errors } = await open(automated, { viewport: { width: 320, height: 568 } });
    await page.goto(SITE_URL);
    await inspect(page, '320-01-top');
    const box = await page.getByRole('button', { name: 'クイズを作る' }).boundingBox();
    assert.ok(box!.y + box!.height <= 568, '最初の画面に「クイズを作る」が収まる');
    await page.getByLabel('なまえ').fill('長い名前の人です長い名前');
    await press(page, 'クイズを作る');
    await inspect(page, '320-02-pick');
    await press(page, 'この5問で作る');
    await inspect(page, '320-03-edit');
    const wide = 'WWWWWWWWWWWWWWWWWWWW';
    const hash = await encodeQuiz({
      name: 'WWWWWWWWWWWW',
      questions: Array.from({ length: 5 }, (_, i) => ({ q: 'Ｗ'.repeat(39) + i, a: wide, w: ['長'.repeat(20), '🥹'.repeat(10)] })),
    });
    await page.goto(`${SITE_URL}?s=quiz#${hash}`);
    await inspect(page, '320-04-intro');
    await press(page, '答える');
    await inspect(page, '320-05-question');
    for (let step = 0; step < 5; step++) {
      await page.getByText(`第${step + 1}問`).first().waitFor();
      await page.locator('.choice').filter({ hasText: step % 2 ? wide : '長長' }).click();
    }
    await page.getByText('答え合わせ').waitFor();
    await inspect(page, '320-06-result');
    assert.deepEqual(errors, []);
  },

  '数えない条件：自動操作のブラウザ、?notrack=1': async ({ normal, automated }) => {
    const robot = await open(automated);
    await robot.page.goto(SITE_URL);
    await make(robot.page, 'ろぼ');
    assert.deepEqual(robot.hits, []);
    const muted = await open(normal);
    await muted.page.goto(`${SITE_URL}?notrack=1`);
    assert.equal(muted.page.url(), SITE_URL);
    await muted.page.goto(SITE_URL);
    await make(muted.page, 'むおん');
    assert.deepEqual(muted.hits, []);
  },

  '壊れたリンクと、知らない版のリンク': async ({ automated }) => {
    const { page, errors } = await open(automated);
    for (const hash of ['1dこわれた', 'x', '1dAAAA', '%', '<img src=x onerror=alert(1)>']) {
      await page.goto('about:blank');
      await page.goto(`${SITE_URL}?s=quiz#${hash}`);
      assert.equal(await headingOf(page), 'クイズを開けませんでした', hash);
    }
    await inspect(page, '390-10-broken');
    await press(page, '自分のクイズを作る');
    await page.getByLabel('なまえ').waitFor();
    // 同じタブに別のクイズを貼り付けても切り替わる。
    const hash = await encodeQuiz({ name: 'べつ', questions: Array.from({ length: 5 }, () => ({ q: '質問', a: 'あ', w: ['い', 'う'] })) });
    await page.evaluate((value) => void (location.hash = value), hash);
    await page.getByText('べつさん').first().waitFor();
    assert.deepEqual(errors, []);
  },

  'URL から来た文字は、HTML としてもリンクとしても働かない': async ({ automated }) => {
    const { page, errors } = await open(automated);
    const hash = await encodeQuiz({
      name: '<b>x</b>',
      questions: Array.from({ length: 5 }, () => ({ q: '<img src=x onerror=alert(1)>', a: '<script>alert(1)', w: ['https://example.com', 'javascript:alert(1)'] })),
    });
    await page.goto(`${SITE_URL}?s=quiz#${hash}`);
    await press(page, '答える');
    assert.equal(await page.locator('h1').innerText(), '<img src=x onerror=alert(1)>');
    for (let step = 0; step < 5; step++) {
      await page.getByText(`第${step + 1}問`).first().waitFor();
      await page.locator('.choice').first().click();
    }
    await page.getByText('答え合わせ').waitFor();
    assert.equal(await page.locator('main img, main script, main a[href*="example.com"], main a[href^="javascript"]').count(), 0);
    assert.deepEqual(errors, []);
  },

  '古いブラウザの代替：圧縮・共有・コピー・保存が使えなくても一通り動く': async ({ automated }) => {
    const { page, errors } = await open(automated, {
      init: () => {
        for (const name of ['CompressionStream', 'DecompressionStream']) Reflect.deleteProperty(globalThis, name);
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
    const link = await make(page, 'むかし');
    assert.match(link, /#1p/);
    assert.equal(await page.getByRole('button', { name: 'ほかのアプリで送る' }).count(), 0);
    await press(page, 'リンクをコピー');
    assert.equal(await page.getByLabel('クイズのリンク').inputValue(), link);
    await page.goto('about:blank');
    await page.goto(link);
    await answer(page, (step) => `正解${step}`);
    assert.match(await headingOf(page), /結果5/);
    await inspect(page, '390-11-perfect');
    assert.deepEqual(errors, []);
  },

  '共有とコピー': async ({ automated }) => {
    const { page, context } = await open(automated, {
      init: () => {
        Object.defineProperty(navigator, 'share', { value: async (data: unknown) => void Object.assign(window, { shared: data }) });
      },
    });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: SITE_ORIGIN });
    await page.goto(SITE_URL);
    const link = await make(page, 'おくる');
    await press(page, 'ほかのアプリで送る');
    assert.equal(await page.evaluate(() => (window as unknown as { shared: { url: string } }).shared.url), link);
    await press(page, 'リンクをコピー');
    await page.getByText('リンクをコピーしました').waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), link);
    await press(page, '答えや質問を直す');
    assert.equal(await page.getByLabel('正解', { exact: true }).inputValue(), '正解0');
  },

  'キーボードだけで見本のクイズを解ける。動きを減らす設定では動かない': async ({ automated }) => {
    const { page } = await open(automated, { reducedMotion: 'reduce', hasTouch: false, isMobile: false });
    await page.goto(SITE_URL);
    const tabTo = async (name: string): Promise<void> => {
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        if ((await page.evaluate(() => document.activeElement?.textContent)) === name) return;
      }
      assert.fail(`Tab で「${name}」に届かない`);
    };
    await tabTo('見本のクイズを解いてみる');
    await page.keyboard.press('Enter');
    await inspect(page, '390-12-sample');
    await tabTo('答える');
    await page.keyboard.press('Enter');
    for (let step = 0; step < 5; step++) {
      await page.getByText(`第${step + 1}問`).first().waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1', '問題文から読み上げられる');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }
    await page.getByText('答え合わせ').waitFor();
    assert.equal(await page.getByRole('button', { name: '自分のクイズを作る' }).count(), 1);
    const animations = await page.evaluate(() => document.getAnimations().length);
    assert.equal(animations, 0);
  },

  '回数カウンターが落ちていても、画面は普通に動く': async ({ normal }) => {
    const { page, hits, errors } = await open(normal, { counter: 'down' });
    await page.goto(SITE_URL);
    await make(page, 'おちてる');
    assert.ok(hits.length > 0);
    assert.deepEqual(errors, []);
  },

  '集計の画面': async ({ automated }) => {
    const { page, context, errors, hits } = await open(automated, { viewport: { width: 360, height: 740 } });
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
    for (const part of ['1,234', '取得できず', '仮の数字', '月額費用 0円', '参考']) assert.ok(text.includes(part), part);
    const asked = new Set(hits.map((url) => url.slice(-8)));
    for (const day of asked) assert.ok(day >= LAUNCH_DATE && day <= today && addDays(day, 0) === day);
    assert.ok(hits.every((url) => url.includes('/get/')), '集計の画面は回数を増やさない');
    await inspect(page, '360-stats');
    errors.splice(0); // 500 と 404 の応答は、ブラウザがコンソールに出す
  },
};

const [normal, automated] = await Promise.all([
  // 計測ありの動きを見るため、自動操作の印（navigator.webdriver）を外したブラウザ。
  chromium.launch({ channel: 'chrome', args: ['--disable-blink-features=AutomationControlled'] }),
  chromium.launch({ channel: 'chrome' }),
]);
const results = await Promise.all(
  Object.entries(tests).map(async ([name, run]) => {
    try {
      await run({ normal, automated });
      console.log(`✔ ${name}`);
      return true;
    } catch (error) {
      console.log(`✖ ${name}\n${(error as Error).stack}`);
      return false;
    }
  }),
);
await Promise.all([normal.close(), automated.close()]);
const failed = results.filter((ok) => !ok).length;
console.log(`${results.length - failed} / ${results.length} 件成功（${live ? '公開版' : '手元の dist'}）`);
process.exit(failed ? 1 : 0);

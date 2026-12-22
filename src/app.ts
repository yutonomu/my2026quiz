import './style.css';
import { decodeQuiz, encodeQuiz } from './codec.ts';
import { BASE_PATH, LIMITS, SITE_TITLE, YEAR } from './config.ts';
import { check, h, hanamaru, maru, type Child } from './dom.ts';
import {
  blankItem,
  checkItem,
  clearDraft,
  draftToQuiz,
  itemFromTemplate,
  loadDraft,
  newDraft,
  saveDraft,
  type Draft,
  type DraftItem,
  type FieldName,
} from './draft.ts';
import { callName, choicesOf, cleanText, compareKey, scoreComment, scoreQuiz, shuffle, type Quiz } from './quiz.ts';
import { SAMPLE_HINTS, SAMPLE_QUIZ } from './sample.ts';
import { inviteText, lineShareUrl, quizUrl, resultText, xShareUrl } from './share.ts';
import { addToList, createStore, readList } from './storage.ts';
import { templateById, TEMPLATES } from './templates.ts';
import { createTracker, sendHit } from './track.ts';

type View = 'top' | 'start' | 'pick' | 'edit' | 'share' | 'sample';
interface Route {
  view: View;
  step?: number;
}
type PlayKind = 'sample' | 'mine' | 'received';
interface Play {
  hash: string;
  kind: PlayKind;
  quiz: Quiz;
  choices: string[][];
  picks: string[];
  phase: 'intro' | 'questions' | 'result';
}

const root = document.getElementById('app')!;
const store = createStore(() => window.localStorage);
const tracker = createTracker({
  origin: location.origin,
  pathname: location.pathname,
  search: location.search,
  webdriver: navigator.webdriver === true,
  store,
  now: Date.now,
  send: sendHit,
});

let play: Play | null = null;
/** 答えた相手の呼び名。作り返すときの案内に使う（保存も送信もしない）。 */
let replyTo: string | null = null;
let shownScreen = '';

/* ---------- 画面の切り替え ---------- */

const hasHash = (): boolean => location.hash.length > 1;

function currentRoute(): Route {
  const state = history.state as Route | null;
  return state?.view ? state : { view: 'top' };
}

function go(route: Route, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](route, '', BASE_PATH);
  render();
}

function render(): void {
  if (hasHash()) return renderReceived();
  const { view, step } = currentRoute();
  if (view === 'sample') return renderSample();
  if (view === 'share') return renderShare();
  if (view === 'start') return renderStart(true);
  if (view === 'pick' || view === 'edit') {
    const draft = loadDraft(store);
    if (!draft) return renderStart(false);
    return view === 'pick' ? renderPick(draft) : renderEdit(draft, Math.min(step ?? draft.step, LIMITS.questions - 1));
  }
  renderStart(false);
}

/** 1画面分を差し替える。screen が変わったときだけ「画面の表示」を数える。 */
function show(screen: string, ...children: Child[]): void {
  const first = shownScreen === '';
  if (screen !== shownScreen) tracker.hit('pv');
  shownScreen = screen;
  const main = h('main', { class: `screen screen-${screen}` }, ...children);
  root.replaceChildren(...(screen === 'top' ? [main] : [siteHeader(), main]), siteFooter());
  if (first) return;
  window.scrollTo(0, 0);
  main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
}

const heading = (...children: Child[]): HTMLElement => h('h1', { tabindex: -1 }, ...children);
/** 途中で改行させたくないまとまり */
const nb = (text: string): HTMLElement => h('span', { class: 'nb' }, text);

function button(label: Child, className: string, onclick: () => void, props = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: className, click: onclick, ...props }, label);
}

function siteHeader(): HTMLElement {
  return h(
    'header',
    { class: 'site-header' },
    h(
      'a',
      {
        href: BASE_PATH,
        click: (event) => {
          event.preventDefault();
          go({ view: 'top' });
        },
      },
      SITE_TITLE,
    ),
  );
}

function siteFooter(): HTMLElement {
  return h(
    'footer',
    { class: 'site-footer' },
    h(
      'details',
      {},
      h('summary', {}, 'このサイトについて'),
      h('p', {}, 'クイズの中身は保存しません。利用回数だけを、外部の回数カウンター（Abacus）で数えています。'),
      h(
        'p',
        {},
        '名前・質問・答えは、リンクの文字の中に入っています。リンクを知っている人は中身を読めるので、本名や住所、連絡先は書かないでください。',
      ),
      h('p', {}, '作りかけのクイズは、お使いのブラウザの中にだけ残ります。登録も料金も広告もありません。'),
    ),
  );
}

/* ---------- トップ・名前の入力 ---------- */

function renderStart(reply: boolean): void {
  const draft = loadDraft(store);
  const unfinished = draft !== null && draft.hash === null;
  const lastHash = store.get('lastHash');

  const intro: Child[] = reply
    ? [
        heading('こんどは、', nb('あなたの番')),
        h(
          'p',
          { class: 'lead' },
          replyTo ? `あなたの${YEAR}年クイズを作って、${replyTo}に送り返そう。` : `あなたの${YEAR}年クイズを作ろう。`,
        ),
      ]
    : [
        h('p', { class: 'paper-label' }, h('span', {}, SITE_TITLE), h('span', {}, '全5問')),
        heading(nb('わたしの'), nb(`${YEAR}年、`), nb('どれだけ'), nb('知ってる？')),
        h('p', { class: 'lead' }, '今年の自分の3択クイズを作って、', nb('友だちに送ろう。')),
      ];

  show(
    reply ? 'start' : 'top',
    h(
      'section',
      { class: 'paper' },
      ...intro,
      unfinished ? resumeBox(draft) : nameForm(draft?.name ?? ''),
      h('p', { class: 'facts' }, nb('登録なし'), nb('無料'), nb('広告なし'), nb('1〜2分で完成')),
    ),
    lastHash !== null &&
      h(
        'section',
        { class: 'sub-action' },
        button('前に作ったクイズを送る', 'btn btn-plain', () => go({ view: 'share' })),
      ),
    !reply && samplePreview(),
  );
}

function nameForm(initial: string): HTMLElement {
  const error = h('p', { class: 'error', id: 'name-error', role: 'alert' });
  const input = h('input', {
    id: 'name',
    type: 'text',
    maxlength: LIMITS.name,
    autocomplete: 'off',
    enterkeyhint: 'go',
    placeholder: '例：たろう',
    'aria-describedby': 'name-help name-error',
  });
  input.value = initial;
  return h(
    'form',
    {
      class: 'name-form',
      novalidate: true,
      submit: (event) => {
        event.preventDefault();
        const name = cleanText(input.value);
        if (!name) {
          error.textContent = 'ニックネームを入れてください。';
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          return;
        }
        saveDraft(store, newDraft(name));
        tracker.hit('make_start');
        go({ view: 'pick' });
      },
    },
    h('label', { for: 'name' }, 'なまえ'),
    input,
    h('p', { class: 'help', id: 'name-help' }, 'ニックネームでOK（12文字まで）'),
    error,
    h('button', { type: 'submit', class: 'btn btn-main' }, 'クイズを作る'),
  );
}

function resumeBox(draft: Draft): HTMLElement {
  return h(
    'div',
    { class: 'resume' },
    h('p', {}, `「${draft.name}」の作りかけのクイズがあります。`),
    button(draft.picked ? `第${draft.step + 1}問から続ける` : '続きから作る', 'btn btn-main', () =>
      go(draft.picked ? { view: 'edit', step: draft.step } : { view: 'pick' }),
    ),
    button('消して、はじめから作る', 'btn btn-text', () => {
      clearDraft(store);
      render();
    }),
  );
}

function samplePreview(): HTMLElement {
  const question = SAMPLE_QUIZ.questions[0]!;
  return h(
    'section',
    { class: 'preview' },
    h('h2', {}, 'こんなクイズが届きます'),
    h(
      'div',
      { class: 'preview-card' },
      h('p', { class: 'preview-q' }, `${callName(SAMPLE_QUIZ.name)}が${question.q}`),
      h('ul', {}, ...[question.w[0], question.a, question.w[1]].map((choice) => h('li', {}, choice))),
    ),
    button('見本のクイズを解いてみる', 'btn btn-plain', () => {
      play = null;
      go({ view: 'sample' });
    }),
    h(
      'ol',
      { class: 'steps' },
      h('li', {}, h('b', {}, '作る'), '質問を5つ選んで、答えを入れる'),
      h('li', {}, h('b', {}, '送る'), 'できたリンクを友だちに送る'),
      h('li', {}, h('b', {}, '答え合わせ'), '何問わかったか、点数が出る'),
    ),
  );
}

/* ---------- 作る：質問を選ぶ ---------- */

function renderPick(draft: Draft): void {
  let items: DraftItem[] = [...draft.items];
  // 自由な質問は、外しても選び直せるよう一覧に残しておく。
  const customs: DraftItem[] = items.filter((item) => item.t === null);
  const list = h('div', { class: 'pick-list' });
  const status = h('p', { class: 'pick-status', role: 'status' });
  const next = button('この5問で作る', 'btn btn-main', confirm);
  const customInput = h('input', {
    id: 'custom',
    type: 'text',
    maxlength: LIMITS.question,
    autocomplete: 'off',
    enterkeyhint: 'done',
    placeholder: '例：今年つけたあだ名は？',
  });

  function draw(message?: string): void {
    const rest = LIMITS.questions - items.length;
    status.textContent = message ?? (rest > 0 ? `あと${rest}問えらんでください` : '5問えらびました');
    next.classList.toggle('is-off', rest > 0);
    list.replaceChildren(
      ...[...customs, ...TEMPLATES.map((template) => itemFromTemplate(template.id))].map((candidate) => {
        const selected = items.some((item) => item.q === candidate.q);
        return button(
          candidate.q,
          'pick',
          () => {
            if (selected) items = items.filter((item) => item.q !== candidate.q);
            else if (items.length < LIMITS.questions) {
              items = [...items, draft.items.find((item) => item.q === candidate.q) ?? candidate];
            } else {
              return draw('5問までです。先にどれかを外してください');
            }
            draw();
            focusPick(candidate.q);
          },
          { 'aria-pressed': String(selected) },
        );
      }),
    );
  }

  function focusPick(question: string): void {
    for (const element of list.querySelectorAll('button')) {
      if (element.textContent === question) element.focus({ preventScroll: true });
    }
  }

  function confirm(): void {
    if (items.length < LIMITS.questions) return draw();
    const firstBlank = items.findIndex((item) => checkItem(item) !== null);
    const step = Math.max(firstBlank, 0);
    saveDraft(store, { ...draft, items, picked: true, step, hash: null });
    go({ view: 'edit', step });
  }

  show(
    'pick',
    heading('質問を5つえらぶ'),
    h('p', { class: 'lead' }, 'このままでも、入れかえてもOK。'),
    h(
      'div',
      { class: 'row' },
      button('おまかせで選び直す', 'btn btn-small', () => {
        items = shuffle(TEMPLATES)
          .slice(0, LIMITS.questions)
          .map(({ id }) => draft.items.find((item) => item.t === id) ?? itemFromTemplate(id));
        draw('おまかせで5問えらびました');
      }),
    ),
    list,
    h(
      'form',
      {
        class: 'custom-form',
        submit: (event) => {
          event.preventDefault();
          const question = cleanText(customInput.value);
          if (!question) return draw('質問を書いてから「追加」を押してください');
          if (items.some((item) => item.q === question)) return draw('その質問は、もう選んでいます');
          if (items.length >= LIMITS.questions) return draw('5問までです。先にどれかを外してください');
          const template = TEMPLATES.find((candidate) => candidate.text === question);
          const item = template ? itemFromTemplate(template.id) : blankItem(null, question);
          if (!template && !customs.some((custom) => custom.q === question)) customs.unshift(item);
          items = [...items, item];
          customInput.value = '';
          draw();
        },
      },
      h('label', { for: 'custom' }, '自分で質問を書く'),
      h('div', { class: 'inline' }, customInput, h('button', { type: 'submit', class: 'btn btn-small' }, '追加')),
    ),
    h('div', { class: 'sticky' }, status, next),
  );
  draw();
}

/* ---------- 作る：答えを入れる ---------- */

function renderEdit(draft: Draft, step: number): void {
  const item = draft.items[step]!;
  const template = templateById(item.t);
  const isLast = step === LIMITS.questions - 1;
  draft.step = step;
  draft.picked = true;
  if (draft.hash === null) saveDraft(store, draft);

  const error = h('p', { class: 'error', id: 'edit-error', role: 'alert' });
  const inputs = {} as Record<FieldName, HTMLInputElement>;
  const save = (): void => {
    // 直したら、前にできたリンクとは別のクイズになる。
    draft.hash = null;
    saveDraft(store, draft);
  };

  const field = (name: FieldName, label: string, placeholder: string, mark: SVGSVGElement): HTMLElement => {
    const input = h('input', {
      id: `field-${name}`,
      type: 'text',
      maxlength: LIMITS.choice,
      autocomplete: 'off',
      enterkeyhint: 'next',
      placeholder,
      'aria-describedby': 'edit-error',
      input: () => {
        item[name] = input.value;
        input.removeAttribute('aria-invalid');
        error.textContent = '';
        save();
      },
      keydown: (event) => {
        // 確定前の変換中の Enter では動かさない。
        const { key, isComposing } = event as KeyboardEvent;
        const following = name === 'a' ? inputs.w1 : name === 'w1' ? inputs.w2 : null;
        if (key !== 'Enter' || isComposing || !following || following.value) return;
        event.preventDefault();
        following.focus();
      },
    });
    input.value = item[name];
    inputs[name] = input;
    return h('div', { class: `field field-${name}` }, h('label', { for: input.id }, mark, label), input);
  };

  function fillWrongs(): void {
    const suggestions = template?.wrongs ?? [];
    // 自分で書いたはずれは消さない。空欄と、おまかせで入れた分だけ入れかえる。
    const targets = (['w1', 'w2'] as const).filter((name) => !cleanText(item[name]) || suggestions.includes(item[name]));
    const used = new Set([item.a, item.w1, item.w2].map(compareKey));
    const candidates = shuffle(suggestions.filter((text) => !used.has(compareKey(text))));
    for (const name of targets) {
      const text = candidates.pop();
      if (!text) break;
      item[name] = text;
      inputs[name].value = text;
      inputs[name].removeAttribute('aria-invalid');
    }
    error.textContent = targets.length === 0 ? 'はずれは2つとも入力ずみです。' : '';
    save();
  }

  async function submit(event: Event): Promise<void> {
    event.preventDefault();
    const problem = checkItem(item);
    if (problem) {
      error.textContent = problem.message;
      inputs[problem.field].setAttribute('aria-invalid', 'true');
      inputs[problem.field].focus();
      return;
    }
    // 途中の問題に空きがあれば、先にそこへ案内する。
    const blank = draft.items.findIndex((other) => checkItem(other) !== null);
    if (!isLast) return go({ view: 'edit', step: step + 1 });
    if (blank >= 0) return go({ view: 'edit', step: blank });
    await finish(draft);
  }

  function replaceWith(next: DraftItem): void {
    draft.items[step] = next;
    save();
    renderEdit(draft, step);
  }

  show(
    'edit',
    progress(step, `第${step + 1}問`),
    h(
      'section',
      { class: 'paper' },
      heading(item.q),
      h(
        'form',
        { class: 'edit-form', novalidate: true, submit: (event) => void submit(event) },
        field('a', '正解', `例：${template?.example ?? 'ほんとうの答え'}`, maru()),
        field('w1', 'はずれ 1', 'まぎらわしい答え', check()),
        field('w2', 'はずれ 2', 'まぎらわしい答え', check()),
        template !== undefined && button('はずれをおまかせで入れる', 'btn btn-small', fillWrongs),
        error,
        h('button', { type: 'submit', class: 'btn btn-main' }, isLast ? 'リンクを作る' : '次の問題へ'),
      ),
    ),
    swapPanel(draft, replaceWith),
    h(
      'div',
      { class: 'row' },
      step > 0
        ? button('前の問題へ', 'btn btn-text', () => go({ view: 'edit', step: step - 1 }))
        : button('質問えらびへ', 'btn btn-text', () => go({ view: 'pick' })),
    ),
  );
}

function swapPanel(draft: Draft, replaceWith: (item: DraftItem) => void): HTMLElement {
  const used = new Set(draft.items.map((item) => item.q));
  const error = h('p', { class: 'error', role: 'alert' });
  const input = h('input', {
    id: 'swap-custom',
    type: 'text',
    maxlength: LIMITS.question,
    autocomplete: 'off',
    enterkeyhint: 'done',
    placeholder: '例：今年つけたあだ名は？',
  });
  return h(
    'details',
    { class: 'swap' },
    h('summary', {}, 'この質問を変える'),
    h(
      'form',
      {
        class: 'custom-form',
        submit: (event) => {
          event.preventDefault();
          const question = cleanText(input.value);
          if (!question) error.textContent = '質問を書いてください。';
          else if (used.has(question)) error.textContent = 'その質問は、もう使っています。';
          else replaceWith(blankItem(TEMPLATES.find((template) => template.text === question)?.id ?? null, question));
        },
      },
      h('label', { for: 'swap-custom' }, '自分で質問を書く'),
      h('div', { class: 'inline' }, input, h('button', { type: 'submit', class: 'btn btn-small' }, '変える')),
      error,
    ),
    h(
      'div',
      { class: 'pick-list' },
      ...TEMPLATES.filter((template) => !used.has(template.text)).map((template) =>
        button(template.text, 'pick', () => replaceWith(itemFromTemplate(template.id))),
      ),
    ),
  );
}

function progress(step: number, label: string): HTMLElement {
  return h(
    'div',
    { class: 'progress' },
    h('p', {}, label, h('span', {}, ` / 全${LIMITS.questions}問`)),
    h(
      'div',
      { class: 'progress-bar', 'aria-hidden': 'true' },
      ...Array.from({ length: LIMITS.questions }, (_, i) => h('span', { class: i <= step ? 'on' : '' })),
    ),
  );
}

async function finish(draft: Draft): Promise<void> {
  const hash = await encodeQuiz(draftToQuiz(draft));
  addToList(store, 'mine', quizKey(hash));
  store.set('lastHash', hash);
  if (!draft.counted) tracker.made();
  saveDraft(store, { ...draft, hash, counted: true, step: 0 });
  go({ view: 'share' });
}

/* ---------- 送る ---------- */

function renderShare(): void {
  const hash = store.get('lastHash');
  const decoded = hash === null ? null : decodeQuiz(hash);
  if (!hash || !decoded?.ok) return renderStart(false);
  const { name } = decoded.quiz;
  const url = quizUrl(location.origin, hash);
  const text = inviteText(name);
  const draft = loadDraft(store);

  show(
    'share',
    h(
      'section',
      { class: 'paper paper-center' },
      hanamaru(),
      heading('クイズができました'),
      h('p', { class: 'lead' }, replyTo ? `${replyTo}に送り返そう。` : '友だちや家族に送ろう。'),
      shareButtons(text, url, 'line', () => tracker.hit('share')),
      h('p', { class: 'message-preview' }, h('span', {}, '送られる文'), text),
      h('p', { class: 'help' }, 'リンクを知っている人は、だれでも答えられます。'),
    ),
    h(
      'div',
      { class: 'row row-column' },
      button('自分で解いてみる', 'btn btn-plain', () => {
        play = null;
        history.pushState(null, '', url);
        render();
      }),
      draft?.hash === hash && button('答えや質問を直す', 'btn btn-text', () => go({ view: 'edit', step: 0 })),
      button('別のクイズを新しく作る', 'btn btn-text', () => {
        clearDraft(store);
        go({ view: 'start' });
      }),
    ),
  );
}

/** main に選んだボタンだけを目立たせる。none なら全部を控えめにする。 */
function shareButtons(text: string, url: string, main: 'line' | 'none', onShare: () => void): HTMLElement {
  const status = h('p', { class: 'share-status', role: 'status' });
  const link = (label: string, href: string, className: string): HTMLElement =>
    h('a', { href, target: '_blank', rel: 'noopener noreferrer', class: className, click: onShare }, label);
  const manual = h('input', { type: 'text', readonly: true, class: 'manual-link', 'aria-label': 'クイズのリンク' });
  manual.value = url;
  manual.hidden = true;

  async function copy(): Promise<void> {
    onShare();
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'リンクをコピーしました';
    } catch {
      // コピーできないアプリ内ブラウザでは、リンクを見せて手で選んでもらう。
      manual.hidden = false;
      manual.focus();
      manual.select();
      status.textContent = 'リンクを長押ししてコピーしてください';
    }
  }

  async function share(): Promise<void> {
    onShare();
    try {
      await navigator.share({ text, url });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') status.textContent = '共有を開けませんでした。リンクをコピーしてください';
    }
  }

  const canShare = typeof navigator.share === 'function';
  const wideIf = (wide: boolean): string => (wide ? 'btn btn-plain wide' : 'btn btn-plain');
  return h(
    'div',
    { class: 'share-buttons' },
    link('LINEで送る', lineShareUrl(text, url), main === 'line' ? 'btn btn-main wide' : 'btn btn-plain'),
    link('Xに投稿', xShareUrl(text, url), 'btn btn-plain'),
    button('リンクをコピー', wideIf(main === 'none' && !canShare), () => void copy()),
    canShare && button('ほかのアプリで送る', wideIf(main === 'line'), () => void share()),
    manual,
    status,
  );
}

/* ---------- 答える ---------- */

const quizKey = (hash: string): string => `${hash.length}${hash.slice(-5)}`;

function startPlay(hash: string, kind: PlayKind, quiz: Quiz): Play {
  if (play?.hash === hash && play.kind === kind) return play;
  play = { hash, kind, quiz, choices: quiz.questions.map((question) => choicesOf(question)), picks: [], phase: 'intro' };
  return play;
}

function renderSample(): void {
  renderPlay(startPlay('', 'sample', SAMPLE_QUIZ));
}

function renderReceived(): void {
  const hash = location.hash.slice(1);
  const decoded = decodeQuiz(hash);
  if (!decoded.ok) return renderBroken(decoded.reason);
  const kind = readList(store, 'mine').includes(quizKey(hash)) ? 'mine' : 'received';
  if (kind === 'received') tracker.opened(quizKey(hash));
  renderPlay(startPlay(hash, kind, decoded.quiz));
}

function renderBroken(reason: 'broken' | 'version'): void {
  show(
    'broken',
    h(
      'section',
      { class: 'paper paper-center' },
      heading('クイズを開けませんでした'),
      h(
        'p',
        { class: 'lead' },
        reason === 'version'
          ? 'このリンクの形式には対応していません。ページを読み込み直してもだめなら、送ってくれた人に作り直してもらってください。'
          : 'リンクが途中で切れているようです。送ってくれた人に、もう一度送ってもらってください。',
      ),
      button('自分のクイズを作る', 'btn btn-main', () => go({ view: 'start' })),
    ),
  );
}

function renderPlay(current: Play): void {
  if (current.phase === 'intro') renderIntro(current);
  else if (current.phase === 'questions') renderQuestion(current);
  else renderResult(current);
}

const mineNote = (current: Play): Child =>
  current.kind === 'mine' && h('p', { class: 'note' }, 'これは、あなたが作ったクイズです。');

function renderIntro(current: Play): void {
  const who = callName(current.quiz.name);
  show(
    'intro',
    h(
      'section',
      { class: 'paper paper-center' },
      current.kind === 'sample' ? h('p', { class: 'note' }, '見本のクイズ') : mineNote(current),
      heading(nb(who), nb(`の${YEAR}年、`), nb('どれだけ'), nb('知ってる？')),
      h('p', { class: 'lead' }, '3択クイズが5問。1分で終わります。'),
      current.kind === 'sample' &&
        h(
          'div',
          { class: 'hints' },
          h('p', {}, `${who}は、こんな人`),
          h('ul', {}, ...SAMPLE_HINTS.map((hint) => h('li', {}, hint))),
        ),
      button('答える', 'btn btn-main', () => {
        current.phase = 'questions';
        renderPlay(current);
      }),
    ),
  );
}

function renderQuestion(current: Play): void {
  const step = current.picks.length;
  const question = current.quiz.questions[step]!;
  let chosen = false;

  const choose = (choice: string, element: HTMLButtonElement): void => {
    if (chosen) return;
    chosen = true;
    element.classList.add('chosen');
    window.setTimeout(() => {
      current.picks.push(choice);
      if (current.picks.length === current.quiz.questions.length) {
        current.phase = 'result';
        if (current.kind === 'received') tracker.answered(quizKey(current.hash));
      }
      renderPlay(current);
    }, 220);
  };

  show(
    'question',
    progress(step, `第${step + 1}問`),
    h(
      'section',
      { class: 'paper' },
      h('p', { class: 'question-name' }, `${callName(current.quiz.name)}の`),
      heading(question.q),
      h(
        'div',
        { class: 'choices' },
        ...current.choices[step]!.map((choice) => {
          const element: HTMLButtonElement = button(choice, 'choice', () => choose(choice, element));
          return element;
        }),
      ),
    ),
    step > 0 &&
      h(
        'div',
        { class: 'row' },
        button('前の問題へ', 'btn btn-text', () => {
          if (chosen) return;
          current.picks.pop();
          renderPlay(current);
        }),
      ),
  );
}

function renderResult(current: Play): void {
  const { quiz, picks, kind, hash } = current;
  const who = callName(quiz.name);
  const score = scoreQuiz(quiz, picks);
  const total = quiz.questions.length;

  const makeButton =
    kind === 'mine'
      ? button('このクイズを送る', 'btn btn-main btn-big', () => go({ view: 'share' }))
      : button(kind === 'sample' ? '自分のクイズを作る' : h('span', { class: 'keep' }, '自分のクイズを作って', h('wbr'), '送り返す'), 'btn btn-main btn-big', () => {
          replyTo = kind === 'received' ? who : null;
          go({ view: 'start' });
        });

  show(
    'result',
    h(
      'section',
      { class: 'paper paper-center' },
      mineNote(current),
      heading(
        h('span', { class: 'result-title' }, `${who}クイズの結果`),
        h('span', { class: 'score' }, h('b', {}, String(score)), h('span', { class: 'sr' }, '問正解'), h('i', {}, `/ ${total}問`)),
      ),
      score === total && hanamaru(),
      h('p', { class: 'lead' }, scoreComment(score, quiz.name)),
      makeButton,
    ),
    h(
      'section',
      { class: 'review' },
      h('h2', {}, '答え合わせ'),
      h(
        'ol',
        {},
        ...quiz.questions.map((question, i) => {
          const correct = picks[i] === question.a;
          return h(
            'li',
            { class: correct ? 'is-correct' : 'is-wrong' },
            correct ? maru() : check(),
            h('p', { class: 'review-q' }, question.q),
            h('p', { class: 'review-a' }, h('span', {}, correct ? '正解' : '正解は'), question.a),
            !correct && h('p', { class: 'review-pick' }, h('span', {}, 'あなたの答え'), picks[i] ?? ''),
          );
        }),
      ),
    ),
    kind === 'received' &&
      h(
        'section',
        { class: 'result-share' },
        h('h2', {}, '結果を知らせる'),
        h('p', { class: 'help' }, '点数とクイズのリンクだけを送ります。答えは文に入りません。'),
        shareButtons(resultText(quiz.name, score), quizUrl(location.origin, hash), 'none', () => undefined),
      ),
  );
}

/* ---------- はじまり ---------- */

tracker.visit(hasHash());
// 入口の印と計測の設定は読み終えたので、URL から消す。クイズのリンクの印だけは、送り直されたときのために残す。
if (location.search) {
  history.replaceState(history.state, '', hasHash() ? `${BASE_PATH}?s=quiz${location.hash}` : BASE_PATH);
}
window.addEventListener('popstate', render);
render();

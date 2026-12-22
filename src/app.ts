import './style.css';
import { decodeQuiz, encodeQuiz } from './codec.ts';
import { BASE_PATH, LIMITS, SITE_TITLE, YEAR } from './config.ts';
import { h, icon, type Child, type IconName } from './dom.ts';
import {
  answerItem,
  candidatesOf,
  checkAnswers,
  draftToQuiz,
  itemFromTemplate,
  loadDraft,
  newDraft,
  nextStep,
  saveDraft,
  type Draft,
  type DraftItem,
} from './draft.ts';
import { newPlay, savePlay, type Play } from './play-state.ts';
import { callName, cleanText, initialOf, scoreComment, scoreQuiz } from './quiz.ts';
import { SAMPLE_QUIZ } from './sample.ts';
import { inviteText, lineShareUrl, quizUrl, resultText, xShareUrl } from './share.ts';
import { addToList, createStore, readList } from './storage.ts';
import { templateIdByText, TEMPLATES } from './templates.ts';
import { createTracker, sendHit } from './track.ts';
import { avatar, bars, button, closeSheets, heading, iconButton, nb, openSheet, question as questionText, sr, STEP_TONES, type Tone } from './ui.ts';

type View = 'top' | 'make' | 'write' | 'name' | 'done' | 'edit' | 'edit-item' | 'sample' | 'quiz';
interface Route {
  view: View;
  /** 何問目か。sample と quiz では、なければスタート画面、5なら結果 */
  step?: number;
  /** このサイトの中で進んだ数。0なら、戻るとサイトの外に出る */
  depth?: number;
}

/** 選んだことが目に入ってから次へ進むまでの時間 */
const PICK_DELAY = 280;
/** 正解・不正解を見せる時間 */
const REVEAL_DELAY = 1000;

const TOTAL = LIMITS.questions;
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
let shownScreen = '';
let timer = 0;

/* ---------- 画面の切り替え ---------- */

const hasHash = (): boolean => location.hash.length > 1;
const quizKey = (hash: string): string => `${hash.length}${hash.slice(-5)}`;
const route = (): Route => (history.state as Route | null) ?? { view: 'top' };

function go(next: Route, url = BASE_PATH): void {
  history.pushState({ ...next, depth: (route().depth ?? 0) + 1 }, '', url);
  render();
}

function back(fallback: Route): void {
  if (route().depth) return history.back();
  history.replaceState(fallback, '', BASE_PATH);
  render();
}

function render(): void {
  window.clearTimeout(timer);
  closeSheets();
  const { view, step } = route();
  if (hasHash()) return renderReceived(step);
  if (view === 'sample') return renderPlay(SAMPLE_QUIZ, '', 'sample', step);
  const draft = loadDraft(store);
  if (view === 'top' || !draft) return renderTop(draft);
  // まだ答えていない質問を飛ばして先の画面を開いたときは、その質問に戻す。
  const next = nextStep(draft);
  if (view === 'make' || view === 'write') {
    const current = Math.min(step ?? next, next, TOTAL - 1);
    return view === 'make' ? renderMake(draft, current) : renderWrite(draft, current);
  }
  if (next < TOTAL) return renderMake(draft, next);
  if (view === 'name' || !draft.hash) return renderName(draft);
  if (view === 'edit') return renderEdit(draft);
  if (view === 'edit-item') return renderEditItem(draft, Math.min(step ?? 0, TOTAL - 1));
  renderDone(draft, draft.hash);
}

/** 1画面分を差し替える。screen が変わったときだけ「画面の表示」を数える。 */
function show(screen: string, tone: Tone, ...children: Child[]): void {
  const first = shownScreen === '';
  if (screen !== shownScreen) tracker.hit('pv');
  shownScreen = screen;
  document.body.dataset.tone = tone;
  root.replaceChildren(h('main', { class: `screen screen-${screen}` }, ...children));
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--tone').trim());
  if (first) return;
  window.scrollTo(0, 0);
  root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
}

const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(): void {
  saveDraft(store, newDraft());
  tracker.hit('make_start');
  go({ view: 'make', step: 0 });
}

const startButton = (label: string, click = start): HTMLButtonElement =>
  button([label, icon('next')], 'btn btn-main', click);

function footer(): HTMLElement {
  return h(
    'footer',
    {},
    button('プライバシー', 'link', () => {
      openSheet(
        'プライバシー',
        h(
          'ul',
          { class: 'notes' },
          h('li', {}, 'クイズの中身は保存しません。'),
          h('li', {}, '利用回数だけを外部の回数カウンター（Abacus）で数えています。'),
          h('li', {}, 'リンクを知っている人は中身を読めます。'),
          h('li', {}, '本名や連絡先は書かないでください。'),
          h('li', {}, '作りかけのクイズはこの端末に残ります。'),
        ),
      );
    }),
  );
}

/* ---------- トップ ---------- */

function renderTop(draft: Draft | null): void {
  const unfinished = draft !== null && draft.hash === null;
  const made = draft?.hash ?? null;
  show(
    'top',
    'violet',
    h('p', { class: 'site-name' }, SITE_TITLE),
    h('div', { class: 'fill' }, mockCard()),
    h(
      'div',
      { class: 'stack' },
      heading(nb('私のこと、'), h('br'), nb('何問わかる？')),
      h('p', { class: 'sub' }, `${YEAR}年の自分を${TOTAL}問のクイズに`),
      unfinished
        ? startButton('続きから', () => {
            const step = nextStep(draft);
            go(step < TOTAL ? { view: 'make', step } : { view: 'name' });
          })
        : startButton('友達に出題する'),
      unfinished
        ? button('最初から', 'btn btn-sub', start)
        : made
          ? button('作ったクイズ', 'btn btn-sub', () => go({ view: 'done' }))
          : button('見本を見る', 'btn btn-sub', () => go({ view: 'sample' })),
    ),
    footer(),
  );
}

/** 答える画面の見た目を小さくしたもの。飾りなので読み上げない。 */
function mockCard(): HTMLElement {
  const { q, a, w } = SAMPLE_QUIZ.questions[2]!;
  return h(
    'div',
    { class: 'mock', 'aria-hidden': 'true' },
    h('span', { class: 'mock-back mock-back-1' }),
    h('span', { class: 'mock-back mock-back-2' }),
    h(
      'div',
      { class: 'mock-card' },
      h('b', {}, questionText(q)),
      ...[w[0], a, w[1]].map((choice, i) =>
        h('span', { class: i === 1 ? 'is-correct' : '' }, h('i', {}, i === 1 ? icon('check') : 'ABC'[i]!), choice),
      ),
    ),
  );
}

/* ---------- 作る ---------- */

function renderMake(draft: Draft, step: number): void {
  const item = draft.items[step]!;
  const candidates = candidatesOf(item);
  const typed = item.a !== '' && !candidates.includes(item.a);

  const advance = (answer: string): void => {
    draft.items[step] = answerItem(item, answer);
    if (draft.items[step] !== item) draft.hash = null;
    saveDraft(store, draft);
    // 前の質問を直したときは、答えずみの質問を飛ばさず順に見せる。
    go(step + 1 < TOTAL ? { view: 'make', step: step + 1 } : { view: 'name' });
  };

  const cards = candidates.map((text) => {
    const card: HTMLButtonElement = button(
      text,
      'card',
      () => {
        if (list.classList.contains('is-chosen')) return;
        list.classList.add('is-chosen');
        for (const other of cards) other.setAttribute('aria-pressed', String(other === card));
        timer = window.setTimeout(() => advance(text), PICK_DELAY);
      },
      { 'aria-pressed': String(item.a === text) },
    );
    return card;
  });
  const list = h('div', { class: 'cards' }, ...cards);

  show(
    'make',
    STEP_TONES[step]!,
    h(
      'div',
      { class: 'bar' },
      bars(TOTAL, step),
      h(
        'div',
        { class: 'bar-row' },
        iconButton('back', '戻る', () => back(step > 0 ? { view: 'make', step: step - 1 } : { view: 'top' })),
        button([icon('swap'), '変更'], 'chip', () => openSwap(draft, step), { 'aria-label': '質問を変更' }),
      ),
    ),
    h('div', { class: 'fill' }, heading(sr(`質問${step + 1}/${TOTAL} `), questionText(item.q))),
    list,
    ownAnswer(typed ? item.a : '', advance),
  );
}

/** 「自分で入力」を押すと、その場で入力欄に変わる。 */
function ownAnswer(initial: string, submit: (answer: string) => void): HTMLElement {
  const slot = h('div', { class: 'own' });
  const open = (value: string, focus: boolean): void => {
    const input = textInput(value, LIMITS.choice, '答えを入力...', '答え');
    slot.replaceChildren(
      h(
        'form',
        {
          class: 'own-form',
          submit: (event) => {
            event.preventDefault();
            if (cleanText(input.value)) submit(input.value);
            else input.focus();
          },
        },
        input,
        h('button', { type: 'submit', class: 'btn-next' }, '次へ'),
      ),
    );
    if (focus) input.focus();
  };
  if (initial) open(initial, false);
  else slot.append(button([icon('pen'), '自分で入力'], 'btn btn-sub', () => open('', true)));
  return slot;
}

function textInput(value: string, max: number, placeholder: string, label: string): HTMLInputElement {
  const input = h('input', {
    type: 'text',
    maxlength: max,
    autocomplete: 'off',
    enterkeyhint: 'done',
    placeholder,
    'aria-label': label,
  });
  input.value = value;
  return input;
}

function openSwap(draft: Draft, step: number): void {
  const used = new Set(draft.items.map((item) => item.q));
  const sheet = openSheet(
    '質問を変更',
    h(
      'ul',
      { class: 'rows' },
      ...TEMPLATES.filter(({ text }) => !used.has(text)).map(({ id, text }) =>
        h(
          'li',
          {},
          button(text, 'row', () => {
            draft.items[step] = itemFromTemplate(id);
            draft.hash = null;
            saveDraft(store, draft);
            sheet.close();
            renderMake(draft, step);
          }),
        ),
      ),
      h('li', {}, button([icon('plus'), '自分で質問を作る'], 'row row-add', () => go({ view: 'write', step }))),
    ),
  );
}

/** 入力欄を縦に並べた画面。質問の追加と、答えの編集で使う。 */
function formScreen(
  screen: string,
  tone: Tone,
  options: { title: string; fields: { label: string; value: string; max: number }[]; action: string; fallback: Route },
  submit: (values: string[]) => { index: number; message: string } | null,
): void {
  const error = h('p', { class: 'error', role: 'alert', id: 'form-error' });
  const inputs = options.fields.map(({ label, value, max }) => {
    const input = textInput(value, max, `${label}を入力...`, label);
    input.setAttribute('aria-describedby', 'form-error');
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      error.textContent = '';
    });
    return input;
  });
  show(
    screen,
    tone,
    h('div', { class: 'bar' }, h('div', { class: 'bar-row' }, iconButton('back', '戻る', () => back(options.fallback)))),
    heading(questionText(options.title)),
    h(
      'form',
      {
        class: 'panel',
        novalidate: true,
        submit: (event) => {
          event.preventDefault();
          const problem = submit(inputs.map((input) => cleanText(input.value)));
          if (!problem) return;
          error.textContent = problem.message;
          const input = inputs[problem.index]!;
          input.setAttribute('aria-invalid', 'true');
          input.focus();
        },
      },
      ...options.fields.map(({ label }, i) =>
        h('label', { class: 'field' }, h('span', {}, label), inputs[i]!),
      ),
      error,
      h('button', { type: 'submit', class: 'btn btn-ink' }, options.action),
    ),
  );
}

function renderWrite(draft: Draft, step: number): void {
  const item = draft.items[step]!;
  const own = item.t === null ? item : { q: '', a: '', w: ['', ''] };
  formScreen(
    'write',
    STEP_TONES[step]!,
    {
      title: '質問を作る',
      fields: [
        { label: '質問', value: own.q, max: LIMITS.question },
        { label: '正解', value: own.a, max: LIMITS.choice },
        { label: 'はずれ1', value: own.w[0]!, max: LIMITS.choice },
        { label: 'はずれ2', value: own.w[1]!, max: LIMITS.choice },
      ],
      action: '追加',
      fallback: { view: 'make', step },
    },
    ([q = '', a = '', w1 = '', w2 = '']) => {
      if (!q) return { index: 0, message: '質問を入力してください' };
      if (draft.items.some((other, i) => i !== step && other.q === q)) return { index: 0, message: '同じ質問があります' };
      const problem = checkAnswers([a, w1, w2]);
      if (problem) return { ...problem, index: problem.index + 1 };
      draft.items[step] = { t: templateIdByText(q) ?? null, q, a, w: [w1, w2] };
      draft.hash = null;
      saveDraft(store, draft);
      go(step + 1 < TOTAL ? { view: 'make', step: step + 1 } : { view: 'name' });
      return null;
    },
  );
}

function renderName(draft: Draft): void {
  const input = textInput(draft.name, LIMITS.name, '名前', '名前');
  const error = h('p', { class: 'error', role: 'alert', id: 'name-error' });
  input.classList.add('name-input');
  input.setAttribute('aria-describedby', 'name-help name-error');
  input.addEventListener('input', () => {
    error.textContent = '';
    draft.name = input.value;
    draft.hash = null;
    saveDraft(store, draft);
  });
  show(
    'name',
    'violet',
    h(
      'div',
      { class: 'bar' },
      h('div', { class: 'bar-row' }, iconButton('back', '戻る', () => back({ view: 'make', step: TOTAL - 1 }))),
    ),
    h(
      'form',
      {
        class: 'name-form',
        novalidate: true,
        submit: (event) => {
          event.preventDefault();
          if (!cleanText(input.value)) {
            error.textContent = '名前を入力してください';
            input.focus();
            return;
          }
          void finish(draft).then(() => go({ view: 'done' }));
        },
      },
      h('div', { class: 'fill' }, heading('名前を入力'), h('p', { class: 'sub', id: 'name-help' }, 'ニックネームでもOK'), input, error),
      h('button', { type: 'submit', class: 'btn btn-main' }, '完了'),
    ),
  );
  input.focus({ preventScroll: true });
}

/** リンクを作って保存する。直したときも同じ手順で作り直す。 */
async function finish(draft: Draft): Promise<void> {
  const hash = await encodeQuiz(draftToQuiz(draft));
  addToList(store, 'mine', quizKey(hash));
  if (!draft.counted) tracker.made();
  saveDraft(store, Object.assign(draft, { hash, counted: true }));
}

/* ---------- 完成・編集・シェア ---------- */

function renderDone(draft: Draft, hash: string): void {
  const url = quizUrl(location.origin, hash);
  show(
    'done',
    'violet',
    h('div', { class: 'bar' }, h('div', { class: 'bar-row' }, iconButton('close', '閉じる', () => go({ view: 'top' })))),
    h(
      'div',
      { class: 'fill' },
      h(
        'div',
        { class: 'cover', 'aria-hidden': 'true' },
        bars(TOTAL, 0),
        avatar(initialOf(draft.name)),
        h('b', {}, `${callName(cleanText(draft.name))}の${YEAR}年`),
        h('span', {}, 'スタート'),
      ),
    ),
    h(
      'div',
      { class: 'stack' },
      heading('クイズが完成しました'),
      button([icon('share'), 'シェア'], 'btn btn-main', () =>
        openShare(inviteText(cleanText(draft.name)), url, () => tracker.hit('share')),
      ),
      h(
        'div',
        { class: 'pair' },
        button('編集', 'btn btn-sub', () => go({ view: 'edit' })),
        button('プレビュー', 'btn btn-sub', () => {
          play = null;
          store.remove('play');
          go({ view: 'quiz' }, url);
        }),
      ),
    ),
    footer(),
  );
}

function renderEdit(draft: Draft): void {
  show(
    'edit',
    'violet',
    h('div', { class: 'bar' }, h('div', { class: 'bar-row' }, iconButton('back', '戻る', () => back({ view: 'done' })))),
    heading('編集'),
    h(
      'ul',
      { class: 'panel rows' },
      ...draft.items.map((item, step) =>
        h(
          'li',
          {},
          button(
            [h('span', { class: 'row-text' }, h('small', {}, item.q), item.a), icon('next')],
            'row',
            () => go({ view: 'edit-item', step }),
          ),
        ),
      ),
    ),
    button('完了', 'btn btn-main push', () => back({ view: 'done' })),
  );
}

function renderEditItem(draft: Draft, step: number): void {
  const item: DraftItem = draft.items[step]!;
  formScreen(
    'edit-item',
    STEP_TONES[step]!,
    {
      title: item.q,
      fields: [
        { label: '正解', value: item.a, max: LIMITS.choice },
        { label: 'はずれ1', value: item.w[0], max: LIMITS.choice },
        { label: 'はずれ2', value: item.w[1], max: LIMITS.choice },
      ],
      action: '完了',
      fallback: { view: 'edit' },
    },
    (values) => {
      const problem = checkAnswers(values);
      if (problem) return problem;
      const [a = '', w1 = '', w2 = ''] = values;
      draft.items[step] = { ...item, a, w: [w1, w2] };
      void finish(draft).then(() => back({ view: 'edit' }));
      return null;
    },
  );
}

function openShare(text: string, url: string, onShare: () => void): void {
  const status = h('p', { class: 'toast', role: 'status' });
  const manual = h('input', { type: 'text', readonly: true, class: 'manual-link', 'aria-label': 'クイズのリンク' });
  manual.value = url;
  manual.hidden = true;
  const circle = (name: IconName, label: Child[]): Child[] => [h('span', { class: 'circle' }, icon(name)), h('span', {}, ...label)];
  const link = (name: IconName, label: string, href: string): HTMLElement =>
    h('a', { href, target: '_blank', rel: 'noopener noreferrer', class: 'share-item', click: onShare }, ...circle(name, [label]));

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
      status.textContent = 'リンクを長押ししてコピー';
    }
  }

  async function other(): Promise<void> {
    onShare();
    try {
      await navigator.share({ text, url });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') status.textContent = 'シェアできませんでした';
    }
  }

  openSheet(
    'シェア',
    h(
      'div',
      { class: 'share-row' },
      link('chat', 'LINE', lineShareUrl(text, url)),
      link('pen', 'X', xShareUrl(text, url)),
      button(circle('link', ['リンクを', h('wbr'), 'コピー']), 'share-item', () => void copy()),
      typeof navigator.share === 'function' && button(circle('more', ['その他']), 'share-item', () => void other()),
    ),
    manual,
    status,
    h('p', { class: 'sheet-note' }, 'リンクを知っている人は中身を読めます。'),
  );
}

/* ---------- 答える ---------- */

function renderReceived(step: number | undefined): void {
  const hash = location.hash.slice(1);
  const decoded = decodeQuiz(hash);
  if (!decoded.ok) return renderBroken(decoded.reason);
  const mine = readList(store, 'mine').includes(quizKey(hash));
  if (!mine) tracker.opened(quizKey(hash));
  renderPlay(decoded.quiz, hash, mine ? 'mine' : 'received', step);
}

function renderBroken(reason: 'broken' | 'version'): void {
  show(
    'broken',
    'violet',
    h(
      'div',
      { class: 'fill' },
      heading(nb('このクイズは'), nb('ご利用いただけません')),
      h(
        'p',
        { class: 'sub' },
        reason === 'version' ? 'ページを再読み込みしてください。' : 'リンクに問題がある可能性があります。',
      ),
    ),
    startButton('友達に出題する'),
    footer(),
  );
}

/** 答える画面の中を移動する。クイズの URL はそのまま残す。 */
function goPlay(current: Play, step?: number): void {
  const view = current.kind === 'sample' ? 'sample' : 'quiz';
  go({ view, step }, current.hash ? quizUrl('', current.hash) : BASE_PATH);
}

function renderPlay(quiz: Play['quiz'], hash: string, kind: Play['kind'], step: number | undefined): void {
  if (play?.hash !== hash || play.kind !== kind) play = newPlay(store, hash, kind, quiz);
  if (step === undefined) return renderIntro(play);
  const current = Math.min(step, play.picks.length);
  if (current >= TOTAL) renderResult(play);
  else renderQuestion(play, current);
}

function renderIntro(current: Play): void {
  const { quiz, kind, picks } = current;
  const answering = picks.length > 0 && picks.length < TOTAL;
  show(
    'intro',
    'violet',
    h(
      'div',
      { class: 'fill' },
      kind !== 'received' && h('p', { class: 'tag' }, kind === 'sample' ? '見本' : 'プレビュー'),
      avatar(initialOf(quiz.name)),
      heading(nb(callName(quiz.name)), nb(`の${YEAR}年`)),
      h('p', { class: 'sub' }, `3択クイズ 全${TOTAL}問`),
    ),
    button(answering ? '続きから' : 'スタート', 'btn btn-main', () => {
      if (!answering) {
        store.remove('play');
        play = newPlay(store, current.hash, kind, quiz);
      }
      goPlay(play!, answering ? picks.length : 0);
    }),
    footer(),
  );
}

function renderQuestion(current: Play, step: number): void {
  const { quiz, choices, picks, kind, hash } = current;
  const question = quiz.questions[step]!;
  const status = h('p', { class: 'sr', role: 'status' });
  const next = button('次へ', 'btn btn-main', () => goPlay(current, step + 1));

  const options = choices[step]!.map((choice, i) => {
    const mark = h('i', {}, 'ABC'[i]!);
    const element = button([mark, h('span', {}, choice)], 'option', (event) => choose(choice, event));
    return { choice, mark, element };
  });

  function reveal(): void {
    for (const { choice, mark, element } of options) {
      const correct = choice === question.a;
      const wrong = !correct && choice === picks[step];
      element.classList.add(correct ? 'is-correct' : wrong ? 'is-wrong' : 'is-rest');
      element.setAttribute('aria-disabled', 'true');
      if (correct || wrong) mark.replaceChildren(icon(correct ? 'check' : 'close'), sr(correct ? '正解' : '不正解'));
    }
  }

  function choose(choice: string, event: Event): void {
    if (picks.length > step) return;
    picks.push(choice);
    savePlay(store, current);
    if (picks.length === TOTAL && kind === 'received') tracker.answered(quizKey(hash));
    reveal();
    const correct = choice === question.a;
    status.textContent = correct ? '正解' : `不正解。正解は${question.a}`;
    // キーボードと読み上げ（クリック回数が0）、動きを減らす設定では、勝手に進めない。
    if ((event as MouseEvent).detail === 0 || reducedMotion()) {
      next.hidden = false;
      next.focus();
    } else {
      timer = window.setTimeout(() => goPlay(current, step + 1), REVEAL_DELAY);
    }
  }

  const answered = picks.length > step;
  if (answered) reveal();
  next.hidden = !answered;
  const before = step > 0 ? quiz.questions[step - 1]! : null;

  show(
    'question',
    STEP_TONES[step]!,
    h(
      'div',
      { class: 'bar' },
      bars(TOTAL, step),
      h(
        'div',
        { class: 'bar-row' },
        h('p', { class: 'who' }, avatar(initialOf(quiz.name)), h('b', {}, callName(quiz.name))),
        iconButton('close', '閉じる', () => goPlay(current)),
      ),
    ),
    h(
      'div',
      { class: 'fill' },
      h(
        'div',
        { class: 'sticker' },
        // 自動で進んだときも、前の問題の正否を読み上げで聞けるようにする。
        heading(
          before && sr(picks[step - 1] === before.a ? '正解。' : `不正解。正解は${before.a}。`),
          sr(`${step + 1}/${TOTAL} `),
          questionText(question.q),
        ),
        h('div', { class: 'options' }, ...options.map(({ element }) => element)),
      ),
    ),
    h('div', { class: 'next-slot' }, next),
    status,
  );
}

function renderResult(current: Play): void {
  const { quiz, picks, kind, hash } = current;
  const score = scoreQuiz(quiz, picks);
  const review = h(
    'section',
    { class: 'review' },
    h('h2', { tabindex: -1 }, '答え合わせ'),
    h(
      'ol',
      { class: 'panel rows' },
      ...quiz.questions.map((question, i) => {
        const correct = picks[i] === question.a;
        return h(
          'li',
          { class: 'review-item' },
          h('span', { class: `mark ${correct ? 'is-correct' : 'is-wrong'}` }, icon(correct ? 'check' : 'close'), sr(correct ? '正解' : '不正解')),
          h(
            'span',
            { class: 'row-text' },
            h('small', {}, question.q),
            question.a,
            !correct && h('small', {}, sr('選んだ答え：'), h('s', {}, picks[i] ?? '')),
          ),
        );
      }),
    ),
    footer(),
  );

  show(
    'result',
    score <= 1 ? 'blue' : score <= 3 ? 'orange' : 'pink',
    h(
      'section',
      { class: 'result' },
      heading(
        h('span', { class: 'result-who' }, `${callName(quiz.name)}の${YEAR}年`),
        h('span', { class: 'score' }, h('b', {}, String(score)), h('span', {}, `/${TOTAL}`), sr('問正解')),
        h('span', { class: 'comment' }, scoreComment(score)),
      ),
      h(
        'div',
        { class: 'stack' },
        kind === 'mine'
          ? button([icon('share'), 'シェア'], 'btn btn-main', () =>
              openShare(inviteText(quiz.name), quizUrl(location.origin, hash), () => tracker.hit('share')),
            )
          : button(kind === 'sample' ? ['友達に出題する', icon('next')] : '次は自分が出題する', 'btn btn-main', join),
        kind === 'received' &&
          button('結果をシェア', 'btn btn-sub', () =>
            openShare(resultText(quiz.name, score), quizUrl(location.origin, hash), () => undefined),
          ),
      ),
      button(['答え合わせ', icon('down')], 'link', () => {
        review.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
        review.querySelector('h2')!.focus({ preventScroll: true });
      }),
    ),
    review,
  );
}

/** 結果から作り始める。作りかけがあれば、消さずに続きを開く。 */
function join(): void {
  const draft = loadDraft(store);
  if (!draft || draft.hash !== null) return start();
  const step = nextStep(draft);
  go(step < TOTAL ? { view: 'make', step } : { view: 'name' });
}

/* ---------- はじまり ---------- */

tracker.visit(hasHash());
// 入口の印と計測の設定は読み終えたので、URL から消す。クイズのリンクの印だけは、送り直されたときのために残す。
if (location.search) {
  history.replaceState(history.state, '', hasHash() ? `${BASE_PATH}?s=quiz${location.hash}` : BASE_PATH);
}
window.addEventListener('popstate', render);
render();

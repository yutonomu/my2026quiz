import './style.css';
import { CURRENT_VERSION, decodeQuiz, encodeQuiz, shortenHash } from './codec.ts';
import { BASE_PATH, LIMITS, limitsFor, SITE } from './config.ts';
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
  translateDraft,
  type Draft,
  type DraftItem,
} from './draft.ts';
import { isLang, LANG_NAMES, LANGS, pickLang, type Lang } from './lang.ts';
import { MESSAGES, type Messages } from './messages.ts';
import { newPlay, savePlay, type Play } from './play-state.ts';
import { answerText, cleanText, initialOf, scoreOf, type Pick } from './quiz.ts';
import { sampleQuiz } from './sample.ts';
import { lineShareUrl, quizUrl, whatsappShareUrl, xShareUrl } from './share.ts';
import { addToList, createStore, readList } from './storage.ts';
import { templateIdByText, TEMPLATES } from './templates.ts';
import { createTracker, sendHit } from './track.ts';
import { translateQuiz } from './translate.ts';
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
  referrer: document.referrer,
  webdriver: navigator.webdriver === true,
  store,
  now: Date.now,
  send: sendHit,
});

let play: Play | null = null;
let shownScreen = '';
let timer = 0;

/* ---------- 言語 ---------- */

let lang: Lang;
let m: Messages;

/** 端末の言語に合わせる。自分で切り替えた人には、選んだ言語で出し続ける。 */
function applyLang(): void {
  const chosen = store.get('lang');
  lang = isLang(chosen) ? chosen : pickLang(navigator.languages ?? [navigator.language]);
  m = MESSAGES[lang];
  document.documentElement.lang = lang;
  document.title = SITE[lang].title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', SITE[lang].description);
}

const joiner = (): string => (lang === 'ja' ? '' : ' ');
/** 途中で改行させたくないまとまりを、その言語のつなぎ方で並べる。 */
const joined = (parts: string[]): Child[] => parts.flatMap((part, i) => (i ? [joiner(), nb(part)] : [nb(part)]));
const yearText = (name: string): string => m.yearTitle(name).join(joiner());

function openLanguages(): void {
  openSheet(
    m.language,
    m.close,
    h(
      'ul',
      { class: 'rows' },
      ...LANGS.map((code) =>
        h(
          'li',
          {},
          button(
            [LANG_NAMES[code], code === lang && icon('check')],
            'row',
            () => {
              store.set('lang', code);
              applyLang();
              render();
            },
            { lang: code, 'aria-current': code === lang && 'true' },
          ),
        ),
      ),
    ),
  );
}

/** 作りかけや作ったクイズを、表示の言語で読む。古い版で作った長いリンクは、ここで短いものに作り直す。 */
function readDraft(): Draft | null {
  const draft = loadDraft(store);
  if (!draft) return null;
  if (draft.hash && !draft.hash.startsWith(CURRENT_VERSION) && nextStep(draft) === TOTAL && cleanText(draft.name)) finish(draft);
  return translateDraft(draft, lang);
}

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
  if (view === 'sample') return renderPlay(sampleQuiz(lang), '', 'sample', step);
  const draft = readDraft();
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
  saveDraft(store, newDraft(lang));
  tracker.makeStarted();
  go({ view: 'make', step: 0 });
}

const startButton = (label: string, click = start): HTMLButtonElement =>
  button([label, icon('next')], 'btn btn-main', click);

function footer(): HTMLElement {
  return h(
    'footer',
    {},
    button([icon('globe'), LANG_NAMES[lang]], 'link', openLanguages, { 'aria-label': `${m.language}: ${LANG_NAMES[lang]}` }),
    button(m.privacy, 'link', () => {
      openSheet(m.privacy, m.close, h('ul', { class: 'notes' }, ...m.privacyNotes.map((note) => h('li', {}, note))));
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
    h('p', { class: 'site-name' }, SITE[lang].title),
    h('div', { class: 'fill' }, mockCard()),
    h(
      'div',
      { class: 'stack' },
      heading(...m.topTitle.flatMap((part, i) => (i ? [h('br'), nb(part)] : [nb(part)]))),
      h('p', { class: 'sub' }, m.topSub),
      unfinished
        ? startButton(m.resume, () => {
            const step = nextStep(draft);
            go(step < TOTAL ? { view: 'make', step } : { view: 'name' });
          })
        : startButton(m.create),
      unfinished
        ? button(m.restart, 'btn btn-sub', start)
        : made
          ? button(m.myQuiz, 'btn btn-sub', () => go({ view: 'done' }))
          : button(m.seeSample, 'btn btn-sub', () => go({ view: 'sample' })),
    ),
    footer(),
  );
}

/** 答える画面の見た目を小さくしたもの。飾りなので読み上げない。 */
function mockCard(): HTMLElement {
  const { q, a, w } = sampleQuiz(lang).questions[2]!;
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
  const candidates = candidatesOf(item, lang);
  const typed = item.a !== '' && !candidates.includes(item.a);

  const advance = (answer: string): void => {
    draft.items[step] = answerItem(item, answer, lang);
    if (draft.items[step] !== item) draft.hash = null;
    saveDraft(store, draft);
    tracker.makeStepped(step + 1);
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
        iconButton('back', m.back, () => back(step > 0 ? { view: 'make', step: step - 1 } : { view: 'top' })),
        button([icon('swap'), m.change], 'chip', () => openSwap(draft, step), { 'aria-label': m.changeQuestion }),
      ),
    ),
    h('div', { class: 'fill' }, heading(sr(m.questionNumber(step + 1)), questionText(item.q))),
    list,
    ownAnswer(typed ? item.a : '', advance),
  );
}

/** 「自分で入力」を押すと、その場で入力欄に変わる。 */
function ownAnswer(initial: string, submit: (answer: string) => void): HTMLElement {
  const slot = h('div', { class: 'own' });
  const open = (value: string, focus: boolean): void => {
    const input = textInput(value, limitsFor(lang).choice, m.placeholder(m.answer), m.answer);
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
        h('button', { type: 'submit', class: 'btn-next' }, m.next),
      ),
    );
    if (focus) input.focus();
  };
  if (initial) open(initial, false);
  else slot.append(button([icon('pen'), m.ownAnswer], 'btn btn-sub', () => open('', true)));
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
    m.changeQuestion,
    m.close,
    h(
      'ul',
      { class: 'rows' },
      ...TEMPLATES.filter(({ text }) => !used.has(text[lang])).map(({ id, text }) =>
        h(
          'li',
          {},
          button(text[lang], 'row', () => {
            draft.items[step] = itemFromTemplate(id, lang);
            draft.hash = null;
            saveDraft(store, draft);
            sheet.close();
            renderMake(draft, step);
          }),
        ),
      ),
      h('li', {}, button([icon('plus'), m.writeQuestion], 'row row-add', () => go({ view: 'write', step }))),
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
    const input = textInput(value, max, m.placeholder(label), label);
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
    h('div', { class: 'bar' }, h('div', { class: 'bar-row' }, iconButton('back', m.back, () => back(options.fallback)))),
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
  const max = limitsFor(lang);
  const own = item.t === null ? item : { q: '', a: '', w: ['', ''] };
  formScreen(
    'write',
    STEP_TONES[step]!,
    {
      title: m.writeTitle,
      fields: [
        { label: m.question, value: own.q, max: max.question },
        { label: m.correctAnswer, value: own.a, max: max.choice },
        { label: m.wrongAnswer(1), value: own.w[0]!, max: max.choice },
        { label: m.wrongAnswer(2), value: own.w[1]!, max: max.choice },
      ],
      action: m.add,
      fallback: { view: 'make', step },
    },
    ([q = '', a = '', w1 = '', w2 = '']) => {
      if (!q) return { index: 0, message: m.needQuestion };
      if (draft.items.some((other, i) => i !== step && other.q === q)) return { index: 0, message: m.sameQuestion };
      const problem = checkAnswers([a, w1, w2]);
      if (problem) return { index: problem.index + 1, message: m[problem.problem] };
      draft.items[step] = { t: templateIdByText(q, lang) ?? null, q, a, w: [w1, w2] };
      draft.hash = null;
      saveDraft(store, draft);
      tracker.makeStepped(step + 1);
      go(step + 1 < TOTAL ? { view: 'make', step: step + 1 } : { view: 'name' });
      return null;
    },
  );
}

function renderName(draft: Draft): void {
  const input = textInput(draft.name, limitsFor(lang).name, m.name, m.name);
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
      h('div', { class: 'bar-row' }, iconButton('back', m.back, () => back({ view: 'make', step: TOTAL - 1 }))),
    ),
    h(
      'form',
      {
        class: 'name-form',
        novalidate: true,
        submit: (event) => {
          event.preventDefault();
          if (!cleanText(input.value)) {
            error.textContent = m.needName;
            input.focus();
            return;
          }
          finish(draft);
          go({ view: 'done' });
        },
      },
      h('div', { class: 'fill' }, heading(m.nameTitle), h('p', { class: 'sub', id: 'name-help' }, m.nameHelp), input, error),
      h('button', { type: 'submit', class: 'btn btn-main' }, m.done),
    ),
  );
  input.focus({ preventScroll: true });
}

/** リンクを作って保存する。直したときも同じ手順で作り直す。 */
function finish(draft: Draft): void {
  const hash = encodeQuiz(draftToQuiz(draft));
  addToList(store, 'mine', quizKey(hash));
  if (!draft.counted) tracker.made();
  saveDraft(store, Object.assign(draft, { hash, counted: true }));
}

/* ---------- 完成・編集・シェア ---------- */

function renderDone(draft: Draft, hash: string): void {
  const url = quizUrl(location.origin, hash, lang);
  show(
    'done',
    'violet',
    h('div', { class: 'bar' }, h('div', { class: 'bar-row' }, iconButton('close', m.close, () => go({ view: 'top' })))),
    h(
      'div',
      { class: 'fill' },
      h(
        'div',
        { class: 'cover', 'aria-hidden': 'true' },
        bars(TOTAL, 0),
        avatar(initialOf(draft.name)),
        h('b', {}, yearText(cleanText(draft.name))),
        h('span', {}, m.start),
      ),
    ),
    h(
      'div',
      { class: 'stack' },
      heading(m.madeTitle),
      button([icon('share'), m.share], 'btn btn-main', () =>
        openShare(m.invite(cleanText(draft.name)), url, () => tracker.hit('share')),
      ),
      h(
        'div',
        { class: 'pair' },
        button(m.edit, 'btn btn-sub', () => go({ view: 'edit' })),
        button(m.preview, 'btn btn-sub', () => {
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
    h('div', { class: 'bar' }, h('div', { class: 'bar-row' }, iconButton('back', m.back, () => back({ view: 'done' })))),
    heading(m.edit),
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
    button(m.done, 'btn btn-main push', () => back({ view: 'done' })),
  );
}

function renderEditItem(draft: Draft, step: number): void {
  const item: DraftItem = draft.items[step]!;
  const max = limitsFor(lang);
  formScreen(
    'edit-item',
    STEP_TONES[step]!,
    {
      title: item.q,
      fields: [
        { label: m.correctAnswer, value: item.a, max: max.choice },
        { label: m.wrongAnswer(1), value: item.w[0], max: max.choice },
        { label: m.wrongAnswer(2), value: item.w[1], max: max.choice },
      ],
      action: m.done,
      fallback: { view: 'edit' },
    },
    (values) => {
      const problem = checkAnswers(values);
      if (problem) return { index: problem.index, message: m[problem.problem] };
      const [a = '', w1 = '', w2 = ''] = values;
      draft.items[step] = { ...item, a, w: [w1, w2] };
      finish(draft);
      back({ view: 'edit' });
      return null;
    },
  );
}

function openShare(text: string, url: string, onShare: () => void): void {
  const status = h('p', { class: 'toast', role: 'status' });
  const manual = h('input', { type: 'text', readonly: true, class: 'manual-link', 'aria-label': m.quizLink });
  manual.value = url;
  manual.hidden = true;
  const circle = (name: IconName, label: Child[]): Child[] => [h('span', { class: 'circle' }, icon(name)), h('span', {}, ...label)];
  const link = (name: IconName, label: string, href: string): HTMLElement =>
    h('a', { href, target: '_blank', rel: 'noopener noreferrer', class: 'share-item', click: onShare }, ...circle(name, [label]));

  async function copy(): Promise<void> {
    onShare();
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = m.copied;
    } catch {
      // コピーできないアプリ内ブラウザでは、リンクを見せて手で選んでもらう。
      manual.hidden = false;
      manual.focus();
      manual.select();
      status.textContent = m.copyByHand;
    }
  }

  async function other(): Promise<void> {
    onShare();
    try {
      await navigator.share({ text, url });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') status.textContent = m.shareFailed;
    }
  }

  openSheet(
    m.share,
    m.close,
    h(
      'div',
      { class: 'share-row' },
      // その言語の人がよく使うアプリを先頭に出す。
      lang === 'ja' ? link('chat', 'LINE', lineShareUrl(text, url)) : link('chat', 'WhatsApp', whatsappShareUrl(text, url)),
      link('pen', 'X', xShareUrl(text, url)),
      button(circle('link', [m.copyLink[0], h('wbr'), m.copyLink[1]]), 'share-item', () => void copy()),
      typeof navigator.share === 'function' && button(circle('more', [m.other]), 'share-item', () => void other()),
    ),
    manual,
    status,
    h('p', { class: 'sheet-note' }, m.linkNote),
  );
}

/* ---------- 答える ---------- */

function renderReceived(step: number | undefined): void {
  const hash = location.hash.slice(1);
  const decoded = decodeQuiz(hash);
  if (!decoded.ok) return renderBroken(decoded.reason);
  const mine = readList(store, 'mine').includes(quizKey(hash));
  if (!mine) tracker.opened(quizKey(hash));
  renderPlay(translateQuiz(decoded.quiz, lang), hash, mine ? 'mine' : 'received', step);
}

function renderBroken(reason: 'broken' | 'version'): void {
  show(
    'broken',
    'violet',
    h(
      'div',
      { class: 'fill' },
      heading(...joined(m.brokenTitle)),
      h(
        'p',
        { class: 'sub' },
        reason === 'version' ? m.brokenVersion : m.brokenLink,
      ),
    ),
    startButton(m.create),
    footer(),
  );
}

/** 答える画面の中を移動する。クイズの URL はそのまま残す。 */
function goPlay(current: Play, step?: number): void {
  const view = current.kind === 'sample' ? 'sample' : 'quiz';
  go({ view, step }, current.hash ? quizUrl('', current.hash, lang) : BASE_PATH);
}

function renderPlay(quiz: Play['quiz'], hash: string, kind: Play['kind'], step: number | undefined): void {
  if (play?.hash !== hash || play.kind !== kind) play = newPlay(store, hash, kind, quiz);
  play.quiz = quiz; // 言語を切り替えたときは、答えた分を残して文だけ替わる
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
      kind !== 'received' && h('p', { class: 'tag' }, kind === 'sample' ? m.sample : m.preview),
      avatar(initialOf(quiz.name)),
      heading(...joined(m.yearTitle(quiz.name))),
      h('p', { class: 'sub' }, m.introSub),
    ),
    button(answering ? m.resume : m.start, 'btn btn-main', () => {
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
  const { quiz, orders, picks, kind, hash } = current;
  const question = quiz.questions[step]!;
  const status = h('p', { class: 'sr', role: 'status' });
  const next = button(m.next, 'btn btn-main', () => goPlay(current, step + 1));

  const options = orders[step]!.map((choice, i) => {
    const mark = h('i', {}, 'ABC'[i]!);
    const element = button([mark, h('span', {}, answerText(question, choice))], 'option', (event) => choose(choice, event));
    return { choice, mark, element };
  });

  function reveal(): void {
    for (const { choice, mark, element } of options) {
      const correct = choice === 0;
      const wrong = !correct && choice === picks[step];
      element.classList.add(correct ? 'is-correct' : wrong ? 'is-wrong' : 'is-rest');
      element.setAttribute('aria-disabled', 'true');
      if (correct || wrong) mark.replaceChildren(icon(correct ? 'check' : 'close'), sr(correct ? m.correct : m.wrong));
    }
  }

  function choose(choice: Pick, event: Event): void {
    if (picks.length > step) return;
    picks.push(choice);
    savePlay(store, current);
    if (kind === 'received') {
      if (picks.length === TOTAL) tracker.answered(quizKey(hash));
      else tracker.played(quizKey(hash), picks.length);
    }
    reveal();
    const correct = choice === 0;
    status.textContent = correct ? m.correct : m.wrongIs(question.a);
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
        h('p', { class: 'who' }, avatar(initialOf(quiz.name)), h('b', {}, m.person(quiz.name))),
        iconButton('close', m.close, () => goPlay(current)),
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
          before && sr(`${picks[step - 1] === 0 ? m.correct : m.wrongIs(before.a)}${lang === 'ja' ? '。' : '. '}`),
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
  const score = scoreOf(picks);
  /** 長い版のリンクで開いた人も、送るときは短いものにする。 */
  const shareUrl = (): string => {
    const short = shortenHash(hash);
    if (kind === 'mine') addToList(store, 'mine', quizKey(short));
    return quizUrl(location.origin, short, lang);
  };
  const review = h(
    'section',
    { class: 'review' },
    h('h2', { tabindex: -1 }, m.review),
    h(
      'ol',
      { class: 'panel rows' },
      ...quiz.questions.map((question, i) => {
        const correct = picks[i] === 0;
        return h(
          'li',
          { class: 'review-item' },
          h('span', { class: `mark ${correct ? 'is-correct' : 'is-wrong'}` }, icon(correct ? 'check' : 'close'), sr(correct ? m.correct : m.wrong)),
          h(
            'span',
            { class: 'row-text' },
            h('small', {}, question.q),
            question.a,
            !correct && h('small', {}, sr(m.picked), h('s', {}, answerText(question, picks[i]!))),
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
        h('span', { class: 'result-who' }, yearText(quiz.name)),
        h('span', { class: 'score' }, h('b', {}, String(score)), h('span', {}, `/${TOTAL}`), sr(m.points)),
        h('span', { class: 'comment' }, m.comment(score)),
      ),
      h(
        'div',
        { class: 'stack' },
        kind === 'mine'
          ? button([icon('share'), m.share], 'btn btn-main', () =>
              openShare(m.invite(quiz.name), shareUrl(), () => tracker.hit('share')),
            )
          : button(kind === 'sample' ? [m.create, icon('next')] : m.yourTurn, 'btn btn-main', join),
        kind === 'received' &&
          button(m.shareResult, 'btn btn-sub', () =>
            openShare(m.resultShare(quiz.name, score), shareUrl(), () => undefined),
          ),
      ),
      button([m.review, icon('down')], 'link', () => {
        review.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
        review.querySelector('h2')!.focus({ preventScroll: true });
      }),
    ),
    review,
  );
}

/** 結果から作り始める。作りかけがあれば、消さずに続きを開く。 */
function join(): void {
  const draft = readDraft();
  if (!draft || draft.hash !== null) return start();
  const step = nextStep(draft);
  go(step < TOTAL ? { view: 'make', step } : { view: 'name' });
}

/* ---------- はじまり ---------- */

tracker.visit(hasHash());
// 入口の印と計測の設定は読み終えたので、URL から消す。
if (location.search) history.replaceState(history.state, '', hasHash() ? location.pathname + location.hash : BASE_PATH);
applyLang();
window.addEventListener('popstate', render);
render();

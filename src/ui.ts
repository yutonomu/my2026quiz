import { h, icon, type Child, type IconName, type Props } from './dom.ts';
import { phrasesOf } from './templates.ts';

export type Tone = 'violet' | 'pink' | 'green' | 'orange' | 'blue' | 'purple';
/** 質問ごとの背景色。 */
export const STEP_TONES: readonly Tone[] = ['pink', 'green', 'orange', 'blue', 'purple'];

export const heading = (...children: Child[]): HTMLElement => h('h1', { tabindex: -1 }, ...children);
/** 途中で改行させたくないまとまり */
export const nb = (text: string): HTMLElement => h('span', { class: 'nb' }, text);
/** 質問文。用意した質問は、語の途中で改行しない。 */
export function question(text: string): Child {
  const phrases = phrasesOf(text);
  if (phrases.length === 1) return text;
  return h('span', { class: 'keep' }, ...phrases.flatMap((phrase, i) => (i ? [h('wbr'), phrase] : [phrase])));
}
export const sr = (text: string): HTMLElement => h('span', { class: 'sr' }, text);

export function button(
  label: Child | Child[],
  className: string,
  click: (event: Event) => void,
  props: Props = {},
): HTMLButtonElement {
  return h('button', { type: 'button', class: className, click, ...props }, ...(Array.isArray(label) ? label : [label]));
}

export function iconButton(name: IconName, label: string, click: () => void): HTMLButtonElement {
  return button(icon(name), 'icon-button', click, { 'aria-label': label });
}

/** 上の5本の線。current までを塗る。 */
export function bars(total: number, current: number): HTMLElement {
  return h(
    'div',
    { class: 'bars', 'aria-hidden': 'true' },
    ...Array.from({ length: total }, (_, i) => h('span', { class: i < current ? 'done' : i === current ? 'now' : '' })),
  );
}

export function avatar(initial: string): HTMLElement {
  return h('span', { class: 'avatar', 'aria-hidden': 'true' }, initial);
}

/** 下から出るシート。閉じる操作（×、外側のタップ、Esc、戻る）はブラウザの dialog に任せる。 */
export function openSheet(title: string, closeLabel: string, ...children: Child[]): { close: () => void } {
  const dialog = h(
    'dialog',
    { class: 'sheet', 'aria-label': title },
    h(
      'div',
      { class: 'sheet-body' },
      h('div', { class: 'sheet-head' }, h('h2', { tabindex: -1, autofocus: true }, title), iconButton('close', closeLabel, () => close())),
      ...children,
    ),
  );
  const close = (): void => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.remove();
  };
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  return { close };
}

export function closeSheets(): void {
  for (const dialog of document.querySelectorAll('dialog')) dialog.remove();
}

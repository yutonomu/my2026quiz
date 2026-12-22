/** 画面の部品を作る。文字は必ずテキストとして入れるので、HTML として解釈されることはない。 */
export type Child = Node | string | null | false | undefined;
type Props = Record<string, string | number | boolean | ((event: Event) => void) | null | undefined>;

function apply(element: Element, props: Props, children: Child[]): void {
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (typeof value === 'function') element.addEventListener(name, value);
    else element.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children) {
    if (child !== null && child !== false && child !== undefined) element.append(child);
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  apply(element, props, children);
  return element;
}

export function svg(viewBox: string, className: string, paths: string[]): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const root = document.createElementNS(ns, 'svg');
  apply(root, { viewBox, class: className, 'aria-hidden': 'true', focusable: 'false' }, []);
  for (const d of paths) {
    const path = document.createElementNS(ns, 'path');
    apply(path, { d, pathLength: 1 }, []);
    root.append(path);
  }
  return root;
}

/** 赤ペンの丸。 */
export const maru = (): SVGSVGElement =>
  svg('0 0 48 48', 'mark mark-maru', ['M27 6C14 4 5 13 6 25s11 18 21 17 16-10 15-20S32 6 21 8']);

/** 赤ペンのチェック（日本のテストで、まちがいに付ける印）。 */
export const check = (): SVGSVGElement => svg('0 0 48 48', 'mark mark-check', ['M8 26l11 13L41 8']);

/** 花丸。 */
export const hanamaru = (): SVGSVGElement => {
  const petals: string[] = [];
  const point = (angle: number, radius: number): string =>
    `${(60 + Math.cos(angle) * radius).toFixed(1)} ${(60 + Math.sin(angle) * radius).toFixed(1)}`;
  const count = 9;
  let d = `M${point(-Math.PI / 2, 38)}`;
  for (let i = 0; i < count; i++) {
    const from = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const step = (2 * Math.PI) / count;
    d += `C${point(from - step * 0.15, 60)} ${point(from + step * 1.15, 60)} ${point(from + step, 38)}`;
  }
  petals.push('M62 58c-4-5-11 0-9 6s13 7 17-1-3-20-14-19-19 13-15 25 18 18 30 11 15-24 7-34-24-14-35-6', d);
  return svg('0 0 120 120', 'hanamaru', petals);
};

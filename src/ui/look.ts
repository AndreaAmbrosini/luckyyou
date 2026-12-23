// Where eyes look. Every pair in the app turns its pupils by --look-x and
// --look-y, each -1 to 1 (Eyes.tsx, Mascot.tsx).

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What is this far away, in pixels, or further, is looked at from the corner of the eye. */
const FAR = 240;

/** The middle of `element`, in the window. */
export function middle(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** Turns `eyes`, whose middle is `from`, towards `to`. Returns how far away that is, in pixels. */
export function lookTowards(eyes: HTMLElement, from: Point, to: Point): number {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const away = Math.hypot(x, y);
  const reach = Math.max(away, FAR);
  eyes.style.setProperty('--look-x', (x / reach).toFixed(2));
  eyes.style.setProperty('--look-y', (y / reach).toFixed(2));
  return away;
}

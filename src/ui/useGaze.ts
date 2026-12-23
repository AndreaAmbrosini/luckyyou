import { useCallback, useEffect, useRef, type RefObject } from 'react';

/** How long a glance lasts once nothing holds it, in milliseconds. */
const GLANCE = 2000;
/** Things this far away or further, in pixels, are looked at from the corner of the eye. */
const FAR = 220;

const lessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** What a glance can land on: a whole tile, else a control. */
const seenAt = (at: EventTarget | null) =>
  at instanceof Element
    ? (at.closest('[data-tile]') ?? at.closest('button, a, input, label'))
    : null;

/**
 * Gives every pair of eyes in `room`, each in an element with `data-eyes`,
 * something to look at: the tile or control under the pointer or, while
 * `chase`, the pointer itself. It writes `--look-x` and `--look-y` straight
 * to those elements, so a moving pointer never renders anything. Whoever is
 * looked at looks straight out; with nothing to look at, both go, and the
 * eyes rest as they would without it. Returns `glance`, for a look at
 * something else.
 */
export function useGaze(room: RefObject<HTMLElement | null>, chase: boolean) {
  const target = useRef<Element | Point | null>(null);
  const pointer = useRef<Point | null>(null);
  const chasing = useRef(chase);
  const frame = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);

  const aim = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const at = target.current;
      const seen = at instanceof Element && at.isConnected ? at : null;
      let to = at instanceof Element ? seen && middle(seen) : at;
      if (chasing.current) to = pointer.current;
      if (lessMotion()) to = null;
      const eyes = [...(room.current?.querySelectorAll<HTMLElement>('[data-eyes]') ?? [])];
      // Every place is read before anything is written, so the page is laid out once.
      const froms = eyes.map((each) =>
        to && (chasing.current || !seen?.contains(each)) ? middle(each) : null,
      );
      eyes.forEach((each, index) => {
        if (!to) {
          each.style.removeProperty('--look-x');
          each.style.removeProperty('--look-y');
          return;
        }
        const from = froms[index];
        const x = from ? to.x - from.x : 0;
        const y = from ? to.y - from.y : 0;
        const away = Math.hypot(x, y);
        const reach = Math.max(away, FAR);
        each.style.setProperty('--look-x', (x / reach).toFixed(2));
        each.style.setProperty('--look-y', (y / reach).toFixed(2));
        // A glance spreads outwards from what drew it; a chase keeps up.
        each.style.setProperty('--look-delay', `${chasing.current ? 0 : Math.round(away / 6)}ms`);
      });
    });
  }, [room]);

  const glance = useCallback(
    (at: Element | Point | null) => {
      target.current = at;
      clearTimeout(rest.current);
      rest.current = setTimeout(() => {
        target.current = null;
        aim();
      }, GLANCE);
      aim();
    },
    [aim],
  );

  useEffect(() => {
    chasing.current = chase;
    target.current = null;
    aim();
  }, [chase, aim]);

  useEffect(() => {
    const over = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      const seen = seenAt(event.target);
      if (!seen) {
        // Off everything: the last glance runs out by itself.
        if (target.current) glance(target.current);
        return;
      }
      clearTimeout(rest.current);
      if (seen === target.current) return;
      target.current = seen;
      aim();
    };
    const move = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      if (chasing.current) aim();
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('pointermove', move, { passive: true });
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointermove', move);
      clearTimeout(rest.current);
      cancelAnimationFrame(frame.current);
    };
  }, [aim, glance]);

  return glance;
}

function middle(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

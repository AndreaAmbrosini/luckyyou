import { useEffect, type RefObject } from 'react';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** What is this far away, in pixels, or further, is looked at out of the corner of an eye. */
const FAR = 260;
/** How long the pointer rests before the eyes go back to what they were watching. */
const BORED_MS = 2500;

const centre = (element: Element): Point => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

/**
 * Turns the eyes of everything marked `data-watches` in or on `watchers`
 * towards `at`, or straight out at us when that is null, and again whenever
 * `act` changes. While `follows`, they follow the pointer for as long as it
 * keeps moving.
 */
export function useGaze(
  watchers: RefObject<HTMLElement | null>,
  { at, act, follows }: { at: RefObject<Element | null> | null; act: number; follows: boolean },
) {
  useEffect(() => {
    const look = (point: Point | null) => {
      const turns = [
        ...(watchers.current?.querySelectorAll<HTMLElement>('[data-watches]') ?? []),
      ].map((element) => {
        if (!point) return { element, x: 0, y: 0 };
        const from = centre(element);
        const [x, y] = [point.x - from.x, point.y - from.y];
        const reach = Math.max(FAR, Math.hypot(x, y));
        return { element, x: x / reach, y: y / reach };
      });
      for (const { element, x, y } of turns) {
        element.style.setProperty('--look-x', x.toFixed(2));
        element.style.setProperty('--look-y', y.toFixed(2));
      }
    };
    const lookBack = () => look(at?.current ? centre(at.current) : null);
    lookBack();
    if (!follows) return;

    let frame = 0;
    let bored: number | undefined;
    const onPointer = ({ clientX: x, clientY: y }: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => look({ x, y }));
      window.clearTimeout(bored);
      bored = window.setTimeout(lookBack, BORED_MS);
    };
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(bored);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [watchers, at, act, follows]);
}

import { useEffect, type RefObject } from 'react';
import { lookTowards, middle, type Point } from '../../ui/look';

/** How long the pointer rests before the eyes go back to what they were watching. */
const BORED_MS = 2500;

/**
 * Turns the eyes of everything marked `data-watches` in or on `watchers`
 * towards `at`, or straight out at us when that is null, and again whenever
 * `act` changes. While `follows`, they follow the pointer for as long as it
 * keeps moving.
 */
export function useWatching(
  watchers: RefObject<HTMLElement | null>,
  { at, act, follows }: { at: RefObject<Element | null> | null; act: number; follows: boolean },
) {
  useEffect(() => {
    const look = (point: Point | null) => {
      const eyes = [...(watchers.current?.querySelectorAll<HTMLElement>('[data-watches]') ?? [])];
      // Every place is read before anything is written, so the page is laid out once.
      const froms = eyes.map(middle);
      eyes.forEach((each, index) => lookTowards(each, froms[index]!, point ?? froms[index]!));
    };
    const lookBack = () => look(at?.current ? middle(at.current) : null);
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

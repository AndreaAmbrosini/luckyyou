// Where everyone sits, in stage pixels (1280 by 720): up to 8 on one long
// sofa, more on two, one behind the other, so nobody gets small. A lap is the
// line the cat walks on; everything about a person is measured from theirs.

import { nameTag, STAGE, stagePx } from '../../scenario-kit';

export interface Seat {
  readonly name: string;
  readonly row: number;
  /** Their place in the row, from the left. */
  readonly place: number;
  /** The middle of their lap, and the line the cat stands on. */
  readonly x: number;
  readonly lap: number;
}

export interface Sofa {
  readonly lap: number;
  /** Its seat, between its arms. */
  readonly left: number;
  readonly right: number;
}

export interface Layout {
  /** How big a person's head box is, and the cat to go with it: stage pixels to a cat unit. */
  readonly size: number;
  readonly cat: number;
  readonly slot: number;
  /** A sofa's arm's width. */
  readonly arm: number;
  readonly seats: readonly Seat[];
  /** Back to front. */
  readonly sofas: readonly Sofa[];
}

/** A lap is this far down a person's box, in shares of its size. */
export const LAP = 1.32;
/** The most people on one sofa. */
const ONE_SOFA = 8;
/** Room for the captions at the top. */
const HEADROOM = 104;
/** Kept free either side of the longest sofa, where a cat can push things off. */
const MARGIN = 28;
/** Hands up reach this far over a lap, and feet this far under it, in head boxes. */
const REACH = LAP - 0.02;
const FEET = 0.5;

export function layoutFor(names: readonly string[]): Layout {
  const rows = names.length > ONE_SOFA ? 2 : 1;
  const front = Math.floor(names.length / rows);
  const counts = rows === 1 ? [names.length] : [names.length - front, front];
  const most = Math.max(...counts);
  const arm = most > 6 ? 66 : 84;
  const slot = Math.min(290, (STAGE.width - 2 * MARGIN - 2 * arm) / most);
  const tallest = rows === 1 ? 290 : 168;
  // Shoulder to shoulder: a box is wider than its slot, a shirt isn't.
  const size = Math.min(tallest, slot * 1.28);
  const laps =
    rows === 1
      ? [Math.min(560, STAGE.height - 24 - FEET * size)]
      : [HEADROOM + REACH * size, STAGE.height - 14 - FEET * size];
  let next = 0;
  const seats: Seat[] = [];
  const sofas = counts.map((count, row): Sofa => {
    const left = (STAGE.width - count * slot) / 2;
    for (let place = 0; place < count; place++) {
      seats.push({
        name: names[next++]!,
        row,
        place,
        x: left + slot * (place + 0.5),
        lap: laps[row]!,
      });
    }
    return { lap: laps[row]!, left, right: left + count * slot };
  });
  return { size, cat: size / 162, slot, arm, seats, sofas };
}

/** The top of a sofa's arms, in stage pixels. */
export const armTop = (sofa: Sofa, { size }: Layout) => sofa.lap - size * 0.42;

export interface TagSpec {
  readonly size: number;
  readonly maxWidth: number;
  /** Its top, from their lap down: on their knees, and on their chest once they get up. */
  readonly knees: number;
  readonly standing: number;
  /** How far the widest tag of all sticks out of its slot. */
  readonly over: number;
}

/**
 * Everyone's name tag, on their knees under the cat. All the same size, and
 * where long names would touch, every other one hangs lower.
 */
export function tagsFor(layout: Layout): Map<string, TagSpec> {
  const { slot, size, seats } = layout;
  const spec = { size: Math.min(48, Math.max(22, size * 0.185)), maxWidth: slot - 8 };
  // The kit widens a tag only for a name that won't fit on two lines.
  const widest = Math.max(
    ...seats.map(({ name }) => parseFloat(nameTag(name, spec).style.maxWidth)),
  );
  const crowded = widest > slot - 4;
  const twoLines = (2 * 1.1 + 0.15) * stagePx('--size-stage-tag-min') + 2 * stagePx('--line');
  return new Map(
    seats.map(({ name, place }) => {
      const low = crowded && place % 2 === 1 ? twoLines + 5 : 0;
      const knees = size * (crowded ? 0.04 : 0.12) + low;
      return [
        name,
        { ...spec, knees, standing: size * (0.76 - LAP) + low, over: Math.max(0, widest - slot) },
      ];
    }),
  );
}

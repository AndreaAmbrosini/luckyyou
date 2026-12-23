// How close the show looks. It pushes in on every lap the cat tries, closest
// where it lies down, and draws back when the cat moves on. The lap it stays
// on gets exactly the shots the near misses got, until it is asleep.

import { STAGE } from '../../scenario-kit';
import { smooth } from './acting';
import { armTop, type Layout, type Seat } from './layout';
import type { Plan } from './plan';

/** What is in the middle, in stage pixels, and how many times closer it looks. */
export interface Shot {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

interface Key extends Shot {
  readonly at: number;
  readonly over: number;
}

export const WIDE: Shot = { x: STAGE.width / 2, y: STAGE.height / 2, zoom: 1 };

/** How big a head box gets at the closest, in stage pixels, and the most it zooms. */
const CLOSEST = { size: 320, zoom: 1.85 } as const;

export function filmed(plan: Plan, layout: Layout): (t: number) => Shot {
  const { size } = layout;
  const most = Math.min(CLOSEST.zoom, Math.max(1.12, CLOSEST.size / size));
  /** On a lap, `share` of the way in: their hands at the top, their name at the foot. */
  const on = (seat: Seat, share: number): Shot => ({
    x: seat.x,
    y: seat.lap - 0.58 * size,
    zoom: 1 + (most - 1) * share,
  });
  const keys: Key[] = [{ at: 0, over: 0, ...WIDE }];
  const cut = (at: number, over: number, shot: Shot) => void keys.push({ at, over, ...shot });

  const start = layout.sofas.at(-1)!;
  cut(0.45, 0.6, {
    x: plan.side < 0 ? start.left : start.right,
    y: armTop(start, layout) - 0.05 * size,
    zoom: most * 1.1,
  });
  cut(plan.aboard - 0.75, 0.75, WIDE);
  for (const visit of plan.visits) {
    const { kind, seat, from, to } = visit;
    // A look back is seen from close by, up to where it goes back to.
    if (kind === 'look') {
      cut(from - 0.35, 0.5, on(seat, 0.45));
      continue;
    }
    cut(from - 0.2, 0.5, on(seat, kind === 'sniff' ? 0.4 : 0.7));
    if (visit.shut !== undefined) {
      cut(visit.turns!.to - 0.15, 0.5, on(seat, 0.9));
      cut(visit.shut, visit.peek! - visit.shut, on(seat, 1));
    }
    const back = kind === 'sleep' ? plan.asleep + 0.3 : to - 0.25;
    cut(back, 0.55, WIDE);
  }
  cut(plan.dark + 0.1, 1.5, on(plan.unlucky, 0.75));

  return (t) => {
    let k = keys.length - 1;
    while (k > 0 && keys[k]!.at > t) k--;
    const to = keys[k]!;
    const from = keys[Math.max(0, k - 1)]!;
    const u = to.over > 0 ? smooth((t - to.at) / to.over) : 1;
    const shot = {
      x: from.x + (to.x - from.x) * u,
      y: from.y + (to.y - from.y) * u,
      zoom: from.zoom + (to.zoom - from.zoom) * u,
    };
    // Never past the edge of the room.
    const half = { x: STAGE.width / 2 / shot.zoom, y: STAGE.height / 2 / shot.zoom };
    return {
      x: Math.min(STAGE.width - half.x, Math.max(half.x, shot.x)),
      y: Math.min(STAGE.height - half.y, Math.max(half.y, shot.y)),
      zoom: shot.zoom,
    };
  };
}

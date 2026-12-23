// What the cat and everyone on the sofa look like at a moment of the show,
// worked out from the plan alone, so any frame can be drawn on its own.

import type { Mood } from '../../scenario-kit';
import { breathing, kneading, mix, STRIDE, walking, type Pose } from './cat';
import { armTop, type Layout, type Seat } from './layout';
import type { Arms } from './parts';
import { entrance, type Exit, type Leg, type Plan, type Span, type Visit } from './plan';

export type CatState =
  | 'lurk'
  | 'leap'
  | 'walk'
  | 'sniff'
  | 'knead'
  | 'turn'
  | 'lie'
  | 'doze'
  | 'peek'
  | 'up'
  | 'look'
  | 'asleep';

export interface CatNow {
  readonly x: number;
  readonly y: number;
  readonly yaw: number;
  readonly pose: Pose;
  readonly state: CatState;
  /** Behind the sofa's arm and whoever sits by it, showing only over its top. */
  readonly behind: boolean;
}

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (u: number) => clamp(u) * clamp(u) * (3 - 2 * clamp(u));
const within = (span: Span | undefined, t: number) => !!span && t >= span.from && t < span.to;

/** From 0 to 1 at a steady pace, with a short start and stop. */
function pace(u: number): number {
  const ramp = 0.16;
  const top = 1 / (1 - ramp);
  if (u < ramp) return (top * u * u) / (2 * ramp);
  if (u > 1 - ramp) return 1 - (top * (1 - u) * (1 - u)) / (2 * ramp);
  return top * (u - ramp / 2);
}

/** Its last key at `t`, and the one before. */
function keyed<K extends { at: number }>(keys: readonly K[], t: number): [K, K] {
  let k = keys.length - 1;
  while (k > 0 && keys[k]!.at > t) k--;
  return [keys[Math.max(0, k - 1)]!, keys[k]!];
}

/** Times the cat comes out from behind the arm, ducks and leaps, from the plan's `aboard`. */
const OUT = { up: 0.3, over: 0.32, duck: 0.78, leap: 0.5 } as const;

export function catAt(plan: Plan, layout: Layout, t: number, still: boolean): CatNow {
  const { cat: k } = layout;
  const [poseBefore, poseNow] = keyed(plan.poses, t);
  let pose = mix(
    poseBefore.pose,
    poseNow.pose,
    poseNow.over > 0 ? smooth((t - poseNow.at) / poseNow.over) : 1,
  );
  const [yawBefore, yawNow] = keyed(plan.yaws, t);
  const yaw =
    yawNow.over > 0
      ? yawBefore.yaw + (yawNow.yaw - yawBefore.yaw) * smooth((t - yawNow.at) / yawNow.over)
      : yawNow.yaw;

  if (t < plan.aboard) {
    const sofa = layout.sofas.at(-1)!;
    const top = armTop(sofa, layout);
    const edge = plan.side < 0 ? sofa.left : sofa.right;
    const x = edge + plan.side * (layout.arm / 2 - 26 * k);
    const leapt = plan.aboard - OUT.leap;
    const lurking = top + 30 * k;
    const low = top + 165 * k;
    const ducked = top + 165 * k;
    if (t < leapt) {
      const up = smooth((t - OUT.up) / OUT.over);
      const down = smooth((t - (plan.aboard - OUT.duck)) / 0.24);
      const y = low + (lurking - low) * up + (ducked - lurking) * down;
      return { x, y, yaw, pose, state: 'lurk', behind: true };
    }
    const first = entrance(layout, plan.side);
    const u = clamp((t - leapt) / (OUT.leap - 0.05));
    const high = layout.size * 0.52 + 100 * k;
    return {
      x: x + (first.x - x) * u,
      y: ducked + (first.lap - ducked) * u - high * 4 * u * (1 - u),
      yaw,
      pose,
      state: 'leap',
      behind: u < 0.5,
    };
  }

  const leg = plan.legs.find((each) => t >= each.from && t < each.to);
  if (leg) {
    const u = (t - leg.from) / (leg.to - leg.from);
    if (leg.leap) {
      const high = 66 * k + 0.3 * Math.abs(leg.y1 - leg.y0);
      return {
        x: leg.x0 + (leg.x1 - leg.x0) * u,
        y: leg.y0 + (leg.y1 - leg.y0) * u - high * 4 * u * (1 - u),
        yaw,
        pose,
        state: 'leap',
        behind: false,
      };
    }
    const along = pace(u);
    const speed = Math.abs(leg.x1 - leg.x0) / (leg.to - leg.from) / k;
    // The faster it goes, the longer its steps.
    const stride = STRIDE * k * Math.max(1, (speed / 300) ** 0.7);
    const steps = (Math.abs(leg.x1 - leg.x0) * along) / stride;
    pose = walking(pose, steps, smooth(Math.min(u, 1 - u) / 0.12));
    return {
      x: leg.x0 + (leg.x1 - leg.x0) * along,
      y: leg.y0,
      yaw,
      pose,
      state: 'walk',
      behind: false,
    };
  }

  const spot = restingAt(plan, t);
  const visit = plan.visits.findLast((each) => t >= each.from);
  const at = { ...spot, yaw, behind: false };
  if (!visit || t >= visit.to) return { ...at, pose, state: 'walk' };
  if (within(visit.kneads, t)) {
    const { from, to } = visit.kneads!;
    const depth = smooth(Math.min(t - from, to - t) / 0.15);
    return { ...at, pose: kneading(pose, (t - from) * PUSHES, depth), state: 'knead' };
  }
  if (within(visit.turns, t)) {
    const { from, to } = visit.turns!;
    return {
      ...at,
      pose: walking(pose, (t - from) * 2.4, 0.5 * smooth((to - t) / 0.2)),
      state: 'turn',
    };
  }
  if (visit.shut !== undefined && t >= visit.turns!.to) {
    const { shut, peek, decides } = visit as Required<Visit>;
    if (t >= plan.settles && visit.kind === 'sleep') {
      const breath = still ? 0 : (t - plan.settles) / 2.6;
      return {
        ...at,
        pose: caught(plan, breathing(pose, breath, 1.3), t),
        state: t < plan.asleep ? 'doze' : 'asleep',
      };
    }
    if (t < shut) return { ...at, pose, state: 'lie' };
    if (t < peek) return { ...at, pose: breathing(pose, (t - shut) / 1.5), state: 'doze' };
    // One eye goes round the room.
    const peeking = t < decides;
    const gaze = Math.sin(((t - peek) / (decides - peek)) * 2 * Math.PI) * 0.9;
    return {
      ...at,
      pose: peeking ? { ...pose, gazeX: gaze } : pose,
      state: peeking ? 'peek' : 'up',
    };
  }
  if (visit.kind === 'look') return { ...at, pose, state: 'look' };
  // Its nose goes up and down as it sniffs.
  const sniffing = smooth(Math.min(t - visit.from, visit.from + 0.7 - t) / 0.12);
  const dip = Math.sin((t - visit.from) * 2 * Math.PI * 3.4) * sniffing;
  return {
    ...at,
    pose: { ...pose, pitch: pose.pitch + 5 * dip, ny: pose.ny + 2 * dip, nx: pose.nx + 2 * dip },
    state: 'sniff',
  };
}

/** Kneading, it pushes with both paws in turn this many times a second. */
const PUSHES = 1.9;

/** The push of its paws, -1 to 1 for one and the other; 0 when it isn't kneading. */
function pushAt(plan: Plan, t: number): number {
  const kneads = plan.visits.find((visit) => within(visit.kneads, t))?.kneads;
  if (!kneads) return 0;
  const depth = smooth(Math.min(t - kneads.from, kneads.to - t) / 0.15);
  return Math.sin((t - kneads.from) * PUSHES * 2 * Math.PI) * depth;
}

/** Asleep, but it knows when a lap means to leave: one eye, on them. */
function caught(plan: Plan, pose: Pose, t: number): Pose {
  const { from, to } = plan.tries;
  const u = smooth(Math.min(t - from - 0.3, to + 0.25 - t) / 0.14);
  if (u <= 0) return pose;
  return mix(
    pose,
    { ...pose, near: 0.85, ears: 0.6, pupil: 0.1, gazeY: 1, gazeX: -0.4, roll: 6 },
    u,
  );
}

/** Where it is between walks. */
function restingAt(plan: Plan, t: number): { x: number; y: number } {
  const before = plan.legs.findLast((leg) => leg.to <= t);
  if (before) return { x: before.x1, y: before.y1 };
  const { seat } = plan.visits[0]!;
  const first: Leg | undefined = plan.legs[0];
  return first && first.from < plan.visits[0]!.from
    ? { x: first.x0, y: first.y0 }
    : { x: seat.x, y: seat.lap };
}

/** When the cat was on each person's lap, passing or staying. */
export function lapsOf(plan: Plan, layout: Layout): Map<string, Span[]> {
  const spans = new Map<string, { from: number; to: number }[]>(
    layout.seats.map(({ name }) => [name, []]),
  );
  const step = 1 / 60;
  for (let t = plan.aboard; t < plan.asleep; t += step) {
    const now = catAt(plan, layout, t, true);
    if (now.state === 'leap') continue;
    const on = seatUnder(layout, now);
    if (!on) continue;
    const mine = spans.get(on.name)!;
    const open = mine.at(-1);
    if (open && t - open.to < 2.5 * step) open.to = t;
    else mine.push({ from: t, to: t });
  }
  spans.get(plan.unlucky.name)!.at(-1)!.to = Infinity;
  return spans;
}

/** Whose lap the cat is on. */
export function seatUnder(layout: Layout, { x, y }: { x: number; y: number }): Seat | undefined {
  return layout.seats.find(
    (seat) => Math.abs(seat.lap - y) < 2 && Math.abs(seat.x - x) <= layout.slot / 2,
  );
}

export interface PersonNow {
  readonly mood: Mood;
  readonly arms: Arms;
  readonly sweat: boolean;
  /** Degrees away from the cat, and how far they sink (or, under 0, sit up), in head boxes. */
  readonly lean: number;
  readonly slump: number;
}

const CALM: PersonNow = { mood: 'calm', arms: 'rest', sweat: false, lean: 0, slump: 0 };

/** How someone still on the sofa takes it. */
export function personAt(
  plan: Plan,
  layout: Layout,
  seat: Seat,
  laps: readonly Span[],
  cat: CatNow,
  t: number,
): PersonNow {
  const { lands } = plan.shove;
  if (t < lands) return CALM;
  if (seat === plan.unlucky && t >= plan.settles) return resigned(plan, t);
  if (t >= plan.settles) {
    const still = lean(seat, cat, layout);
    return { ...CALM, mood: 'happy', lean: still * (1 - smooth((t - plan.asleep) / 0.4)) };
  }

  const on = laps.find((span) => within(span, t));
  if (on) {
    const stiff = smooth((t - on.from) / 0.12);
    return {
      mood: 'scared',
      arms: 'up',
      sweat: t - on.from > 0.55,
      // Every push of its paws rocks them.
      lean: 3.5 * pushAt(plan, t),
      slump: -0.035 * stiff + 0.035 * Math.abs(pushAt(plan, t)),
    };
  }
  // It has just left, and now it is looking back: bolt upright.
  const back = plan.visits.findIndex(
    ({ kind, from }, k) => kind === 'look' && t >= from + 0.15 && t < plan.visits[k + 1]!.from,
  );
  if (back > 0 && plan.visits[back - 1]!.seat === seat) {
    const since = t - plan.visits[back]!.from - 0.15;
    return {
      mood: 'scared',
      arms: 'rest',
      sweat: true,
      lean: 0,
      slump: -0.09 * smooth(since / 0.12),
    };
  }
  const leaning = lean(seat, cat, layout);
  const flinch = t < lands + 0.6;
  // The longer it stayed, the bigger the relief.
  const left = laps.findLast((span) => span.to <= t);
  const relief = left ? (left.to - left.from > 0.8 ? 1.3 : 0.6) : 0;
  if (left && t - left.to < relief) {
    const u = (t - left.to) / relief;
    return {
      ...CALM,
      mood: 'happy',
      lean: leaning * 0.5,
      slump: 0.07 * smooth(Math.min(u * 5, (1 - u) * 3)),
    };
  }
  const asleepOnSomeone = plan.visits.some(
    ({ shut, peek }) => shut !== undefined && t >= shut && t < peek!,
  );
  const near =
    Math.abs(seat.lap - cat.y) < layout.size * 0.4 && Math.abs(seat.x - cat.x) < layout.slot * 2.1;
  const mood: Mood = flinch ? 'scared' : asleepOnSomeone ? 'happy' : near ? 'worried' : 'calm';
  return { ...CALM, mood, lean: leaning, slump: flinch ? -0.03 : 0 };
}

/** Leaning away from the cat next door, less two doors down. */
function lean(seat: Seat, cat: CatNow, layout: Layout): number {
  if (cat.behind || Math.abs(seat.lap - cat.y) > layout.size * 0.3) return 0;
  const off = (seat.x - cat.x) / layout.slot;
  const far = Math.abs(off);
  const amount = far < 0.4 ? 0 : far < 1 ? (far - 0.4) / 0.6 : Math.max(0, 1 - (far - 1) / 1.1);
  return Math.sign(off) * 8 * smooth(amount);
}

/** Under a sleeping cat: frozen, then resigned; one try at leaving. */
function resigned(plan: Plan, t: number): PersonNow {
  const { from, to } = plan.tries;
  if (t < plan.asleep + 1.1)
    return { mood: 'scared', arms: 'up', sweat: true, lean: 0, slump: -0.035 };
  if (t < from)
    return { ...CALM, mood: 'worried', slump: 0.05 * smooth((t - plan.asleep - 1.1) / 0.3) };
  if (t < from + 0.4)
    return { ...CALM, mood: 'worried', slump: 0.05 - 0.16 * smooth((t - from) / 0.35) };
  if (t < to) return { mood: 'scared', arms: 'up', sweat: true, lean: 0, slump: -0.11 };
  return { ...CALM, mood: 'worried', slump: -0.11 + 0.19 * smooth((t - to) / 0.4) };
}

export interface ExitNow {
  /** How far up on their feet, 0 to 1; how far they have crept; and how many rounds of steps. */
  readonly up: number;
  readonly gone: number;
  readonly steps: number;
  readonly waving: boolean;
}

/** Someone creeping off, or null while they still sit. */
export function exitAt(plan: Plan, layout: Layout, exit: Exit, t: number): ExitNow | null {
  if (t < exit.up) return null;
  const gone = Math.max(0, t - exit.from) * plan.creep;
  return {
    up: smooth((t - exit.up) / 0.25),
    gone: gone * exit.way,
    steps: gone / (layout.size * 0.62),
    waving: exit.waves && t < exit.from + 0.55,
  };
}

// Lap of Honour's script, worked out before the show from the app's pick and
// the show's random: whose laps the cat tries, how far it goes on each, and
// what everyone does about it. It all but settles once or twice, and settles on
// the unlucky person in exactly the same way, up to the moment it stays. So
// nothing before that moment may know how many near misses there are, or who
// it is: how late it is, how fast the cat walks and what is said follow only
// from what has already happened. The end makes up the time.

import { pickOne, type Cue } from '../../scenario-kit';
import {
  CROUCH,
  CURL,
  DOZE,
  KNEAD,
  LEAP as LEAPING,
  LOAF,
  SIT,
  SNIFF,
  STAND,
  STRETCH,
  type Pose,
} from './cat';
import type { Layout, Seat } from './layout';
import { PROPS, type Prop } from './parts';

export interface Span {
  readonly from: number;
  readonly to: number;
}

/**
 * How far the cat goes on a lap: a sniff, a knead, all the way down with its
 * eyes shut, no further than a look back at the lap it has just left, or to
 * sleep for good.
 */
export type Kind = 'sniff' | 'knead' | 'lie' | 'look' | 'sleep';

/** One stop on a lap, from when it arrives to when it leaves; for good if it sleeps. */
export interface Visit extends Span {
  readonly kind: Kind;
  readonly seat: Seat;
  readonly kneads?: Span;
  readonly turns?: Span;
  /** Eyes shut, when one opens again, and when it makes up its mind. */
  readonly shut?: number;
  readonly peek?: number;
  readonly decides?: number;
}

/** The cat on its way: along the laps, or through the air. */
export interface Leg extends Span {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly leap: boolean;
}

/** From `at`, the cat goes over to `pose`, or to pointing `yaw`, in `over` seconds. */
export interface PoseKey {
  readonly at: number;
  readonly over: number;
  readonly pose: Pose;
}
export interface YawKey {
  readonly at: number;
  readonly over: number;
  readonly yaw: number;
}

/** Someone tiptoeing off, once the cat is asleep on someone else. */
export interface Exit {
  readonly name: string;
  readonly up: number;
  readonly from: number;
  /** -1 to the left, 1 to the right. */
  readonly way: -1 | 1;
  readonly waves: boolean;
}

export interface Plan {
  readonly unlucky: Seat;
  readonly visits: readonly Visit[];
  readonly legs: readonly Leg[];
  readonly poses: readonly PoseKey[];
  readonly yaws: readonly YawKey[];
  /** The end of the sofa it comes in by: -1 the left, 1 the right. */
  readonly side: -1 | 1;
  /** What it pushes off the sofa's arm there, and when. */
  readonly prop: Prop;
  readonly shove: {
    readonly paw: number;
    readonly push: number;
    readonly falls: number;
    readonly lands: number;
  };
  /** The cat is up on the first lap. */
  readonly aboard: number;
  /** Its eye shuts again, and it stays. */
  readonly settles: number;
  readonly asleep: number;
  readonly exits: readonly Exit[];
  /** How fast they creep, in stage pixels a second. */
  readonly creep: number;
  /** The last one out turns off the lamp. */
  readonly dark: number;
  /** The unlucky person tries to get up, and the cat notices. */
  readonly tries: Span;
  readonly captions: readonly (readonly [at: number, text: string | null])[];
  readonly cues: readonly (readonly [at: number, cue: Cue])[];
  readonly end: number;
}

/** Whatever stands on the arm: a paw on it, a push, over the edge, on the floor. */
const SHOVES = { paw: 0.9, push: 1.15, falls: 1.5, lands: 1.8 } as const;
const ABOARD = 2.7;
/** How long it stops for, by how far it goes. */
const SNIFFS = 1.15;
const KNEADS = 1.95;
const LOOKS = 0.45;
/** A lie-down, second by second, up to `decides`: then it leaves, or it stays. */
const LIE = { knead: 0.3, turn: 0.95, loaf: 1.7, shut: 1.95, peek: 3.1, decides: 3.62 } as const;
const LEAVES = 4.2;
const STAYS_PUT = { curl: 3.82, asleep: 4.35 } as const;
/** When the first lie-down starts, at the earliest and at the latest. */
const FIRST = { early: 6.35, late: 6.8 } as const;
/** From asleep to the end, before it is stretched or squeezed to fit. */
const AFTER = { up: 0.5, creep: 0.95, dark: 3.1, tries: 3.6, freeze: 4.4, end: 5.5 } as const;
/** How long the end may take, and when the show should be over. */
const ENDING = { least: 4, most: 6.7 } as const;
const OVER = { early: 22.6, late: 27.7 } as const;
const LEAP = 0.6;

/** Its walking face, and the one it makes when it has thought better of it. */
const STARE: Pose = { ...STAND, toward: 1, near: 0.55, far: 0.55, ears: 0.7, pupil: 0.15 };
/** Over its shoulder, at the lap it has just left. */
const LOOK_BACK: Pose = { ...STAND, toward: 1.8, near: 0.7, far: 0.7, ears: 0.9, pupil: 0.3 };
const STARTLED: Pose = {
  ...STAND,
  toward: 0.9,
  near: 1,
  far: 1,
  ears: 1,
  pupil: 0.75,
  tail: 100,
  curl: -20,
};
const PEEK: Pose = { ...DOZE, near: 0.8, ears: 0.7, pupil: 0.12, roll: 2, ny: DOZE.ny + 2 };
/** Behind the sofa's arm, up to no good. */
const LURK: Pose = { ...SIT, near: 1, far: 1, pupil: 0.8, ears: 1, wrap: 1 };
const REACH: Pose = {
  ...LURK,
  ...{ near: 0.5, far: 0.5, pupil: 0.15, ears: 0.6, nfx: 30, nfy: 42, roll: -5 },
};
const SHOVE: Pose = { ...REACH, nfx: 46, nfy: 40, roll: -11 };
/** Slow blink: no regrets. */
const BLINK: Pose = { ...LURK, near: 0, far: 0, ears: 0.4 };

export function planShow(unlucky: string, random: () => number, layout: Layout): Plan {
  const { seats, slot } = layout;
  const last = seats.find(({ name }) => name === unlucky)!;
  const side = random() < 0.5 ? -1 : 1;
  const prop = pickOne(PROPS, random);
  const { stops, routes, times } = tour(layout, entrance(layout, side), last, random);

  const legs: Leg[] = [];
  const poses: PoseKey[] = [];
  const yaws: YawKey[] = [];
  const visits: Visit[] = [];
  const captions: [number, string | null][] = [
    [0.1, 'A quiet evening in.'],
    [SHOVES.lands, 'Nobody move.'],
    [SHOVES.lands + 1.7, null],
  ];
  const cues: [number, Cue][] = [
    [SHOVES.lands, 'thunk'],
    [ABOARD - 0.45, 'whoosh'],
  ];
  const pose = (at: number, over: number, next: Pose) => void poses.push({ at, over, pose: next });

  // Up from behind the arm, the shove, a slow blink, and aboard.
  pose(0, 0, LURK);
  pose(SHOVES.paw - 0.15, 0.2, REACH);
  pose(SHOVES.push, SHOVES.falls - SHOVES.push, SHOVE);
  pose(SHOVES.falls + 0.1, 0.2, LURK);
  pose(SHOVES.lands + 0.05, 0.14, BLINK);
  pose(SHOVES.lands + 0.3, 0.14, LURK);
  pose(ABOARD - 0.5, 0.12, LEAPING);
  pose(ABOARD - 0.08, 0.1, CROUCH);
  pose(ABOARD + 0.06, 0.18, STAND);
  yaws.push(
    { at: 0, over: 0, yaw: side < 0 ? 150 : 30 },
    { at: ABOARD - 0.52, over: 0.01, yaw: side < 0 ? 0 : 180 },
  );

  let t = ABOARD + 0.1;
  let heading: number = -side;
  let alarms = 0;
  for (const [k, { kind, seat }] of stops.entries()) {
    for (const [j, step] of routes[k]!.entries()) {
      const took = times[k]![j]!;
      const way = Math.sign(step.x1 - step.x0) || heading;
      if (way !== heading) yaws.push({ at: t - 0.05, over: 0.3, yaw: way > 0 ? 0 : 180 });
      heading = way;
      if (step.leap) {
        pose(t, 0.12, CROUCH);
        pose(t + 0.14, 0.12, LEAPING);
        pose(t + took - 0.1, 0.1, CROUCH);
        legs.push({ ...step, from: t + 0.14, to: t + took });
        cues.push([t + 0.14, 'whoosh']);
      } else {
        pose(t, 0.2, STAND);
        legs.push({ ...step, from: t, to: t + took });
      }
      t += took;
    }
    visits.push(visit(kind, seat, t));
    t += STAYS[kind];
  }

  /** What the cat does on one lap, from `from`. */
  function visit(kind: Kind, seat: Seat, from: number): Visit {
    const base = { kind, seat, from };
    if (kind === 'look') {
      pose(from, 0.2, LOOK_BACK);
      captions.push([from + 0.2, 'It’s coming back.'], [from + 2.6, null]);
      return { ...base, to: from + LOOKS };
    }
    pose(from, 0.2, SNIFF);
    cues.push([from + 0.1, 'sniff']);
    if (kind === 'sniff') {
      pose(from + 0.72, 0.18, STARE);
      captions.push([from + 0.8, 'Just passing through.'], [from + 2.4, null]);
      return { ...base, to: from + SNIFFS };
    }
    if (kind === 'knead') {
      pose(from + 0.45, 0.25, KNEAD);
      cues.push([from + 0.6, 'grumble'], [from + 1.2, 'grumble']);
      captions.push([from + 0.5, 'It’s kneading. This is serious.'], [from + 2.3, null]);
      pose(from + 1.55, 0.12, STARTLED);
      return { ...base, to: from + KNEADS, kneads: { from: from + 0.5, to: from + 1.55 } };
    }
    // Down for the night, as far as anyone can tell.
    pose(from + LIE.knead, 0.2, KNEAD);
    pose(from + LIE.turn, 0.15, { ...STAND, tail: 60 });
    const down = heading > 0 ? 0 : 180;
    yaws.push({ at: from + LIE.turn, over: LIE.loaf - LIE.turn, yaw: down + heading * 360 });
    yaws.push({ at: from + LIE.loaf + 0.01, over: 0, yaw: down });
    pose(from + LIE.loaf - 0.1, 0.32, LOAF);
    pose(from + LIE.shut, 0.4, DOZE);
    pose(from + LIE.peek, 0.14, PEEK);
    cues.push([from + LIE.knead + 0.1, 'grumble'], [from + LIE.peek, 'pop']);
    for (const beat of [0.15, 0.7, 1.2]) cues.push([from + LIE.shut + beat, 'heartbeat']);
    captions.push([from + LIE.shut, 'Nobody breathe.']);
    const lying = {
      ...base,
      kneads: { from: from + LIE.knead + 0.05, to: from + LIE.turn },
      turns: { from: from + LIE.turn, to: from + LIE.loaf },
      shut: from + LIE.shut + 0.4,
      peek: from + LIE.peek,
      decides: from + LIE.decides,
    };
    if (kind === 'sleep') {
      pose(from + LIE.decides, 0.3, DOZE);
      pose(from + STAYS_PUT.curl, 0.55, CURL);
      return { ...lying, to: Infinity };
    }
    pose(from + LIE.decides, 0.3, STRETCH);
    const alarm = alarms++ === 0 ? 'False alarm.' : 'It does this.';
    captions.push([from + LIE.decides + 0.1, alarm], [from + LEAVES + 1.0, null]);
    return { ...lying, to: from + LEAVES };
  }

  const bed = visits.at(-1)!;
  const settles = bed.decides!;
  const asleep = bed.from + STAYS_PUT.asleep;
  // Only now may the show know how long it has been.
  const ending = Math.max(
    ENDING.least,
    Math.min(ENDING.most, clampTo(asleep + AFTER.end, OVER.early, OVER.late) - asleep),
  );
  const after = (key: keyof typeof AFTER) => asleep + AFTER[key] * (ending / AFTER.end);
  captions.push([asleep, 'Asleep.']);
  captions.push([asleep + 1.4, `${unlucky} can’t get up. May as well do the job.`]);

  // Everyone else creeps off, outwards from the sleeper, all in step.
  const waving = seats
    .filter((seat) => seat !== last)
    .sort((a, b) => distance(a, last) - distance(b, last))
    .slice(0, 2);
  const ways = new Map(
    seats.map((seat) => {
      const from = seat.row === last.row ? last.x : 640;
      return [seat.name, seat.x < from ? (-1 as const) : (1 as const)];
    }),
  );
  let farthest = 0;
  const exits = seats
    .filter((seat) => seat !== last)
    .map((seat): Exit => {
      const way = ways.get(seat.name)!;
      const far = (way < 0 ? seat.x : 1280 - seat.x) + slot * 0.75;
      farthest = Math.max(farthest, far);
      return {
        name: seat.name,
        up: after('up'),
        from: after('creep'),
        way,
        waves: waving.includes(seat),
      };
    });
  cues.push([asleep + 0.75, 'pop'], [after('dark'), 'latch']);

  return {
    unlucky: last,
    visits,
    legs,
    poses,
    yaws,
    side,
    prop,
    shove: SHOVES,
    aboard: ABOARD,
    settles,
    asleep,
    exits,
    // The last of them slips out in the dark.
    creep: farthest / (after('freeze') - after('creep')),
    dark: after('dark'),
    tries: { from: after('tries'), to: after('freeze') },
    captions: captions.filter(([at, text], k) => {
      // A blank stays up for a second too: without room for it, the last words stay instead.
      const next = captions[k + 1];
      return text !== null || !next || next[0] - at > 1.05;
    }),
    cues: cues.sort((a, b) => a[0] - b[0]),
    end: after('end'),
  };
}

const STAYS: Record<Kind, number> = {
  sniff: SNIFFS,
  knead: KNEADS,
  look: LOOKS,
  lie: LEAVES,
  sleep: STAYS_PUT.asleep,
};

const clampTo = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const distance = (a: Seat, b: Seat) => Math.hypot(a.x - b.x, a.lap - b.lap);

/** The seat by the arm it comes in over, on the front sofa. */
export function entrance({ seats, sofas }: Layout, side: -1 | 1): Seat {
  const front = seats.filter(({ row }) => row === sofas.length - 1);
  return side < 0 ? front[0]! : front.at(-1)!;
}

interface Stop {
  readonly kind: Kind;
  readonly seat: Seat;
}

interface Tour {
  readonly stops: readonly Stop[];
  /** The way to each stop, and how long each step of it takes. */
  readonly routes: readonly (readonly Step[])[];
  readonly times: readonly (readonly number[])[];
}

/**
 * Whose laps it tries: one to sniff or to knead, then one or two to lie down
 * on, about as often one as two. All of that is drawn before anyone looks at
 * who the unlucky person is, so it gives nothing away: the same draws make the
 * same near misses whoever it is. Any lap can be next, the one it has just
 * left as well, and as often for a near miss as for the real one: then it goes
 * as far as next door, looks back, and is back.
 */
function tour(layout: Layout, start: Seat, last: Seat, random: () => number): Tour {
  const { seats } = layout;
  const anyBut = (not: Seat | null) =>
    pickOne(
      seats.filter((seat) => seat !== not),
      random,
    );
  const twice = random() < 0.5;
  const warmUp = random() < 0.5 ? 'sniff' : 'knead';
  // Its first lie-down starts on time: draws that cross the room twice are drawn again.
  const room = FIRST.late - ABOARD - 0.1 - STAYS[warmUp];
  const draws = Array.from({ length: 16 }, () => {
    const lie = anyBut(null);
    const warm = anyBut(lie);
    const routes = [routeTo(start, warm, layout), routeTo(warm, lie, layout)];
    return { warm, lie, took: total(routes.map((route) => timesOf(route, layout))) };
  });
  const { warm, lie, took } =
    draws.find((draw) => draw.took <= room) ?? draws.reduce((a, b) => (b.took < a.took ? b : a));
  const again = anyBut(null);

  const nextDoor = (seat: Seat) =>
    pickOne(
      seats.filter((other) => other.row === seat.row && Math.abs(other.place - seat.place) === 1),
      random,
    );
  const stops: Stop[] = [
    { kind: warmUp, seat: warm },
    { kind: 'lie', seat: lie },
  ];
  for (const next of [...(twice ? [again] : []), last]) {
    if (stops.at(-1)!.seat === next) stops.push({ kind: 'look', seat: nextDoor(next) });
    stops.push({ kind: 'lie', seat: next });
  }
  stops.push({ ...stops.pop()!, kind: 'sleep' });

  const routes = stops.map(({ seat }, k) =>
    routeTo(k === 0 ? start : stops[k - 1]!.seat, seat, layout),
  );
  const early = FIRST.early - ABOARD - 0.1 - STAYS[warmUp];
  const times = routes.map((route, k) =>
    timesOf(route, layout).map((time) => (k < 2 && took < early ? (time * early) / took : time)),
  );
  return { stops, routes, times };
}

const total = (times: readonly (readonly number[])[]) =>
  times.flat().reduce((sum, time) => sum + time, 0);

type Step = Omit<Leg, 'from' | 'to'>;

/** From one lap to another: along the row, and with a leap to the other sofa. */
function routeTo(from: Seat, to: Seat, { slot }: Layout): Step[] {
  const level = (x0: number, x1: number, y: number): Step => ({
    x0,
    y0: y,
    x1,
    y1: y,
    leap: false,
  });
  if (from.row === to.row) return from.x === to.x ? [] : [level(from.x, to.x, from.lap)];
  const steps: Step[] = [];
  let x = from.x;
  // It walks up to the seat before the one it wants, then leaps.
  const near = to.x + Math.sign(from.x - to.x) * slot;
  if (Math.abs(from.x - to.x) > slot * 1.5) {
    steps.push(level(x, near, from.lap));
    x = near;
  }
  return [...steps, { x0: x, y0: from.lap, x1: to.x, y1: to.lap, leap: true }];
}

/** How long each step takes: the farther it has to go, the quicker it trots. */
function timesOf(route: readonly Step[], { cat }: Layout): number[] {
  return route.map(({ x0, x1, leap }) =>
    leap ? LEAP : 0.3 + 0.04 * Math.sqrt(Math.abs(x1 - x0) / cat),
  );
}

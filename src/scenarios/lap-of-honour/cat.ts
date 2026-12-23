// The cat, from the Design canvas's storyboard: a tuxedo cat on a small rig.
// A pose is where its hips, chest, head, tail and paws are, in cat units, as
// plain numbers, so any pose runs into any other. It stands in a flat world
// seen from a little above and can point any way, so it really turns round on
// a lap. Every colour comes from a class in lap-of-honour.module.css.

import styles from './lap-of-honour.module.css';

const SVG = 'http://www.w3.org/2000/svg';

/** Forward is the way the cat points, up is off the lap; angles are in degrees. */
export interface Pose {
  /** Its hips' middle, forward and up, and their radius. */
  readonly hx: number;
  readonly hy: number;
  readonly hr: number;
  /** Its chest's. */
  readonly cx: number;
  readonly cy: number;
  readonly cr: number;
  /** How far its back bows up between them, and its waist's radius. */
  readonly arch: number;
  readonly waist: number;
  /** Its head's middle from its chest's, forward and up. */
  readonly nx: number;
  readonly ny: number;
  /** How far its face turns from the way it points (0) to the viewer (1); nose up; head tilt. */
  readonly toward: number;
  readonly pitch: number;
  readonly roll: number;
  /** Pricked at 1, easy at 0, flat at -1. */
  readonly ears: number;
  /** How open the eye nearer the viewer is, and the other; how round their pupils are; where they look. */
  readonly near: number;
  readonly far: number;
  readonly pupil: number;
  readonly gazeX: number;
  readonly gazeY: number;
  /** How open its mouth is. */
  readonly mouth: number;
  /** Its tail's angle up from straight back, how much it curls along its length, and how far it wraps round the front. */
  readonly tail: number;
  readonly curl: number;
  readonly wrap: number;
  /** Each paw forward of its place and off the lap: near front, far front, near back, far back. */
  readonly nfx: number;
  readonly nfy: number;
  readonly ffx: number;
  readonly ffy: number;
  readonly nbx: number;
  readonly nby: number;
  readonly fbx: number;
  readonly fby: number;
  /** Its back paws show at 1 and are tucked under it at 0. */
  readonly back: number;
  /** The line of its haunch, for sitting and lying. */
  readonly haunch: number;
}

const KEYS = [
  ...['hx', 'hy', 'hr', 'cx', 'cy', 'cr', 'arch', 'waist', 'nx', 'ny', 'toward', 'pitch', 'roll'],
  ...['ears', 'near', 'far', 'pupil', 'gazeX', 'gazeY', 'mouth', 'tail', 'curl', 'wrap'],
  ...['nfx', 'nfy', 'ffx', 'ffy', 'nbx', 'nby', 'fbx', 'fby', 'back', 'haunch'],
] as (keyof Pose)[];

/** `a` at 0, `b` at 1, and in between on the way. */
export function mix(a: Pose, b: Pose, u: number): Pose {
  if (u <= 0) return a;
  if (u >= 1) return b;
  return Object.fromEntries(KEYS.map((key) => [key, a[key] + (b[key] - a[key]) * u])) as never;
}

export const STAND: Pose = {
  ...{ hx: -30, hy: 49, hr: 22, cx: 27, cy: 51, cr: 21, arch: 1, waist: 20 },
  ...{ nx: 25, ny: 27, toward: 0.55, pitch: 0, roll: 0, ears: 0.5 },
  ...{ near: 0.72, far: 0.72, pupil: 0.35, gazeX: 0, gazeY: 0, mouth: 0 },
  ...{ tail: 78, curl: -70, wrap: 0 },
  ...{ nfx: 0, nfy: 0, ffx: 6, ffy: 0, nbx: 0, nby: 0, fbx: 7, fby: 0, back: 1, haunch: 0 },
};

/** Bolt upright, tail round its feet: the pose for staring at people. */
export const SIT: Pose = {
  ...STAND,
  ...{ hx: -14, hy: 27, hr: 27, cx: 10, cy: 52, cr: 21, arch: -3, waist: 25 },
  ...{ nx: 8, ny: 34, toward: 1, near: 0.8, far: 0.8 },
  ...{ tail: -14, curl: 60, wrap: 0.95, nfx: 4, ffx: 12, nbx: 24, fbx: 28, haunch: 1 },
};

/** Nose out and down, ears forward. */
export const SNIFF: Pose = {
  ...STAND,
  ...{ cx: 28, cy: 44, hy: 51, nx: 34, ny: 2, toward: 0.35, pitch: -14 },
  ...{ ears: 1, near: 0.95, far: 0.95, pupil: 0.8, tail: 60, curl: -30 },
};

/** Paws working, back end up, eyes nearly shut with joy. */
export const KNEAD: Pose = {
  ...STAND,
  ...{ hx: -28, hy: 51, hr: 23, cx: 22, cy: 42, cr: 22, arch: 5, waist: 22 },
  ...{ nx: 25, ny: 25, toward: 0.7, pitch: 3, ears: 0.1 },
  ...{ near: 0.34, far: 0.34, pupil: 0.5, tail: 84, curl: -40, nfx: 12, ffx: 18 },
};

/** Down on the lap with its paws in front, a loaf. */
export const LOAF: Pose = {
  ...STAND,
  ...{ hx: -19, hy: 26, hr: 26, cx: 17, cy: 25, cr: 23, arch: 4, waist: 27 },
  ...{ nx: 17, ny: 27, toward: 0.8, ears: 0.2, near: 0.5, far: 0.5 },
  ...{ tail: -14, curl: 34, wrap: 0.95, nfx: 10, ffx: 20, back: 0, haunch: 0.8 },
};

/** The loaf, its head sunk on its paws. */
export const DOZE: Pose = {
  ...LOAF,
  ...{ hx: -18, cx: 14, cy: 25, nx: 19, ny: 12, pitch: -4, roll: 5, ears: -0.05 },
  ...{ near: 0, far: 0, wrap: 1 },
};

/** A ball, tail over its nose, dead to the world. */
export const CURL: Pose = {
  ...DOZE,
  ...{ hx: -19, hy: 30, hr: 31, cx: 8, cy: 29, cr: 29, arch: 6, waist: 34 },
  ...{ nx: 20, ny: 1, toward: 0.86, pitch: -4, roll: 11, ears: -0.3 },
  ...{ near: 0, far: 0, wrap: 1, haunch: 1, nfx: 2, ffx: 6, nfy: 6, ffy: 6 },
};

/** Front down, back up, mouth wide: on its way to somewhere better. */
export const STRETCH: Pose = {
  ...STAND,
  ...{ hx: -32, hy: 56, hr: 22, cx: 20, cy: 27, cr: 20, arch: -10, waist: 18 },
  ...{ nx: 25, ny: 18, toward: 0.6, pitch: 10, ears: -0.7, near: 0, far: 0, mouth: 1 },
  ...{ tail: 96, curl: -80, nfx: 34, ffx: 42 },
};

/** Low and gathered, before a leap. */
export const CROUCH: Pose = {
  ...STAND,
  ...{ hx: -24, hy: 30, hr: 23, cx: 22, cy: 28, cr: 21, arch: 5, waist: 22 },
  ...{ nx: 24, ny: 14, ears: 0.8, near: 1, far: 1, pupil: 1, tail: 8, curl: 30, haunch: 1 },
};

/** Stretched out in the air. */
export const LEAP: Pose = {
  ...STAND,
  ...{ hx: -34, hy: 44, hr: 20, cx: 32, cy: 56, cr: 20, arch: 4, waist: 18 },
  ...{ nx: 27, ny: 20, ears: 0.2, near: 1, far: 1, pupil: 0.9, tail: 20, curl: -10 },
  ...{ nfx: 26, nfy: 24, ffx: 34, ffy: 30, nbx: -22, nby: 14, fbx: -14, fby: 18 },
};

/** Cat units it covers in one round of its four paws. */
export const STRIDE = 116;
/** The share of a round a paw is on the ground. */
const GROUNDED = 0.62;

/** `pose` walking: `steps` rounds of its paws so far; `lively`, 0 to 1, for how much it moves. */
export function walking(pose: Pose, steps: number, lively = 1): Pose {
  const paw = (offset: number) => {
    const at = (((steps + offset) % 1) + 1) % 1;
    const reach = (STRIDE * GROUNDED) / 2;
    if (at < GROUNDED) return { x: reach - (at / GROUNDED) * 2 * reach, y: 0 };
    const u = (at - GROUNDED) / (1 - GROUNDED);
    const eased = u * u * (3 - 2 * u);
    return { x: -reach + eased * 2 * reach, y: 17 * Math.sin(Math.PI * u) };
  };
  const [nb, nf, fb, ff] = [paw(0), paw(0.25), paw(0.5), paw(0.75)];
  const sway = Math.sin(steps * 4 * Math.PI);
  return {
    ...pose,
    hy: pose.hy + 2.2 * sway * lively,
    cy: pose.cy - 1.8 * sway * lively,
    ny: pose.ny + 1.6 * sway * lively,
    nx: pose.nx + 1.5 * Math.cos(steps * 4 * Math.PI) * lively,
    tail: pose.tail + 9 * Math.sin(steps * 2 * Math.PI) * lively,
    curl: pose.curl + 16 * Math.cos(steps * 2 * Math.PI) * lively,
    ...{ nfx: nf.x * lively, nfy: nf.y * lively, ffx: ff.x * lively, ffy: ff.y * lively },
    ...{ nbx: nb.x * lively, nby: nb.y * lively, fbx: fb.x * lively, fby: fb.y * lively },
  };
}

/** `pose` with its front paws pushing in turn: `push` goes round once for both. */
export function kneading(pose: Pose, push: number, depth = 1): Pose {
  const beat = Math.sin(push * 2 * Math.PI);
  const up = (value: number) => Math.max(0, value) * 20 * depth;
  return {
    ...pose,
    nfy: pose.nfy + up(beat),
    ffy: pose.ffy + up(-beat),
    cy: pose.cy + 1.5 * Math.abs(beat) * depth,
    roll: pose.roll + 5 * beat * depth,
    hy: pose.hy + 1.2 * beat * depth,
  };
}

/** `pose` a moment of `breath` (0 to 1) into a breath, its back rising and falling. */
export function breathing(pose: Pose, breath: number, depth = 1): Pose {
  const u = (1 - Math.cos(breath * 2 * Math.PI)) / 2;
  return {
    ...pose,
    hr: pose.hr + 1.6 * u * depth,
    waist: pose.waist + 2 * u * depth,
    arch: pose.arch + 1.6 * u * depth,
    cr: pose.cr + 0.8 * u * depth,
  };
}

const RAD = Math.PI / 180;
/** How far something towards the viewer sinks on the stage: seen from a little above. */
const TILT = 0.2;
/** Half the ink outline round its parts, and the head's half width and height. */
const INK = 4.5;
const HEAD = { rx: 35, ry: 29 } as const;
const TAIL = { points: 14, length: 96, width: 13, tip: 5 } as const;

const n = (value: number) => (Math.round(value * 10) / 10).toString();

/** A circle as a path, so a chain of them is one drawing. */
function blob(x: number, y: number, radius: number): string {
  // Rounded once: half circles whose width isn't twice their radius bulge.
  const r = Math.round(radius * 10) / 10;
  return `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;
}

/** The part of an ellipse below `cut` (-1 its top, 1 its bottom), as an eye below its lid. */
function cutOval(x: number, y: number, rx: number, ry: number, cut: number): string {
  const level = Math.max(-0.995, Math.min(0.98, cut));
  const half = rx * Math.sqrt(1 - level * level);
  const at = y + ry * level;
  return `M${n(x - half)} ${n(at)}A${n(rx)} ${n(ry)} 0 ${level < 0 ? 1 : 0} 0 ${n(x + half)} ${n(at)}Z`;
}

type Points = readonly { readonly x: number; readonly y: number }[];

/** A closed shape, wound as `blob` is, so it never cuts a hole in one it overlaps. */
function shape(points: Points): string {
  const area = points.reduce((sum, a, k) => {
    const b = points[(k + 1) % points.length]!;
    return sum + a.x * b.y - b.x * a.y;
  }, 0);
  const wound = area > 0 ? [...points].reverse() : points;
  return `M${wound.map(({ x, y }) => `${n(x)} ${n(y)}`).join('L')}Z`;
}

/** A smooth line through `points`. */
function through(points: Points): string {
  let d = `M${n(points[0]!.x)} ${n(points[0]!.y)}`;
  for (let k = 1; k < points.length - 1; k++) {
    const [at, next] = [points[k]!, points[k + 1]!];
    const end = k === points.length - 2 ? next : { x: (at.x + next.x) / 2, y: (at.y + next.y) / 2 };
    d += `Q${n(at.x)} ${n(at.y)} ${n(end.x)} ${n(end.y)}`;
  }
  return d;
}

export interface Cat {
  /** Drawn round the spot it stands on, 1 cat unit to a unit; data-part="cat". */
  readonly el: SVGGElement;
  /**
   * Draws it in `pose`, pointing `yaw` degrees round: 0 to the right, 90 at
   * the viewer, 180 to the left, 270 away.
   */
  set(pose: Pose, yaw: number): void;
  /** Where its nose is, in cat units, as last drawn. */
  nose(): { x: number; y: number };
}

let clips = 0;

export function cat(): Cat {
  const make = (tag: string, parent: Element, className = '', attributes: object = {}) => {
    const el = parent.appendChild(document.createElementNS(SVG, tag)) as SVGElement;
    if (className) el.setAttribute('class', className);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
    return el;
  };
  const el = document.createElementNS(SVG, 'g');
  el.dataset.part = 'cat';
  const id = ++clips;
  const defs = make('defs', el);
  const clipOf = (name: string) =>
    make('path', make('clipPath', defs, '', { id: `cat-${name}-${id}` }));
  const group = (name: string) => {
    const g = make('g', el);
    g.dataset.part = `cat-${name}`;
    return g;
  };

  const tail = group('tail');
  const tailInk = make('path', tail, styles.line, { 'stroke-width': TAIL.width + 2 * INK });
  const tailFur = make('path', tail, styles.furLine, { 'stroke-width': TAIL.width });
  const tailTip = make('path', tail, styles.sockLine, { 'stroke-width': TAIL.width });

  const farLegs = group('far-legs');
  const farInk = make('path', farLegs, styles.outline, { 'stroke-width': 2 * INK });
  const farPaws = make('path', farLegs, styles.sock, { 'stroke-width': 4 });
  const farFur = make('path', farLegs, styles.fur);
  const farShade = make('path', farLegs, styles.catShade);

  const body = group('body');
  const bodyInk = make('path', body, styles.outline, { 'stroke-width': 2 * INK });
  const nearInk = make('path', body, styles.outline, { 'stroke-width': 2 * INK });
  const bodyFur = make('path', body, styles.fur);
  const bodyClip = clipOf('body');
  const bodyShade = make('path', body, styles.catShade);
  const lit = make('g', body, '', { 'clip-path': `url(#cat-body-${id})` });
  const bodyLit = make('path', lit, styles.fur);
  const bib = make('ellipse', lit, styles.sockFill);
  const nearPaws = make('path', body, styles.sock, { 'stroke-width': 4 });
  const nearFur = make('path', body, styles.fur);
  const toes = make('path', body, styles.line, { 'stroke-width': 2.5 });
  const haunch = make('path', body, styles.line, { 'stroke-width': 4 });

  const head = group('head');
  const headInk = make('path', head, styles.outline, { 'stroke-width': 2 * INK });
  const headFur = make('path', head, styles.fur);
  const headClip = clipOf('head');
  const inHead = make('g', head, '', { 'clip-path': `url(#cat-head-${id})` });
  const headShade = make('path', inHead, styles.catShade, { 'fill-rule': 'evenodd' });
  const blaze = make('path', inHead, styles.sockFill);
  const innerEars = make('path', head, styles.pink);
  const whiskers = make('path', head, styles.whisker, { 'stroke-width': 2.5 });
  const eyes = make('path', head, styles.eye, { 'stroke-width': 3.5 });
  const pupils = make('path', head, styles.ink);
  const lidInk = make('path', head, styles.line, { 'stroke-width': 10 });
  const lids = make('path', head, styles.whisker, { 'stroke-width': 4.5 });
  const mouthOpen = make('path', head, styles.mouth, { 'stroke-width': 3 });
  const fangs = make('path', head, styles.sockFill);
  const mouth = make('path', head, styles.line, { 'stroke-width': 3 });
  const nose = make('path', head, styles.pink, { 'stroke-width': 2.5 });

  const drawn = new WeakMap<Element, Record<string, string>>();
  const put = (target: Element, attributes: Record<string, string>) => {
    let was = drawn.get(target);
    if (!was) drawn.set(target, (was = {}));
    for (const [key, value] of Object.entries(attributes)) {
      if (was[key] === value) continue;
      was[key] = value;
      target.setAttribute(key, value);
    }
  };
  const visible = (target: Element, on: boolean) =>
    put(target, { visibility: on ? 'visible' : 'hidden' });

  let order = '';
  let noseAt = { x: 0, y: 0 };

  const set = (p: Pose, yaw: number) => {
    const cos = Math.cos(yaw * RAD);
    const sin = Math.sin(yaw * RAD);
    /** Forward, up and to its right, as seen: across, down and towards the viewer. */
    const see = (forward: number, up: number, side = 0) => {
      const depth = forward * sin + side * cos;
      return { x: forward * cos - side * sin, y: -up + depth * TILT, depth };
    };
    const mirror = cos < 0 ? -1 : 1;

    // The body: a chain of round slices from its hips to its chest, and its neck.
    const slices: { x: number; y: number; r: number }[] = [];
    const steps = 14;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const bow = 4 * u * (1 - u);
      const at = see(p.hx + (p.cx - p.hx) * u, p.hy + (p.cy - p.hy) * u + p.arch * bow);
      const r = p.hr + (p.cr - p.hr) * u + (p.waist - (p.hr + p.cr) / 2) * bow;
      slices.push({ ...at, r });
    }
    for (let k = 1; k <= 4; k++) {
      const u = (k / 4) * 0.8;
      slices.push({ ...see(p.cx + p.nx * u, p.cy + p.ny * u), r: p.cr + (16 - p.cr) * u });
    }
    const trunk = slices.map(({ x, y, r }) => blob(x, y, r)).join('');

    // Its legs, each a tapering chain down to a white paw.
    const side = 9;
    const leg = (front: boolean, near: boolean, dx: number, lift: number) => {
      const z = near ? side * mirror : -side * mirror;
      const from = front
        ? { x: p.cx + 1, y: p.cy - 5, r: 11 }
        : { x: p.hx - 1, y: p.hy - 6, r: 15 };
      const foot = { x: (front ? p.cx + 2 : p.hx - 5) + dx, y: 6 + lift };
      const knee = {
        x: (from.x + foot.x) / 2 + (front ? -3 : 7),
        y: (from.y + foot.y) / 2 + (front ? 0 : 1),
      };
      let fur = '';
      const links = 9;
      for (let k = 0; k <= links; k++) {
        const u = (k / links) * 0.86;
        const a = (1 - u) * (1 - u);
        const b = 2 * u * (1 - u);
        const c = u * u;
        const at = see(
          a * from.x + b * knee.x + c * foot.x,
          a * from.y + b * knee.y + c * foot.y,
          z,
        );
        fur += blob(at.x, at.y, from.r + (7 - from.r) * Math.min(1, u * 1.35));
      }
      const paw = see(foot.x + 3, foot.y, z);
      const wide = 11.5 - 2.5 * Math.abs(sin);
      return { fur, paw, wide };
    };
    const showBack = p.back > 0.5;
    const near = [leg(true, true, p.nfx, p.nfy)];
    const far = [leg(true, false, p.ffx, p.ffy)];
    if (showBack) {
      near.push(leg(false, true, p.nbx, p.nby));
      far.push(leg(false, false, p.fbx, p.fby));
    }
    const oval = ({ paw, wide }: (typeof near)[number]) =>
      `M${n(paw.x - wide)} ${n(paw.y)}a${n(wide)} 7.5 0 1 0 ${n(2 * wide)} 0a${n(wide)} 7.5 0 1 0 ${n(-2 * wide)} 0Z`;
    const nearD = near.map(({ fur }) => fur).join('');
    const farD = far.map(({ fur }) => fur).join('');
    put(farInk, { d: farD });
    put(farFur, { d: farD });
    put(farShade, { d: farD });
    put(farPaws, { d: far.map(oval).join('') });
    put(bodyInk, { d: trunk });
    put(nearInk, { d: nearD });
    put(bodyFur, { d: trunk });
    put(nearFur, { d: nearD });
    put(nearPaws, { d: near.map(oval).join('') });
    put(toes, {
      d: near
        .map(({ paw }) =>
          [-3.5, 3.5].map((dx) => `M${n(paw.x + dx + 2 * cos)} ${n(paw.y + 2)}v4`).join(''),
        )
        .join(''),
    });

    // The light comes from the top right: the lower left of its body is in shade.
    put(bodyClip, { d: trunk });
    put(bodyShade, { d: trunk });
    put(bodyLit, { d: trunk, transform: 'translate(8 -10)' });
    const front = see(p.cx + p.cr * 0.75, p.cy - 2);
    put(bib, {
      cx: n(front.x),
      cy: n(front.y + 2),
      rx: n(p.cr * (0.5 + 0.18 * Math.max(0, sin))),
      ry: n(p.cr * 0.86),
    });
    visible(bib, sin > -0.5);
    const hip = see(p.hx + 4, p.hy - 3);
    const round = p.hr * 0.72;
    put(haunch, {
      d: `M${n(hip.x + mirror * round * 0.75)} ${n(hip.y - round * 0.75)}A${n(round)} ${n(round)} 0 0 ${mirror > 0 ? 1 : 0} ${n(hip.x + mirror * round * 0.55)} ${n(hip.y + round * 0.95)}`,
      opacity: n(p.haunch * Math.abs(cos)),
    });
    visible(haunch, p.haunch * Math.abs(cos) > 0.05);

    // Its tail, from its rump: on its own curve, or wrapped round to its nose.
    const line: { x: number; y: number }[] = [];
    let angle = p.tail;
    let at = { x: p.hx - p.hr * 0.72, y: p.hy + p.hr * 0.35 };
    const wrapped = { x: (p.hx + p.cx) / 2, r: (p.cx - p.hx) / 2 + (p.hr + p.cr) / 2 };
    for (let k = 0; k <= TAIL.points; k++) {
      const u = k / TAIL.points;
      const free = see(at.x, at.y);
      const a = (205 - 215 * u) * RAD;
      const roundX = wrapped.x + (wrapped.r + 5) * Math.cos(a);
      const roundY = 7 - 7 * Math.sin(Math.max(0, Math.min(Math.PI, a))) + 4 * u * u;
      const lap = { x: roundX * mirror * Math.max(0.55, Math.abs(cos)), y: -roundY };
      line.push({
        x: free.x + (lap.x - free.x) * p.wrap,
        y: free.y + (lap.y - free.y) * p.wrap,
      });
      angle += p.curl / TAIL.points;
      at = {
        x: at.x - (TAIL.length / TAIL.points) * Math.cos(angle * RAD),
        y: Math.max(8, at.y + (TAIL.length / TAIL.points) * Math.sin(angle * RAD)),
      };
    }
    const whole = through(line);
    put(tailInk, { d: whole });
    put(tailFur, { d: whole });
    put(tailTip, { d: through(line.slice(-TAIL.tip)) });

    // Its head: a ball whose face turns with it.
    const middle = see(p.cx + p.nx, p.cy + p.ny);
    // From the way it points, the short way round to the viewer, unless it points away.
    const facing = ((((yaw + 90) % 360) + 360) % 360) - 180;
    const turn = -facing * (1 - p.toward * Math.max(0, Math.min(1, 1 + sin * 1.2)));
    const { rx, ry } = HEAD;
    /** A spot on its face, `a` degrees round and `b` up, as seen. */
    const on = (a: number, b: number) => {
      const up = (b + p.pitch) * RAD;
      return {
        x: rx * Math.sin((turn + a) * RAD) * Math.cos(up),
        y: -ry * Math.sin(up) - 1,
        front: Math.cos((turn + a) * RAD) * Math.cos(up),
      };
    };
    const ears = [-1, 1].map((ear) => {
      const base = {
        x: rx * 0.6 * Math.sin((turn + ear * 82) * RAD),
        y: -ry * 0.7 - p.pitch * 0.12,
        front: Math.cos((turn + ear * 82) * RAD),
      };
      // Pricked they stand up; flat they lie out to the sides.
      const out = Math.sign(base.x || ear) * (20 + (1 - p.ears) * 26);
      const tall = 27 - 5 * Math.max(0, -p.ears);
      const tip = {
        x: base.x + tall * Math.sin(out * RAD),
        y: base.y - tall * Math.cos(out * RAD),
      };
      const wide = 12.5;
      const lean = out * RAD;
      const foot = (k: number) => ({
        x: base.x + k * wide * Math.cos(lean),
        y: base.y + 7 + k * wide * Math.sin(lean) * 0.8,
      });
      return { base, tip, foot, front: base.front };
    });
    const earD = ears
      .map(({ tip, foot, base }) => shape([foot(-1), tip, foot(1), { x: base.x * 0.6, y: 0 }]))
      .join('');
    const cheeks = [-1, 1]
      .map((k) => {
        const x = k * rx;
        // Its cheek fluff sticks out only when it faces the viewer.
        const fluff = 7 * Math.max(0, Math.cos(turn * RAD) * 1.6 - 0.6);
        return shape([
          { x: x * 0.7, y: 0 },
          { x: x * 0.92 + k * fluff, y: ry * 0.52 },
          { x: x * 0.55, y: ry * 0.84 },
        ]);
      })
      .join('');
    const ball = `M${-rx} 0a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
    // In profile its snout sticks out.
    const muzzle = on(0, -22);
    const snoutD = muzzle.front > -0.3 ? blob(muzzle.x * 1.12, muzzle.y, 11) : '';
    const skull = earD + cheeks + ball + snoutD;
    put(headInk, { d: skull });
    put(headFur, { d: skull });
    put(headClip, { d: cheeks + ball + snoutD });
    put(headShade, {
      d: `M-60 -50H60V50H-60Z M${-rx + 9} -9a${rx + 2} ${ry + 2} 0 1 0 ${2 * rx + 4} 0a${rx + 2} ${ry + 2} 0 1 0 ${-2 * rx - 4} 0Z`,
    });
    put(innerEars, {
      d: ears
        .filter(({ front }) => front > -0.35 && Math.abs(turn) < 100)
        .map(({ tip, foot }) => {
          const [a, b] = [foot(-0.42), foot(0.42)];
          const top = { x: a.x + (tip.x - a.x) * 0.72, y: a.y + (tip.y - a.y) * 0.72 };
          const lift = { x: (tip.x - (a.x + b.x) / 2) * 0.18, y: (tip.y - (a.y + b.y) / 2) * 0.18 };
          return `M${n(a.x + lift.x)} ${n(a.y + lift.y)}L${n((top.x + tip.x) / 2)} ${n((top.y + tip.y) / 2)}L${n(b.x + lift.x)} ${n(b.y + lift.y)}Z`;
        })
        .join(''),
    });

    const seen = Math.cos(turn * RAD) > -0.15;
    for (const each of [
      blaze,
      whiskers,
      eyes,
      pupils,
      lidInk,
      lids,
      mouthOpen,
      fangs,
      mouth,
      nose,
    ]) {
      visible(each, seen);
    }
    if (seen) {
      // The white of its face: a stripe down its brow that widens over its muzzle.
      const brow = on(0, 46);
      const mid = on(0, 6);
      const at = on(0, -25);
      const snout = { x: at.x * 1.1, y: at.y };
      const squash = Math.max(0.35, Math.cos(turn * RAD));
      put(blaze, {
        d:
          `M${n(brow.x)} ${n(brow.y)}` +
          `Q${n(mid.x + 3 * squash)} ${n(mid.y - 5)} ${n(mid.x + 4 * squash)} ${n(mid.y)}` +
          `Q${n(snout.x + 23 * squash)} ${n(snout.y - 5)} ${n(snout.x + 21 * squash)} ${n(snout.y + 7)}` +
          `Q${n(snout.x)} ${n(snout.y + 24)} ${n(snout.x - 21 * squash)} ${n(snout.y + 7)}` +
          `Q${n(snout.x - 23 * squash)} ${n(snout.y - 5)} ${n(mid.x - 4 * squash)} ${n(mid.y)}` +
          `Q${n(mid.x - 3 * squash)} ${n(mid.y - 5)} ${n(brow.x)} ${n(brow.y)}Z`,
      });
      const beak = on(0, -13);
      const tip = { x: beak.x * 1.12, y: beak.y };
      const drop = p.mouth * 17;
      put(nose, {
        d: `M${n(tip.x - 5.5)} ${n(tip.y - 3)}h11l-5.5 6.5Z`,
      });
      put(mouth, {
        d: `M${n(tip.x)} ${n(tip.y + 3)}v3M${n(tip.x - 9 * squash)} ${n(tip.y + 6)}q${n(4.5 * squash)} 6 ${n(9 * squash)} 0q${n(4.5 * squash)} 6 ${n(9 * squash)} 0`,
      });
      put(mouthOpen, {
        d: `M${n(tip.x - 8 * squash)} ${n(tip.y + 8)}Q${n(tip.x)} ${n(tip.y + 11)} ${n(tip.x + 8 * squash)} ${n(tip.y + 8)}Q${n(tip.x + 9 * squash)} ${n(tip.y + 10 + drop)} ${n(tip.x)} ${n(tip.y + 11 + drop)}Q${n(tip.x - 9 * squash)} ${n(tip.y + 10 + drop)} ${n(tip.x - 8 * squash)} ${n(tip.y + 8)}Z`,
      });
      visible(mouthOpen, p.mouth > 0.08);
      put(fangs, {
        d: [-1, 1]
          .map((k) => `M${n(tip.x + k * 6 * squash - 2)} ${n(tip.y + 10)}h4l-2 5Z`)
          .join(''),
      });
      visible(fangs, p.mouth > 0.45);

      const whiskerD: string[] = [];
      for (const k of [-1, 1]) {
        const from = on(k * 34, -16);
        if (from.front < 0.1) continue;
        for (const dy of [-1, 1]) {
          const reach = 24 * Math.min(1, from.front + 0.45);
          whiskerD.push(
            `M${n(from.x + k * 5)} ${n(from.y + dy * 3.5)}q${n(k * reach * 0.5)} ${n(dy * 1.5 - 3)} ${n(k * reach)} ${n(dy * 4.5 - 1 - 3 * p.ears)}`,
          );
        }
      }
      put(whiskers, { d: whiskerD.join('') });

      // The eye nearer the viewer is the one away from where it looks.
      const nearer = turn >= 0 ? -1 : 1;
      let whites = '';
      let dark = '';
      let shut = '';
      for (const k of [-1, 1]) {
        const eye = on(k * 30, 10);
        if (eye.front < 0.12) continue;
        const open = Math.max(0, Math.min(1, k === nearer ? p.near : p.far));
        const w = 10.5 * Math.min(1, 0.35 + 0.75 * eye.front);
        const h = 11.5;
        if (open < 0.12) {
          shut += `M${n(eye.x - w)} ${n(eye.y - 1)}q${n(w)} 9 ${n(2 * w)} 0`;
          continue;
        }
        const lid = 1 - 2 * open;
        whites += cutOval(eye.x, eye.y, w, h, lid);
        const wide = 2.6 + 4.6 * p.pupil;
        const tall = 8.6;
        const px = eye.x + p.gazeX * (w - wide * 0.8) * 0.6;
        const py = eye.y + 0.5 - p.gazeY * 4;
        // The lid's edge, in the pupil's own height.
        dark += cutOval(px, py, wide * (w / 10.5), tall, (eye.y + h * lid + 1.5 - py) / tall);
      }
      put(eyes, { d: whites });
      put(pupils, { d: dark });
      put(lidInk, { d: shut });
      put(lids, { d: shut });
    }
    const tilt = p.roll * (Math.abs(cos) > 0.2 ? mirror : 1);
    put(head, {
      transform: `translate(${n(middle.x)} ${n(middle.y)}) rotate(${n(tilt)})`,
    });
    const tipped = on(0, -13);
    noseAt = { x: middle.x + tipped.x, y: middle.y + tipped.y };

    // Back to front, by what is nearer the viewer.
    const away = sin < -0.45;
    const next = away
      ? 'head far-legs body tail'
      : p.wrap > 0.3
        ? 'far-legs body head tail'
        : 'tail far-legs body head';
    if (next !== order) {
      order = next;
      const parts: Record<string, Element> = { tail, 'far-legs': farLegs, body, head };
      for (const part of next.split(' ')) el.append(parts[part]!);
    }
  };
  set(STAND, 0);
  return { el, set, nose: () => noseAt };
}

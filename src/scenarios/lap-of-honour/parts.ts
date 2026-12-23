// Everything on the sofa but the cat, from the Design canvas: the living room
// of an evening, the sofas, the people squeezed on them, the mug, and what
// the end needs: Zs, a heart and the light. Every colour comes from a class
// in lap-of-honour.module.css.

import { head, STAGE, type Head, type Look, type Mood } from '../../scenario-kit';
import { cat, SIT, type Cat } from './cat';
import { armTop, LAP, type Layout, type Sofa } from './layout';
import styles from './lap-of-honour.module.css';

const SVG = 'http://www.w3.org/2000/svg';

type Shape = readonly [tag: string, className: string, attributes: Record<string, string | number>];

function draw(parent: Element, shapes: readonly Shape[]): SVGElement[] {
  return shapes.map(([tag, className, attributes]) => {
    const shape = parent.appendChild(document.createElementNS(SVG, tag)) as SVGElement;
    if (className) shape.setAttribute('class', className);
    for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, String(value));
    return shape;
  });
}

function drawing(viewBox: string, shapes: readonly Shape[] = [], className = ''): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.setAttribute('class', className);
  draw(svg, shapes);
  return svg;
}

const rect = (
  className: string,
  x: number,
  y: number,
  width: number,
  height: number,
  rx = 0,
  stroke = 5,
): Shape => ['rect', className, { x, y, width, height, rx, 'stroke-width': stroke }];

const part = (className: string, name?: string) => {
  const element = document.createElement('div');
  element.className = className;
  if (name) element.dataset.part = name;
  return element;
};

/** A layer over the whole stage, in stage pixels. */
export function layer(name: string): HTMLElement {
  return part(styles.layer!, name);
}

export interface Room {
  readonly el: HTMLElement;
  /** The portrait looks `across` (-1 to 1), or sleeps, or sleeps with one eye open. */
  watch(across: number, eyes: 'open' | 'peek' | 'shut'): void;
  /** The lamp, on or off. */
  light(on: boolean): void;
}

/**
 * The room: a dusky wall with the moon in the window, a floor lamp, and over
 * the sofa a portrait of whoever runs this house.
 */
export function room(layout: Layout): Room {
  const el = part(styles.scene!, 'room');
  const back = layout.sofas[0]!;
  const floor = back.lap + layout.size * 0.3;
  const wall = drawing(`0 0 ${STAGE.width} ${STAGE.height}`, [], styles.layer);
  el.append(wall);
  draw(wall, [
    ['rect', styles.wall!, { x: 0, y: 0, width: STAGE.width, height: floor }],
    ['rect', styles.floor!, { x: 0, y: floor, width: STAGE.width, height: STAGE.height - floor }],
    ['path', styles.line!, { d: `M0 ${floor}H${STAGE.width}`, 'stroke-width': 5 }],
  ]);
  // The lamp, at the far end of the sofa.
  const lamp = draw(wall, [['g', '', { transform: `translate(1146 ${floor})` }]])[0]!;
  lamp.dataset.part = 'lamp';
  const glow = draw(lamp, [['circle', styles.lampLight!, { cx: 0, cy: -286, r: 128 }]])[0]!;
  draw(lamp, [
    ['path', styles.line!, { d: 'M0 0V-230', 'stroke-width': 12 }],
    [
      'path',
      styles.sun!,
      { d: 'M-34 -340H34L62 -240H-62Z', 'stroke-width': 5, 'stroke-linejoin': 'round' },
    ],
    ['path', styles.shade!, { d: 'M-34 -340H-12L-26 -240H-62Z' }],
  ]);
  // Two sofas leave no wall to hang anything on.
  const sitter = layout.sofas.length === 1 ? pictures(wall) : null;
  let seen = '';
  return {
    el,
    watch(across, eyes) {
      const gaze = Math.round(Math.max(-1, Math.min(1, across)) * 20) / 20;
      const key = eyes === 'open' ? `${gaze}` : eyes;
      if (!sitter || key === seen) return;
      seen = key;
      const pose = { ...SIT, near: 0.65, far: 0.65, gazeX: gaze, pupil: 0.3 };
      const dozing = { ...pose, near: 0, far: 0, gazeX: 0, pitch: -8, ears: -0.2 };
      sitter.set(eyes === 'open' ? pose : eyes === 'shut' ? dozing : { ...dozing, near: 0.7 }, 90);
    },
    light: (on) => glow.setAttribute('visibility', on ? 'visible' : 'hidden'),
  };
}

/** The window, and the portrait of the cat with its medal. */
function pictures(wall: Element): Cat {
  // The window: night, a moon and three stars.
  const window = draw(wall, [['g', '', { transform: 'translate(120 118)' }]])[0]!;
  draw(window, [
    rect(styles.paper!, 0, 0, 200, 156, 8),
    rect(styles.night!, 12, 12, 176, 132, 3, 4),
    ['circle', styles.sun!, { cx: 136, cy: 54, r: 23, 'stroke-width': 4 }],
    ['circle', styles.nightFill!, { cx: 147, cy: 47, r: 18 }],
    ['circle', styles.paperFill!, { cx: 44, cy: 44, r: 3.5 }],
    ['circle', styles.paperFill!, { cx: 66, cy: 104, r: 3 }],
    ['circle', styles.paperFill!, { cx: 158, cy: 116, r: 3 }],
    ['path', styles.line!, { d: 'M100 12V144', 'stroke-width': 5 }],
  ]);
  // The portrait: gold frame, medal, no smile.
  const frame = draw(wall, [['g', '', { transform: 'translate(640 200)' }]])[0]!;
  draw(frame, [
    rect(styles.sun!, -78, -90, 156, 176, 10),
    rect(styles.portrait!, -61, -73, 122, 142, 4, 4),
  ]);
  const clip = draw(frame, [['clipPath', '', { id: 'lap-portrait' }]])[0]!;
  draw(clip, [['rect', '', { x: -59, y: -71, width: 118, height: 138 }]]);
  const inside = draw(frame, [['g', '', { 'clip-path': 'url(#lap-portrait)' }]])[0]!;
  const sitter = cat();
  sitter.el.dataset.part = 'portrait';
  sitter.el.setAttribute('transform', 'translate(0 86) scale(1.04)');
  inside.append(sitter.el);
  draw(inside, [
    ['path', styles.tomato!, { d: 'M-13 46L0 66L13 46Z', 'stroke-width': 3 }],
    ['circle', styles.sun!, { cx: 0, cy: 70, r: 11, 'stroke-width': 3 }],
  ]);
  return sitter;
}

/** A sofa's back, behind the people on it. */
export function sofaBack(sofa: Sofa, layout: Layout): SVGSVGElement {
  const { size, slot } = layout;
  const top = sofa.lap - size * 0.86;
  const width = sofa.right - sofa.left;
  const cushions = Math.max(2, Math.round(width / (slot * 2)));
  const each = width / cushions;
  return drawing(
    `0 0 ${STAGE.width} ${STAGE.height}`,
    [
      rect(styles.sofa!, sofa.left - 26, top, width + 52, size * 1.28, 34),
      ...Array.from({ length: cushions }, (_, k) =>
        rect(
          styles.sofa!,
          sofa.left + each * k + 4,
          top + size * 0.12,
          each - 8,
          size * 0.86,
          22,
          4,
        ),
      ),
      rect(styles.sofa!, sofa.left - 10, sofa.lap - size * 0.06, width + 20, size * 0.46, 14),
      [
        'rect',
        styles.shade!,
        {
          x: sofa.left - 10,
          y: sofa.lap + size * 0.2,
          width: width + 20,
          height: size * 0.2,
          rx: 14,
        },
      ],
    ],
    styles.layer,
  );
}

/** Its two arms, in front of everyone. */
export function sofaArms(sofa: Sofa, layout: Layout): SVGSVGElement {
  const { size, arm } = layout;
  const top = armTop(sofa, layout);
  const side = (x: number): Shape[] => [
    rect(styles.sofa!, x, top, arm, sofa.lap + size * 0.44 - top, 26),
    [
      'path',
      styles.shade!,
      {
        d: `M${x + 3} ${top + 40}V${sofa.lap + size * 0.43}H${x + arm * 0.45}Q${x + 14} ${sofa.lap} ${x + 16} ${top + 30}Z`,
      },
    ],
    [
      'path',
      styles.line!,
      {
        d: `M${x + 16} ${top + 30}Q${x + arm / 2} ${top + 12} ${x + arm - 16} ${top + 30}`,
        'stroke-width': 4,
      },
    ],
  ];
  return drawing(
    `0 0 ${STAGE.width} ${STAGE.height}`,
    [...side(sofa.left - arm), ...side(sofa.right)],
    styles.layer,
  );
}

/** What someone's arms do: rest on their knees, go up, or one waves. */
export type Arms = 'rest' | 'up' | 'wave';

export interface Person {
  /** Their head box's place on the stage: size it and move it; data-part="person". */
  readonly el: HTMLElement;
  /** Head, shirt and arms, which lean and slump about their lap. */
  readonly upper: HTMLElement;
  look(mood: Mood, arms: Arms, sweat: boolean): void;
  /** Sitting (null), or on their feet, `step` rounds into a tiptoe. */
  walk(step: number | null): void;
  /** The waving hand's angle, in degrees, on its left (-1) or right (1). */
  wave(angle: number, side: -1 | 1): void;
}

const TROUSERS = ['sea', 'shark', 'bark'] as const;

/** Someone on the sofa, on the kit's 100 by 100 head grid, their lap at 100 × LAP. */
export function person(look: Look, place: number): Person {
  const el = part(styles.person!, 'person');
  const upper = el.appendChild(part(styles.upper!, 'upper'));
  const lap = LAP * 100;
  const torso = drawing(
    '0 0 100 100',
    [['path', styles.shirt!, { d: `M12 104V${lap + 6}H88V104Z`, 'stroke-width': 4 }]],
    styles.figure,
  );
  upper.append(torso);
  const face: Head = head(look, { land: true });
  face.el.setAttribute('width', '100%');
  face.el.setAttribute('height', '100%');
  face.el.style.position = 'absolute';
  upper.append(face.el);
  // Over the kit's shirt hem, so the shirt runs down to the lap.
  const over = drawing(
    '0 0 100 100',
    [['rect', styles.shirtFill!, { x: 14, y: 106, width: 72, height: 9 }]],
    styles.figure,
  );
  upper.append(over);
  const resting = draw(over, [['g', '', {}]])[0]!;
  draw(resting, [
    [
      'path',
      styles.line!,
      {
        d: `M24 90Q15 ${lap - 20} 31 ${lap - 5}M76 90Q85 ${lap - 20} 69 ${lap - 5}`,
        'stroke-width': 7,
      },
    ],
    ['circle', styles.skin!, { cx: 32, cy: lap - 5, r: 6, 'stroke-width': 3 }],
    ['circle', styles.skin!, { cx: 68, cy: lap - 5, r: 6, 'stroke-width': 3 }],
  ]);
  const waving = draw(over, [['g', '', {}]])[0]!;
  draw(waving, [
    ['path', styles.line!, { d: `M24 90Q15 ${lap - 20} 31 ${lap - 5}`, 'stroke-width': 7 }],
    ['circle', styles.skin!, { cx: 32, cy: lap - 5, r: 6, 'stroke-width': 3 }],
  ]);
  const arm = draw(waving, [['g', '', {}]])[0]!;
  draw(arm, [
    ['path', styles.line!, { d: 'M80 88L102 34', 'stroke-width': 7 }],
    ['circle', styles.skin!, { cx: 102, cy: 34, r: 6, 'stroke-width': 3 }],
  ]);

  const lower = drawing('0 0 100 100', [], styles.figure);
  const paint = styles[TROUSERS[place % TROUSERS.length]!]!;
  const sitting = draw(lower, [['g', '', {}]])[0]!;
  draw(sitting, [
    ['ellipse', styles.shoe!, { cx: 31, cy: lap + 46, rx: 15, ry: 8, 'stroke-width': 4 }],
    ['ellipse', styles.shoe!, { cx: 69, cy: lap + 46, rx: 15, ry: 8, 'stroke-width': 4 }],
    rect(paint, 17, lap + 2, 28, 43, 8, 4),
    rect(paint, 55, lap + 2, 28, 43, 8, 4),
    rect(paint, 11, lap - 2, 39, 24, 12, 4),
    rect(paint, 50, lap - 2, 39, 24, 12, 4),
  ]);
  const standing = draw(lower, [['g', '', { visibility: 'hidden' }]])[0]!;
  const legs = [-1, 1].map((k) => {
    const leg = draw(standing, [['g', '', {}]])[0]!;
    draw(leg, [
      [
        'ellipse',
        styles.shoe!,
        { cx: 50 + k * 17, cy: lap + 46, rx: 15, ry: 7, 'stroke-width': 4 },
      ],
      rect(paint, 50 + k * 17 - 13, lap - 6, 26, 48, 6, 4),
    ]);
    return leg;
  });
  el.append(lower);
  for (const each of [el]) {
    each.style.setProperty('--skin', `var(--color-skin-${look.skin})`);
    each.style.setProperty('--shirt', `var(--color-${look.ring})`);
  }

  let was = '';
  const visible = (target: Element, on: boolean) =>
    target.setAttribute('visibility', on ? 'visible' : 'hidden');
  visible(waving, false);
  let angle = NaN;
  let stepped: number | null = null;
  return {
    el,
    upper,
    look(mood, arms, sweat) {
      const key = `${mood}|${arms}|${sweat}`;
      if (key === was) return;
      was = key;
      face.setMood(mood);
      face.setRaised(arms === 'up');
      face.setSweat(sweat);
      visible(resting, arms === 'rest');
      visible(waving, arms === 'wave');
      Object.assign(el.dataset, { mood, arms, sweat: String(sweat) });
    },
    walk(step) {
      if (step === stepped) return;
      stepped = step;
      visible(sitting, step === null);
      visible(standing, step !== null);
      if (step === null) return;
      for (const [k, leg] of legs.entries()) {
        const swing = Math.sin((step + k / 2) * 2 * Math.PI);
        const lift = Math.max(0, swing) * -13;
        leg.setAttribute('transform', `translate(0 ${lift.toFixed(1)})`);
      }
    },
    wave(next, side) {
      if (next === angle) return;
      angle = next;
      waving.setAttribute('transform', side < 0 ? 'translate(100 0) scale(-1 1)' : '');
      arm.setAttribute('transform', `rotate(${next.toFixed(1)} 80 88)`);
    },
  };
}

/** What stands on the sofa's arm until the cat gets to it. */
export const PROPS = ['mug', 'cactus', 'trophy'] as const;
export type Prop = (typeof PROPS)[number];

const HANDLE = 'M-14 -36Q-34 -36 -30 -20Q-26 -8 -12 -10';
const HANDLES = 'M-15 -44H-27Q-28 -26 -10 -24M15 -44H27Q28 -26 10 -24';

/** Each prop 50 high, its bottom middle at 0, 0. */
const DRAWN: Record<Prop, readonly Shape[]> = {
  mug: [
    ['path', styles.line!, { d: HANDLE, 'stroke-width': 13 }],
    ['path', styles.paperLine!, { d: HANDLE, 'stroke-width': 5 }],
    ['path', styles.paper!, { d: 'M-16 -46H20V-8Q20 0 12 0H-8Q-16 0 -16 -8Z', 'stroke-width': 4 }],
    ['path', styles.shade!, { d: 'M-14 -44H-5V-2H-8Q-14 -2 -14 -8Z' }],
    [
      'path',
      styles.tomatoFill!,
      { d: 'M4 -18L-4 -26Q-6 -33 0 -33Q3 -33 4 -30Q5 -33 8 -33Q14 -33 12 -26Z' },
    ],
  ],
  cactus: [
    [
      'path',
      styles.line!,
      { d: 'M-20 -40V-34Q-20 -28 -8 -28M20 -46V-38Q20 -32 8 -32', 'stroke-width': 17 },
    ],
    [
      'path',
      styles.mintLine!,
      { d: 'M-20 -40V-34Q-20 -28 -8 -28M20 -46V-38Q20 -32 8 -32', 'stroke-width': 9 },
    ],
    ['rect', styles.mint!, { x: -11, y: -60, width: 22, height: 44, rx: 11, 'stroke-width': 4 }],
    ['path', styles.line!, { d: 'M-3 -50V-45M4 -42V-37M-4 -34V-29', 'stroke-width': 3 }],
    ['circle', styles.pink!, { cx: 0, cy: -61, r: 6, 'stroke-width': 3 }],
    ['path', styles.orange!, { d: 'M-18 -20H18L14 0H-14Z', 'stroke-width': 4 }],
    ['path', styles.shade!, { d: 'M-16 -18H-8L-6 -2H-13Z' }],
  ],
  trophy: [
    ['path', styles.line!, { d: HANDLES, 'stroke-width': 13 }],
    ['path', styles.sunLine!, { d: HANDLES, 'stroke-width': 5 }],
    ['path', styles.sun!, { d: 'M-17 -52H17Q17 -20 0 -18Q-17 -20 -17 -52Z', 'stroke-width': 4 }],
    ['path', styles.shade!, { d: 'M-15 -50H-7Q-8 -28 -3 -20Q-15 -24 -15 -50Z' }],
    ['path', styles.sun!, { d: 'M-4 -18H4V-10H-4Z', 'stroke-width': 4 }],
    ['rect', styles.barkFill!, { x: -15, y: -10, width: 30, height: 10, rx: 3, 'stroke-width': 4 }],
  ],
};

/** `prop` on the sofa's arm; data-part="prop". */
export function propOf(prop: Prop): SVGSVGElement {
  const svg = drawing('-30 -50 60 50', DRAWN[prop], styles.mark);
  svg.dataset.part = 'prop';
  svg.dataset.prop = prop;
  return svg;
}

/** A "Z" 40 high, as an ink line on a paper halo, its middle at 0, 0. */
export function zed(): SVGSVGElement {
  const d = 'M-12 -15H12L-12 15H12';
  const svg = drawing('-24 -24 48 48', [
    ['path', styles.halo!, { d, 'stroke-width': 17 }],
    ['path', styles.line!, { d, 'stroke-width': 8 }],
  ]);
  svg.dataset.part = 'z';
  svg.setAttribute('class', styles.mark!);
  return svg;
}

/** A blown kiss's heart, its middle at 0, 0. */
export function heart(): SVGSVGElement {
  const svg = drawing('-20 -20 40 40', [
    [
      'path',
      styles.pink!,
      { d: 'M0 15L-13 1Q-18 -7 -11 -12Q-4 -15 0 -7Q4 -15 11 -12Q18 -7 13 1Z', 'stroke-width': 4 },
    ],
  ]);
  svg.dataset.part = 'heart';
  svg.setAttribute('class', styles.mark!);
  return svg;
}

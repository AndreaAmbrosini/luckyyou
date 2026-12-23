import type { ShowMood } from '../scenario-kit/contract';
import styles from './Mascot.module.css';

/** Dizzy is what a click does to it, so no show can have it. */
export type MascotMood = ShowMood | 'dizzy';

export interface MascotProps {
  mood?: MascotMood;
  className?: string;
}

const SCALLOPS = 14;

/** Its petals, round 0, 0: a bump between each notch and the next. */
const PETALS = (() => {
  const point = (turn: number, radius: number) => {
    const angle = ((turn / SCALLOPS) * 2 - 0.5) * Math.PI;
    return `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
  };
  const bumps = Array.from(
    { length: SCALLOPS },
    (_, index) => `Q${point(index, 110)} ${point(index + 0.5, 78)}`,
  );
  return `M${point(-0.5, 78)} ${bumps.join(' ')} Z`;
})();

const SIDES = ['left', 'right'] as const;
type Side = (typeof SIDES)[number];

function Ribbon({ side, place }: { side: Side; place: 'behind' | 'inFront' }) {
  return (
    <g className={`${styles.arm} ${styles[side]} ${styles[place]}`}>
      <g className={styles.sway}>
        <path className={styles.ribbon} d="M-21 -14 L-25 88 L0 68 L25 88 L21 -14 Z" />
        <path className={styles.crease} d={side === 'left' ? 'M-9 4 L-11 62' : 'M9 4 L11 62'} />
      </g>
    </g>
  );
}

function Eye({ side }: { side: Side }) {
  return (
    <g className={`${styles.eye} ${styles[side]}`}>
      <g className={styles.open}>
        <g className={styles.blink}>
          <ellipse className={styles.white} rx="18" ry="23" />
          <circle className={styles.pupil} r="9.5" />
          <g className={styles.spiral}>
            <path d="M0 0 q5 -5 7 2 q0 9 -9 8 q-11 -3 -8 -14 q5 -11 16 -7" />
          </g>
          <g className={styles.lid}>
            <path className={styles.ink} d="M-21 -24 H21 V0 H-21 Z" />
            <path className={styles.lidEdge} d="M-17 0 H17" />
          </g>
        </g>
      </g>
      <path className={`${styles.closed} ${styles.glad}`} d="M-15 6 Q0 -24 15 6" />
      <path className={`${styles.closed} ${styles.asleep}`} d="M-15 -2 Q0 19 15 -2" />
    </g>
  );
}

/**
 * The app's host: a rosette, proud of handing out prizes nobody wants. It
 * says nothing; its mood is in its eyes, brows and tilt, and in its two
 * ribbons, which are its arms. Moods blend into each other, and it breathes
 * and blinks. It looks where `--look-x` and `--look-y` point, each -1 to 1,
 * set on it or on anything round it; without them, where its mood has it look.
 * `--droop`, from 0 to 1, lets the ribbons behind it hang limp; `--outline`
 * is thicker where its ribbons would be lost, as on a curtain of their colour.
 */
export function Mascot({ mood = 'proud', className }: MascotProps) {
  return (
    <svg
      className={[styles.mascot, className].filter(Boolean).join(' ')}
      viewBox="-34 -14 268 290"
      aria-hidden="true"
      data-mascot
      data-mood={mood}
    >
      {/* The middle of its face is 0, 0, and every part turns and grows round its own. */}
      <g transform="translate(100 100)">
        <g className={styles.body}>
          <g className={styles.act}>
            <g className={styles.breath}>
              {SIDES.map((side) => (
                <Ribbon key={side} side={side} place="behind" />
              ))}
              <g className={styles.petals}>
                <path className={styles.scallops} d={PETALS} />
              </g>
              <circle className={styles.ink} r="64" />
              {SIDES.map((side) => (
                <Eye key={side} side={side} />
              ))}
              {SIDES.map((side) => (
                <path
                  key={side}
                  className={`${styles.brow} ${styles[side]}`}
                  d="M-13 0 Q0 -7 13 0"
                />
              ))}
              {SIDES.map((side) => (
                <Ribbon key={side} side={side} place="inFront" />
              ))}
            </g>
          </g>
        </g>
      </g>
      <g className={styles.snore}>
        <path d="M196 34 h18 l-18 20 h18" />
        <path d="M222 0 h24 l-24 26 h24" />
      </g>
    </svg>
  );
}

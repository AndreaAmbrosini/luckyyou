import { Eyes, type EyesMood } from '../ui/Eyes';
import styles from './SurpriseStill.module.css';

/**
 * The left half's outline, mirrored on the right, and how far down its inner
 * fold goes. The halves meet in the middle; they part at the hem where someone
 * peeks, from higher up on a ticket, whose label takes the foot.
 */
const CLOSED = { half: 'M-10 -10 H322 V370 H-10 Z', fold: 370 };
const PARTED = { half: 'M-10 -10 H322 V100 Q314 220 192 370 H-10 Z', fold: 290 };
const PARTED_HIGH = { half: 'M-10 -10 H312 Q280 100 170 370 H-10 Z', fold: 170 };
/** The folds, as darker stripes, by x. */
const FOLDS = [30, 92, 154, 216];

function Curtain({ half, fold }: typeof CLOSED) {
  return (
    <svg
      className={styles.stage}
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {['', 'translate(640) scale(-1 1)'].map((side) => (
        <g key={side} transform={side}>
          <g className={styles.half}>
            <path className={styles.curtain} d={half} />
            {FOLDS.map((x) => (
              <rect
                key={x}
                className={styles.fold}
                x={x}
                y="-10"
                width="16"
                height={x === 216 ? fold : 370}
                rx="8"
              />
            ))}
            <path className={styles.edge} d={half} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Surprise me's picture, in place of a show's still: someone peeking through the closed curtain. */
export function SurpriseStill({ mood, big }: { mood: EyesMood; big?: boolean }) {
  return (
    <span className={styles.picture} data-big={big || undefined}>
      <Curtain {...(big ? PARTED : PARTED_HIGH)} />
      <Eyes mood={mood} className={styles.eyes} />
    </span>
  );
}

/** A curtain that parts once, as it appears, on whatever it lies over. */
export function PartingCurtain() {
  return (
    <span className={styles.parting} data-parting>
      <Curtain {...CLOSED} />
    </span>
  );
}

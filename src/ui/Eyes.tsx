import type { CSSProperties } from 'react';
import styles from './Eyes.module.css';

/**
 * How a pair of eyes looks: open, wide with alarm, shut (asleep, or resting),
 * or glad, as when somebody else got the job.
 */
export type EyesMood = 'open' | 'wide' | 'shut' | 'glad';

export interface EyesProps {
  mood?: EyesMood;
  /** Which pair this is among several, so they don't all blink at once. */
  index?: number;
  className?: string;
}

/** The two eyes' middles, on a 48 by 32 grid. */
const EYES = [14, 34];
const LID = { shut: 'M-7 -1 Q0 7 7 -1', glad: 'M-7 3 Q0 -7 7 3' } as const;

/**
 * Someone watching from the dark: the app's own people, before and after the
 * shows. Just eyes, so nobody is handed a face that isn't theirs. They look
 * where `--look-x` and `--look-y` point, each -1 to 1, set on them or on
 * anything round them; `--look-delay` holds the look back.
 */
export function Eyes({ mood = 'open', index = 0, className }: EyesProps) {
  return (
    <svg
      className={[styles.eyes, className].filter(Boolean).join(' ')}
      viewBox="0 0 48 32"
      aria-hidden="true"
      data-mood={mood}
      style={{ '--blink': `${(index * 1.7) % 5}s` } as CSSProperties}
    >
      {EYES.map((x) => (
        <g key={x} transform={`translate(${x} 16)`}>
          {mood === 'shut' || mood === 'glad' ? (
            <path className={styles.lid} d={LID[mood]} />
          ) : (
            // One drawing for open and wide, so an eye grows from one to the other.
            <g className={styles.open}>
              <ellipse className={styles.white} rx={8} ry={10} />
              <g className={styles.look}>
                <g className={styles.pupil}>
                  <circle className={styles.black} r={4.4} />
                  <circle className={styles.glint} cx={1.5} cy={-1.7} r={1.3} />
                </g>
              </g>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

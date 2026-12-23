import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Mascot, type MascotMood } from '../../ui/Mascot';
import { useWatching } from './useWatching';
import styles from './Host.module.css';

export interface HostProps {
  /** The winner's saved photo. */
  photo?: string;
  mood: MascotMood;
  /** How far the news has let the mascot down, from 0 to 4. */
  sag: number;
  /** The news is out: the mascot idles, follows the pointer, and can be clicked. */
  settled: boolean;
  /** Whether it may follow the pointer once it has settled. */
  still: boolean;
  /** The winner's name, which it looks at when there is no photo. */
  name: RefObject<Element | null>;
  act: number;
  /** When the photo lands in its frame, in seconds after the result opens. */
  photoAt: number;
}

/** How long a click leaves it dizzy. */
const DIZZY_MS = 1500;

/**
 * The left of the award: the winner's photo in a frame, with the mascot
 * pinned to its corner, or the mascot alone, big. A decoration: the mascot
 * reacts to a click, but nothing here is a control.
 */
export function Host({ photo, mood, sag, settled, still, name, act, photoAt }: HostProps) {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [dizzy, setDizzy] = useState(false);
  // Proud of its winner until the end, when it can only look at us.
  const winner = photo ? frame : name;
  useWatching(host, { at: settled ? null : winner, act, follows: settled && !still });

  useEffect(() => {
    if (!dizzy) return;
    const timer = window.setTimeout(() => setDizzy(false), DIZZY_MS);
    return () => window.clearTimeout(timer);
  }, [dizzy]);

  return (
    <div
      ref={host}
      className={styles.host}
      data-host
      data-framed={photo !== undefined}
      aria-hidden="true"
    >
      {photo && (
        <div ref={frame} className={styles.frame}>
          <div className={styles.mount}>
            <img
              className={styles.photo}
              src={photo}
              alt=""
              style={{ '--at': `${photoAt}s` } as CSSProperties}
            />
          </div>
        </div>
      )}
      <div
        className={styles.pin}
        style={{ '--sag': sag } as CSSProperties}
        data-sag={sag}
        data-settled={settled}
        data-watches
        onClick={() => settled && setDizzy(true)}
      >
        <div className={styles.swing}>
          <Mascot className={styles.mascot} mood={dizzy ? 'dizzy' : mood} />
        </div>
      </div>
    </div>
  );
}

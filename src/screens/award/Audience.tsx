import { useRef, type CSSProperties, type RefObject } from 'react';
import { Eyes } from '../../ui/Eyes';
import styles from './Audience.module.css';
import { useWatching } from './useWatching';

export interface AudienceProps {
  /** Everyone in the pick but the winner. */
  names: readonly string[];
  photos?: ReadonlyMap<string, string>;
  /**
   * They wait for the name, are relieved when it is somebody else's, and then
   * watch how it goes, some of them still smiling.
   */
  feeling: 'waiting' | 'relieved' | 'watching';
  /** What they look at. */
  at: RefObject<Element | null>;
  act: number;
}

/** The ones who got away, watching from the dark along the bottom of the screen. */
export function Audience({ names, photos, feeling, at, act }: AudienceProps) {
  const seats = useRef<HTMLDivElement>(null);
  useWatching(seats, { at, act, follows: feeling === 'watching' });

  return (
    <div className={styles.audience} aria-hidden="true" data-audience>
      <div
        ref={seats}
        className={styles.seats}
        style={{ '--count': names.length } as CSSProperties}
        data-feeling={feeling}
      >
        {names.map((name, index) => {
          const photo = photos?.get(name);
          const glad = feeling === 'relieved' || (feeling === 'watching' && index % 3 === 1);
          return (
            <span
              key={name}
              className={styles.seat}
              style={{ '--n': index } as CSSProperties}
              data-watches
            >
              {photo ? (
                <img className={styles.photo} src={photo} alt="" />
              ) : (
                <Eyes className={styles.eyes} mood={glad ? 'glad' : 'open'} index={index} />
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

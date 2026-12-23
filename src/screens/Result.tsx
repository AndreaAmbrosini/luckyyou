import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { HEAD_COUNT } from '../scenario-kit/contract';
import { Button } from '../ui/Button';
import { ArrowRightIcon, RunAgainIcon } from '../ui/icons';
import type { MascotMood } from '../ui/Mascot';
import { useFitText } from '../ui/useFitText';
import { Audience } from './award/Audience';
import { Host } from './award/Host';
import styles from './Result.module.css';
import type { Run } from './ShowScreen';
import { playTaDa, WAHS } from './taDa';

export interface ResultProps {
  run: Run;
  onRunAgain(): void;
  /** The winner has their job: back to Who's in for the next one, without them. */
  onNextJob(): void;
  onDifferentShow(): void;
}

const STAR = 'M12 1.5l2.6 7.1 7.4.3-5.8 4.6 2 7.2L12 16.6l-6.2 4.1 2-7.2L2 8.9l7.4-.3z';
/** The logo's four-point sparkle. */
const SPARKLE = 'M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6-2.6 7.9-2.6-7.9-7.9-2.6 7.9-2.6z';

/**
 * When each part of the news comes in, in seconds after the result opens:
 * the card drops, the name lands with the ta-da, the trombone deflates, and
 * the ribbon's bad news lands with its last wah. The buttons come last.
 */
function reveal() {
  const landed = 0.95;
  const deflates = 1.5;
  const ribbon = deflates + WAHS.at(-1)!;
  return {
    card: 0,
    lucky: 0.35,
    // It hits the card 0.29 s into its 0.45 s stamp: as the ta-da's chord lands.
    name: landed - 0.29,
    landed,
    deflates,
    ribbon,
    buttons: ribbon + 0.45,
  };
}

type Reveal = ReturnType<typeof reveal>;

/** How long the buttons take to rise in, the last one 0.2 s behind the first (Result.module.css). */
const BUTTONS_RISE = 0.6;

/** With reduced motion, everything is simply there. */
const AT_ONCE: Reveal = {
  card: 0,
  lucky: 0,
  name: 0,
  landed: 0,
  deflates: 0,
  ribbon: 0,
  buttons: 0,
};

/**
 * How the mascot takes it, act by act: it hangs there, sees the name coming,
 * beams at the ta-da, sinks with each note of the trombone, and has said it.
 */
const MOODS: readonly MascotMood[] = [
  'proud',
  'curious',
  'glad',
  'alarmed',
  'alarmed',
  'alarmed',
  'sheepish',
  'sheepish',
];
const GLAD = MOODS.indexOf('glad');
const SETTLED = MOODS.length - 1;

/** When each act but the first starts, in seconds after the result opens. */
function cues() {
  const { lucky, landed, deflates, ribbon } = reveal();
  return [lucky, landed, ...WAHS.map((wah) => deflates + wah), ribbon + 1.1];
}

/** The act the mascot is in; with reduced motion, the last one from the start. */
function useActs(still: boolean): number {
  const [act, setAct] = useState(still ? SETTLED : 0);
  useEffect(() => {
    if (still) return;
    const timers = cues().map((cue, index) =>
      window.setTimeout(() => setAct(index + 1), cue * 1000),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [still]);
  return act;
}

/** A part that comes in `seconds` after the result opens. */
const at = (seconds: number) => ({ '--at': `${seconds}s` }) as CSSProperties;

/** Flat paper confetti, spread by fixed steps so every result's shower looks alike. */
const CONFETTI = Array.from({ length: 34 }, (_, index) => {
  const step = (by: number) => ((index + 1) * by) % 1;
  return {
    left: `${(step(0.618034) * 100).toFixed(1)}%`,
    delay: `${(step(0.414214) * 0.8).toFixed(2)}s`,
    fall: `${(2.6 + step(0.732051) * 1.4).toFixed(2)}s`,
    drift: `${((step(0.236068) - 0.5) * 14).toFixed(2)}rem`,
    spin: `${Math.round((step(0.302776) - 0.5) * 900)}deg`,
    colour: (['marigold', 'tomato', 'mint', 'soft'] as const)[index % 4]!,
    shape: index % 3 === 0 ? 'streamer' : 'chip',
  };
});

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Winning is losing: the person picked gets the job, and a congratulation. */
export function Result({ run, onRunAgain, onNextJob, onDifferentShow }: ResultProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const name = useFitText<HTMLSpanElement>(run.unlucky);
  const [still] = useState(prefersReducedMotion);

  const act = useActs(still);

  const { unlucky } = run;
  const times = still ? AT_ONCE : reveal();
  const photo = run.photos?.get(unlucky);

  // The buttons can't be focused or pressed until the last of them has risen in.
  const [ready, setReady] = useState(still);
  useEffect(() => {
    if (still) return;
    const timer = window.setTimeout(() => setReady(true), (reveal().buttons + BUTTONS_RISE) * 1000);
    return () => window.clearTimeout(timer);
  }, [still]);

  useEffect(() => heading.current?.focus(), [run]);

  // The ta-da lands with the name; the trombone comes with the bad news.
  useEffect(() => {
    const { landed, deflates } = still ? { landed: 0.3, deflates: 1.1 } : reveal();
    return playTaDa({ muted: run.muted, landsAt: landed, deflatesAt: deflates });
  }, [run, still]);

  return (
    <main className={styles.result}>
      {!still && (
        <div className={styles.confetti} data-confetti aria-hidden="true" style={at(times.landed)}>
          {CONFETTI.map((bit, index) => (
            <span
              key={index}
              className={`${styles.bit} ${styles[bit.shape]} ${styles[bit.colour]}`}
              style={
                {
                  '--x': bit.left,
                  '--delay': bit.delay,
                  '--fall': bit.fall,
                  '--drift': bit.drift,
                  '--spin': bit.spin,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className={styles.sky} aria-hidden="true" style={at(times.landed)}>
        {['s1', 's2', 's3'].map((star, index) => (
          <svg
            key={star}
            className={`${styles.star} ${styles[star]}`}
            style={{ '--n': index } as CSSProperties}
            viewBox="0 0 24 24"
          >
            <path d={STAR} />
          </svg>
        ))}
        {['k1', 'k2', 'k3', 'k4'].map((sparkle, index) => (
          <svg
            key={sparkle}
            className={`${styles.sparkle} ${styles[sparkle]}`}
            style={{ '--n': index + 3 } as CSSProperties}
            viewBox="0 0 24 24"
          >
            <path d={SPARKLE} />
          </svg>
        ))}
      </div>

      <div className={styles.card} style={at(times.card)} data-framed={photo !== undefined}>
        <Host
          photo={photo}
          mood={MOODS[act]!}
          sag={Math.min(Math.max(act - GLAD, 0), WAHS.length)}
          settled={act === SETTLED}
          still={still}
          name={name}
          act={act}
          photoAt={times.name}
        />
        <h1 ref={heading} className={styles.heading} tabIndex={-1}>
          <span className={styles.lucky} style={at(times.lucky)}>
            Lucky you,
          </span>{' '}
          <span ref={name} className={styles.name} dir="auto" style={at(times.name)}>
            {unlucky} 🎉
          </span>
        </h1>
        <p className={styles.ribbon} style={at(times.ribbon)}>
          Sorry for your win
        </p>
      </div>

      <div className={styles.actions} style={at(times.buttons)} inert={!ready}>
        <Button variant="primary" onClick={onNextJob}>
          {/* Two can't lose one and still have a pick. */}
          {run.names.length > HEAD_COUNT.min ? `Next job, without ${unlucky}` : 'Next job'}
          <ArrowRightIcon size={26} />
        </Button>
        <div className={styles.others}>
          <Button variant="outline" onClick={onRunAgain}>
            <RunAgainIcon />
            Run again
          </Button>
          <Button variant="outline" onClick={onDifferentShow}>
            Different show
          </Button>
        </div>
      </div>

      <Audience
        names={run.names.filter((each) => each !== unlucky)}
        photos={run.photos}
        feeling={act < GLAD ? 'waiting' : act === SETTLED && !still ? 'watching' : 'relieved'}
        at={name}
        act={act}
      />
    </main>
  );
}

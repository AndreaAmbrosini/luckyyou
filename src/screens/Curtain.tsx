import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { randomIndex } from '../pick/pick';
import { readJson, writeJson } from '../storage';
import type { ShowMood } from '../scenario-kit/contract';
import { Eyes } from '../ui/Eyes';
import { Mascot, type MascotMood } from '../ui/Mascot';
import { useFitText } from '../ui/useFitText';
import styles from './Curtain.module.css';
import { rollDrums, type DrumRoll } from './curtainSound';

/**
 * Closed over the stage; parting; open, once the show may start behind it; or
 * out of the way. Drawing a show's first frame can hold the page up, and
 * movement already on its way carries on through that.
 */
export type CurtainPhase = 'closed' | 'parting' | 'open' | 'gone';

/**
 * When the show starts, and when the curtain says its name, in milliseconds
 * after it closes. A surprise turns its sign late, but leaves time to read it.
 */
const TIMES = {
  curtain: { named: 300, starts: 2600 },
  surprise: { named: 1750, starts: 3200 },
} as const;
const STILL_TIMES = {
  curtain: { named: 300, starts: 1600 },
  surprise: { named: 600, starts: 1600 },
} as const;
/** How long the mascot, hoisted up as the sign comes down, takes to get over it. */
const HOISTED_MS = 1150;
/** When the drums come in. */
const DRUMS_MS = 100;
/** How far ahead of the show the curtain starts to part. */
const AHEAD_MS = 60;
/** The sign, the two halves and the pelmet are all out of sight by then (Curtain.module.css). */
const CLEAR_MS = 850;

/** The line under the show's name, for the time it takes to read one. */
const LINES: readonly ((count: number) => string)[] = [
  () => 'Last chance to volunteer.',
  () => 'Nobody volunteered. So here we are.',
  () => 'Too late to lose your connection.',
  (count) => `${count} go in. 1 comes out with a job.`,
  () => 'Cameras on. Excuses off.',
  () => 'Muting yourself won’t help.',
  () => 'This wasn’t in the invite.',
  () => 'This couldn’t have been an email.',
  () => 'Somebody’s day is about to get longer.',
  () => 'Someone is about to be very helpful.',
];
const LAST_LINE_KEY = 'luckyyou:v1:curtain-line';

/** One of the lines, by index, but not the last curtain's. */
function drawLine(): number {
  const last = readJson(LAST_LINE_KEY);
  const others = LINES.map((_, index) => index).filter((index) => index !== last);
  return others[randomIndex(others.length)]!;
}

/**
 * Where eyes can peek out of the gap, in stage pixels: across from its
 * middle, down from the stage's top, and how wide. The front row fills first,
 * so few people are close and big. `side` is where each one's neighbour is.
 */
const PEEKS = [
  { x: -62, y: 664, width: 104, side: 1 },
  { x: 62, y: 672, width: 104, side: -1 },
  { x: 2, y: 588, width: 86, side: 1 },
  { x: -178, y: 688, width: 94, side: 1 },
  { x: 170, y: 690, width: 94, side: -1 },
  { x: -92, y: 602, width: 76, side: 1 },
  { x: 96, y: 598, width: 76, side: -1 },
  { x: 0, y: 524, width: 62, side: -1 },
] as const;

/** Half the curtain, in stage pixels, its inner edge drawn back from the hem. */
const HALF = 'M-20 -20 H658 V340 Q644 510 330 740 H-20 Z';
const EDGE = 'M658 -20 V340 Q644 510 330 740';
const FOLDS = [
  'M52 60 V760',
  'M172 60 V760',
  'M292 60 V760',
  'M412 60 V400 Q404 530 338 598',
  'M532 60 V370 Q524 480 436 566',
];
/** The pelmet's scalloped hem, one bump every 128 stage pixels, a bobble where two meet. */
const BUMPS = Array.from({ length: 10 }, (_, index) => 1280 - index * 128);
const PELMET = `M-20 -20 H1300 V72 H1280 ${BUMPS.map((x) => `Q${x - 64} 146 ${x - 128} 72`).join(
  ' ',
)} H-20 Z`;

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export interface CurtainProps {
  /** The show's name. */
  show: string;
  /** What the mascot feels about it. */
  mood?: ShowMood;
  /** How many people are in the pick. */
  count: number;
  /** A surprise's sign says "?" until the last moment. */
  opening: 'curtain' | 'surprise';
  muted: boolean;
  phase: CurtainPhase;
  /** Its time is up, or it was clicked: the next phase. It must stay the same function. */
  onPhase(next: CurtainPhase): void;
}

/**
 * The curtain a show opens behind, with a sign that names it. The mascot hangs
 * on the sign's rope as its counterweight: the sign's coming down hoists it,
 * and its drop whips the sign up and the curtain open.
 */
export function Curtain(props: CurtainProps) {
  const { show, mood = 'curious', count, opening, muted, phase, onPhase } = props;
  const [still] = useState(prefersReducedMotion);
  const times = (still ? STILL_TIMES : TIMES)[opening];
  const [line] = useState(drawLine);
  const [named, setNamed] = useState(false);
  const [hoisted, setHoisted] = useState(still);
  const [dizzy, setDizzy] = useState(false);
  const name = useFitText<HTMLParagraphElement>(show);
  const drums = useRef<number>(undefined);
  const roll = useRef<DrumRoll>(null);
  const closed = phase === 'closed';

  useEffect(() => {
    writeJson(LAST_LINE_KEY, line);
  }, [line]);

  useEffect(() => {
    const timer = window.setTimeout(() => setNamed(true), times.named);
    return () => window.clearTimeout(timer);
  }, [times]);

  useEffect(() => {
    const timer = window.setTimeout(() => setHoisted(true), HOISTED_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase === 'gone') return;
    const [next, wait] = {
      closed: ['parting', times.starts - AHEAD_MS] as const,
      parting: ['open', AHEAD_MS] as const,
      open: ['gone', CLEAR_MS] as const,
    }[phase];
    const timer = window.setTimeout(() => onPhase(next), wait);
    return () => window.clearTimeout(timer);
  }, [phase, times, onPhase]);

  // Opening an audio output can hold the page up, so the curtain is moving first.
  useEffect(() => {
    drums.current = window.setTimeout(() => {
      roll.current = rollDrums({ muted, seconds: (times.starts - DRUMS_MS) / 1000 });
    }, DRUMS_MS);
    return () => {
      window.clearTimeout(drums.current);
      roll.current?.stop();
    };
  }, [muted, times]);

  useEffect(() => {
    if (closed) return;
    window.clearTimeout(drums.current);
    roll.current?.crash();
  }, [closed]);

  const surprise = opening === 'surprise';
  let feels: MascotMood = hoisted ? mood : 'alarmed';
  if (surprise && !named) feels = 'peeking';
  if (!closed) feels = dizzy ? 'dizzy' : 'glad';
  const dryLine = <p className={styles.line}>{LINES[line]!(count)}</p>;

  return (
    <div
      className={styles.curtain}
      data-curtain={closed ? 'closed' : 'parting'}
      data-opening={opening}
      // The second click of a double click on Start lands here, and doesn't count.
      onClick={({ detail }) => closed && detail < 2 && onPhase('parting')}
    >
      <p className="visually-hidden" role="status">
        {named || !closed ? show : ''}
      </p>

      <div aria-hidden="true">
        <div className={styles.eyes}>
          {PEEKS.slice(0, count).map(({ x, y, width, side }, index) => (
            <div
              key={index}
              className={styles.peek}
              style={
                {
                  '--x': x,
                  '--y': y,
                  '--width': width,
                  '--side': side,
                  '--n': index,
                  '--up': x === 0 ? 0 : -Math.sign(x) * 0.5,
                } as CSSProperties
              }
            >
              <Eyes mood={surprise && named ? 'wide' : 'open'} index={index} />
            </div>
          ))}
        </div>

        {(['left', 'right'] as const).map((side) => (
          <div key={side} className={`${styles.half} ${styles[side]}`}>
            <svg viewBox="0 0 670 720">
              <path className={styles.cloth} d={HALF} />
              {FOLDS.map((d) => (
                <path key={d} className={styles.fold} d={d} />
              ))}
              <path className={styles.edge} d={EDGE} />
              <path className={styles.trim} d={EDGE} />
            </svg>
          </div>
        ))}

        <div className={styles.weight}>
          <div className={styles.dangle}>
            <span className={styles.rope} />
            {/* A click on it skips the curtain too, as anywhere. */}
            <div onClick={() => setDizzy(true)}>
              <Mascot className={styles.mascot} mood={feels} />
            </div>
          </div>
        </div>

        <div className={styles.sign}>
          <div className={styles.swing}>
            <span className={styles.rope} />
            <span className={styles.rope} />
            <div className={styles.board} data-named={!surprise || named}>
              {surprise && (
                <div className={`${styles.face} ${styles.question}`} data-face="question">
                  <p className={styles.mark}>?</p>
                  {dryLine}
                </div>
              )}
              <div className={`${styles.face} ${styles.answer}`} data-face="name">
                <p ref={name} className={styles.name}>
                  {show}
                </p>
                {dryLine}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.pelmet}>
          <svg viewBox="0 0 1280 150">
            <path className={styles.gilt} d={PELMET} />
            <path className={styles.braid} d="M-20 34 H1300" />
            {BUMPS.slice(1).map((x) => (
              <circle key={x} className={styles.bobble} cx={x} cy="80" r="11" />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}

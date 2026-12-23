// Lap of Honour's music, in two parts. A tiptoe of our own in A minor, all
// plucked, that starts as a bare bass line and quickens along one smooth
// curve, with no pause, until the cat's eye shuts for good. Then Brahms's
// Lullaby (1868, public domain) on a music box. Under both, the cat purrs: a
// bassoon at 27 beats a second, far too low to hear as a note.

import { melody, type Note } from '../../scenario-kit';
import type { Plan } from './plan';

const TUNE = [
  'A4:.5 r:.5 C5:.5 r:.5 E5:.5 r:.5 D#5:.5 E5:.5',
  'C5:.5 r:.5 A4:.5 r:.5 E4:.5 r:.5 A4:.5 r:.5',
  'G#4:.5 r:.5 B4:.5 r:.5 D5:.5 r:.5 C#5:.5 D5:.5',
  'B4:.5 r:.5 G#4:.5 r:.5 E4:.5 r:.5 B4:.5 r:.5',
  'A4:.5 r:.5 C5:.5 r:.5 E5:.5 r:.5 A5:.5 G5:.5',
  'F5:.5 r:.5 D5:.5 r:.5 A4:.5 r:.5 D5:.5 F5:.5',
  'E5:.5 D#5:.5 E5:.5 C5:.5 B4:.5 A#4:.5 B4:.5 G#4:.5',
  'A4:.5 r:.5 E4:.5 r:.5 A4:.5 r:.5 E4:.5 r:.5',
].join(' | ');
const BASS = [
  'A2:.5 r:1.5 E2:.5 r:1.5 | A2:.5 r:1.5 E2:.5 r:1.5',
  'E2:.5 r:1.5 B2:.5 r:1.5 | E2:.5 r:1.5 B2:.5 r:1.5',
  'A2:.5 r:1.5 E2:.5 r:1.5 | D2:.5 r:1.5 A2:.5 r:1.5',
  'E2:.5 r:1.5 B2:.5 r:1.5 | A2:.5 r:1.5 E2:.5 r:1.5',
].join(' | ');
/** A plucked third over each bar's bass, on 2 and 4. */
const THIRDS = [
  ...['C4 E4', 'C4 E4', 'B3 D4', 'B3 D4', 'C4 E4', 'D4 F4', 'B3 D4', 'C4 E4'],
] as const;
const LENGTH = 32;
/**
 * Beats a second at the start, and by `late` seconds, if it gets that far. It
 * goes by the clock and nothing else: a tune that knew when it would stop
 * would tell the last lie-down from a near miss.
 */
const PACE = { first: 2.2, last: 5, late: 23 } as const;
/** From here on, in beats, it ticks as well. */
const TICKING = 22;

/** Beats left empty between the two parts, more than the player looks ahead. */
const GAP = 4;
/** "Lullaby, and good night", brought home; a beat is a quarter, three to a bar. */
const LULLABY = [
  'E5:.5 E5:.5 | G5:1.5 E5:.5 E5 | G5:2 E5:.5 G5:.5',
  'C6 B5:1.5 A5:.5 | A5 G5:2',
].join(' | ');
const ROCKING = 'r | C4 E4 G4 | C4 E4 G4 | C4 E4 G4 | G3 B3 D4 | C4:3';
const LULL = 2.55;
/** The music box starts this long after the last pluck. */
const HUSH = 0.35;

export interface Score {
  readonly notes: readonly Note[];
  /** The cat's purr, a beat a second. */
  readonly purr: readonly Note[];
  /** Where the song is at show time `t`, and how fast it's moving. */
  at(t: number): { beat: number; speed: number };
}

export function catMusic(plan: Plan): Score {
  const stop = plan.settles;
  const speed = (t: number) => PACE.first + (PACE.last - PACE.first) * (t / PACE.late) ** 1.4;
  const beatAt = (t: number) =>
    PACE.first * t + ((PACE.last - PACE.first) * PACE.late * (t / PACE.late) ** 2.4) / 2.4;
  const ends = beatAt(stop);
  const latest = beatAt(PACE.late);
  const aboard = beatAt(plan.aboard);

  const plucked: Note[] = [];
  for (let from = 0; from < ends; from += LENGTH) {
    plucked.push(
      ...melody(BASS, from, 'bass').map((note) => ({ ...note, level: 0.75 })),
      ...melody(TUNE, from, 'bass').map((note) => ({ ...note, level: 0.42 })),
      ...THIRDS.flatMap((pair, bar) =>
        [1, 3].flatMap((beat) =>
          pair
            .split(' ')
            .flatMap((name) => melody(`${name}:.5`, from + bar * 4 + beat, 'stab'))
            .map((note) => ({ ...note, level: 0.9 })),
        ),
      ),
    );
    for (let beat = 0.5; beat < LENGTH; beat += 1) {
      plucked.push({ at: from + beat, beats: 0.25, voice: 'hat', level: 0.6 });
    }
  }
  // It creeps closer: the bass alone, the tune once the cat is aboard, then
  // the ticking, and everything louder all the way.
  const tiptoe = plucked
    .filter((note) => note.at < ends - 0.05)
    .filter((note) => note.pitch !== undefined || note.at >= TICKING)
    .filter((note) => (note.voice === 'bass' ? note.pitch! < 50 || note.at >= aboard : true))
    .map((note) => ({ ...note, level: (note.level ?? 1) * (0.8 + 0.6 * (note.at / latest)) }));

  const from = ends + GAP;
  const lullaby = [
    ...melody(LULLABY, from, 'steel').map((note) => ({ ...note, level: 1 })),
    ...melody(ROCKING, from, 'steel').map((note) => ({ ...note, level: 0.5 })),
    ...['C5', 'E5', 'G5'].flatMap((name) =>
      melody(`${name}:3`, from + 13, 'steel').map((note) => ({ ...note, level: 0.45 })),
    ),
  ];
  const lulled = stop + HUSH;

  return {
    notes: [...tiptoe, ...lullaby],
    purr: purring(plan),
    at(t) {
      if (t < stop) return { beat: beatAt(t), speed: speed(t) };
      if (t < lulled) return { beat: ends, speed: 0 };
      return { beat: from + (t - lulled) * LULL, speed: LULL };
    },
  };
}

/** In and out while it kneads, and slowly once it sleeps. */
function purring(plan: Plan): Note[] {
  const breaths = (from: number, to: number, each: number, level: number): Note[] => {
    const notes: Note[] = [];
    for (let at = from, out = false; at + each <= to; at += each, out = !out) {
      // The voice sounds for a little over half its length: twice, to fill the breath.
      notes.push({ at, beats: each * 1.7, voice: 'bassoon', pitch: out ? 20 : 21, level });
    }
    return notes;
  };
  return [
    ...plan.visits.flatMap(({ kneads }) =>
      kneads ? breaths(kneads.from, kneads.to, 0.32, 0.9) : [],
    ),
    ...breaths(plan.asleep, plan.end, 0.8, 0.4),
  ];
}

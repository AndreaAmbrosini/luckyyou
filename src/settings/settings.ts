import { useCallback, useEffect, useState } from 'react';
import { readJson, writeJson } from '../storage';

export const SETTINGS_KEY = 'luckyyou:v1:settings';

export interface Settings {
  readonly muted: boolean;
  /** Music under the shows; the sound switch still silences it. */
  readonly music: boolean;
  /** The music's volume in percent, 0 to 100, a whole number. */
  readonly musicVolume: number;
  /** The id of the last show played to its result, ready to play again. */
  readonly lastScenario: string | null;
  /** The last show started from Pick a show was a surprise, so Surprise me is chosen again. */
  readonly surprise: boolean;
  /** The job the pick is for, as typed; empty when nobody said. */
  readonly prize: string;
}

/** How long a prize can be, in characters: one line on the award (decision 0027). */
export const PRIZE_MAX = 40;

/** The stored settings, with a default for anything missing or damaged. */
export function loadSettings(): Settings {
  const stored = readJson(SETTINGS_KEY);
  const { muted, music, musicVolume, lastScenario, surprise, prize } = (
    typeof stored === 'object' && stored !== null ? stored : {}
  ) as {
    muted?: unknown;
    music?: unknown;
    musicVolume?: unknown;
    lastScenario?: unknown;
    surprise?: unknown;
    prize?: unknown;
  };
  return {
    muted: muted === true,
    music: music !== false,
    musicVolume: isVolume(musicVolume) ? musicVolume : 70,
    lastScenario: typeof lastScenario === 'string' ? lastScenario : null,
    surprise: surprise === true,
    prize: typeof prize === 'string' ? prize.slice(0, PRIZE_MAX) : '',
  };
}

/** The settings, kept in this browser as they change. */
export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    writeJson(SETTINGS_KEY, settings);
  }, [settings]);

  const change = useCallback(
    (change: Partial<Settings>) => setSettings((current) => ({ ...current, ...change })),
    [],
  );
  return [settings, change];
}

const isVolume = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;

/** What a show plays its music at, 0 to 1: 0 when the music is off. */
export const musicLevel = ({ music, musicVolume }: Settings) => (music ? musicVolume / 100 : 0);

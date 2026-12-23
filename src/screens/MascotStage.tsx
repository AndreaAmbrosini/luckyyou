import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { Mascot, type MascotMood } from '../ui/Mascot';
import { useGaze } from '../ui/useGaze';
import styles from './MascotStage.module.css';

/** How long a reaction lasts before the mascot is itself again, in milliseconds. */
const REACTION_MS = { glad: 1400, alarmed: 900, dizzy: 1500 };
type Reaction = keyof typeof REACTION_MS;

interface State {
  /** What it feels while nothing happens, and whether it is big; null until a step has said. */
  rest: { mood: MascotMood; big: boolean } | null;
  reaction: Reaction | null;
  /** How many reactions there have been, so each has its full time. */
  reactions: number;
  nods: number;
}

type Cue =
  | { type: 'rest'; mood: MascotMood; big: boolean }
  | { type: 'react'; reaction: Reaction }
  | { type: 'calm' }
  | { type: 'nod' };

function follow(state: State, cue: Cue): State {
  const react = (reaction: Reaction) => ({ reaction, reactions: state.reactions + 1 });
  switch (cue.type) {
    case 'rest': {
      const { mood, big } = cue;
      // It never wakes up gently.
      const woken = state.rest?.mood === 'asleep' && mood !== 'asleep' && !state.reaction;
      return { ...state, rest: { mood, big }, ...(woken && react('alarmed')) };
    }
    case 'react':
      return { ...state, ...react(cue.reaction) };
    case 'calm':
      return { ...state, reaction: null };
    case 'nod':
      return { ...state, nods: state.nods + 1 };
  }
}

const NOD = [
  { transform: 'none' },
  { transform: 'translateY(5%) rotate(-3deg)', easing: 'ease-out' },
  { transform: 'translateY(-3%) rotate(1deg)' },
  { transform: 'none' },
];

const lessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Where the caret stands in `field`, in the window. */
function caretOf(field: HTMLInputElement) {
  const { left, right, top, height } = field.getBoundingClientRect();
  // The text up to the caret, measured in a copy that is gone at once.
  const copy = document.body.appendChild(document.createElement('span'));
  copy.style.cssText = `position: absolute; white-space: pre; font: ${getComputedStyle(field).font}`;
  copy.textContent = field.value.slice(0, field.selectionEnd ?? undefined);
  const width = copy.offsetWidth;
  copy.remove();
  return { x: Math.min(left + width, right), y: top + height / 2 };
}

interface Cues {
  cue(cue: Cue): void;
  glance(at: Element | null): void;
}

const Backstage = createContext<Cues>({ cue: () => undefined, glance: () => undefined });

/**
 * The mascot hosts every step before the show from one place, the left end of
 * the bar, so it never leaves as the steps change. Each step says what it
 * feels with `useMascot`.
 */
export function MascotStage({ children }: { children: ReactNode }) {
  const [{ rest, reaction, reactions, nods }, cue] = useReducer(follow, {
    rest: null,
    reaction: null,
    reactions: 0,
    nods: 0,
  });
  const stage = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const glance = useGaze(stage, false);

  useEffect(() => {
    if (!reaction) return;
    const timer = window.setTimeout(() => cue({ type: 'calm' }), REACTION_MS[reaction]);
    return () => window.clearTimeout(timer);
  }, [reaction, reactions]);

  // While a name is typed, it reads along.
  useEffect(() => {
    const onInput = ({ target }: Event) => {
      if (!(target instanceof HTMLInputElement) || target.type !== 'text') return;
      const { top, height } = stage.current!.getBoundingClientRect();
      const { x, y } = caretOf(target);
      // As if it were nearer, or its eyes would hardly move from one letter to the next.
      glance({ x, y: (y + top + height / 2) / 2 });
    };
    document.addEventListener('input', onInput);
    return () => document.removeEventListener('input', onInput);
  }, [glance]);

  useEffect(() => {
    if (nods > 0 && !lessMotion()) body.current?.animate?.(NOD, 380);
  }, [nods]);

  const host = useMemo(() => ({ cue, glance }), [glance]);

  return (
    <Backstage value={host}>
      {children}
      {rest && (
        <div
          ref={stage}
          className={styles.stage}
          data-big={rest.big}
          aria-hidden="true"
          // A click leaves the keyboard focus where it was.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => cue({ type: 'react', reaction: 'dizzy' })}
        >
          <div ref={body} className={styles.body} data-eyes>
            <Mascot className={styles.mascot} mood={reaction ?? rest.mood} />
          </div>
        </div>
      )}
    </Backstage>
  );
}

/**
 * Says what the mascot feels on this step while nothing happens, and whether
 * it has the screen to itself. Returns what else can stir it.
 */
export function useMascot(mood: MascotMood, big = false) {
  const { cue, glance } = useContext(Backstage);
  useLayoutEffect(() => cue({ type: 'rest', mood, big }), [cue, mood, big]);
  return useMemo(
    () => ({
      cheer: () => cue({ type: 'react', reaction: 'glad' }),
      /** A small one, with a look at what it is for. */
      nod: (at?: Element | null) => {
        cue({ type: 'nod' });
        if (at) glance(at);
      },
    }),
    [cue, glance],
  );
}

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { LineUp, Scenario } from '../scenario-kit/contract';
import { Button } from '../ui/Button';
import { ArrowRightIcon, CheckIcon, PlayIcon } from '../ui/icons';
import { Bar } from './Bar';
import { useMascot } from './MascotStage';
import { PartingCurtain, SurpriseStill } from './SurpriseStill';
import layout from './layout.module.css';
import styles from './PickAShow.module.css';

export interface PickAShowProps {
  /** Today's people, in the list's order. */
  names: readonly string[];
  scenarios: readonly Scenario[];
  /** The id of the show played last time, if any. */
  lastScenario: string | null;
  /** The chosen show; none when no show can run with today's people. */
  chosen: Scenario | undefined;
  /** The chosen show's Line-up was kept, so it can start on it; if not, it starts on a fresh deal. */
  lastLineUp: boolean;
  /** Surprise me is chosen: the app draws the show as it starts. */
  surprise: boolean;
  onChoose(scenario: Scenario): void;
  onSurprise(): void;
  onBack(): void;
  /** Starts a show without a line-up, or opens a show's Line-up. */
  onNext(scenario: Scenario): void;
  /** Draws a show and starts it, skipping any line-up. */
  onStartSurprise(): void;
  /** Starts a show with a line-up without opening it, on what it was last left on, if anything. */
  onStartWithLastLineUp(scenario: Scenario): void;
}

/** Surprise me's name, as its ticket, the poster and the steps show it. */
export const SURPRISE = 'Surprise me';
const SURPRISE_ABOUT = 'Even you won’t know which show.';

/** Step 2: clicking a show chooses it; the bar's main button starts it, or opens its Line-up. */
export function PickAShow(props: PickAShowProps) {
  const { names, scenarios, lastScenario, chosen, lastLineUp, surprise, onChoose, onBack } = props;
  const { onNext, onSurprise, onStartSurprise, onStartWithLastLineUp } = props;
  const id = useId();
  const main = useRef<HTMLButtonElement>(null);
  const noShow = useRef<HTMLParagraphElement>(null);
  const wall = useRef<HTMLUListElement>(null);

  const count = names.length;
  const canRun = (scenario: Scenario) =>
    count >= scenario.people.min && count <= scenario.people.max;
  // What Surprise me draws from: the shows that can run, but last time's.
  const runnable = scenarios.filter(canRun);
  const last = runnable.find(({ id }) => id === lastScenario);
  const pool = last && runnable.length > 1 ? runnable.length - 1 : runnable.length;

  useMascot(surprise ? 'peeking' : chosen ? (chosen.mascot ?? 'curious') : 'sheepish');

  /** What the main button does: starts the chosen show or a surprise, or opens a Line-up. */
  function go() {
    if (surprise) onStartSurprise();
    else if (chosen) onNext(chosen);
  }

  /**
   * ← and → move between the tickets, round from the last to the first, ones
   * that can't run among them, so their reason is read out; ↑ and ↓ move to
   * the nearest one in the next row. Enter on the chosen ticket goes on, as
   * the main button does; a click on it doesn't.
   */
  function onTicketsKey(event: KeyboardEvent<HTMLUListElement>) {
    const ticket = (event.target as HTMLElement).closest('button');
    if (!ticket) return;
    if (event.key === 'Enter' && ticket.getAttribute('aria-pressed') === 'true') {
      event.preventDefault();
      go();
      return;
    }
    const tickets = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > li > button'),
    ];
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const row = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step !== undefined) {
      const at = tickets.indexOf(ticket);
      tickets[(at + step + tickets.length) % tickets.length]?.focus();
    } else if (row !== undefined) {
      inNextRow(tickets, ticket, row)?.focus();
    } else return;
    event.preventDefault();
  }

  // The chosen show is one key press away.
  useEffect(() => {
    (chosen ? main.current : noShow.current)?.focus();
    // Only on arrival: later clicks move the focus as the user wants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Surprise me's eyes look at the chosen ticket, or, chosen itself, straight out.
  useEffect(() => {
    const at = wall.current?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
    const eyes = wall.current?.querySelector('[data-surprise]')?.getBoundingClientRect();
    if (!at || !eyes) return;
    const towards = (d: number, reach: number) => String(Math.max(-1, Math.min(1, d / reach)));
    const look = wall.current!.style;
    look.setProperty('--look-x', towards(middle(at) - middle(eyes), eyes.width / 2 || 1));
    look.setProperty('--look-y', towards(at.top - eyes.top, eyes.height || 1));
  }, [chosen, surprise]);

  return (
    <>
      <main className={`${layout.main} ${styles.main}`}>
        <div className={styles.title}>
          <h1 className={`${layout.heading} ${styles.heading}`}>Pick a show</h1>
          <p className={`${layout.pill} ${styles.count}`}>{count} in</p>
        </div>

        {surprise ? (
          <Poster
            name={SURPRISE}
            about={SURPRISE_ABOUT}
            next={[pool > 1 && `One of ${pool} shows.`, last && `Not ${last.name} again.`]
              .filter(Boolean)
              .join(' ')}
          >
            <SurpriseStill mood="wide" big />
          </Poster>
        ) : (
          chosen && (
            <Poster
              name={chosen.name}
              about={chosen.description}
              next={chosen.lineUp && `Next: ${nextPicks(chosen.lineUp)}.`}
            >
              <img className={styles.still} src={chosen.still} alt="" />
              <PartingCurtain key={chosen.id} />
            </Poster>
          )
        )}

        <ul ref={wall} className={styles.wall} aria-label="Shows" onKeyDown={onTicketsKey}>
          {scenarios.map((scenario) => {
            const { min, max } = scenario.people;
            return (
              <Ticket
                key={scenario.id}
                name={scenario.name}
                about={scenario.description}
                picture={<img className={styles.still} src={scenario.still} alt="" />}
                on={!surprise && scenario === chosen}
                last={scenario.id === lastScenario}
                cannot={count > max ? `At most ${max}` : count < min ? `At least ${min}` : null}
                onChoose={() => onChoose(scenario)}
              />
            );
          })}
          {scenarios.length > 1 && (
            <Ticket
              name={SURPRISE}
              about={SURPRISE_ABOUT}
              picture={<SurpriseStill mood={runnable.length > 1 ? 'open' : 'shut'} />}
              on={surprise}
              cannot={
                runnable.length > 1
                  ? null
                  : runnable.length === 1
                    ? 'Only 1 show can run'
                    : 'No show can run'
              }
              onChoose={onSurprise}
              surprise
            />
          )}
        </ul>
      </main>

      <Bar back={{ label: "Who's in", onClick: onBack }}>
        <div className={`${layout.end} ${styles.end}`}>
          {!chosen && (
            <p ref={noShow} id={`${id}-reason`} className={layout.note} role="status" tabIndex={-1}>
              No show can run with {count} people.
            </p>
          )}
          {!surprise && chosen?.lineUp && (
            <Button variant="outline" onClick={() => onStartWithLastLineUp(chosen)}>
              {lastLineUp ? 'Start with last line-up' : 'Skip the line-up'}
            </Button>
          )}
          <Button
            ref={main}
            variant="primary"
            aria-disabled={chosen ? undefined : true}
            aria-describedby={chosen ? undefined : `${id}-reason`}
            onClick={go}
          >
            {surprise ? (
              <>
                Start a surprise
                <PlayIcon size={26} />
              </>
            ) : chosen?.lineUp ? (
              <>
                Next: {lowerFirst(chosen.lineUp.heading)}
                <ArrowRightIcon size={26} />
              </>
            ) : (
              <>
                {chosen ? `Start ${chosen.name}` : 'Start'}
                <PlayIcon size={26} />
              </>
            )}
          </Button>
        </div>
      </Bar>
    </>
  );
}

/** The chosen show, or Surprise me, big: its picture under a pelmet, its name, its line and what comes next. */
function Poster({
  name,
  about,
  next,
  children,
}: {
  name: string;
  about: string;
  next?: string;
  /** Its picture. */
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className={styles.poster} aria-labelledby={id}>
      <div className={styles.frame}>
        <div className={styles.picture} data-frame>
          {children}
        </div>
        <svg className={styles.pelmet} viewBox="0 0 640 48" aria-hidden="true">
          <path d={PELMET} />
        </svg>
      </div>
      <h2 id={id} className={styles.posterName}>
        {name}
      </h2>
      <p className={styles.about}>{about}</p>
      {next && <p className={styles.next}>{next}</p>}
    </section>
  );
}

/** Ten scallops along the hem. */
const PELMET = `M4 4 H636 V22 ${Array.from(
  { length: 10 },
  (_, i) => `Q${636 - i * 63.2 - 31.6} 64 ${(636 - (i + 1) * 63.2).toFixed(1)} 22`,
).join(' ')} Z`;

/** One show on the wall, or Surprise me: its picture, with its name on a paper label. */
function Ticket({
  name,
  about,
  picture,
  on,
  last = false,
  cannot,
  onChoose,
  surprise,
}: {
  name: string;
  about: string;
  picture: ReactNode;
  on: boolean;
  /** Played last time. */
  last?: boolean;
  /** Why it can't run today; null when it can. */
  cannot: string | null;
  onChoose(): void;
  surprise?: boolean;
}) {
  const id = useId();
  const badge = cannot ?? (last ? 'Last time' : null);
  return (
    <li className={styles.place} data-surprise={surprise}>
      <button
        type="button"
        className={styles.ticket}
        aria-pressed={cannot ? undefined : on}
        aria-disabled={cannot ? true : undefined}
        aria-labelledby={`${id}-name`}
        aria-describedby={badge ? `${id}-about ${id}-badge` : `${id}-about`}
        onClick={() => {
          if (!cannot) onChoose();
        }}
      >
        {picture}
        {badge && (
          <span id={`${id}-badge`} className={cannot ? styles.cannot : styles.last}>
            {badge}
          </span>
        )}
        {on && (
          <span className={styles.check} data-check>
            <CheckIcon size={22} />
          </span>
        )}
        <span id={`${id}-name`} className={styles.label}>
          {name}
        </span>
        <span id={`${id}-about`} className="visually-hidden">
          {about}
        </span>
      </button>
    </li>
  );
}

const middle = (box: DOMRect) => box.left + box.width / 2;

/** The ticket nearest `from` in the row below it, or above it for a `way` of -1. */
function inNextRow(tickets: readonly HTMLElement[], from: HTMLElement, way: number) {
  const at = from.getBoundingClientRect();
  const beyond = tickets
    .map((ticket) => ({ ticket, box: ticket.getBoundingClientRect() }))
    .filter(({ box }) => (box.top - at.top) * way > 1);
  const row = Math.min(...beyond.map(({ box }) => box.top * way));
  const away = (box: DOMRect) => Math.abs(middle(box) - middle(at));
  return beyond
    .filter(({ box }) => box.top * way - row < 1)
    .toSorted((a, b) => away(a.box) - away(b.box))[0]?.ticket;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** What a show's Line-up has you pick, in its words: "the track and everyone's racer". */
function nextPicks({ themes, words, options }: LineUp) {
  const everyone = `everyone's ${lowerFirst(options[0]!.label)}`;
  return themes && words ? `the ${lowerFirst(words.theme)} and ${everyone}` : everyone;
}

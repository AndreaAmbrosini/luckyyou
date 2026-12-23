import { loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { stagePx, type Box, type Scenario } from '../../scenario-kit';
import { createRandom } from '../../scenario-kit/random';
import { describeSpec, runShow, type ShowRecord } from '../../scenario-kit/testing';
import lapOfHonour from './index';
import { layoutFor } from './layout';
import { catMusic } from './music';
import { planShow, type Plan } from './plan';

const TEAM = [
  ...['Anna', 'Ben', 'Carla', 'Dario', 'Elena', 'Fabio'],
  ...['Giulia', 'Hana', 'Ivo', 'Jonas', 'Kofi', 'Luca'],
];
/** Names of 15 characters, as long as this team's get. */
const FIFTEEN = [
  ...['Maximilian-Alex', 'Bartholomew-Jim', 'Francesca-Romea', 'Jean-Christophe'],
  ...['Anastasia-Maria', 'KonstantinosPau', 'al-Khwarizmi-Si', 'Hubert-Blaine-S'],
  ...['Evangelista-Tor', 'Pierferdinandos', 'Mariagrazia-Liv', 'Sebastiano-Vito'],
];
const THIRTY = TEAM.map((name) => `Wolfe${name}schlegelsteinhausenbergerdorff`.slice(0, 30));
/** With these there are shows with one lie-down before the real one and with two, and returns to the same lap. */
const SEEDS = [1, 2, 3, 4, 5, 6];
/** Whom the cat goes back to with seed 3, for a near miss, and from where. */
const BACK = { seed: 3, to: 'Giulia' };
const STEP = 1 / 15;

interface PersonSnap {
  readonly mood: string;
  readonly arms: string;
  readonly sweat: boolean;
  readonly state: string;
  readonly lean: number;
  readonly shift: number;
}

interface Frame {
  readonly time: number;
  /** What the cat is doing, and on whose lap. */
  readonly state: string;
  readonly on: string;
  readonly people: ReadonlyMap<string, PersonSnap>;
  readonly tags: readonly { readonly name: string; readonly size: number; readonly box: Box }[];
  readonly zoom: number;
  readonly lamp: string;
  /** What stood on the sofa's arm: up, falling or down. */
  readonly prop: string;
  /** How fast the music goes, in beats a second. */
  readonly pace: number;
}

interface Watched {
  readonly frames: readonly Frame[];
  readonly record: ShowRecord;
  readonly names: readonly string[];
  readonly unlucky: string;
}

const cache = new Map<string, Promise<Watched>>();

function watch(
  names: readonly string[],
  unlucky: string,
  seed = 1,
  reducedMotion = false,
): Promise<Watched> {
  const key = `${names.join('|')}::${unlucky}::${seed}::${reducedMotion}`;
  let run = cache.get(key);
  if (!run) cache.set(key, (run = recordRun(names, unlucky, seed, reducedMotion)));
  return run;
}

/** One show with each seed, someone else unlucky each time. They share one clock, so they take turns. */
async function watchSeeds(names: readonly string[]): Promise<Watched[]> {
  const runs: Watched[] = [];
  for (const seed of SEEDS) runs.push(await watch(names, names[seed]!, seed));
  return runs;
}

const number = (pattern: RegExp, text: string) => Number(pattern.exec(text)?.[1] ?? 0);

async function recordRun(
  names: readonly string[],
  unlucky: string,
  seed: number,
  reducedMotion: boolean,
): Promise<Watched> {
  const frames: Frame[] = [];
  let pace = 0;
  const heard: Scenario = {
    ...lapOfHonour,
    play(show) {
      let songs = 0;
      return lapOfHonour.play({
        ...show,
        sound: {
          ...show.sound,
          // The first song is the music; the second is the cat's purr.
          music(notes) {
            const song = show.sound.music(notes);
            const first = songs++ === 0;
            return {
              to(beat, speed) {
                if (first) pace = speed;
                song.to(beat, speed);
              },
            };
          },
        },
      });
    },
  };
  const record = await runShow(heard, {
    ...{ names, unlucky, seed, reducedMotion, step: STEP },
    onFrame(time, stage) {
      const cat = stage.querySelector<SVGElement>('[data-part="cat"]');
      if (!cat) return;
      const people = new Map(
        [...stage.querySelectorAll<HTMLElement>('[data-person]')].map((el) => {
          const upper = el.querySelector<HTMLElement>('[data-part="upper"]')!.style.transform;
          return [
            el.dataset.person!,
            {
              mood: el.dataset.mood!,
              arms: el.dataset.arms!,
              sweat: el.dataset.sweat === 'true',
              state: el.dataset.state!,
              lean: number(/rotate\((-?[\d.]+)deg\)/, upper),
              shift: number(/translate\((-?[\d.]+)px/, upper),
            },
          ];
        }),
      );
      frames.push({
        ...{ time, people, pace },
        state: cat.dataset.state!,
        on: cat.dataset.on!,
        tags: [...stage.querySelectorAll<HTMLElement>('[data-tag-of]')]
          .filter((el) => el.style.visibility !== 'hidden')
          .map(tagBox),
        zoom: number(
          /scale\(([\d.]+)\)/,
          stage.querySelector<HTMLElement>('[data-part="world"]')!.style.transform,
        ),
        prop: stage.querySelector<SVGElement>('[data-part="prop"]')!.dataset.state!,
        lamp: stage.querySelector<HTMLElement>('[data-lamp]')!.dataset.lamp!,
      });
    },
  });
  return { frames, record, names, unlucky };
}

const letters = new Intl.Segmenter('en', { granularity: 'grapheme' });

/** Where a tag is, as wide as the kit sets it where nothing is drawn: 0.6 em a letter. */
function tagBox(holder: HTMLElement) {
  const tag = holder.firstElementChild as HTMLElement;
  const name = holder.dataset.tagOf!;
  const size = parseFloat(tag.style.getPropertyValue('--tag-size'));
  const lines = Number(tag.dataset.lines);
  const borders = 2 * stagePx('--line');
  const limit = parseFloat(tag.style.maxWidth);
  const long = [...letters.segment(name)].length;
  const grown = Number(holder.style.scale || 1);
  const width =
    grown * (lines > 1 ? limit : Math.min(limit, (long + 1) * 0.6 * size + borders + 2));
  const height = grown * ((1.1 * lines + 0.15) * size + borders);
  const [x, top] = [parseFloat(holder.style.left), parseFloat(holder.style.top)];
  return {
    name,
    size,
    box: { left: x - width / 2, right: x + width / 2, top, bottom: top + height },
  };
}

interface Stop {
  readonly on: string;
  readonly from: number;
  /** What the cat did there, one after another, and for how many frames. */
  readonly did: readonly { readonly state: string; readonly frames: number }[];
  readonly frames: readonly Frame[];
}

/** Every lap the cat stopped on, in order. */
function stopsOf({ frames }: Watched): Stop[] {
  const stops: {
    on: string;
    from: number;
    did: { state: string; frames: number }[];
    frames: Frame[];
  }[] = [];
  let open = false;
  for (const frame of frames) {
    if (['lurk', 'leap', 'walk'].includes(frame.state)) {
      open = false;
      continue;
    }
    if (!open) stops.push({ on: frame.on, from: frame.time, did: [], frames: [] });
    open = true;
    const stop = stops.at(-1)!;
    stop.frames.push(frame);
    const doing = stop.did.at(-1);
    if (doing?.state === frame.state) doing.frames++;
    else stop.did.push({ state: frame.state, frames: 1 });
  }
  return stops;
}

const closest = (stop: Stop) => Math.max(...stop.frames.map(({ zoom }) => zoom));
const did = (stop: Stop, state: string) => stop.did.some((each) => each.state === state);
const plan = (count: number, unlucky: number, seed: number): Plan => {
  const names = TEAM.slice(0, count);
  return planShow(names[unlucky]!, createRandom(seed), layoutFor(names));
};
const nearMisses = ({ visits }: Plan) => visits.filter(({ kind }) => kind !== 'look').slice(0, -1);
const lieDowns = ({ visits }: Plan) =>
  visits.filter(({ kind }) => kind === 'lie' || kind === 'sleep');
const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const overlap = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function expectReadable({ frames, names }: Watched) {
  expect(frames[0]!.tags).toHaveLength(names.length);
  for (const { tags, time } of frames) {
    for (const [k, one] of tags.entries()) {
      expect(one.size).toBeGreaterThanOrEqual(22);
      for (const two of tags.slice(k + 1)) {
        expect(overlap(one.box, two.box), `${one.name} and ${two.name} at ${time}`).toBe(false);
      }
    }
  }
}

describeSpec(await loadFeature('./lap-of-honour.feature'), ({ Rule }) => {
  Rule('Its card', ({ RuleScenario }) => {
    RuleScenario('The picker shows Lap of Honour', ({ Then, And }) => {
      Then('its name is "Lap of Honour"', () => {
        expect(lapOfHonour.name).toBe('Lap of Honour');
      });
      And('its description is "Whoever the cat settles on gets the job."', () => {
        expect(lapOfHonour.description).toBe('Whoever the cat settles on gets the job.');
      });
      And('it takes 2 to 12 people', () => {
        expect(lapOfHonour.people).toEqual({ min: 2, max: 12 });
      });
    });
  });

  Rule('The cat makes an entrance', ({ RuleScenario }) => {
    RuleScenario("It pushes something off the sofa's arm", ({ When, Then, And }) => {
      let run: Watched;
      let plans: Plan[];
      When('the show is planned with 30 different random seeds', async () => {
        plans = Array.from({ length: 30 }, (_, seed) => plan(8, 0, seed));
        run = await watch(TEAM.slice(0, 8), TEAM[4]!);
      });
      Then('it comes in from the left in some shows and from the right in others', () => {
        expect(new Set(plans.map(({ side }) => side))).toEqual(new Set([-1, 1]));
      });
      And(
        'what it pushes off is a mug in some shows, a cactus in some and a trophy in some',
        () => {
          expect(new Set(plans.map(({ prop }) => prop))).toEqual(
            new Set(['mug', 'cactus', 'trophy']),
          );
        },
      );
      And('in the show it stands on the arm, falls, and stays on the floor', () => {
        const states = run.frames.map(({ prop }) => prop);
        expect(states.filter((state, k) => state !== states[k - 1])).toEqual([
          'up',
          'falling',
          'down',
        ]);
      });
      And('everyone gets a fright as it lands', () => {
        const landed = run.frames.find(({ prop }) => prop === 'down')!;
        for (const { mood } of landed.people.values()) expect(mood).toBe('scared');
      });
    });
  });

  Rule('The cat falls asleep on the unlucky person', ({ RuleScenarioOutline }) => {
    RuleScenarioOutline(
      '<count> people, the unlucky person <position> in the list',
      ({ Given, When, Then, And }, { count, position }) => {
        const names = TEAM.slice(0, Number(count));
        const unlucky = position === 'first' ? names[0]! : names.at(-1)!;
        let run: Watched;
        let asleep = 0;
        Given('<count> people, with the unlucky person <position> in the list', () => {
          expect(names).toHaveLength(Number(count));
        });
        When('the show runs', async () => {
          run = await watch(names, unlucky);
          expect(run.record.outcome).toBe('finished');
        });
        Then("the cat falls asleep on the unlucky person's lap, and never on another", () => {
          asleep = run.frames.findIndex(({ state }) => state === 'asleep');
          expect(asleep).toBeGreaterThan(0);
          for (const frame of run.frames.slice(asleep)) {
            expect(frame).toMatchObject({ state: 'asleep', on: unlucky });
          }
        });
        And('everyone is still on the sofa until it does', () => {
          for (const { people } of run.frames.slice(0, asleep)) {
            for (const person of people.values()) expect(person.state).toBe('sofa');
          }
        });
        And('then everyone else tiptoes off, and the unlucky person stays under the cat', () => {
          const last = run.frames.at(-1)!.people;
          for (const name of names) {
            expect(last.get(name)!.state).toBe(name === unlucky ? 'sofa' : 'gone');
          }
          for (const { people } of run.frames) expect(people.get(unlucky)!.state).toBe('sofa');
        });
        And("the last caption says they can't get up and may as well do the job", () => {
          expect(run.record.captions.at(-1)!.text).toBe(
            `${unlucky} can’t get up. May as well do the job.`,
          );
        });
      },
    );
  });

  Rule('It nearly settles, further every time', ({ RuleScenario }) => {
    const names = TEAM.slice(0, 8);
    /** The laps it lay down on, the last for good. */
    const liesOf = (run: Watched) => stopsOf(run).filter((stop) => did(stop, 'doze'));

    RuleScenario(
      'A sniff or a knead, then one or two lie-downs it gets up from',
      ({ Given, When, Then, And }) => {
        let runs: Watched[];
        Given('8 people', () => expect(names).toHaveLength(8));
        When('the show runs with 6 different random seeds', async () => {
          runs = await watchSeeds(names);
        });
        Then(
          'the cat first stops on a lap to sniff it or to knead it, and lies down on none before that',
          () => {
            const firsts = runs.map((run) => stopsOf(run)[0]!);
            for (const first of firsts) expect(did(first, 'lie')).toBe(false);
            expect(new Set(firsts.map((first) => did(first, 'knead')))).toEqual(
              new Set([true, false]),
            );
          },
        );
        And('then it lies down with its eyes shut once or twice, gets up again and leaves', () => {
          const near = runs.map((run) => liesOf(run).slice(0, -1));
          for (const lies of near) {
            for (const lie of lies) expect(lie.did.at(-1)!.state).toBe('up');
          }
          expect(new Set(near.map(({ length }) => length))).toEqual(new Set([1, 2]));
        });
        And('a lie-down takes longer than the first stop, and the show looks closer', () => {
          for (const run of runs) {
            const first = stopsOf(run)[0]!;
            for (const lie of liesOf(run)) {
              expect(lie.frames.length).toBeGreaterThan(first.frames.length * 1.5);
              expect(closest(lie)).toBeGreaterThan(closest(first) + 0.1);
            }
          }
        });
      },
    );

    RuleScenario('Every lie-down looks just like the real one', ({ Given, When, Then, And }) => {
      let runs: { run: Watched; lies: Stop[] }[];
      Given('8 people', () => expect(names).toHaveLength(8));
      When('the show runs with 6 different random seeds', async () => {
        runs = (await watchSeeds(names)).map((run) => ({ run, lies: liesOf(run) }));
      });
      Then(
        'on every lap it lies down on, the cat does the same things for as long, up to one eye opening',
        () => {
          const [first, ...others] = runs
            .flatMap(({ lies }) => lies)
            .map(({ did }) => did.slice(0, did.findIndex(({ state }) => state === 'peek') + 1));
          const story = ['sniff', 'knead', 'turn', 'lie', 'doze', 'peek'];
          expect(first!.map(({ state }) => state)).toEqual(story);
          for (const other of others) {
            expect(other.map(({ state }) => state)).toEqual(story);
            other.forEach(({ frames }, k) => {
              expect(Math.abs(frames - first![k]!.frames)).toBeLessThanOrEqual(1);
            });
          }
        },
      );
      And('everyone takes it the same way, under the same caption, seen from as close by', () => {
        for (const { run, lies } of runs) {
          for (const lie of lies) {
            const peek = lie.frames.findIndex(({ state }) => state === 'peek');
            const dozing = lie.frames.slice(0, peek).filter(({ state }) => state === 'doze');
            expect(dozing.length).toBeGreaterThan(5);
            for (const { people } of dozing.slice(1)) {
              for (const [name, { mood, arms, sweat }] of people) {
                expect({ mood, arms, sweat }).toEqual(
                  name === lie.on
                    ? { mood: 'scared', arms: 'up', sweat: true }
                    : { mood: 'happy', arms: 'rest', sweat: false },
                );
              }
            }
            const { time, zoom } = lie.frames[peek]!;
            const caption = run.record.captions.find(({ from, to }) => from <= time && time < to);
            expect(caption!.text).toBe('Nobody breathe.');
            expect(zoom).toBeCloseTo(
              lies[0]!.frames.find(({ state }) => state === 'peek')!.zoom,
              2,
            );
          }
        }
      });
      And('only on the last does its eye shut again, and it stays', () => {
        for (const { lies } of runs) {
          for (const near of lies.slice(0, -1)) expect(did(near, 'asleep')).toBe(false);
          expect(
            lies
              .at(-1)!
              .did.slice(-3)
              .map(({ state }) => state),
          ).toEqual(['peek', 'doze', 'asleep']);
        }
      });
    });

    RuleScenario('A second false alarm has its own words', ({ Given, When, Then, And }) => {
      let runs: { alarms: string[]; near: number }[];
      Given('8 people', () => expect(names).toHaveLength(8));
      When('the show runs with 6 different random seeds', async () => {
        runs = (await watchSeeds(names)).map((run) => {
          const { captions } = run.record;
          return {
            near: liesOf(run).length - 1,
            alarms: captions.flatMap(({ text }, k) =>
              captions[k - 1]?.text === 'Nobody breathe.' ? [text] : [],
            ),
          };
        });
      });
      Then('the first time it gets up the caption is "False alarm."', () => {
        for (const { alarms } of runs) expect(alarms[0]).toBe('False alarm.');
      });
      And('the second time, if there is one, it is "It does this."', () => {
        for (const { alarms, near } of runs) {
          expect(alarms.slice(1)).toEqual(near === 2 ? ['It does this.', 'Asleep.'] : ['Asleep.']);
        }
      });
    });

    RuleScenario('The cat goes back', ({ Given, When, Then, And }) => {
      let run: Watched;
      let look: Stop;
      let left: Stop;
      Given('8 people, and a seed with which the cat goes back to the lap it has just left', () =>
        expect(names).toContain(BACK.to),
      );
      When('the show runs', async () => {
        run = await watch(names, names[0]!, BACK.seed);
        const stops = stopsOf(run);
        const at = stops.findIndex((stop) => did(stop, 'look'));
        [left, look] = [stops[at - 1]!, stops[at]!];
        expect(left.on).toBe(BACK.to);
        expect(stops[at + 1]!.on).toBe(BACK.to);
      });
      Then(
        'it goes as far as next door and looks back, and the caption is "It’s coming back."',
        () => {
          expect(Math.abs(names.indexOf(look.on) - names.indexOf(BACK.to))).toBe(1);
          const said = run.record.captions.find(({ text }) => text === 'It’s coming back.')!;
          expect(said.from).toBeGreaterThan(look.from);
          expect(said.from).toBeLessThan(look.frames.at(-1)!.time);
        },
      );
      And(
        'whoever had just been glad to see it go sits bolt upright again, before it has moved',
        () => {
          expect(look.frames[0]!.people.get(BACK.to)!.mood).toBe('happy');
          expect(look.frames.at(-1)!.people.get(BACK.to)).toMatchObject({
            ...{ mood: 'scared', arms: 'rest', sweat: true },
          });
        },
      );
    });
  });

  Rule('Nobody is given away', ({ RuleScenario }) => {
    const eight = TEAM.slice(0, 8);
    /** 200 seeds, each with everyone in turn as the unlucky person. */
    const planned = () =>
      Array.from({ length: 200 }, (_, seed) => eight.map((_, who) => plan(8, who, seed)));
    const PLANNED =
      'the show is planned for 8 people with 200 different random seeds, once with each of them unlucky';

    RuleScenario('One near miss or two, whoever it is', ({ When, Then, And }) => {
      let shows: Plan[][];
      When(PLANNED, () => {
        shows = planned();
      });
      Then('about half the shows have one lie-down it gets up from, and the others two', () => {
        const counts = shows.map(([first]) => lieDowns(first!).length - 1);
        const twice = counts.filter((count) => count === 2).length / counts.length;
        expect(new Set(counts)).toEqual(new Set([1, 2]));
        expect(twice).toBeGreaterThan(0.4);
        expect(twice).toBeLessThan(0.6);
      });
      And(
        'with the same seed the cat has the same near misses on the same laps, whoever it is',
        () => {
          for (const everyone of shows) {
            const laps = everyone.map((each) =>
              nearMisses(each).map(({ kind, seat, from }) => ({ kind, name: seat.name, from })),
            );
            for (const each of laps) expect(each).toEqual(laps[0]);
          }
        },
      );
    });

    RuleScenario('Having been tried means nothing', ({ When, Then, And }) => {
      let shows: Plan[];
      When(PLANNED, () => {
        shows = planned().flat();
      });
      Then(
        'the cat has sometimes lain on the unlucky person before, sometimes just before, and sometimes never',
        () => {
          const before = shows.map((each) => {
            const lies = lieDowns(each).map(({ seat }) => seat === each.unlucky);
            return lies.at(-2)
              ? 'just before'
              : lies.slice(0, -1).includes(true)
                ? 'before'
                : 'never';
          });
          for (const when of ['just before', 'before', 'never']) {
            expect(before.filter((each) => each === when).length).toBeGreaterThan(40);
          }
        },
      );
      And(
        'it goes back to the lap it has just left about as often for a near miss as for the real one',
        () => {
          const back = (kind: 'lie' | 'sleep') => {
            const seconds = shows.map(lieDowns).filter((lies) => lies[1]!.kind === kind);
            return seconds.filter(([one, two]) => one!.seat === two!.seat).length / seconds.length;
          };
          expect(back('lie')).toBeGreaterThan(0.05);
          expect(Math.abs(back('lie') - back('sleep'))).toBeLessThan(0.06);
        },
      );
    });

    RuleScenario('Nothing tells a second near miss from the real one', ({ When, Then, And }) => {
      let shows: Plan[];
      When(PLANNED, () => {
        shows = planned().flat();
      });
      Then(
        'its second lie-down starts between the same times whether it is a near miss or the real one, and on average as late',
        () => {
          const starts = (kind: 'lie' | 'sleep') =>
            shows.flatMap((each) => {
              const second = lieDowns(each)[1]!;
              return second.kind === kind ? [second.from] : [];
            });
          const [near, real] = [starts('lie'), starts('sleep')];
          expect(Math.abs(mean(near) - mean(real))).toBeLessThan(0.1);
          expect(Math.abs(Math.min(...near) - Math.min(...real))).toBeLessThan(0.2);
          expect(Math.abs(Math.max(...near) - Math.max(...real))).toBeLessThan(0.2);
        },
      );
      And('until the cat stays, the music is the same in every show', () => {
        const usual = shows.reduce((a, b) => (b.settles > a.settles ? b : a));
        const longest = catMusic(usual);
        for (const each of shows.slice(0, 40)) {
          const score = catMusic(each);
          for (let t = 0; t < each.settles; t += 0.25) expect(score.at(t)).toEqual(longest.at(t));
          const upTo = score.at(each.settles - 0.05).beat;
          const heard = (notes: typeof score.notes) =>
            notes.filter(({ at }) => at < upTo).sort((a, b) => a.at - b.at);
          expect(heard(score.notes)).toEqual(heard(longest.notes));
        }
      });
    });

    RuleScenario('With two people it can still be either', ({ When, Then }) => {
      let plans: Plan[];
      When('the show is planned for 2 people with 100 different random seeds', () => {
        plans = Array.from({ length: 100 }, (_, seed) => plan(2, 1, seed));
      });
      Then(
        'its last near miss is sometimes on the unlucky person and sometimes on the other',
        () => {
          const last = plans.map((each) => nearMisses(each).at(-1)!.seat.name);
          for (const name of TEAM.slice(0, 2)) {
            expect(last.filter((each) => each === name).length).toBeGreaterThan(25);
          }
        },
      );
    });
  });

  Rule('A lap with a cat on it is a serious matter', ({ RuleScenario }) => {
    const names = TEAM.slice(0, 8);
    const unlucky = names[4]!;

    RuleScenario("Whoever it's on doesn't dare to move", ({ Given, When, Then, And }) => {
      let run: Watched;
      let before: Frame[];
      Given('8 people', () => expect(names).toHaveLength(8));
      When('the show runs', async () => {
        run = await watch(names, unlucky);
        const last = stopsOf(run).at(-1)!.from;
        before = run.frames.filter(({ time }) => time < last);
      });
      Then("whoever's lap the cat is on is scared, with their hands up", () => {
        let checked = 0;
        for (const [k, { on, people }] of before.entries()) {
          // Between two laps it is on either for a frame.
          if (!on || before[k - 1]?.on !== on || before[k + 1]?.on !== on) continue;
          expect(people.get(on)).toMatchObject({ mood: 'scared', arms: 'up' });
          checked++;
        }
        expect(checked).toBeGreaterThan(100);
      });
      And('nobody else has their hands up', () => {
        for (const [k, { on, people }] of before.entries()) {
          if (before[k - 1]?.on !== on || before[k + 1]?.on !== on) continue;
          for (const [name, { arms }] of people) if (name !== on) expect(arms).toBe('rest');
        }
      });
      And('whoever it stays on starts to sweat', () => {
        for (const { on, frames } of stopsOf(run).slice(0, -1)) {
          if (frames.length * STEP > 1) expect(frames.at(-1)!.people.get(on)!.sweat).toBe(true);
        }
      });
      And('their neighbours lean away from it', () => {
        for (const { on, frames } of stopsOf(run)) {
          const middle = frames[Math.floor(frames.length / 3)]!.people;
          const place = names.indexOf(on);
          if (place > 0) expect(middle.get(names[place - 1]!)!.lean).toBeLessThan(-3);
          if (place < 7) expect(middle.get(names[place + 1]!)!.lean).toBeGreaterThan(3);
        }
      });
      And('whoever it leaves is glad', () => {
        for (const { on, frames } of stopsOf(run).slice(0, -1)) {
          const left = frames.at(-1)!.time;
          const after = run.frames.find(
            ({ time, on: now }) => time > left + 0.1 && now !== on && now,
          );
          expect(after!.people.get(on)!.mood).toBe('happy');
        }
      });
    });

    RuleScenario('The unlucky person tries to get up', ({ Given, When, Then, And }) => {
      let run: Watched;
      let dark: readonly Frame[];
      Given('8 people', () => expect(names).toHaveLength(8));
      When('the show runs', async () => {
        run = await watch(names, unlucky);
      });
      Then('once the lamp is out they start to get up', () => {
        dark = run.frames.slice(run.frames.findIndex(({ lamp }) => lamp === 'off'));
        expect(dark[0]!.people.get(unlucky)).toMatchObject({ mood: 'worried', arms: 'rest' });
      });
      And('the cat opens one eye, and they sit still again until the end', () => {
        expect(dark.some(({ people }) => people.get(unlucky)!.arms === 'up')).toBe(true);
        expect(dark.at(-1)!.people.get(unlucky)).toMatchObject({ mood: 'worried', arms: 'rest' });
        expect(dark.every(({ state, on }) => state === 'asleep' && on === unlucky)).toBe(true);
      });
    });
  });

  Rule('Everyone can read it', ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenario('Nobody gets small', ({ Then, And }) => {
      Then('a head box is at least 160 stage pixels at every head count', () => {
        for (let count = 2; count <= 12; count++) {
          expect(layoutFor(TEAM.slice(0, count)).size).toBeGreaterThanOrEqual(160);
        }
      });
      And('from 9 people they sit on two sofas', () => {
        for (let count = 2; count <= 12; count++) {
          expect(layoutFor(TEAM.slice(0, count)).sofas).toHaveLength(count < 9 ? 1 : 2);
        }
      });
    });

    RuleScenarioOutline(
      'Names stay readable with <count> people',
      ({ Given, When, Then, And }, { count }) => {
        const names = FIFTEEN.slice(0, Number(count));
        let run: Watched;
        Given('<count> people with names of 15 characters', () => {
          for (const name of names) expect(name).toHaveLength(15);
        });
        When('the show runs', async () => {
          run = await watch(names, names[1]!);
        });
        Then('every name tag is set at 22 stage pixels or more', () => {
          for (const { tags } of run.frames) {
            for (const { size } of tags) expect(size).toBeGreaterThanOrEqual(22);
          }
        });
        And('no two name tags overlap', () => expectReadable(run));
      },
    );

    RuleScenario("Names of 30 characters don't overlap either", ({ Given, When, Then, And }) => {
      let run: Watched;
      Given('12 people with names of 30 characters', () => {
        for (const name of THIRTY) expect(name).toHaveLength(30);
      });
      When('the show runs', async () => {
        run = await watch(THIRTY, THIRTY[7]!);
      });
      Then('every name tag is set at 22 stage pixels or more', () => {
        for (const { tags } of run.frames) {
          for (const { size } of tags) expect(size).toBeGreaterThanOrEqual(22);
        }
      });
      And('no two name tags overlap', () => expectReadable(run));
    });

    RuleScenario('One caption at a time', ({ Given, When, Then }) => {
      const names = TEAM.slice(0, 8);
      let runs: { seed: number; run: Watched }[];
      Given('8 people', () => expect(names).toHaveLength(8));
      When('the show runs with 6 different random seeds', async () => {
        runs = (await watchSeeds(names)).map((run, k) => ({ seed: SEEDS[k]!, run }));
      });
      Then('every caption is up for at least a second, and shown when it is due', () => {
        for (const { seed, run } of runs) {
          const due = plan(8, seed, seed).captions.filter(([, text]) => text !== null);
          expect(run.record.captions.map(({ text }) => text)).toEqual(due.map(([, text]) => text));
          run.record.captions.forEach(({ from, to }, k) => {
            expect(to - from).toBeGreaterThan(1 - STEP);
            expect(Math.abs(from - due[k]![0])).toBeLessThan(0.15);
          });
        }
      });
    });
  });

  Rule('It takes about 25 seconds', ({ RuleScenario }) => {
    RuleScenario('However many laps there are', ({ When, Then }) => {
      const ends: number[] = [];
      When('the show is planned at every head count with 50 different random seeds', () => {
        for (let count = 2; count <= 12; count++) {
          for (let seed = 0; seed < 50; seed++) ends.push(plan(count, seed % count, seed).end);
        }
      });
      Then('it always lasts between 22 and 28 seconds', () => {
        expect(Math.min(...ends)).toBeGreaterThan(22);
        expect(Math.max(...ends)).toBeLessThan(28);
      });
    });
  });

  Rule('The music tiptoes closer', ({ RuleScenario }) => {
    RuleScenario(
      'It quickens without a break until the cat settles',
      ({ Given, When, Then, And }) => {
        const names = TEAM.slice(0, 8);
        let runs: { before: readonly Frame[]; after: readonly Frame[] }[];
        Given('8 people', () => expect(names).toHaveLength(8));
        When('the show runs with 6 different random seeds', async () => {
          const watched = await watchSeeds(names);
          runs = watched.map(({ frames }) => {
            const settled = frames.findLastIndex(({ state }) => state === 'peek') + 1;
            return { before: frames.slice(0, settled), after: frames.slice(settled) };
          });
        });
        Then(
          "the music speeds up all the way until the cat's eye shuts for good, and never waits",
          () => {
            for (const { before } of runs) {
              expect(before[0]!.pace).toBeGreaterThan(2);
              before.slice(1).forEach(({ pace }, k) => {
                expect(pace).toBeGreaterThan(before[k]!.pace);
                // One smooth curve: it never jumps.
                expect(pace - before[k]!.pace).toBeLessThan(0.03);
              });
              expect(before.at(-1)!.pace).toBeGreaterThan(1.5 * before[0]!.pace);
            }
          },
        );
        And('then a lullaby plays, slower', () => {
          for (const { before, after } of runs) {
            const lullaby = after.filter(({ pace }) => pace > 0);
            expect(lullaby.length * STEP).toBeGreaterThan(4);
            for (const { pace } of lullaby) expect(pace).toBeLessThan(0.8 * before.at(-1)!.pace);
          }
        });
      },
    );
  });

  Rule('With less motion it tells the same story', ({ RuleScenario }) => {
    RuleScenario('No camera and no shivers', ({ Given, When, Then, And }) => {
      const names = TEAM.slice(0, 8);
      let full: Watched;
      let less: Watched;
      Given('8 people and reduced motion', () => expect(names).toHaveLength(8));
      When('the show runs', async () => {
        full = await watch(names, names[4]!);
        less = await watch(names, names[4]!, 1, true);
      });
      Then('the cat stops on the same laps, at the same times, for as long', () => {
        const story = (run: Watched) =>
          stopsOf(run).map(({ on, from, did }) => ({ on, from, did }));
        expect(story(less)).toEqual(story(full));
        expect(less.record.captions).toEqual(full.record.captions);
      });
      And('the room stays where it is', () => {
        expect(new Set(less.frames.map(({ zoom }) => zoom))).toEqual(new Set([1]));
        expect(Math.max(...full.frames.map(({ zoom }) => zoom))).toBeGreaterThan(1.5);
      });
      And('nobody shivers', () => {
        const shifts = (run: Watched) =>
          run.frames.flatMap(({ people }) => [...people.values()].map(({ shift }) => shift));
        expect(shifts(less).every((shift) => shift === 0)).toBe(true);
        expect(shifts(full).some((shift) => shift !== 0)).toBe(true);
      });
    });
  });
});

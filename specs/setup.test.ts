import { loadFeature } from '@amiceli/vitest-cucumber';
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import {
  addField,
  addName,
  bar,
  choose,
  currentUser,
  fakeFullscreen,
  mainButton,
  moveOnToShows,
  nextJob,
  quoted,
  reload,
  renderApp,
  resultHeading,
  showCard,
  storeSettings,
  storeTicked,
  stubDraws,
  TEAM,
  tickedNames,
} from './support/app';
import { looksKey, themeKey } from '../src/line-up/looks';
import type { LineUp } from '../src/scenario-kit/contract';
import { dealLooks } from '../src/scenario-kit/line-up';
import { FULL_LEVEL } from '../src/scenario-kit/music';
import { fakeAudio, type FakeAudio } from './support/audio';
import { fakeLineUp, fakeScenario, themedLineUp } from './support/fake-scenarios';
import { describeSpec } from './support/spec';

const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
const nextButton = () => screen.getByRole('button', { name: 'Next: pick a show' });
const soundSwitch = () => screen.getByRole('switch', { name: 'Sound' });
const musicButton = () => screen.getByRole('button', { name: /^Music/ });
const musicSwitch = () => screen.getByRole('switch', { name: 'Music' });
const volumeSlider = () => screen.getByRole('slider', { name: 'Volume' });
const openMusic = () => currentUser().click(musicButton());
/** Moves the volume slider to `percent`, as dragging it would. */
const moveVolume = (percent: number) =>
  fireEvent.change(volumeSlider(), { target: { value: String(percent) } });
const stepItems = () =>
  within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem');
/** Each step as the header reads it, its number or check left out. */
const steps = () =>
  stepItems().map((step) => {
    const read = step.cloneNode(true) as HTMLElement;
    for (const hidden of read.querySelectorAll('[aria-hidden]')) hidden.remove();
    return read.textContent!;
  });
/** The steps' names, without what was chosen there. */
const stepNames = () => steps().map((step) => step.split(' · ')[0]);
/** The bar's buttons, left to right, by name. */
const barButtons = () =>
  within(bar())
    .getAllByRole('button')
    .map((button) => button.textContent);
/** The panel under the shows, on the chosen one. */
const chosenPanel = (name: string) => screen.getByRole('region', { name });
/** Whether `later` comes after `earlier` on the page. */
const follows = (earlier: Node, later: Node) =>
  Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);
/** The Race, as a show with a themed line-up whose themes include Autumn. */
const theRace = () => {
  const lineUp = themedLineUp();
  const autumn = { ...lineUp.themes![2]!, name: 'autumn', label: 'Autumn' };
  return fakeScenario({
    name: 'The Race',
    lineUp: { ...lineUp, heading: 'Line up the racers', themes: [...lineUp.themes!, autumn] },
  });
};

const css = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
/** What Who's in changes on a phone: the last rules in its stylesheet. */
const phoneRules = () => css('../src/screens/WhosIn.module.css').split('@media (width < 40rem)')[1];
const header = () => screen.getByRole('banner');
/** Whether `element` is folded away: out of the row, and still read out. */
const foldedAway = (element: Element) => getComputedStyle(element).position === 'absolute';

/**
 * A stand-in for a small window, as jsdom has no layout: the header spills
 * out until it has folded `header`, the bar until it has folded `bar`.
 */
function shortOfRoom(until: { header: string; bar: string }) {
  const folded = (row: Element, fold: string) =>
    (row as HTMLElement).dataset.fold?.split(' ').includes(fold) ?? false;
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(800);
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    if (this.tagName === 'HEADER') return folded(this, until.header) ? 800 : 900;
    if (this.tagName === 'FOOTER') return folded(this, until.bar) ? 800 : 900;
    return 0;
  });
}

/** The music's state as the open panel shows it. */
const musicShown = () => ({
  on: musicSwitch().getAttribute('aria-checked') === 'true',
  volume: Number((volumeSlider() as HTMLInputElement).value),
});

describeSpec(await loadFeature('./setup.feature'), ({ Rule }) => {
  Rule('Every step before the show has the same frame', ({ RuleScenario }) => {
    RuleScenario(
      'The way back on the left, the one main button on the right',
      ({ When, Then, And }) => {
        const seen: {
          step: string;
          status: string | null;
          buttons: (string | null)[];
          atTheBottom: boolean;
        }[] = [];
        const look = () =>
          seen.push({
            step: heading()!,
            // Before the buttons: a status, where the step has one.
            status: bar().querySelector('p')?.textContent ?? null,
            buttons: barButtons(),
            atTheBottom: follows(screen.getByRole('main'), bar()),
          });
        When("I am on Who's in, Pick a show or a Line-up", async () => {
          storeTicked(['Anna', 'Ben', 'Carla']);
          renderApp({ scenarios: [fakeScenario({ name: 'Hat Show', lineUp: fakeLineUp() })] });
          look();
          await moveOnToShows();
          look();
          await choose('Next: line up the hats');
          look();
        });
        Then(
          "a bar along the bottom holds the way back, where there is one, on the left, and the step's main button on the right",
          () => {
            expect(seen).toEqual([
              {
                step: "Who's in today?",
                status: '3 in, 1 lucky winner.',
                buttons: ['Next: pick a show'],
                atTheBottom: true,
              },
              {
                step: 'Pick a show',
                status: null,
                buttons: ["Who's in", 'Next: line up the hats'],
                atTheBottom: true,
              },
              {
                step: 'Line up the hats',
                status: 'Pin a look to keep it when you shuffle',
                buttons: ['Pick a show', 'Start the hats'],
                atTheBottom: true,
              },
            ]);
          },
        );
        And("a main button that can't be pressed has its reason beside it", async () => {
          reload();
          await choose('No one');
          expect(mainButton()).toHaveAttribute('aria-disabled', 'true');
          const reason = document.getElementById(mainButton().getAttribute('aria-describedby')!);
          expect(bar()).toContainElement(reason);
          expect(mainButton()).toHaveAccessibleDescription(
            'At least 2 people are needed. Nobody is ticked.',
          );
        });
      },
    );

    RuleScenario('A done step shows what was chosen there', ({ Given, When, Then, And }) => {
      Given('{int} people are ticked and {string} is chosen', async (_, count: number) => {
        storeTicked(TEAM.slice(0, count), ['Zoe']);
        renderApp({ scenarios: [fakeScenario({ name: 'Plain Show' }), theRace()] });
        await moveOnToShows();
        await currentUser().click(showCard('The Race'));
      });
      When('its Line-up is open', () => choose('Next: line up the racers'));
      Then('the steps read {any}, the last one current', (_, labels: string) => {
        expect(steps()).toEqual(quoted(labels));
        const current = stepItems().map((step) => step.getAttribute('aria-current'));
        expect(current).toEqual([null, null, 'step']);
      });
      And('each done step has a check mark', () => {
        const checked = stepItems().map((step) => step.querySelector('svg') !== null);
        expect(checked).toEqual([true, true, false]);
      });
    });

    RuleScenario(
      'The Line-up step shows once a show with a line-up is chosen',
      ({ When, Then, And }) => {
        When('I am on Pick a show', async () => {
          storeTicked(['Anna', 'Ben', 'Carla']);
          renderApp({ scenarios: [fakeScenario({ name: 'Plain Show' }), theRace()] });
          await moveOnToShows();
        });
        Then(
          'the steps read {string} and {string} while the chosen show has no line-up',
          (_, first: string, second: string) => {
            expect(showCard('Plain Show')).toHaveAttribute('aria-pressed', 'true');
            expect(stepNames()).toEqual([first, second]);
          },
        );
        And(
          '{string} joins them as soon as a show with a line-up is chosen',
          async (_, third: string) => {
            await currentUser().click(showCard('The Race'));
            expect(stepNames()).toEqual(["Who's in", 'Show', third]);
          },
        );
      },
    );
    RuleScenario(
      'The header and the bar keep to one row in a small window',
      ({ Given, Then, And }) => {
        // jsdom has no layout: e2e/frame.spec.ts measures the steps in a real
        // 800 by 600 window. Here: how the header and the bar fold.
        const seen: {
          header: string;
          bar: string;
          word: boolean;
          labels: boolean[];
          status: boolean | null;
          back: boolean | null;
        }[] = [];
        const look = () => {
          const backLabel = within(bar()).queryAllByRole('button')[0]?.querySelector('span');
          const status = bar().querySelector('p');
          seen.push({
            header: header().dataset.fold!,
            bar: bar().dataset.fold!,
            word: foldedAway(within(header()).getByText('You').parentElement!),
            labels: stepItems().map((step) => foldedAway(step.lastElementChild!)),
            status: status && foldedAway(status),
            back: backLabel ? foldedAway(backLabel) : null,
          });
        };
        Given(
          "an 800 by 600 window, on Who's in, Pick a show with {string} chosen, or its Line-up",
          async (_, show: string) => {
            shortOfRoom({ header: 'later', bar: 'back' });
            storeTicked(['Anna', 'Ben', 'Carla']);
            renderApp({ scenarios: [theRace(), fakeScenario({ name: 'Plain Show' })] });
            look();
            await moveOnToShows();
            await currentUser().click(showCard(show));
            look();
            await choose('Next: line up the racers');
            look();
          },
        );
        Then('the header and the bottom bar are one row each', () => {
          for (const { header, bar } of seen) {
            expect(header).toBe('tight logo chosen done later');
            expect(bar).toBe('say back');
          }
        });
        And(
          'short of room, the logo goes down to its star, a done step to its check, a step to come to its number, a status away and the way back to its arrow',
          () => {
            const [whosIn, shows, lineUp] = seen;
            expect(seen.map(({ word }) => word)).toEqual([true, true, true]);
            // Only the current step keeps its name in view.
            expect(whosIn!.labels).toEqual([false, true, true]);
            expect(shows!.labels).toEqual([true, false, true]);
            expect(lineUp!.labels).toEqual([true, true, false]);
            expect(whosIn!.status).toBe(true);
            expect(lineUp!.status).toBe(true);
            expect([shows!.back, lineUp!.back]).toEqual([true, true]);
          },
        );
        And('each still reads out in full', () => {
          expect(steps()).toEqual(["Who's in · 3", 'Show · The Race', 'Line-up']);
          expect(within(bar()).getAllByRole('button')[0]).toHaveAccessibleName('Pick a show');
          expect(bar().querySelector('p')).toHaveTextContent(
            'Pin a look to keep it when you shuffle',
          );
        });
      },
    );

    RuleScenario('A big window shows the steps bigger', ({ Given, Then }) => {
      // jsdom has no layout: e2e/frame.spec.ts measures the steps in a real
      // 1920 by 1080 window. Here: what that measuring leans on.
      Given('a window over about 1460 by 920, as at 1920 by 1080', () => {
        expect(Math.min(1920 * 0.011, 1080 * 0.0175)).toBeGreaterThan(16);
        expect(Math.min(1460 * 0.011, 920 * 0.0175)).toBeCloseTo(16, 0);
      });
      Then(
        'everything on the steps before the show grows with the window, up to half as big again',
        () => {
          expect(css('../src/styles/tokens.css')).toContain(
            '--size-root: clamp(100%, min(1.1vw, 1.75vh), 150%);',
          );
          expect(css('../src/screens/layout.module.css')).toMatch(
            /:global\(html\):has\(\.page\) \{\s+font-size: var\(--size-root\);/,
          );
        },
      );
    });

    // jsdom has no layout: e2e/whos-in.spec.ts measures the tiles in real
    // windows. In the next two: what that measuring leans on.
    const tiles = (count: number) => {
      storeTicked(TEAM.slice(0, count));
      renderApp();
      const items = within(screen.getByRole('region', { name: 'Team' })).getAllByRole('listitem');
      expect(items).toHaveLength(count + 1);
      expect(within(items.at(-1)!).getByRole('textbox')).toBe(addField());
      cleanup();
    };

    RuleScenario("Who's in fits a phone", ({ Given, Then, And }) => {
      Given('a 390 by 844 window and 10 people, one of them "Maria-Elena Ros"', () => tiles(10));
      Then(
        'the tiles stand two across, every name in whole words, clear of its tick box and its eyes',
        () => {
          expect(phoneRules()).toMatch(/\.grid \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
        },
      );
      And('the middle scrolls, down to the add field, between the header and the bar', () => {
        expect(phoneRules()).toMatch(/\.main \{[^}]*overflow-y: auto/);
      });
    });

    RuleScenario('A full team fits without scrolling', ({ Given, Then }) => {
      Given('a 1280 by 720 window and 13 or 14 people', () => {
        tiles(13);
        tiles(14);
      });
      Then('every tile and the add field are in view', () => {
        expect(css('../src/screens/WhosIn.module.css')).toMatch(
          /@media \(height < 46rem\) \{\s+\.tile,\s+\.add \{\s+min-height: 5\.25rem/,
        );
      });
    });
  });

  Rule('Moving on needs 2 to 12 ticked people', ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenarioOutline('Moving on with <ticked> ticked', ({ Given, Then }, { ticked, state }) => {
      Given('<ticked> people are ticked', () => {
        storeTicked(TEAM.slice(0, Number(ticked)), ['Zoe']);
        renderApp({ scenarios: [fakeScenario()] });
      });
      Then('moving on to the shows is <state>', async () => {
        await moveOnToShows();
        if (state === 'allowed') {
          expect(heading()).toBe('Pick a show');
        } else {
          expect(heading()).toBe("Who's in today?");
          expect(nextButton()).toHaveAttribute('aria-disabled', 'true');
        }
      });
    });

    RuleScenario(
      'A first visit is ready for names, and asks for two without scolding',
      ({ Given, Then, And, When }) => {
        /** The reason beside the main button, as a hint: marigold, not an alert. */
        const hint = (message: string) => {
          expect(nextButton()).toHaveAttribute('aria-disabled', 'true');
          expect(nextButton()).toHaveAccessibleDescription(message);
          const reason = document.getElementById(nextButton().getAttribute('aria-describedby')!);
          expect(reason).toHaveAttribute('data-tone', 'hint');
        };
        Given('a first visit', () => {
          renderApp();
        });
        Then('the add field has the keyboard focus', () => {
          expect(addField()).toHaveFocus();
        });
        And('beside the main button, a hint says {string}', (_, message: string) => hint(message));
        When('I add {string}', (_, name: string) => addName(name));
        Then('the hint says {string}', (_, message: string) => hint(message));
      },
    );

    RuleScenario("Arriving at Who's in, Enter goes on", ({ Given, When, Then }) => {
      const focused: boolean[] = [];
      const look = () => focused.push(document.activeElement === nextButton());
      Given('{int} people are ticked', (_, count: number) => storeTicked(TEAM.slice(0, count)));
      When(
        'I open the app, go back from the shows, or go on to the next job from a result',
        async () => {
          renderApp({ scenarios: [fakeScenario()] });
          look();
          await moveOnToShows();
          await choose("Who's in");
          look();
          await moveOnToShows();
          await choose('Start Fake Show');
          await resultHeading();
          await nextJob();
          look();
        },
      );
      Then(
        'the main button has the keyboard focus each time, so Enter moves on to the shows',
        async () => {
          expect(focused).toEqual([true, true, true]);
          await currentUser().keyboard('{Enter}');
          expect(heading()).toBe('Pick a show');
        },
      );
    });

    RuleScenario('Ready says how many are in the running', ({ Given, Then }) => {
      Given('{int} people are ticked', (_, count: number) => {
        storeTicked(TEAM.slice(0, count), ['Zoe']);
        renderApp();
      });
      Then('the bar says {string}', (_, message: string) => {
        expect(within(bar()).getByText(message)).toBeInTheDocument();
      });
    });

    RuleScenario('Too few ticked says why', ({ Given, Then }) => {
      Given('{int} person is ticked', (_, count: number) => {
        storeTicked(TEAM.slice(0, count), ['Zoe']);
        renderApp();
      });
      Then("I'm told {string}", (_, message: string) => {
        expect(nextButton()).toHaveAccessibleDescription(message);
      });
    });

    RuleScenario('Too many ticked says why', ({ Given, Then }) => {
      Given('{int} people are ticked', (_, count: number) => {
        storeTicked(TEAM.slice(0, count));
        renderApp();
      });
      Then("I'm told {string}", (_, message: string) => {
        expect(nextButton()).toHaveAccessibleDescription(message);
      });
    });
  });

  Rule("Pick a show follows Who's in", ({ RuleScenario }) => {
    RuleScenario('The shows step names who is in', ({ Given, When, Then }) => {
      Given('{any} are ticked', (_, names: string) => {
        storeTicked(quoted(names), ['Dario']);
        renderApp({ scenarios: [fakeScenario()] });
      });
      When('I move on to the shows', moveOnToShows);
      Then('I see that {int} are in: {any}', (_, count: number, names: string) => {
        const line = screen.getByText(`${count} in`).parentElement!;
        expect(line).toHaveTextContent(`${count} in ${quoted(names).join(', ')}`);
      });
    });

    RuleScenario('Who is in sits beside the heading, however few', ({ Given, When, Then }) => {
      // jsdom has no layout: e2e/frame.spec.ts measures the heading row in
      // real windows. Here: the heading's group takes the row, so who is in
      // has the room beside "Pick a show" however short the names are.
      Given(
        '2, 3 or 7 people are ticked, in an 800 by 600, 1366 by 768 or 1920 by 1080 window',
        () => {
          storeTicked(TEAM.slice(0, 2));
          renderApp({ scenarios: [fakeScenario()] });
        },
      );
      When('I move on to the shows', moveOnToShows);
      Then(
        'who is in sits beside "Pick a show", and the shows start no lower than with more names',
        () => {
          const group = screen.getByRole('heading', { level: 1 }).parentElement!;
          expect(getComputedStyle(group).flexGrow).toBe('1');
          expect(getComputedStyle(screen.getByText('2 in').parentElement!).flexBasis).toBe('20rem');
        },
      );
    });

    RuleScenario(
      'Each name in the list keeps its own reading direction',
      ({ Given, When, Then }) => {
        Given('{any} are ticked', (_, names: string) => {
          storeTicked(quoted(names), ['Dario']);
          renderApp({ scenarios: [fakeScenario()] });
        });
        When('I move on to the shows', moveOnToShows);
        Then('{any} each read in their own direction', (_, names: string) => {
          const line = screen.getByText('3 in').parentElement!;
          // dir="auto" sets each name's direction from its own first letter.
          const isolated = [...line.querySelectorAll('[dir="auto"]')].map((el) => el.textContent);
          expect(isolated.toSorted()).toEqual(quoted(names).toSorted());
          expect(line.textContent).toBe(`3 in ${isolated.join(', ')}`);
        });
      },
    );

    RuleScenario('Going back keeps the ticks', ({ Given, And, When, Then }) => {
      Given('{any} are ticked', (_, names: string) => {
        storeTicked(quoted(names), ['Carla']);
        renderApp({ scenarios: [fakeScenario()] });
      });
      And('I moved on to the shows', moveOnToShows);
      When("I go back to who's in", () => choose("Who's in"));
      Then('{any} are still ticked', (_, names: string) => {
        expect(heading()).toBe("Who's in today?");
        expect(tickedNames()).toEqual(quoted(names));
      });
    });
  });

  Rule('Choosing a show, then starting it', ({ RuleScenario }) => {
    RuleScenario('Clicking a show chooses it, and nothing starts', ({ Given, And, When, Then }) => {
      const hotPotato = fakeScenario({ name: 'Hot Potato' });
      const sharkBait = fakeScenario({ name: 'Shark Bait' });
      Given('{any} are ticked', (_, names: string) => {
        storeTicked(quoted(names), ['Dario']);
        renderApp({ scenarios: [hotPotato, sharkBait] });
      });
      And('I moved on to the shows', moveOnToShows);
      When('I click {string}', (_, name: string) => currentUser().click(showCard(name)));
      Then('{string} is chosen, marked by a check mark as well as by colour', (_, name: string) => {
        expect(showCard(name)).toHaveAttribute('aria-pressed', 'true');
        expect(showCard(name).querySelector('[data-check] svg')).not.toBeNull();
        expect(showCard('Hot Potato')).toHaveAttribute('aria-pressed', 'false');
        expect(showCard('Hot Potato').querySelector('[data-check]')).toBeNull();
      });
      And(
        'under the shows, a panel names it, says how many people it takes, and that Start plays it at once',
        () => {
          const panel = chosenPanel('Shark Bait');
          expect(follows(showCard('Shark Bait'), panel)).toBe(true);
          expect(panel).toHaveTextContent('Takes 2 to 12 people. You have 3.');
          expect(panel).toHaveTextContent('No line-up: it starts as soon as you press Start.');
        },
      );
      And("the show hasn't started", () => {
        expect(hotPotato.runs).toEqual([]);
        expect(sharkBait.runs).toEqual([]);
      });
    });

    RuleScenario('Start plays the chosen show', ({ Given, When, Then }) => {
      const sharkBait = fakeScenario({ name: 'Shark Bait' });
      Given('{any} are ticked, and {string} is chosen', async (_, names: string) => {
        storeTicked(quoted(names), ['Dario']);
        renderApp({ scenarios: [fakeScenario({ name: 'Hot Potato' }), sharkBait] });
        await moveOnToShows();
        await currentUser().click(showCard('Shark Bait'));
      });
      When('I press {string}', (_, label: string) => choose(label));
      Then('Shark Bait starts with {any}', async (_, names: string) => {
        await waitFor(() => expect(sharkBait.runs).toHaveLength(1));
        expect(sharkBait.runs[0]!.names).toEqual(quoted(names));
      });
    });

    RuleScenario(
      'The keyboard moves between the shows, and Enter on the chosen one goes on',
      ({ Given, When, Then }) => {
        const hotPotato = fakeScenario({ name: 'Hot Potato' });
        const sharkBait = fakeScenario({ name: 'Shark Bait' });
        const focused = () =>
          document.activeElement?.getAttribute('aria-labelledby') &&
          document.getElementById(document.activeElement.getAttribute('aria-labelledby')!)!
            .textContent;
        Given(
          "{int} people are ticked, and one of the shows can't run with 8",
          async (_, count: number) => {
            storeTicked(TEAM.slice(0, count));
            renderApp({
              scenarios: [
                fakeScenario({ name: 'Ant Hill', people: { min: 2, max: 6 } }),
                hotPotato,
                sharkBait,
              ],
            });
            await moveOnToShows();
          },
        );
        When('the focus is on a card and I press the right or the left arrow', () => {
          showCard('Hot Potato').focus();
        });
        Then(
          'the focus moves to the next or the previous card, round from the last to the first, skipping none',
          async () => {
            const seen: (string | null | undefined)[] = [];
            for (const key of ['Right', 'Right', 'Right', 'Left', 'Left', 'Left']) {
              await currentUser().keyboard(`{Arrow${key}}`);
              seen.push(focused());
            }
            expect(seen).toEqual([
              'Shark Bait',
              'Surprise me',
              'Ant Hill',
              'Surprise me',
              'Shark Bait',
              'Hot Potato',
            ]);
          },
        );
        When("I press Enter on a show's card", async () => {
          showCard('Shark Bait').focus();
          await currentUser().keyboard('{Enter}');
        });
        Then('it is chosen, and nothing starts', () => {
          expect(showCard('Shark Bait')).toHaveAttribute('aria-pressed', 'true');
          expect(sharkBait.runs).toEqual([]);
        });
        When('I click it again', () => currentUser().click(showCard('Shark Bait')));
        Then('nothing starts', () => {
          expect(sharkBait.runs).toEqual([]);
          expect(heading()).toBe('Pick a show');
        });
        When('I press Enter on it again', async () => {
          expect(showCard('Shark Bait')).toHaveFocus();
          await currentUser().keyboard('{Enter}');
        });
        Then('it starts, as the main button would start it', async () => {
          await waitFor(() => expect(sharkBait.runs).toHaveLength(1));
          expect(hotPotato.runs).toEqual([]);
        });
      },
    );

    RuleScenario('A show with a line-up leads to it', ({ When, Then, And }) => {
      When('I choose {string}', async (_, name: string) => {
        storeTicked(['Anna', 'Ben', 'Carla']);
        renderApp({ scenarios: [fakeScenario({ name: 'Plain Show' }), theRace()] });
        await moveOnToShows();
        await currentUser().click(showCard(name));
      });
      Then('the panel says its Line-up comes next', () => {
        expect(chosenPanel('The Race')).toHaveTextContent(
          "Next you pick the place and everyone's hat.",
        );
      });
      And("the main button reads {string}, from the line-up's heading", (_, label: string) => {
        expect(mainButton()).toHaveAccessibleName(label);
      });
    });

    RuleScenario('Start with last line-up', ({ Given, When, Then, And }) => {
      const race = theRace();
      const names = ['Anna', 'Ben', 'Carla'];
      const kept = Object.fromEntries(dealLooks(race.lineUp as LineUp, names, Math.random));
      const openRace = async () => {
        await moveOnToShows();
        await currentUser().click(showCard('The Race'));
      };
      Given(
        '{string} is chosen, and its Line-up was last left on {string}',
        async (_, __: string, theme: string) => {
          localStorage.setItem(looksKey(race.id), JSON.stringify(kept));
          localStorage.setItem(themeKey(race.id), JSON.stringify(theme.toLowerCase()));
          storeTicked(names);
          renderApp({ scenarios: [fakeScenario({ name: 'Plain Show' }), race] });
          await openRace();
        },
      );
      When('I press {string}', (_, label: string) => choose(label));
      Then(
        'The Race starts at once, everyone in the look kept for them, on {string}',
        async (_, theme: string) => {
          await waitFor(() => expect(race.runs).toHaveLength(1));
          expect(Object.fromEntries(race.runs[0]!.looks)).toEqual(kept);
          expect(race.runs[0]!.theme).toBe(theme.toLowerCase());
        },
      );
      And('a Line-up last left on {string} draws its theme afresh', async () => {
        localStorage.setItem(themeKey(race.id), 'null');
        reload();
        await openRace();
        vi.spyOn(Math, 'random').mockReturnValue(0);
        await choose('Start with last line-up');
        await waitFor(() => expect(race.runs).toHaveLength(2));
        expect(race.runs[1]!.theme).toBe('beach');
      });
    });

    RuleScenario('No last line-up until one is kept', ({ Given, When, Then, And }) => {
      const race = theRace();
      Given('no Line-up was ever kept for {string} in this browser', () => {
        storeTicked(['Anna', 'Ben', 'Carla']);
        renderApp({ scenarios: [fakeScenario({ name: 'Plain Show' }), race] });
      });
      When('I choose {string}', async (_, name: string) => {
        await moveOnToShows();
        await currentUser().click(showCard(name));
      });
      Then('the bar has no "Start with last line-up"', () => {
        expect(barButtons()).toEqual(["Who's in", 'Next: line up the racers']);
      });
      And('the panel says what its Line-up has you pick, and stops there', () => {
        expect(chosenPanel('The Race')).toHaveTextContent(
          "Next you pick the place and everyone's hat.",
        );
        expect(chosenPanel('The Race')).not.toHaveTextContent('last time');
      });
      When('I open its Line-up, then go back to the shows', async () => {
        await choose('Next: line up the racers');
        await choose('Pick a show');
      });
      Then(
        `the bar offers "Start with last line-up", and the panel adds "or start with last time's"`,
        () => {
          expect(barButtons()).toEqual([
            "Who's in",
            'Start with last line-up',
            'Next: line up the racers',
          ]);
          expect(chosenPanel('The Race')).toHaveTextContent(
            "Next you pick the place and everyone's hat, or start with last time's.",
          );
        },
      );
    });
  });

  Rule('Scenario cards show whether they can run', ({ RuleScenario }) => {
    RuleScenario(
      "A card opens with the show's still, then its name and description",
      ({ Given, Then, And }) => {
        const potato = fakeScenario({
          name: 'Hot Potato',
          description: 'A bomb goes round the circle.',
          still: '/stills/hot-potato.webp',
        });
        Given(
          'a scenario named {string}, described as {string}',
          async (_, name: string, description: string) => {
            expect([potato.name, potato.description]).toEqual([name, description]);
            storeTicked(TEAM.slice(0, 3));
            renderApp({ scenarios: [potato] });
            await moveOnToShows();
          },
        );
        Then("its card opens with the show's still, 16 : 9", () => {
          const still = showCard('Hot Potato').querySelector('img')!;
          expect(still).toHaveAttribute('src', potato.still);
          // The card is named by the show's name; the still adds nothing to read out.
          expect(still).toHaveAttribute('alt', '');
          expect(getComputedStyle(still.parentElement!).aspectRatio).toBe('16 / 9');
        });
        And('the name and the description follow it', () => {
          const card = within(showCard('Hot Potato'));
          const still = showCard('Hot Potato').querySelector('img')!;
          for (const text of ['Hot Potato', 'A bomb goes round the circle.']) {
            const follows = still.compareDocumentPosition(card.getByText(text));
            expect(follows & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
          }
        });
      },
    );

    RuleScenario(
      "A card that can't run with today's count is disabled, with the reason",
      ({ Given, And, Then }) => {
        const hotPotato = fakeScenario({ name: 'Hot Potato', people: { min: 3, max: 6 } });
        Given('a scenario that takes {int} to {int} people', () => undefined);
        And('{int} people are ticked', async (_, count: number) => {
          storeTicked(TEAM.slice(0, count));
          renderApp({ scenarios: [hotPotato] });
          await moveOnToShows();
        });
        Then('its card is disabled', async () => {
          expect(showCard('Hot Potato')).toHaveAttribute('aria-disabled', 'true');
          await currentUser().click(showCard('Hot Potato'));
          expect(hotPotato.runs).toEqual([]);
        });
        And('it says {string}', (_, reason: string) => {
          expect(showCard('Hot Potato')).toHaveAccessibleDescription(
            expect.stringContaining(reason),
          );
        });
      },
    );
  });

  Rule('The show played last time is ready to play again', ({ RuleScenario }) => {
    RuleScenario(
      'The show played last time is chosen, and Enter goes on with it',
      ({ Given, When, Then, And }) => {
        const hotPotato = fakeScenario({ name: 'Hot Potato' });
        Given('I played {string} on my last visit', () => {
          storeSettings({ muted: false, lastScenario: 'hot-potato' });
          storeTicked(TEAM.slice(0, 3));
          renderApp({
            scenarios: [
              fakeScenario({ name: 'Ant Hill' }),
              hotPotato,
              fakeScenario({ name: 'Shark Bait' }),
            ],
          });
        });
        When('I move on to the shows', moveOnToShows);
        Then('{string} is chosen and marked "Last time"', (_, name: string) => {
          expect(showCard(name)).toHaveAttribute('aria-pressed', 'true');
          expect(within(showCard(name)).getByText('Last time')).toBeInTheDocument();
        });
        And('the main button has the keyboard focus, so Enter starts it again', async () => {
          expect(mainButton()).toHaveAccessibleName('Start Hot Potato');
          expect(mainButton()).toHaveFocus();
          await currentUser().keyboard('{Enter}');
          await waitFor(() => expect(hotPotato.runs).toHaveLength(1));
        });
      },
    );

    RuleScenario(
      "If the last show can't run today, the first one that can is chosen",
      ({ Given, And, When, Then }) => {
        Given('I played {string} on my last visit, and it takes at most {int} people', () => {
          storeSettings({ muted: false, lastScenario: 'hot-potato' });
        });
        And('{int} people are ticked', (_, count: number) => {
          storeTicked(TEAM.slice(0, count));
          renderApp({
            scenarios: [
              fakeScenario({ name: 'Ant Hill', people: { min: 2, max: 6 } }),
              fakeScenario({ name: 'Hot Potato', people: { min: 2, max: 6 } }),
              fakeScenario({ name: 'Shark Bait' }),
              fakeScenario({ name: 'Snail Race' }),
            ],
          });
        });
        When('I move on to the shows', moveOnToShows);
        Then('the first scenario that takes {int} people is chosen', () => {
          expect(showCard('Shark Bait')).toHaveAttribute('aria-pressed', 'true');
        });
        And('the main button has the keyboard focus', () => {
          expect(mainButton()).toHaveAccessibleName('Start Shark Bait');
          expect(mainButton()).toHaveFocus();
        });
      },
    );

    RuleScenario(
      "A show stopped before its result isn't last time's",
      ({ Given, When, Then, And }) => {
        const sharkBait = fakeScenario({
          name: 'Shark Bait',
          play: () => new Promise(() => undefined),
        });
        Given('I played {string} on my last visit', () => {
          storeSettings({ muted: false, lastScenario: 'hot-potato' });
          storeTicked(TEAM.slice(0, 3));
          renderApp({
            scenarios: [
              fakeScenario({ name: 'Ant Hill' }),
              fakeScenario({ name: 'Hot Potato' }),
              sharkBait,
            ],
          });
        });
        When('I start {string} and press Esc before its result', async (_, name: string) => {
          await moveOnToShows();
          await currentUser().click(showCard(name));
          await currentUser().click(mainButton());
          await waitFor(() => expect(sharkBait.runs).toHaveLength(1));
          await currentUser().keyboard('{Escape}');
          expect(heading()).toBe('Pick a show');
        });
        Then('{string} is still marked "Last time"', (_, name: string) => {
          expect(within(showCard(name)).getByText('Last time')).toBeInTheDocument();
          expect(within(showCard('Shark Bait')).queryByText('Last time')).toBeNull();
        });
        And('"Surprise me" still draws from every show but Hot Potato', () => {
          expect(showCard('Surprise me')).toHaveTextContent('1 of 2 shows');
        });
      },
    );

    RuleScenario('If no show can run, the step says why', ({ Given, And, When, Then }) => {
      Given('no scenario takes {int} people', () => undefined);
      And('{int} people are ticked', (_, count: number) => {
        storeTicked(TEAM.slice(0, count));
        renderApp({
          scenarios: [
            fakeScenario({ name: 'Hot Potato', people: { min: 3, max: 6 } }),
            fakeScenario({ name: 'Shark Bait', people: { min: 2, max: 10 } }),
          ],
        });
      });
      When('I move on to the shows', moveOnToShows);
      Then('every card is disabled', () => {
        for (const name of ['Hot Potato', 'Shark Bait']) {
          expect(showCard(name)).toHaveAttribute('aria-disabled', 'true');
        }
      });
      And("I'm told no show can run with {int} people", (_, count: number) => {
        expect(screen.getByText(`No show can run with ${count} people.`)).toHaveFocus();
      });
    });
  });

  Rule('Surprise me lets the app draw the show', ({ RuleScenario }) => {
    const surpriseCard = () => showCard('Surprise me');
    /** Four shows: The Race takes at most `raceMax`, the others anyone. */
    const fourShows = (raceMax = 8) => [
      fakeScenario({ name: 'The Race', people: { min: 2, max: raceMax } }),
      fakeScenario({ name: 'Hot Potato' }),
      fakeScenario({ name: 'Shark Bait' }),
      fakeScenario({ name: 'Snail Race' }),
    ];
    /** Opens the shows with `count` ticked, after `last` was played. */
    const openShows = async (
      shows: readonly ReturnType<typeof fakeScenario>[],
      count: number,
      last: string | null,
    ) => {
      storeSettings({ lastScenario: last });
      storeTicked(TEAM.slice(0, count), ['Zoe']);
      renderApp({ scenarios: shows });
      await moveOnToShows();
    };
    /** Chooses Surprise me and starts it. */
    const startSurprise = async () => {
      await currentUser().click(surpriseCard());
      await currentUser().click(mainButton());
    };

    RuleScenario('Surprise me is a card after the shows', ({ Given, When, Then, And }) => {
      Given(
        'I played {string} last time, and {int} people are ticked',
        (_, __: string, count: number) => {
          storeSettings({ lastScenario: 'hot-potato' });
          storeTicked(TEAM.slice(0, count), ['Zoe']);
          renderApp({ scenarios: fourShows(6) });
        },
      );
      When('I move on to the shows', moveOnToShows);
      Then('after the show cards comes a "Surprise me" card, with its own picture', () => {
        const cards = within(screen.getByRole('list', { name: 'Shows' })).getAllByRole('button');
        expect(cards.at(-1)).toBe(surpriseCard());
        const picture = surpriseCard().querySelector('svg')!;
        expect(picture).not.toBeNull();
        expect(getComputedStyle(picture.parentElement!).aspectRatio).toBe('16 / 9');
      });
      And('it says it draws {string}: those that take 8, but Hot Potato', (_, chip: string) => {
        expect(surpriseCard()).toHaveTextContent(chip);
      });
    });

    RuleScenario('Choosing Surprise me', ({ Given, And, When, Then }) => {
      Given('I played {string} last time, and {int} people are ticked', (_, __, count: number) =>
        openShows(fourShows(6), count, 'hot-potato'),
      );
      And('I moved on to the shows', () => {
        expect(heading()).toBe('Pick a show');
      });
      When('I click {string}', (_, name: string) => currentUser().click(showCard(name)));
      Then('"Surprise me" is chosen, marked by a check mark, and no show is', () => {
        expect(surpriseCard()).toHaveAttribute('aria-pressed', 'true');
        expect(surpriseCard().querySelector('[data-check] svg')).not.toBeNull();
        for (const name of ['Hot Potato', 'Shark Bait', 'Snail Race']) {
          expect(showCard(name)).toHaveAttribute('aria-pressed', 'false');
        }
      });
      And('the panel says {any}', (_, lines: string) => {
        for (const line of quoted(lines))
          expect(chosenPanel('Surprise me')).toHaveTextContent(line);
      });
      And('the main button reads {string}', (_, label: string) => {
        expect(mainButton()).toHaveAccessibleName(label);
        expect(barButtons()).not.toContain('Start with last line-up');
      });
    });

    RuleScenario(
      "A surprise is any show that can run, but last time's",
      ({ Given, And, When, Then }) => {
        const shows = fourShows(6);
        const runs = () => Object.fromEntries(shows.map(({ name, runs }) => [name, runs.length]));
        Given('I played {string} last time, and {int} people are ticked', (_, __, count: number) =>
          openShows(shows, count, 'hot-potato'),
        );
        And('{string} takes at most {int} people', () => {
          expect(showCard('The Race')).toHaveAttribute('aria-disabled', 'true');
        });
        When('I start a surprise once for each draw the app can make', async () => {
          for (const draw of [0, 1]) {
            stubDraws(draw);
            if (draw > 0) {
              storeSettings({ lastScenario: 'hot-potato' });
              reload();
              await moveOnToShows();
            }
            await startSurprise();
            await waitFor(() =>
              expect(Object.values(runs()).reduce((a, b) => a + b)).toBe(draw + 1),
            );
          }
        });
        Then('{string} and {string} each start once', (_, first: string, second: string) => {
          expect(runs()).toEqual({ 'The Race': 0, 'Hot Potato': 0, [first]: 1, [second]: 1 });
        });
        And('the app picks the unlucky person as it does for any show', () => {
          const all = shows.flatMap((show) => show.runs);
          // Each draw picks the person at its index, whichever show it drew.
          expect(all.map(({ unlucky }) => unlucky).toSorted()).toEqual(TEAM.slice(0, 2));
        });
      },
    );

    RuleScenario('A show with a line-up skips it', ({ Given, When, Then, And }) => {
      const race = theRace();
      const names = ['Anna', 'Ben', 'Carla'];
      const kept = Object.fromEntries(dealLooks(race.lineUp as LineUp, names, Math.random));
      Given(
        'a surprise can only draw {string}, whose Line-up was last left on {string}',
        async (_, __: string, theme: string) => {
          localStorage.setItem(looksKey(race.id), JSON.stringify(kept));
          localStorage.setItem(themeKey(race.id), JSON.stringify(theme.toLowerCase()));
          storeSettings({ lastScenario: 'plain-show', surprise: true });
          storeTicked(names);
          renderApp({ scenarios: [fakeScenario({ name: 'Plain Show' }), race] });
          await moveOnToShows();
        },
      );
      When('I press {string}', (_, label: string) => choose(label));
      Then(
        'The Race starts at once, everyone in the look kept for them, on {string}',
        async (_, theme: string) => {
          await waitFor(() => expect(race.runs).toHaveLength(1));
          expect(Object.fromEntries(race.runs[0]!.looks)).toEqual(kept);
          expect(race.runs[0]!.theme).toBe(theme.toLowerCase());
        },
      );
      And("with no line-up kept, a surprise draws everyone's look afresh", async () => {
        localStorage.removeItem(looksKey(race.id));
        localStorage.removeItem(themeKey(race.id));
        storeSettings({ lastScenario: 'plain-show', surprise: true });
        reload();
        await moveOnToShows();
        vi.spyOn(Math, 'random').mockReturnValue(0);
        await choose('Start a surprise');
        await waitFor(() => expect(race.runs).toHaveLength(2));
        const fresh = dealLooks(race.lineUp as LineUp, names, () => 0);
        expect(Object.fromEntries(race.runs[1]!.looks)).toEqual(Object.fromEntries(fresh));
        expect(race.runs[1]!.theme).toBe('beach');
      });
    });

    RuleScenario('Surprise me needs two shows that can run', ({ Given, When, Then, And }) => {
      Given('only {int} of the shows takes {int} people', (_, __, count: number) => {
        storeTicked(TEAM.slice(0, count));
        renderApp({
          scenarios: [
            fakeScenario({ name: 'The Race', people: { min: 2, max: 8 } }),
            fakeScenario({ name: 'Hot Potato' }),
          ],
        });
      });
      When('I move on to the shows', moveOnToShows);
      Then('"Surprise me" is disabled', async () => {
        expect(surpriseCard()).toHaveAttribute('aria-disabled', 'true');
        await currentUser().click(surpriseCard());
        expect(surpriseCard()).not.toHaveAttribute('aria-pressed', 'true');
        expect(mainButton()).toHaveAccessibleName('Start Hot Potato');
      });
      And('it says {string}', (_, reason: string) => {
        expect(surpriseCard()).toHaveAccessibleDescription(expect.stringContaining(reason));
      });
    });

    RuleScenario('A host who likes surprises gets one again', ({ Given, When, Then }) => {
      const hotPotato = fakeScenario({ name: 'Hot Potato' });
      const sharkBait = fakeScenario({ name: 'Shark Bait' });
      Given('I started a surprise, and it drew {string} and played to the result', async () => {
        await openShows([hotPotato, sharkBait], 3, 'hot-potato');
        await startSurprise();
        await waitFor(() => expect(sharkBait.runs).toHaveLength(1));
        await resultHeading();
      });
      When('I reload the page and move on to the shows', async () => {
        reload();
        await moveOnToShows();
      });
      Then(
        '"Surprise me" is chosen again, and {string} is marked "Last time"',
        (_, name: string) => {
          expect(surpriseCard()).toHaveAttribute('aria-pressed', 'true');
          expect(mainButton()).toHaveAccessibleName('Start a surprise');
          expect(mainButton()).toHaveFocus();
          expect(within(showCard(name)).getByText('Last time')).toBeInTheDocument();
        },
      );
      When('I play {string} myself, reload and move on to the shows', async (_, name: string) => {
        await currentUser().click(showCard(name));
        await currentUser().click(mainButton());
        await waitFor(() => expect(hotPotato.runs).toHaveLength(1));
        await resultHeading();
        reload();
        await moveOnToShows();
      });
      Then('{string} is chosen', (_, name: string) => {
        expect(showCard(name)).toHaveAttribute('aria-pressed', 'true');
        expect(surpriseCard()).toHaveAttribute('aria-pressed', 'false');
      });
    });

    RuleScenario('Run again after a surprise plays the same show', ({ Given, When, Then }) => {
      const sharkBait = fakeScenario({ name: 'Shark Bait' });
      Given('I started a surprise, and it drew {string}', async () => {
        await openShows([fakeScenario({ name: 'Hot Potato' }), sharkBait], 3, 'hot-potato');
        await startSurprise();
        await waitFor(() => expect(sharkBait.runs).toHaveLength(1));
      });
      When('the show ends and I choose {string}', async (_, label: string) => {
        await resultHeading();
        await choose(label);
      });
      Then('Shark Bait plays again', async () => {
        await waitFor(() => expect(sharkBait.runs).toHaveLength(2));
      });
    });
  });

  Rule('Mute and fullscreen', ({ RuleScenario }) => {
    RuleScenario('Mute is remembered in this browser', ({ Given, When, Then }) => {
      Given('I turned the sound off', async () => {
        renderApp();
        expect(soundSwitch()).toBeChecked();
        await currentUser().click(soundSwitch());
      });
      When('I reload the page', () => {
        reload();
      });
      Then('the sound is still off', () => {
        expect(soundSwitch()).not.toBeChecked();
      });
    });

    RuleScenario('Fullscreen is offered where the browser allows it', ({ Given, Then }) => {
      Given('the browser supports fullscreen', () => {
        fakeFullscreen(true);
        renderApp();
      });
      Then('I can switch the page to fullscreen and back', async () => {
        const control = screen.getByRole('button', { name: 'Fullscreen' });
        expect(control).toHaveAttribute('aria-pressed', 'false');
        await currentUser().click(control);
        expect(document.fullscreenElement).toBe(document.documentElement);
        expect(control).toHaveAttribute('aria-pressed', 'true');
        await currentUser().click(control);
        expect(document.fullscreenElement).toBeNull();
        expect(control).toHaveAttribute('aria-pressed', 'false');
      });
    });

    RuleScenario("No fullscreen control where the browser can't do it", ({ Given, Then }) => {
      Given("the browser doesn't support fullscreen", () => {
        fakeFullscreen(false);
        renderApp();
      });
      Then('no fullscreen control is shown', () => {
        expect(screen.queryByRole('button', { name: 'Fullscreen' })).not.toBeInTheDocument();
      });
    });
  });
  Rule('Music has its own switch and volume', ({ RuleScenario }) => {
    RuleScenario('The music button opens the music panel', ({ When, Then, And }) => {
      When('I click the music button in the header', async () => {
        renderApp();
        expect(musicButton()).toHaveAttribute('aria-expanded', 'false');
        await openMusic();
      });
      Then(
        'a panel opens under it with a "Music" switch and a "Volume" slider showing its value',
        () => {
          expect(musicButton()).toHaveAttribute('aria-expanded', 'true');
          const panel = document.getElementById(musicButton().getAttribute('aria-controls')!)!;
          expect(panel).toBeVisible();
          expect(musicButton().parentElement).toContainElement(panel);
          expect(within(panel).getByRole('switch', { name: 'Music' })).toBeVisible();
          expect(within(panel).getByRole('slider', { name: 'Volume' })).toHaveValue('70');
          expect(within(panel).getByRole('status')).toHaveTextContent('70%');
        },
      );
      And(
        'Esc or a click outside closes the panel, and the focus goes back to the button',
        async () => {
          await currentUser().click(musicSwitch());
          await currentUser().keyboard('{Escape}');
          expect(musicButton()).toHaveAttribute('aria-expanded', 'false');
          expect(musicButton()).toHaveFocus();
          await openMusic();
          await currentUser().click(screen.getByRole('heading', { level: 1 }));
          expect(musicButton()).toHaveAttribute('aria-expanded', 'false');
          expect(musicButton()).toHaveFocus();
        },
      );
    });

    RuleScenario('Music starts on, at 70%', ({ Given, Then }) => {
      Given('a first visit', async () => {
        renderApp();
        await openMusic();
      });
      Then('the music is on, at {int}%', (_, volume: number) => {
        expect(musicShown()).toEqual({ on: true, volume });
        expect(musicButton()).toHaveAccessibleName('Music');
      });
    });

    RuleScenario('Music and its volume are remembered in this browser', ({ Given, When, Then }) => {
      Given('I turned the music off and set its volume to {int}%', async (_, volume: number) => {
        renderApp();
        await openMusic();
        await currentUser().click(musicSwitch());
        moveVolume(volume);
      });
      When('I reload the page', async () => {
        reload();
        await openMusic();
      });
      Then('the music is still off, at {int}%', (_, volume: number) => {
        expect(musicShown()).toEqual({ on: false, volume });
      });
    });

    RuleScenario('Sound off silences the music too', ({ Given, Then, And, When }) => {
      Given('the sound is off', async () => {
        storeSettings({ muted: false, music: false, musicVolume: 40, lastScenario: null });
        renderApp();
        await currentUser().click(soundSwitch());
        await openMusic();
      });
      Then('the music button shows the music as off', () => {
        expect(musicButton()).toHaveAccessibleName('Music, off');
      });
      And(
        "the panel's switch and slider are disabled, with the reason {string}",
        (_, reason: string) => {
          for (const control of [musicSwitch(), volumeSlider()]) {
            expect(control).toBeDisabled();
            expect(control).toHaveAccessibleDescription(reason);
          }
        },
      );
      When('I turn the sound back on', async () => {
        await currentUser().click(soundSwitch());
        await openMusic();
      });
      Then('the music is on or off, at the volume, as I left it', () => {
        expect(musicShown()).toEqual({ on: false, volume: 40 });
        expect(musicSwitch()).toBeEnabled();
        expect(volumeSlider()).not.toHaveAccessibleDescription();
      });
    });

    RuleScenario('Moving the volume plays a sample', ({ When, Then, And }) => {
      let audio: FakeAudio;
      const level = () => audio.outputLevels.at(-1)! / FULL_LEVEL;
      When('I move the volume slider', async () => {
        audio = fakeAudio();
        renderApp();
        await openMusic();
        moveVolume(40);
      });
      Then('a short sample of music plays at the new volume', () => {
        expect(audio.opened).toBe(1);
        expect(audio.started).toBeGreaterThan(0);
        expect(level()).toBeCloseTo(0.4, 6);
      });
      And(
        'moving it again while the sample plays changes its volume without starting it over',
        () => {
          const started = audio.started;
          moveVolume(60);
          expect(audio.opened).toBe(1);
          expect(audio.started).toBe(started);
          expect(level()).toBeCloseTo(0.6, 6);
        },
      );
      And('the sample stops when the panel closes', async () => {
        await currentUser().keyboard('{Escape}');
        expect(audio.closed).toBe(1);
      });
    });
  });
});

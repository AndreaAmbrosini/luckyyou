import { loadFeature } from '@amiceli/vitest-cucumber';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import {
  choose,
  currentUser,
  moveOnToShows,
  nextJob,
  pickShow,
  quoted,
  renderApp,
  resultHeading,
  startShow,
  storePeople,
  storeSettings,
  stubDraws,
  tickedNames,
} from './support/app';
import { fakeAudio, type FakeAudio } from './support/audio';
import { fakeScenario, type FakeScenario } from './support/fake-scenarios';
import { describeSpec } from './support/spec';

const ANNA_BEN_CARLA = ['Anna', 'Ben', 'Carla'];
const PHOTO = 'data:image/jpeg;base64,/9j/AAAA';

/** Plays a show for `names` in which the app picks `unlucky`, and waits for the result. */
async function resultFor(names: readonly string[], unlucky: string, scenario: FakeScenario) {
  stubDraws(names.indexOf(unlucky));
  await startShow(names, scenario);
  await resultHeading();
}

/** The same, with a saved photo for some of them. */
async function resultWithPhotos(names: readonly string[], unlucky: string, photos: string[]) {
  stubDraws(names.indexOf(unlucky));
  storePeople(
    names.map((name) => ({ name, ticked: true, photo: photos.includes(name) ? PHOTO : undefined })),
  );
  const scenario = fakeScenario();
  renderApp({ scenarios: [scenario] });
  await moveOnToShows();
  await pickShow(scenario.name);
  await resultHeading();
}

const host = () => document.querySelector<HTMLElement>('[data-host]')!;
/** What the mascot is pinned by, which says how far it sags. */
const pin = () => host().querySelector<HTMLElement>('[data-sag]')!;
/** The mascot itself: the empty corners round it take no click. */
const drawing = () => host().querySelector('[data-mascot] > g')!;
const mascotMood = () => host().querySelector<SVGElement>('[data-mascot]')!.dataset.mood;
const audience = () => document.querySelector<HTMLElement>('[data-audience]')!;
const eyeMoods = () =>
  [...audience().querySelectorAll<SVGElement>('[data-mood]')].map((eyes) => eyes.dataset.mood);

/** The mascot's moods and sags in order, from now until it has settled. */
async function performance() {
  const seen = [`${mascotMood()} ${pin().dataset.sag}`];
  const watch = new MutationObserver(() => {
    const now = `${mascotMood()} ${pin().dataset.sag}`;
    if (now !== seen.at(-1)) seen.push(now);
  });
  watch.observe(host(), { attributes: true, subtree: true });
  await settled();
  watch.disconnect();
  return seen;
}

const settled = () =>
  waitFor(() => expect(pin()).toHaveAttribute('data-settled', 'true'), { timeout: 8000 });

/** Whether `later` comes after `earlier` on the page. */
const follows = (earlier: Node, later: Node) =>
  Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);

/** When a part of the result comes in, in seconds after it opens. */
const comesIn = (element: Element) =>
  parseFloat((element as HTMLElement).style.getPropertyValue('--at'));

/** The parts of the result in the order the eye should meet them. */
async function parts() {
  const heading = await resultHeading();
  return [
    heading.parentElement!,
    within(heading).getByText(/🎉/),
    screen.getByText('Sorry for your win'),
    screen.getByRole('button', { name: /^Next job/ }).parentElement!,
  ];
}

const confetti = () => document.querySelector('[data-confetti]');

/** The browser's prefers-reduced-motion, as `reduce` says. */
function prefersReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion: reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

describeSpec(await loadFeature('./result.feature'), ({ Rule }) => {
  Rule('The result names the unlucky person', ({ RuleScenario }) => {
    RuleScenario('The unlucky person is congratulated', ({ Given, When, Then, And }) => {
      Given('the app picked {string}', (_, name: string) => {
        stubDraws(ANNA_BEN_CARLA.indexOf(name));
      });
      When('the show ends', () => startShow(ANNA_BEN_CARLA, fakeScenario()));
      Then('the heading says {string}', async (_, text: string) => {
        expect(await resultHeading()).toHaveAccessibleName(text);
      });
      And('below it says {string}', (_, text: string) => {
        expect(screen.getByText(text)).toBeInTheDocument();
      });
      And('the heading has the keyboard focus', async () => {
        expect(await resultHeading()).toHaveFocus();
      });
    });
  });

  Rule('The news arrives one piece at a time', ({ RuleScenario }) => {
    RuleScenario(
      'The card comes in, then the name and the ribbon, then the buttons',
      ({ When, Then, And }) => {
        When('the show ends', () => resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario()));
        Then('the card, the name and the ribbon come in, in that order', async () => {
          const [card, name, ribbon] = await parts();
          const times = [card!, name!, ribbon!].map(comesIn);
          expect(times[0]).toBe(0);
          expect(times).toEqual(times.toSorted((a, b) => a - b));
          expect(new Set(times).size).toBe(times.length);
        });
        And('the buttons come in after the ribbon', async () => {
          const [, , ribbon, buttons] = await parts();
          expect(comesIn(buttons!)).toBeGreaterThan(comesIn(ribbon!));
        });
        And("they can't take the focus or a press until they are in", async () => {
          const [, , , buttons] = await parts();
          expect(buttons).toHaveAttribute('inert');
          // Live once the last of them has risen: 0.4 s, a 0.2 s step behind the first.
          await waitFor(() => expect(buttons).not.toHaveAttribute('inert'), {
            timeout: (comesIn(buttons!) + 0.6) * 1000 + 2000,
          });
        });
        And('confetti falls behind the card', async () => {
          const [card] = await parts();
          expect(confetti()).toHaveAttribute('aria-hidden', 'true');
          expect(confetti()!.children.length).toBeGreaterThan(0);
          // Earlier on the page, so the card is drawn over it.
          expect(follows(confetti()!, card!)).toBe(true);
        });
      },
    );

    RuleScenario(
      'With reduced motion, everything is simply there',
      ({ Given, When, Then, And }) => {
        Given('the browser asks for reduced motion', () => {
          prefersReducedMotion(true);
        });
        When('the show ends', () => resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario()));
        Then('every part is there from the start, the buttons ready to press', async () => {
          const all = await parts();
          expect(all).toHaveLength(4);
          expect(all.map(comesIn)).toEqual([0, 0, 0, 0]);
          expect(all[3]).not.toHaveAttribute('inert');
        });
        And('no confetti falls', () => {
          expect(confetti()).toBeNull();
        });
        And('the mascot is sheepish already, and the others are glad', () => {
          expect(mascotMood()).toBe('sheepish');
          expect(eyeMoods()).toEqual(['glad', 'glad']);
        });
      },
    );
  });

  Rule('The mascot takes the news harder than anyone', ({ RuleScenario }) => {
    RuleScenario('It beams at the ta-da, then sags with the trombone', ({ When, Then, And }) => {
      let seen: string[] = [];
      When('the show ends', async () => {
        await resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario());
        seen = await performance();
      });
      Then('the mascot is glad as the name lands', () => {
        expect(seen).toContain('glad 0');
      });
      And("it is alarmed, and sags a step further with each of the trombone's four notes", () => {
        expect(seen.slice(seen.indexOf('glad 0') + 1)).toEqual([
          'alarmed 1',
          'alarmed 2',
          'alarmed 3',
          'sheepish 4',
        ]);
      });
      And('it ends up sheepish', () => {
        expect(mascotMood()).toBe('sheepish');
      });
    });

    RuleScenario(
      "The winner's photo gets a frame, with the mascot pinned to it",
      ({ Given, When, Then }) => {
        let photos: string[] = [];
        Given('the app picked {string}, who has a photo', (_, name: string) => {
          photos = [name];
        });
        When('the show ends', () => resultWithPhotos(ANNA_BEN_CARLA, 'Ben', photos));
        Then("Ben's photo is framed beside the mascot", () => {
          expect(host().querySelector('img')).toHaveAttribute('src', PHOTO);
          expect(mascotMood()).toBeDefined();
        });
      },
    );

    RuleScenario('Without a photo the mascot stands in', ({ Given, When, Then }) => {
      let photos: string[] = [];
      Given('the app picked {string}, who has no photo', (_, name: string) => {
        photos = ANNA_BEN_CARLA.filter((each) => each !== name);
      });
      When('the show ends', () => resultWithPhotos(ANNA_BEN_CARLA, 'Ben', photos));
      Then('there is no frame, only the mascot', () => {
        expect(host().querySelector('img')).toBeNull();
        expect(mascotMood()).toBeDefined();
      });
    });

    RuleScenario(
      'A click makes it dizzy for a moment, without a sound',
      ({ Given, And, When, Then }) => {
        let audio: FakeAudio;
        let started: number;
        Given('the sound is on', () => {
          storeSettings({ muted: false });
          audio = fakeAudio();
        });
        And('the mascot has settled', async () => {
          await resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario());
          await settled();
          started = audio.started;
        });
        When('I click the mascot', () => currentUser().click(drawing()));
        Then('it is dizzy, then sheepish again', async () => {
          expect(mascotMood()).toBe('dizzy');
          await waitFor(() => expect(mascotMood()).toBe('sheepish'), { timeout: 5000 });
        });
        And('the click made no sound', () => {
          expect(audio.opened).toBe(1);
          expect(audio.started).toBe(started);
        });
      },
    );

    RuleScenario('It is only a decoration', ({ When, Then }) => {
      When('the show ends', () => resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario()));
      Then('screen readers pass over the mascot, and it takes no focus', () => {
        expect(host()).toHaveAttribute('aria-hidden', 'true');
        expect(host().querySelector('button, a, [tabindex]')).toBeNull();
      });
    });
  });

  Rule('The others watch from the dark', ({ RuleScenario }) => {
    RuleScenario('Everyone who got away is glad', ({ Given, When, Then, And }) => {
      let names: string[] = [];
      let photos: string[] = [];
      Given('{any} are ticked, and {string} has a photo', (_, ticked: string, name: string) => {
        names = quoted(ticked);
        photos = [name];
      });
      When('the show ends on {string}', (_, name: string) => resultWithPhotos(names, name, photos));
      Then("a pair of eyes and Carla's photo watch from the bottom of the screen", () => {
        expect(eyeMoods()).toEqual(['open']);
        expect(audience().querySelectorAll('img')).toHaveLength(1);
      });
      And('the eyes are glad once the name lands', async () => {
        await waitFor(() => expect(eyeMoods()).toEqual(['glad']), { timeout: 4000 });
      });
      And('screen readers pass over them', () => {
        expect(audience()).toHaveAttribute('aria-hidden', 'true');
      });
    });

    RuleScenario('Every eye follows the pointer', ({ Given, When, Then }) => {
      Given('the mascot has settled', async () => {
        await resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario());
        await settled();
      });
      When('the pointer moves to the right', () => {
        // jsdom lays nothing out, so everyone sits at 0, 0.
        fireEvent.pointerMove(window, { clientX: 900, clientY: 0 });
      });
      Then('the mascot and the others look to the right', async () => {
        const watching = [...document.querySelectorAll<HTMLElement>('[data-watches]')];
        expect(watching).toHaveLength(3);
        await waitFor(() => {
          for (const eyes of watching) expect(eyes.style.getPropertyValue('--look-x')).toBe('1.00');
        });
      });
    });
  });

  Rule('A ta-da that deflates', ({ RuleScenario }) => {
    RuleScenario('A ta-da turns into a sad trombone', ({ Given, When, Then, And }) => {
      let audio: FakeAudio;
      Given('the sound is on', () => {
        storeSettings({ muted: false });
        audio = fakeAudio();
      });
      When('the show ends', () => resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario()));
      Then('a ta-da plays and deflates into a sad trombone', () => {
        expect(audio.opened).toBe(1);
        expect(audio.started).toBeGreaterThan(0);
      });
      And('it stops when I leave the result', async () => {
        await nextJob();
        expect(audio.closed).toBe(1);
      });
    });

    RuleScenario("A muted run's result is silent", ({ Given, When, Then }) => {
      let audio: FakeAudio;
      Given('the sound is off', () => {
        storeSettings({ muted: true });
        audio = fakeAudio();
      });
      When('the show ends', () => resultFor(ANNA_BEN_CARLA, 'Ben', fakeScenario()));
      Then('nothing is heard', () => {
        expect(audio.opened).toBe(0);
        expect(audio.started).toBe(0);
      });
    });
  });

  Rule('What happens next', ({ RuleScenario }) => {
    RuleScenario('Run again plays the same show for the same people', ({ Given, When, Then }) => {
      const scenario = fakeScenario({ name: 'Shark Bait' });
      Given('the result says {string}', () => resultFor(ANNA_BEN_CARLA, 'Ben', scenario));
      When('I choose {string}', (_, button: string) => choose(button));
      Then('a new show starts with the same people and scenario', async () => {
        await waitFor(() => expect(scenario.runs).toHaveLength(2));
        expect(scenario.runs[1]!.names).toEqual(ANNA_BEN_CARLA);
      });
    });

    RuleScenario('The next job is for everyone but the winner', ({ Given, And, When, Then }) => {
      let names: string[] = [];
      Given('{any} are ticked', (_, ticked: string) => {
        names = quoted(ticked);
      });
      And('the result says "Lucky you, {any} 🎉"', (_, name: string) =>
        resultFor(names, name, fakeScenario()),
      );
      When('I choose {string}', (_, button: string) => choose(button));
      Then("I'm on the who's-in step, with {any} ticked", (_, ticked: string) => {
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("Who's in today?");
        expect(tickedNames()).toEqual(quoted(ticked));
      });
    });

    RuleScenario('Two people both stay in for the next job', ({ Given, And, When, Then }) => {
      let names: string[] = [];
      Given('{any} are ticked', (_, ticked: string) => {
        names = quoted(ticked);
      });
      And('the result says "Lucky you, {any} 🎉"', (_, name: string) =>
        resultFor(names, name, fakeScenario()),
      );
      When('I choose {string}', (_, button: string) => choose(button));
      Then("I'm on the who's-in step, with {any} ticked", (_, ticked: string) => {
        expect(tickedNames()).toEqual(quoted(ticked));
      });
    });

    RuleScenario('A different show for the same people', ({ Given, When, Then }) => {
      Given('the result is showing', () => resultFor(ANNA_BEN_CARLA, 'Carla', fakeScenario()));
      When('I choose {string}', (_, button: string) => choose(button));
      Then("I'm picking a show, with the same people in", async () => {
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Pick a show');
        expect(screen.getByText('3 in')).toBeInTheDocument();
        await choose("Who's in");
        expect(tickedNames()).toEqual(ANNA_BEN_CARLA);
      });
    });
  });
});

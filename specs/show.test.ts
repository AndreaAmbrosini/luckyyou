import { loadFeature } from '@amiceli/vitest-cucumber';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import type { Show } from '../src/scenario-kit/contract';
import { FULL_LEVEL, melody, type Music } from '../src/scenario-kit/music';
import { loadSettings } from '../src/settings/settings';
import {
  currentUser,
  fakeFullscreen,
  mainButton,
  mascot,
  moveOnToShows,
  pickShow,
  renderApp,
  resultHeading,
  showCard,
  startShow,
  storeSettings,
  storeTicked,
  TEAM,
} from './support/app';
import { fakeAudio, type FakeAudio } from './support/audio';
import { fakeScenario, type FakeScenario } from './support/fake-scenarios';
import { describeSpec } from './support/spec';

const PEOPLE = ['Anna', 'Ben', 'Carla'];

/** A show that keeps playing until it is cancelled, and remembers what it was handed. */
function endlessShow() {
  let handed: Show | null = null;
  const scenario = fakeScenario({
    play: (show) => {
      handed = show;
      return new Promise<void>(() => undefined);
    },
  });
  return { scenario, show: () => handed };
}

/** A bar of tune. */
const TUNE = melody('C4 D4 E4 F4', 0);

/**
 * A show that plays the tune and keeps playing until it is cancelled. The
 * test moves the song on, as the show's frames would.
 */
async function startMusicShow() {
  let music: Music | null = null;
  const scenario = fakeScenario({
    play: (show) => {
      music = show.sound.music(TUNE);
      return new Promise<void>(() => undefined);
    },
  });
  await startShow(PEOPLE, scenario);
  await waitFor(() => expect(music).not.toBeNull());
  let beat = 0;
  const song = {
    /** Moves the song on a beat. */
    next: () => music!.to(beat++, 4),
  };
  song.next();
  return song;
}

/** The music's level now, as a share of its full level. */
const musicLevel = (audio: FakeAudio) => audio.outputLevels[0]! / FULL_LEVEL;

/** The curtain, while it is closed or parting. */
const curtain = () => document.querySelector<HTMLElement>('[data-curtain]');
const isClosed = () => curtain()?.dataset.curtain === 'closed';
/** What the sign says now: the show's name or a "?", then the line. */
const sign = () => {
  const faces = [...curtain()!.querySelectorAll<HTMLElement>('[data-face]')];
  const up = faces.find((face) => getComputedStyle(face).visibility !== 'hidden')!;
  return [...up.children].map((line) => line.textContent);
};
const eyes = () => curtain()!.querySelectorAll('svg[data-mood]:not([data-mascot])');
const announced = () => within(curtain()!).getByRole('status').textContent;

/**
 * Chooses `shows` and presses Start, with the curtain on and the clock in the
 * test's hands: the first show, or Surprise me when `surprise`.
 */
function closeCurtain(
  shows: readonly FakeScenario[],
  { names = PEOPLE, surprise = false }: { names?: readonly string[]; surprise?: boolean } = {},
) {
  storeTicked(names);
  renderApp({ scenarios: shows, curtain: true });
  fireEvent.click(screen.getByRole('button', { name: 'Next: pick a show' }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  fireEvent.click(
    surprise ? screen.getByRole('button', { name: 'Surprise me' }) : showCard(shows[0]!.name),
  );
  fireEvent.click(mainButton());
}

/** Moves the clock on in small steps: each phase of the curtain sets the next one's timer. */
async function pass(seconds: number) {
  const step = 20;
  for (let left = Math.round((seconds * 1000) / step); left > 0; left--) {
    await act(async () => vi.advanceTimersByTime(step));
  }
}

/** The show plays, and the curtain is on its way out. */
function expectParting(show: FakeScenario) {
  expect(show.runs).toHaveLength(1);
  expect(curtain()).toHaveAttribute('data-curtain', 'parting');
}

const press = (key: string) => void fireEvent.keyDown(window, { key });

const onShowsStep = () => {
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Pick a show');
};

describeSpec(await loadFeature('./show.feature'), ({ Rule }) => {
  Rule('A curtain opens the show', ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenario('The curtain names the show, then parts on it', ({ Given, When, Then, And }) => {
      const { scenario } = endlessShow();
      let names: string[] = [];
      Given('{int} people are in', (_, count: number) => {
        names = TEAM.slice(0, count);
      });
      When('I start the show', () => closeCurtain([scenario], { names }));
      Then('a sign on the curtain names the show, over one dry line', () => {
        expect(sign()).toEqual([scenario.name, expect.stringMatching(/\.$/)]);
      });
      And('{int} pairs of eyes peek out under it', (_, count: number) => {
        expect(eyes()).toHaveLength(count);
      });
      And('nothing on it says who is in the pick', () => {
        for (const name of names) expect(curtain()).not.toHaveTextContent(name);
      });
      When('{number} seconds have passed', async (_, seconds: number) => {
        await pass(seconds - 0.1);
        expect(isClosed()).toBe(true);
        expect(scenario.runs).toHaveLength(0);
        await pass(0.1);
      });
      Then('the show starts as the curtain parts', () => expectParting(scenario));
      And('a second later the curtain is gone', async () => {
        await pass(1);
        expect(curtain()).toBeNull();
        expect(scenario.runs).toHaveLength(1);
      });
    });

    RuleScenario('Eight pairs of eyes are the most that fit', ({ Given, When, Then }) => {
      let names: string[] = [];
      Given('{int} people are in', (_, count: number) => {
        names = TEAM.slice(0, count);
      });
      When('I start the show', () => closeCurtain([endlessShow().scenario], { names }));
      Then('{int} pairs of eyes peek out under it', (_, count: number) => {
        expect(eyes()).toHaveLength(count);
      });
    });

    RuleScenario('Surprise me keeps its show until the last moment', ({ When, Then }) => {
      const { play } = endlessShow().scenario;
      const shows = ['Alpha', 'Beta'].map((name) => fakeScenario({ name, play }));
      const drawn = () => shows.find(({ name }) => curtain()!.textContent.includes(name))!;
      When('I start Surprise me', () => closeCurtain(shows, { surprise: true }));
      Then('the sign says "?", and nothing names the show', async () => {
        await pass(1.5);
        expect(sign()[0]).toBe('?');
        expect(announced()).toBe('');
      });
      When('{number} seconds have passed', (_, seconds: number) => pass(seconds - 1.5));
      Then('the sign names the show', () => {
        expect(sign()[0]).toBe(drawn().name);
        expect(announced()).toBe(drawn().name);
        expect(isClosed()).toBe(true);
      });
      When('{number} more seconds have passed', (_, seconds: number) => pass(seconds));
      Then('the show starts as the curtain parts', () => expectParting(drawn()));
    });

    RuleScenario("The mascot is the sign's counterweight", ({ Given, When, Then }) => {
      let show: FakeScenario;
      Given('a show that makes the mascot sheepish', () => {
        show = fakeScenario({ mascot: 'sheepish', play: endlessShow().scenario.play });
      });
      When('I start the show', () => closeCurtain([show]));
      Then('the mascot hangs beside the sign, alarmed to be hoisted, then sheepish', async () => {
        await pass(0.5);
        expect(mascot().mood).toBe('alarmed');
        await pass(1);
        expect(mascot().mood).toBe('sheepish');
        expect(curtain()).toContainElement(mascot().drawing as SVGElement);
        expect(mascot().drawing.closest('[aria-hidden="true"]')).not.toBeNull();
      });
      When('the curtain parts', () => pass(1.1));
      Then('it drops, glad', () => {
        expectParting(show);
        expect(mascot().mood).toBe('glad');
      });
    });

    RuleScenario('A click on the mascot skips to the opening too', ({ Given, When, Then, And }) => {
      const { scenario } = endlessShow();
      Given('the curtain is closed', () => closeCurtain([scenario]));
      When('I click the mascot', async () => {
        await pass(1);
        fireEvent.click(mascot().drawing);
        await pass(0.1);
      });
      Then('the show starts as the curtain parts', () => expectParting(scenario));
      And('the mascot drops, dizzy', () => expect(mascot().mood).toBe('dizzy'));
    });

    RuleScenario("The mascot can't look until the surprise is out", ({ Given, When, Then }) => {
      let shows: FakeScenario[];
      Given('{int} shows that make the mascot proud', () => {
        const { play } = endlessShow().scenario;
        shows = ['Alpha', 'Beta'].map((name) => fakeScenario({ name, mascot: 'proud', play }));
      });
      When('I start Surprise me', () => closeCurtain(shows, { surprise: true }));
      Then('the mascot is peeking until the sign names the show, then proud', async () => {
        await pass(1.6);
        expect(sign()[0]).toBe('?');
        expect(mascot().mood).toBe('peeking');
        await pass(0.6);
        expect(sign()[0]).not.toBe('?');
        expect(mascot().mood).toBe('proud');
      });
    });

    RuleScenario('The dry line is never the same twice in a row', ({ When, Then }) => {
      const lines: string[] = [];
      When('I start the show {int} times', async (_, times: number) => {
        const { scenario } = endlessShow();
        closeCurtain([scenario]);
        for (let time = 0; time < times; time++) {
          if (time > 0) fireEvent.click(mainButton());
          lines.push(sign()[1]!);
          press('Escape');
        }
        expect(lines).toHaveLength(times);
      });
      Then('no curtain has the line of the one before', () => {
        lines.slice(1).forEach((line, index) => expect(line).not.toBe(lines[index]));
      });
    });

    RuleScenarioOutline('<action> skips to the opening', ({ Given, When, Then }, { action }) => {
      const { scenario } = endlessShow();
      Given('the curtain is closed', async () => {
        closeCurtain([scenario]);
        await pass(0.2);
        expect(isClosed()).toBe(true);
      });
      When('the host uses <action>', async () => {
        if (action === 'a click') fireEvent.click(curtain()!);
        else press(' ');
        await pass(0.1);
      });
      Then('the show starts as the curtain parts', () => expectParting(scenario));
    });

    RuleScenario("A double click on Start doesn't skip", ({ When, Then }) => {
      When('I double-click Start', async () => {
        closeCurtain([endlessShow().scenario]);
        fireEvent.click(curtain()!, { detail: 2 });
        await pass(0.5);
      });
      Then('the curtain is still closed', () => expect(isClosed()).toBe(true));
    });

    // e2e/curtain.spec.ts presses it for real: only there does the curtain hear the same key press.
    RuleScenario("The key press that started the show doesn't skip", ({ When, Then }) => {
      When("I press Enter on the chosen show's ticket", async () => {
        closeCurtain([endlessShow().scenario]);
        const used = new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          cancelable: true,
        });
        used.preventDefault();
        fireEvent(document.body, used);
        await pass(0.5);
      });
      Then('the curtain is still closed', () => expect(isClosed()).toBe(true));
    });

    RuleScenario("The keys that change the music don't skip", ({ Given, When, Then, And }) => {
      const { scenario } = endlessShow();
      Given('the curtain is closed', () => closeCurtain([scenario]));
      When('I press the up arrow, the down arrow and M', async () => {
        for (const key of ['ArrowUp', 'ArrowDown', 'm']) press(key);
        await pass(0.5);
      });
      Then('the curtain is still closed', () => {
        expect(isClosed()).toBe(true);
        expect(scenario.runs).toHaveLength(0);
      });
      And('"♪ off" shows for a second, then goes', async () => {
        expect(screen.getByText('♪ off')).toBeVisible();
        await pass(0.5);
        expect(screen.queryByText('♪ off')).not.toBeInTheDocument();
      });
    });

    RuleScenario('Esc behind the curtain cancels the show', ({ Given, When, Then, And }) => {
      const { scenario } = endlessShow();
      Given('the curtain is closed', () => closeCurtain([scenario]));
      When('I press Esc', () => press('Escape'));
      Then("I'm back to picking a show", onShowsStep);
      And('the show never started', async () => {
        await pass(5);
        expect(scenario.runs).toHaveLength(0);
        onShowsStep();
      });
    });

    RuleScenario(
      'Leaving fullscreen behind the curtain cancels the show',
      ({ Given, When, Then, And }) => {
        const { scenario } = endlessShow();
        Given('the curtain is closed in fullscreen', async () => {
          fakeFullscreen(true);
          await document.documentElement.requestFullscreen();
          closeCurtain([scenario]);
        });
        When('the page leaves fullscreen', () => act(() => document.exitFullscreen()));
        Then("I'm back to picking a show", onShowsStep);
        And('the show never started', async () => {
          await pass(5);
          expect(scenario.runs).toHaveLength(0);
        });
      },
    );

    RuleScenario('Run again starts at once', ({ Given, When, Then }) => {
      const scenario = fakeScenario();
      Given('a show has reached its result', async () => {
        closeCurtain([scenario]);
        await pass(2.6);
        vi.useRealTimers();
        await resultHeading();
      });
      When('I choose "Run again"', () => {
        fireEvent.click(screen.getByRole('button', { name: 'Run again', hidden: true }));
        expect(curtain()).toBeNull();
      });
      Then('the show starts without a curtain', () =>
        waitFor(() => expect(scenario.runs).toHaveLength(2)),
      );
    });

    RuleScenario(
      'With reduced motion the curtain stands still, and for less time',
      ({ Given, When, And, Then }) => {
        const { scenario } = endlessShow();
        Given('the browser asks for reduced motion', () => {
          vi.stubGlobal('matchMedia', (query: string) => ({ matches: /reduce/.test(query) }));
        });
        When('I start the show', () => closeCurtain([scenario]));
        And('{number} seconds have passed', async (_, seconds: number) => {
          await pass(seconds - 0.1);
          expect(isClosed()).toBe(true);
          await pass(0.1);
        });
        Then('the show starts as the curtain parts', () => expectParting(scenario));
      },
    );

    RuleScenario("Screen readers hear the show's name once", ({ When, Then }) => {
      const { scenario } = endlessShow();
      When('I start the show', () => closeCurtain([scenario]));
      Then("the show's name is announced politely, once", async () => {
        // Empty at first: a status only speaks when its text changes.
        expect(announced()).toBe('');
        await pass(1);
        expect(announced()).toBe(scenario.name);
        for (const face of curtain()!.querySelectorAll('[data-face]')) {
          expect(face.closest('[aria-hidden="true"]')).not.toBeNull();
        }
      });
    });
  });

  Rule('The show has the whole window', ({ RuleScenario }) => {
    RuleScenario('Nothing but the scenario is on screen', ({ When, Then, And }) => {
      const { scenario, show } = endlessShow();
      let app: HTMLElement;
      When('the curtain is up', async () => {
        closeCurtain([scenario]);
        await pass(3.6);
        app = document.body.firstElementChild as HTMLElement;
      });
      Then('the scenario fills the whole window', () => {
        const host = app.firstElementChild as HTMLElement;
        const style = getComputedStyle(host);
        expect(style.position).toBe('fixed');
        expect([style.top, style.right, style.bottom, style.left]).toEqual([
          '0px',
          '0px',
          '0px',
          '0px',
        ]);
        expect(host).toContainElement(show()!.stage);
      });
      And('the app draws nothing on top of it', () => {
        expect(app.children).toHaveLength(1);
        expect(app.firstElementChild!.children).toHaveLength(1);
        expect(screen.queryByRole('banner')).not.toBeInTheDocument();
        expect(screen.queryByRole('main')).not.toBeInTheDocument();
      });
      And('the mouse pointer is hidden', () => {
        expect(getComputedStyle(app.firstElementChild!).cursor).toBe('none');
      });
    });
  });

  Rule('Sound follows the mute switch', ({ RuleScenario }) => {
    RuleScenario('A muted show makes no sound', ({ Given, When, Then }) => {
      const outputs = vi.fn();
      let played = false;
      Given('the sound is off', () => {
        storeSettings({ muted: true, lastScenario: null });
        vi.stubGlobal('AudioContext', outputs);
      });
      When('the show plays a sound', async () => {
        const scenario = fakeScenario({
          play: (show) => {
            show.sound.play('splash');
            played = true;
          },
        });
        await startShow(PEOPLE, scenario);
        await resultHeading();
      });
      Then('nothing is heard', () => {
        expect(played).toBe(true);
        expect(outputs).not.toHaveBeenCalled();
      });
    });

    RuleScenario(
      'A drum roll plays behind the curtain, and stops with it',
      ({ Given, When, Then }) => {
        let audio: FakeAudio;
        Given('the sound is on', () => {
          storeSettings({ muted: false, lastScenario: null });
          audio = fakeAudio();
        });
        When('the curtain closes', async () => {
          closeCurtain([endlessShow().scenario]);
          await pass(0.5);
        });
        Then('a drum roll is heard', () => {
          expect(audio.opened).toBe(1);
          expect(audio.started).toBeGreaterThan(20);
        });
        When('I press Esc', () => press('Escape'));
        Then('its sound is over', () => expect(audio.closed).toBe(1));
      },
    );

    RuleScenario(
      'A curtain skipped before the drums come in stays without them',
      ({ Given, When, Then }) => {
        let audio: FakeAudio;
        Given('the sound is on', () => {
          storeSettings({ muted: false, lastScenario: null });
          audio = fakeAudio();
        });
        When('the curtain is skipped at once', async () => {
          closeCurtain([endlessShow().scenario]);
          press(' ');
          await pass(0.5);
        });
        Then('nothing is heard', () => expect(audio.started).toBe(0));
      },
    );

    RuleScenario('A muted curtain makes no sound', ({ Given, When, Then }) => {
      let audio: FakeAudio;
      Given('the sound is off', () => {
        storeSettings({ muted: true, lastScenario: null });
        audio = fakeAudio();
      });
      When('the curtain closes and parts', async () => {
        closeCurtain([endlessShow().scenario]);
        await pass(3.6);
      });
      Then('nothing is heard', () => expect(audio.opened).toBe(0));
    });
  });

  Rule('Music follows the music switch and volume', ({ RuleScenario }) => {
    RuleScenario(
      'With the music off, the show plays its sounds without music',
      ({ Given, When, Then, And }) => {
        let audio: FakeAudio;
        const heard = { music: 0, sound: 0 };
        Given('the sound is on and the music is off', () => {
          storeSettings({ muted: false, music: false, musicVolume: 70, lastScenario: null });
          audio = fakeAudio();
        });
        When('the show plays music and a sound', async () => {
          const scenario = fakeScenario({
            play: (show) => {
              const music = show.sound.music(TUNE);
              for (let beat = 0; beat <= 4; beat += 0.25) music.to(beat, 4);
              heard.music = audio.started;
              show.sound.play('splash');
              heard.sound = audio.started - heard.music;
            },
          });
          await startShow(PEOPLE, scenario);
          await resultHeading();
        });
        Then('the sound is heard', () => {
          expect(heard.sound).toBeGreaterThan(0);
        });
        And("the music isn't", () => {
          expect(heard.music).toBe(0);
        });
      },
    );

    RuleScenario('Music plays at the chosen volume', ({ Given, When, Then }) => {
      let audio: FakeAudio;
      // What feeds the speakers while the show plays; the result adds its own ta-da.
      let levels: number[] = [];
      Given('the music volume is {int}%', (_, volume: number) => {
        storeSettings({ muted: false, music: true, musicVolume: volume, lastScenario: null });
        audio = fakeAudio();
      });
      When('the show plays music', async () => {
        const scenario = fakeScenario({
          play: (show) => {
            show.sound.music(TUNE).to(0, 4);
            levels = audio.outputLevels;
          },
        });
        await startShow(PEOPLE, scenario);
        await resultHeading();
      });
      Then('the music plays at {int}% of its full level', (_, volume: number) => {
        expect(audio.started).toBeGreaterThan(0);
        expect(levels).toHaveLength(1);
        expect(levels[0]).toBeCloseTo((volume / 100) * FULL_LEVEL, 6);
      });
    });

    RuleScenario(
      "The arrow keys change the music's volume during the show",
      ({ Given, When, Then, And }) => {
        let audio: FakeAudio;
        let song: Awaited<ReturnType<typeof startMusicShow>>;
        Given('the music is on, at {int}%', (_, volume: number) => {
          storeSettings({ muted: false, music: true, musicVolume: volume, lastScenario: null });
          audio = fakeAudio();
        });
        When('I press the up arrow during the show', async () => {
          song = await startMusicShow();
          vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
          press('ArrowUp');
        });
        Then('the music plays at {int}% from then on', (_, volume: number) => {
          song.next();
          expect(musicLevel(audio)).toBeCloseTo(volume / 100, 6);
        });
        And('"♪ 75%" shows for a second, then goes', async () => {
          expect(screen.getByText('♪ 75%')).toBeVisible();
          await act(async () => vi.advanceTimersByTime(999));
          expect(screen.getByText('♪ 75%')).toBeVisible();
          await act(async () => vi.advanceTimersByTime(1));
          expect(screen.queryByText('♪ 75%')).not.toBeInTheDocument();
        });
        And('the music is still at {int}% after the show', async (_, volume: number) => {
          vi.useRealTimers();
          press('Escape');
          await waitFor(onShowsStep);
          expect(loadSettings()).toMatchObject({ music: true, musicVolume: volume });
        });
      },
    );

    RuleScenario('M turns the music off and on during the show', ({ Given, When, Then }) => {
      let audio: FakeAudio;
      let song: Awaited<ReturnType<typeof startMusicShow>>;
      Given('the music is on, at {int}%', (_, volume: number) => {
        storeSettings({ muted: false, music: true, musicVolume: volume, lastScenario: null });
        audio = fakeAudio();
      });
      When('I press M during the show', async () => {
        song = await startMusicShow();
        press('m');
      });
      Then('the music goes quiet, and "♪ off" shows', () => {
        song.next();
        expect(musicLevel(audio)).toBe(0);
        expect(screen.getByText('♪ off')).toBeVisible();
      });
      When('I press M again', () => {
        press('M');
      });
      Then('the music plays at {int}% again', (_, volume: number) => {
        song.next();
        expect(musicLevel(audio)).toBeCloseTo(volume / 100, 6);
      });
    });
  });

  Rule('Esc or leaving fullscreen cancels', ({ RuleScenario }) => {
    RuleScenario('Esc cancels the show', ({ Given, When, Then, And }) => {
      const { scenario, show } = endlessShow();
      Given('the show is playing', async () => {
        await startShow(PEOPLE, scenario);
        await waitFor(() => expect(show()).not.toBeNull());
      });
      When('I press Esc', () => currentUser().keyboard('{Escape}'));
      Then("I'm back to picking a show", () => {
        onShowsStep();
        expect(show()!.signal.aborted).toBe(true);
      });
      And('no result is shown', () => {
        expect(screen.queryByText('Sorry for your win')).not.toBeInTheDocument();
      });
    });

    RuleScenario('Leaving fullscreen cancels the show', ({ Given, When, Then, And }) => {
      const { scenario, show } = endlessShow();
      Given('the show is playing in fullscreen', async () => {
        fakeFullscreen(true);
        storeTicked(PEOPLE);
        renderApp({ scenarios: [scenario] });
        await currentUser().click(screen.getByRole('button', { name: 'Fullscreen' }));
        await moveOnToShows();
        await pickShow(scenario.name);
        await waitFor(() => expect(show()).not.toBeNull());
      });
      When('the page leaves fullscreen', () => act(() => document.exitFullscreen()));
      Then("I'm back to picking a show", () => {
        onShowsStep();
        expect(show()!.signal.aborted).toBe(true);
      });
      And('no result is shown', () => {
        expect(screen.queryByText('Sorry for your win')).not.toBeInTheDocument();
      });
    });
  });

  Rule('A broken show still gives a result', ({ RuleScenario }) => {
    RuleScenario('A scenario that fails still leads to the result', ({ Given, When, Then }) => {
      const scenario = fakeScenario({
        play: async () => {
          await Promise.resolve();
          throw new Error('The shark ate the script.');
        },
      });
      const errors = vi.fn();
      Given('a scenario that throws an error mid-show', () => {
        vi.spyOn(console, 'error').mockImplementation(errors);
      });
      When('the show starts', () => startShow(PEOPLE, scenario));
      Then("the result names the app's pick", async () => {
        const { unlucky } = scenario.runs[0]!;
        expect(await resultHeading()).toHaveAccessibleName(`Lucky you, ${unlucky} 🎉`);
        expect(errors).toHaveBeenCalledWith(
          expect.stringContaining(scenario.name),
          expect.any(Error),
        );
      });
    });

    RuleScenario(
      'A scenario that never ends is stopped 35 seconds after the curtain parts',
      ({ Given, When, Then, And }) => {
        const { scenario, show } = endlessShow();
        Given('a scenario that never finishes, behind the curtain', async () => {
          closeCurtain([scenario]);
          await pass(2.6);
        });
        When('the show has run for {int} seconds', async (_, seconds: number) => {
          await act(async () => vi.advanceTimersByTime(seconds * 1000 - 1));
          expect(show()!.signal.aborted).toBe(false);
          await act(async () => vi.advanceTimersByTime(1));
        });
        Then('the scenario is stopped', () => {
          expect(show()!.signal.aborted).toBe(true);
        });
        And("the result names the app's pick", () => {
          const { unlucky } = scenario.runs[0]!;
          expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
            `Lucky you, ${unlucky} 🎉`,
          );
        });
      },
    );
  });
});

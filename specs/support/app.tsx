import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { vi } from 'vitest';
import App from '../../src/App';
import type { Scenario } from '../../src/scenario-kit/contract';
import { onReset } from '../../src/test/reset';

const PEOPLE_KEY = 'luckyyou:v1:people';
const SETTINGS_KEY = 'luckyyou:v1:settings';

/** Names for a team of any size up to 14, in alphabetical order. */
export const TEAM = [
  'Anna',
  'Ben',
  'Carla',
  'Dario',
  'Elena',
  'Fabio',
  'Giulia',
  'Hana',
  'Ivo',
  'Jonas',
  'Kofi',
  'Luca',
  'Marco',
  'Noor',
];

let user: UserEvent = userEvent.setup();
let scenarios: readonly Scenario[] = [];
let curtain = false;

/** Starts the app fresh, on whatever this browser has stored. */
export function renderApp(options: { scenarios?: readonly Scenario[]; curtain?: boolean } = {}) {
  user = userEvent.setup();
  scenarios = options.scenarios ?? [];
  // The curtain takes real seconds, so only the specs about it raise one.
  curtain = options.curtain ?? false;
  return render(<App scenarios={scenarios} curtain={curtain} />);
}

/** Unmounts the app and starts it again on the same storage and scenarios. */
export function reload() {
  cleanup();
  return renderApp({ scenarios, curtain });
}

/** The user-event instance driving the app that renderApp started. */
export function currentUser(): UserEvent {
  return user;
}

/** Writes the people list as a stored entry, before the app starts. */
export function storePeople(entries: unknown[]): void {
  localStorage.setItem(PEOPLE_KEY, JSON.stringify(entries));
}

/** Stores these names, all ticked, plus anyone in `unticked`. */
export function storeTicked(names: readonly string[], unticked: readonly string[] = []): void {
  storePeople([
    ...names.map((name) => ({ name, ticked: true })),
    ...unticked.map((name) => ({ name, ticked: false })),
  ]);
}

export function storeSettings(settings: unknown): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/** Names in quotes, in order: `"Anna", "Ben" and "Carla"` → Anna, Ben, Carla. */
export function quoted(text: string): string[] {
  return [...text.matchAll(/"([^"]*)"/g)].map(([, name]) => name!);
}

/** The field names are typed or pasted into. */
export function addField(): HTMLElement {
  return screen.getByRole('textbox', { name: 'Add a name' });
}

/** Pastes a name, or several, into the add field, exactly as given, and adds them. */
export async function addName(text: string): Promise<void> {
  const field = addField();
  await user.clear(field);
  if (text !== '') {
    await user.click(field);
    await user.paste(text);
  }
  // "Add", or "Add 3" while the field holds several names.
  await user.click(screen.getByRole('button', { name: /^Add( \d+)?$/ }));
}

export async function choose(button: string): Promise<void> {
  await user.click(screen.getByRole('button', { name: button }));
}

/** The result's main button: back to Who's in, for the next job. */
export async function nextJob(): Promise<void> {
  await user.click(screen.getByRole('button', { name: /^Next job/ }));
}

export async function moveOnToShows(): Promise<void> {
  await choose('Next: pick a show');
}

function team() {
  return screen.getByRole('region', { name: 'Team' });
}

/** The names on the list, top to bottom; the add field is its last tile. */
export function listNames(): string[] {
  return within(team())
    .queryAllByRole('listitem')
    .filter((item) => !within(item).queryByRole('textbox'))
    .map((item) => item.textContent ?? '');
}

export function tickBox(name: string): HTMLInputElement {
  return within(team()).getByRole('checkbox', { name }) as HTMLInputElement;
}

export function tickedNames(): string[] {
  return within(team())
    .queryAllByRole('checkbox', { checked: true })
    .map((box) => box.closest('li')?.textContent ?? '');
}

export async function toggle(name: string): Promise<void> {
  await user.click(tickBox(name));
}

/** The message the app shows about the name just typed. */
export function refusal(): string {
  return screen.getByRole('alert').textContent ?? '';
}

/** The card for a show on the "Pick a show" step. */
export function showCard(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

/** The bar along the bottom of a step before the show. */
export function bar(): HTMLElement {
  return screen.getByRole('contentinfo');
}

/** The step's main button: the bar's last. */
export function mainButton(): HTMLElement {
  return within(bar()).getAllByRole('button').at(-1)!;
}

/** Chooses a show on the "Pick a show" step, then presses the main button: it starts, or its Line-up opens. */
export async function pickShow(name: string): Promise<void> {
  await user.click(showCard(name));
  await user.click(mainButton());
}

/** The mascot, before the show, on the curtain or on the result. */
export function mascot() {
  const drawing = document.querySelector<SVGElement>('[data-mascot]')!;
  return {
    mood: drawing.dataset.mood,
    big: drawing.closest<HTMLElement>('[data-big]')?.dataset.big === 'true',
    /** What takes a click: the drawing, not the empty corners round it. */
    drawing: drawing.querySelector(':scope > g')!,
  };
}

/** The names of the show cards on the "Pick a show" step, in order; Surprise me isn't a show. */
export function pickerNames(): string[] {
  return within(screen.getByRole('list', { name: 'Shows' }))
    .queryAllByRole('listitem')
    .filter((item) => !item.hasAttribute('data-surprise'))
    .map((item) => computeName(within(item).getByRole('button')));
}

function computeName(element: HTMLElement): string {
  const id = element.getAttribute('aria-labelledby');
  return (id ? document.getElementById(id)?.textContent : element.textContent) ?? '';
}

/** localStorage as a browser shows it when site data is blocked. */
export function blockStorage(): void {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied for this document.', 'SecurityError');
  });
}

/** localStorage that reads but has no room left to write. */
export function fillStorage(): void {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
  });
}

/**
 * The Fullscreen API as a browser offers it, or doesn't. jsdom has none, so
 * this stands in: entering and leaving update `fullscreenElement` and fire
 * `fullscreenchange`, as browsers do.
 */
export function fakeFullscreen(supported: boolean): void {
  const root = document.documentElement;
  let element: Element | null = null;
  const change = (next: Element | null) => {
    element = next;
    document.dispatchEvent(new Event('fullscreenchange'));
  };
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: supported });
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => element,
  });
  Object.defineProperty(root, 'requestFullscreen', {
    configurable: true,
    value: async () => change(root),
  });
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    value: async () => change(null),
  });
  onReset(() => {
    for (const key of ['fullscreenEnabled', 'fullscreenElement', 'exitFullscreen'] as const) {
      Reflect.deleteProperty(document, key);
    }
    Reflect.deleteProperty(root, 'requestFullscreen');
  });
}

/**
 * Makes every draw from the browser's random source return `value`, so the
 * app's pick is the person at that index in today's list.
 */
export function stubDraws(value: number): void {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    if (array instanceof Uint32Array) array.fill(value);
    return array;
  });
}

/** Ticks `names`, opens the shows step with `scenarios`, and starts the first one. */
export async function startShow(names: readonly string[], ...scenarios: Scenario[]): Promise<void> {
  storeTicked(names, ['Zoe']);
  renderApp({ scenarios });
  await moveOnToShows();
  await pickShow(scenarios[0]!.name);
}

/** The result's heading, once the show is over. */
export function resultHeading(): Promise<HTMLElement> {
  return screen.findByRole('heading', { level: 1, name: /^Lucky you,/ });
}

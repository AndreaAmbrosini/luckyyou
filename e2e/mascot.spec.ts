import { expect, test, type Page } from '@playwright/test';

// "It is only a decoration" and "A first visit has it big, reading along"
// (specs/setup.feature), measured where there is a layout to measure.

const team = [
  ...['Anna', 'Ben', 'Carla', 'Dario', 'Elena', 'Femi', 'Giulia', 'Hana', 'Ivo'],
  ...['Jonas', 'Luca', 'Marco', 'Maria-Elena Ros', 'Noor', 'Omar', 'Pia', 'Quinn', 'Rosa'],
];

const WINDOWS = [
  [1920, 1080],
  [1280, 720],
  [1024, 640],
  [800, 600],
  [640, 360],
  [390, 844],
] as const;

async function open(page: Page, count: number) {
  await page.goto('./');
  await page.evaluate(
    (names) => {
      const people = names.map((name, index) => ({ name, ticked: index < 8 }));
      localStorage.setItem('luckyyou:v1:people', JSON.stringify(people));
    },
    team.slice(0, count),
  );
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
}

/** Every control and line of text in view that the mascot's outline runs over. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const stage = document.querySelector('[data-mascot]')!.closest('[data-big]')!;
    if (!stage.checkVisibility({ visibilityProperty: true })) return [];
    const outline = [...stage.querySelectorAll('path')]
      .filter((path) => path.checkVisibility({ opacityProperty: true }))
      .flatMap((path) => {
        const matrix = path.getScreenCTM()!;
        const length = path.getTotalLength();
        return Array.from({ length: 60 }, (_, index) =>
          path.getPointAtLength((index / 60) * length).matrixTransform(matrix),
        );
      });
    const covers = (element: Element, { left, right, top, bottom }: DOMRect) => {
      let [from, to] = [top, bottom];
      // Only the part in view, inside whatever scrolls round it.
      for (let at = element.parentElement; at; at = at.parentElement) {
        if (getComputedStyle(at).overflowY === 'visible') continue;
        const view = at.getBoundingClientRect();
        [from, to] = [Math.max(from, view.top), Math.min(to, view.bottom)];
      }
      return outline.some(({ x, y }) => x > left && x < right && y > from && y < to);
    };
    const found: string[] = [];
    const walker = document.createTreeWalker(document.querySelector('#root')!, NodeFilter.SHOW_ALL);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node instanceof Element ? node : node.parentElement!;
      if (stage.contains(element) || element.closest('.visually-hidden')) continue;
      const range = document.createRange();
      range.selectNode(node);
      const rects =
        node instanceof Text
          ? [...range.getClientRects()]
          : element.matches('button, input, label')
            ? [element.getBoundingClientRect()]
            : [];
      if (rects.some((rect) => covers(element, rect))) {
        found.push(`${node.nodeName} ${node.textContent}`);
      }
    }
    return found;
  });

test('the mascot covers no control and no word', async ({ page }) => {
  // Every mood and size at once, not on its way there.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of WINDOWS) {
    await page.setViewportSize({ width, height });
    for (const count of [0, 1, 2, 14, 18]) {
      const where = `${count} people at ${width}×${height}`;
      await open(page, count);
      expect.soft(await covered(page), where).toEqual([]);
    }
    await open(page, 8);
    await page.getByRole('button', { name: 'Next: pick a show' }).click();
    for (const show of ['Shark Bait', 'The Race', 'Musical Stools', 'Surprise me']) {
      await page.getByRole('button', { name: show, exact: true }).click();
      expect.soft(await covered(page), `${show} at ${width}×${height}`).toEqual([]);
    }
  }
});

test('its eyes follow the names as they are typed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 0);
  const look = () =>
    page
      .locator('[data-eyes]:has([data-mascot])')
      .evaluate((eyes) => Number(eyes.style.getPropertyValue('--look-x')));
  const field = page.getByRole('textbox', { name: 'Add a name' });
  await field.pressSequentially('A');
  await expect.poll(look).toBeLessThan(-0.2);
  await field.pressSequentially('nna, Ben, Carla, Dario, Elena, Femi, Giulia');
  await expect.poll(look).toBeGreaterThan(0.2);
});

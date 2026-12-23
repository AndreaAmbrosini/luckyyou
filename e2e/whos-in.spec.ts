import { expect, test, type Page } from '@playwright/test';

// "Who's in fits a phone" and "A full team fits without scrolling"
// (specs/setup.feature), measured where there is a layout to measure.

const team = [
  'Alessandra',
  'Ben',
  'Carla',
  'Christopher Lee',
  'Dario',
  'Elena',
  'Femi',
  'Giulia',
  'Hana',
  'Maria-Elena Ros',
  'Maximiliano',
  'Noor',
  'Theo',
  'Zoë',
];

async function open(page: Page, names: readonly string[], width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('./');
  await page.evaluate((each) => {
    const people = each.map((name) => ({ name, ticked: true }));
    localStorage.setItem('luckyyou:v1:people', JSON.stringify(people));
  }, names);
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
}

const region = (page: Page) => page.getByRole('region', { name: 'Team' });

/** Each tile's box, its name's and what stands beside the name. */
const tiles = (page: Page) =>
  region(page).evaluate((team) => {
    const box = (element: Element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    return [...team.querySelectorAll('[data-tile]')].map((tile) => {
      const name = tile.querySelector<HTMLElement>('[dir="auto"]')!;
      const range = document.createRange();
      // Each word in one piece: a word broken over two lines has two boxes.
      const text = name.firstChild!;
      const whole = [...text.textContent!.matchAll(/[^\s-]+/g)].every((word) => {
        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);
        return range.getClientRects().length === 1;
      });
      range.selectNodeContents(name);
      return {
        whole,
        tile: box(tile),
        name: box(range as unknown as Element),
        beside: [box(name.previousElementSibling!), box(tile.querySelector('[data-eyes]')!)],
      };
    });
  });

test("Who's in fits a phone", async ({ page }) => {
  await open(page, team.slice(0, 10), 390, 844);
  const all = await tiles(page);
  expect(new Set(all.map(({ tile }) => Math.round(tile.left))).size).toBe(2);
  for (const { whole, tile, name, beside } of all) {
    expect(whole).toBe(true);
    expect(name.left).toBeGreaterThanOrEqual(tile.left);
    expect(name.right).toBeLessThanOrEqual(tile.right);
    for (const other of beside) {
      const apart =
        name.right <= other.left ||
        other.right <= name.left ||
        name.bottom <= other.top ||
        other.bottom <= name.top;
      expect(apart).toBe(true);
    }
  }

  const field = page.getByRole('textbox', { name: 'Add a name' });
  await field.scrollIntoViewIfNeeded();
  const at = (await field.boundingBox())!;
  const bar = (await page.getByRole('contentinfo').boundingBox())!;
  const header = (await page.getByRole('banner').boundingBox())!;
  expect(at.y).toBeGreaterThanOrEqual(header.y + header.height);
  expect(at.y + at.height).toBeLessThanOrEqual(bar.y);
  expect(bar.y + bar.height).toBeLessThanOrEqual(844.5);
});

test('a team of 13 or 14 fits 1280 by 720 without scrolling', async ({ page }) => {
  for (const count of [13, 14]) {
    await open(page, team.slice(0, count), 1280, 720);
    const all = await tiles(page);
    expect(all).toHaveLength(count);
    expect(all.every(({ whole }) => whole)).toBe(true);
    const room = await region(page).evaluate((each) => each.scrollHeight - each.clientHeight);
    expect(room, `${count} people`).toBeLessThanOrEqual(0);
  }
});

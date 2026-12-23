import { expect, test, type Locator, type Page } from '@playwright/test';

// The steps' frame and Pick a show's wall of tickets (specs/setup.feature),
// measured where there is a layout to measure.

const team = ['Anna', 'Ben', 'Carla', 'Dario', 'Elena', 'Femi', 'Giulia', 'Maria-Elena Ros'];

/** Who's in, then Pick a show with The Race chosen, then its Line-up, looking at each. */
async function walk(page: Page, width: number, height: number, look: () => Promise<void>) {
  await page.setViewportSize({ width, height });
  await page.goto('./');
  await page.evaluate((names) => {
    const people = names.map((name) => ({ name, ticked: true }));
    localStorage.setItem('luckyyou:v1:people', JSON.stringify(people));
  }, team);
  await page.reload();
  await look();
  await page.getByRole('button', { name: 'Next: pick a show' }).click();
  await page.getByRole('button', { name: 'The Race', exact: true }).click();
  await look();
  await page.getByRole('button', { name: 'Next: line up the racers' }).click();
  await look();
}

/** True when everything `row` shows shares one band across: a single row. */
const oneRow = (row: Locator) =>
  row.evaluate((element) => {
    /** Folded away: in something taken out of the row. */
    const folded = (each: Element) => {
      for (let at: Element | null = each; at && at !== element; at = at.parentElement) {
        if (getComputedStyle(at).position === 'absolute') return true;
      }
      return false;
    };
    // Its buttons, and the text and icons in it.
    const shown = [...element.querySelectorAll('button, p, span, svg')].filter((each) => {
      const box = each.getBoundingClientRect();
      return box.width > 1 && box.height > 1 && !folded(each);
    });
    const boxes = shown.map((each) => each.getBoundingClientRect());
    return Math.max(...boxes.map((box) => box.top)) < Math.min(...boxes.map((box) => box.bottom));
  });

test('the header and the bar keep to one row at 800 by 600', async ({ page }) => {
  await walk(page, 800, 600, async () => {
    for (const row of [page.getByRole('banner'), page.getByRole('contentinfo')]) {
      expect(await oneRow(row)).toBe(true);
      const box = (await row.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(800.5);
      // No text under --size-small, no target under --target-min.
      const sizes = await row.evaluate((element) =>
        [...element.querySelectorAll('*')]
          .filter((each) =>
            [...each.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()),
          )
          .filter((each) => each.getBoundingClientRect().width > 1)
          .map((each) => parseFloat(getComputedStyle(each).fontSize)),
      );
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(18);
      for (const button of await row.getByRole('button').all()) {
        const at = (await button.boundingBox())!;
        expect(Math.min(at.width, at.height)).toBeGreaterThanOrEqual(44);
      }
    }
  });
  // Folded, and still read out in full.
  const steps = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
  await expect(steps).toHaveText([/Who's in · 8$/, /Show · The Race$/, /Line-up$/]);
  await expect(page.getByRole('contentinfo').getByRole('button').first()).toHaveAccessibleName(
    'Pick a show',
  );
});

/** Pick a show, with `shows` tickets before Surprise me's: copies of the first make up the number. */
async function openWall(page: Page, width: number, height: number, shows?: number) {
  await page.setViewportSize({ width, height });
  await page.goto('./');
  await page.evaluate((names) => {
    const people = names.map((name) => ({ name, ticked: true }));
    localStorage.setItem('luckyyou:v1:people', JSON.stringify(people));
  }, team);
  await page.reload();
  await page.getByRole('button', { name: 'Next: pick a show' }).click();
  const wall = page.getByRole('list', { name: 'Shows' });
  if (shows) {
    await wall.evaluate((list, shows) => {
      while (list.children.length > shows + 1) list.children[1]!.remove();
      while (list.children.length < shows + 1) {
        list.insertBefore(list.children[1]!.cloneNode(true), list.lastElementChild);
      }
    }, shows);
  }
  return wall;
}

/** Each ticket's box, rounded, and the part of the wall in view. */
const measure = (wall: Locator) =>
  wall.evaluate((list) => {
    const box = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const round = Math.round;
      return { x: round(x), y: round(y), right: round(x + width), bottom: round(y + height) };
    };
    return {
      tickets: [...list.querySelectorAll('button')].map(box),
      view: box(list),
      scrolls: list.scrollHeight > list.clientHeight + 1,
    };
  });

// "Every ticket is in view without scrolling" (specs/setup.feature).
test('every ticket is whole and in view, up to 11 shows and Surprise me', async ({ page }) => {
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
  ] as const) {
    for (const shows of [9, 10, 11]) {
      const where = `${shows} shows at ${width}×${height}`;
      const wall = await openWall(page, width, height, shows);
      const { tickets, view, scrolls } = await measure(wall);
      expect(scrolls, where).toBe(false);
      expect(new Set(tickets.map(({ y }) => y)).size, where).toBe(4);
      expect(
        tickets.filter(({ y }) => y === tickets[0]!.y),
        where,
      ).toHaveLength(3);
      for (const ticket of tickets) expect(ticket.bottom, where).toBeLessThanOrEqual(view.bottom);
      // Surprise me ends the last row, whatever is left of it.
      expect(tickets.at(-1)!.right, where).toBe(tickets[2]!.right);
      // The poster is far bigger than a ticket.
      const poster = (await page.getByRole('main').getByRole('region').boundingBox())!;
      expect(poster.width, where).toBeGreaterThan(2 * (tickets[0]!.right - tickets[0]!.x));
      expect(poster.x + poster.width, where).toBeLessThan(tickets[0]!.x);
    }
    // One row more: it scrolls, and the last row in view is about half cut.
    const { tickets, view, scrolls } = await measure(await openWall(page, width, height, 13));
    expect(scrolls).toBe(true);
    const cut = tickets.find(({ y, bottom }) => y < view.bottom && bottom > view.bottom)!;
    const seen = (view.bottom - cut.y) / (cut.bottom - cut.y);
    expect(seen).toBeGreaterThan(0.35);
    expect(seen).toBeLessThan(0.75);
  }
});

// "A small window has two tickets across" (specs/setup.feature).
test('a small window has two tickets across, all in reach above the bar', async ({ page }) => {
  for (const [width, height] of [
    [800, 600],
    [390, 844],
  ] as const) {
    const where = `${width}×${height}`;
    const wall = await openWall(page, width, height, 11);
    const { tickets } = await measure(wall);
    expect(
      tickets.filter(({ y }) => y === tickets[0]!.y),
      where,
    ).toHaveLength(2);
    const poster = (await page.getByRole('main').getByRole('region').boundingBox())!;
    if (width < 640) expect(poster.y + poster.height, where).toBeLessThanOrEqual(tickets[0]!.y);
    else expect(poster.x + poster.width, where).toBeLessThan(tickets[0]!.x);
    const bar = (await page.getByRole('contentinfo').boundingBox())!;
    expect(bar.y + bar.height, where).toBeLessThanOrEqual(height + 0.5);
    for (const ticket of await wall.getByRole('button').all()) {
      await ticket.evaluate((element) => element.scrollIntoView({ block: 'nearest' }));
      const box = (await ticket.boundingBox())!;
      expect(box.height, where).toBeGreaterThan(80);
      expect(box.y + box.height, where).toBeLessThanOrEqual(bar.y + 0.5);
      expect(box.x + box.width, where).toBeLessThanOrEqual(width + 0.5);
    }
    // The bar stayed put.
    expect((await page.getByRole('contentinfo').boundingBox())!.y, where).toBe(bar.y);
  }
});

// "The keyboard moves between the shows" (specs/setup.feature), on the real wall.
test('the up and down arrows follow the rows', async ({ page }) => {
  const wall = await openWall(page, 1280, 720);
  const tickets = wall.getByRole('button');
  await tickets.nth(1).focus();
  await page.keyboard.press('ArrowDown');
  await expect(tickets.nth(4)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(tickets.nth(1)).toBeFocused();
});

test('a big window shows the steps bigger', async ({ page }) => {
  const rem = () =>
    page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  const sizes: number[] = [];
  for (const [width, height] of [
    [1280, 800],
    [1920, 1080],
    [2560, 1440],
  ] as const) {
    await walk(page, width, height, async () => {
      sizes.push(await rem());
      // Everything still in view.
      const bar = (await page.getByRole('contentinfo').boundingBox())!;
      expect(bar.y + bar.height).toBeLessThanOrEqual(height + 0.5);
    });
  }
  expect(sizes.slice(0, 3)).toEqual([16, 16, 16]);
  expect(sizes[3]).toBeGreaterThan(18);
  expect(sizes[6]).toBeLessThanOrEqual(24);
});

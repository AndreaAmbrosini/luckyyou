import { expect, test, type Page } from '@playwright/test';

// "The key press that started the show doesn't skip" (specs/show.feature) and
// "A double click goes one step" (specs/setup.feature), with real presses.

async function open(page: Page) {
  await page.goto('./');
  await page.evaluate(() => {
    const people = ['Anna', 'Ben', 'Carla'].map((name) => ({ name, ticked: true }));
    localStorage.setItem('luckyyou:v1:people', JSON.stringify(people));
  });
  await page.reload();
}

test('Enter on the chosen ticket starts the show behind its curtain', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Next: pick a show' }).click();
  await page.getByRole('button', { name: 'Shark Bait', exact: true }).click();
  await page.keyboard.press('Enter');
  // Not parted by the same key press.
  await page.waitForTimeout(500);
  await expect(page.locator('[data-curtain]')).toHaveAttribute('data-curtain', 'closed');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-curtain]')).toHaveCount(0, { timeout: 3000 });
});

test('a double click on Next goes one step', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Next: pick a show' }).dblclick();
  await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick a show');
});

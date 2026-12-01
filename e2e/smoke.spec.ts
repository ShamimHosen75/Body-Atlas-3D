import { expect, test } from '@playwright/test';

test.describe('BodyAtlas 3D smoke', () => {
  test.beforeEach(({ page }) => {
    page.on('pageerror', (e) => {
      throw e;
    });
  });

  test('loads a licensed specimen and shows its model-specific tools', async ({ page }) => {
    await page.goto('/#specimen=red-fox');
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Red Fox' }).first()).toBeVisible({ timeout: 60_000 });
    await expect(page).toHaveTitle(/Red Fox/);
  });

  test('shows an honest fact sheet when no model exists', async ({ page }) => {
    await page.goto('/#specimen=tyrannosaurus-rex');
    await expect(page.getByText('Model pending').first()).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('global search finds a structure in another atlas', async ({ page }) => {
    await page.goto('/#specimen=dna-double-helix');
    await expect(page.locator('.search-trigger')).toBeVisible();
    await page.keyboard.press('/');
    await page.keyboard.type('plant cell nucleus');
    await expect(page.locator('.result').first()).toContainText('Nucleus');
  });

  test('atlas explorer lists all nine atlases', async ({ page }) => {
    await page.goto('/#specimen=animal-cell');
    await expect(page.locator('.search-trigger')).toBeVisible();
    await page.keyboard.press('a');
    for (const name of ['Human', 'Dinosaur', 'Animal', 'Marine', 'Insect', 'Avian', 'Reptile', 'Botanical', 'Micro']) {
      await expect(page.locator('.explorer').getByText(new RegExp(name)).first()).toBeVisible();
    }
  });

  test('visual lesson plays, changes chapter and closes', async ({ page }) => {
    await page.goto('/#specimen=human-male&lesson=calf-raise');
    await expect(page.getByRole('heading', { name: 'Calf raise, cut open' })).toBeVisible();
    await expect(page).toHaveURL(/lesson=calf-raise/);
    const heel = page.locator('.lesson-heel b');
    await expect(heel).not.toHaveText('0 mm', { timeout: 10_000 });
    await page.getByRole('button', { name: /Tissue map/ }).click();
    await expect(page.getByRole('heading', { name: 'Split by tissue' })).toBeVisible();
    await expect(page.locator('.lesson-shares li')).toHaveCount(5);
    await page.locator('.lesson-scrub input').fill('69');
    await expect(heel).toHaveText('69 mm');
    await page.keyboard.press('Escape');
    await expect(page.locator('.lesson')).toHaveCount(0);
    await expect(page).not.toHaveURL(/lesson=/);
  });

  test('every module opens its own lesson over the live model', async ({ page }) => {
    await page.goto('/#specimen=animal-cell');
    await page.locator('.lesson-trigger').click();
    await expect(page).toHaveURL(/lesson=module/);
    await expect(page.locator('.module-lesson')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('canvas')).toBeVisible();
    await page.locator('.module-tabs .lesson-tab').nth(2).click();
    await expect(page.locator('.module-tabs .lesson-tab').nth(2)).toHaveClass(/is-on/);
    await page.locator('.module-lesson .lesson-scrub input').fill('60');
    await expect(page.locator('.module-lesson .lesson-heel b')).toHaveText('60%');
    await page.keyboard.press('Escape');
    await expect(page.locator('.module-lesson')).toHaveCount(0);
    await expect(page.locator('.systems, .rail').first()).toBeVisible();
  });

  test('modules without a model get a fact lesson and no fake model', async ({ page }) => {
    await page.goto('/#specimen=tyrannosaurus-rex&lesson=module');
    await expect(page.locator('.fact-lesson')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('.fact-lesson .lesson-tab').last()).toContainText(/Model/);
  });

  test('the explorer offers a lesson on every card', async ({ page }) => {
    await page.goto('/#specimen=animal-cell');
    await expect(page.locator('.search-trigger')).toBeVisible();
    await page.keyboard.press('a');
    const cards = page.locator('.specimen-grid > li');
    await expect(page.locator('.specimen-card-lesson')).toHaveCount(await cards.count());
    await page.locator('.specimen-card-lesson').nth(1).click();
    await expect(page).toHaveURL(/specimen=plant-cell.*lesson=module|lesson=module.*specimen=plant-cell/);
  });
});

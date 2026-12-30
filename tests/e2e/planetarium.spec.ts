import { test, expect } from '@playwright/test';

test.describe('AstroLab School v0.1 planetarium', () => {
  test('loads the 3D scene and lets a student explore worlds', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/AstroLab School/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'AstroLab School' }),
    ).toBeVisible();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
      .toBe(true);

    const canvas = page.locator('canvas.planetarium-canvas');
    await expect(canvas).toBeVisible();
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox?.width).toBeGreaterThan(300);
    expect(canvasBox?.height).toBeGreaterThan(300);
    const hasWebGl2 = await page.evaluate(() => {
      const element = document.querySelector('canvas');
      return element instanceof HTMLCanvasElement && Boolean(element.getContext('webgl2'));
    });
    expect(hasWebGl2).toBe(true);

    await expect(page.locator('.world-button')).toHaveCount(11);
    await expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(
      page.getByRole('heading', { level: 2, name: 'The Solar System' }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);

    // Choose Earth from the keyboard-accessible world list.
    const earthButton = page.getByRole('button', { name: 'Earth', exact: true });
    await earthButton.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 2, name: 'Earth' })).toBeVisible();
    await expect(earthButton).toHaveAttribute('aria-current', 'true');

    const collapsed = await page
      .locator('#info-panel')
      .evaluate((element) => element.classList.contains('is-collapsed'));
    if (collapsed) await page.getByRole('button', { name: 'Show details' }).click();
    await expect(page.locator('#info-body')).toBeVisible();
    await expect(page.locator('#info-facts')).toContainText('12,756 km');
    await expect(page.locator('#info-facts')).toContainText(
      '149.6 million km (1.00 AU)',
    );
    await expect(page.locator('#info-highlight')).toContainText('71%');

    await page.getByRole('button', { name: 'Hide details' }).click();
    await expect(page.locator('#info-body')).toBeHidden();
    await page.getByRole('button', { name: 'Show details' }).click();
    await expect(page.locator('#info-body')).toBeVisible();

    // Give the camera transition time to finish, then verify Earth is framed.
    await expect
      .poll(
        async () => {
          const point = await page.evaluate(() => window.__astrolab?.projectBody('earth'));
          if (!point || !canvasBox) return Number.POSITIVE_INFINITY;
          return Math.hypot(
            point.x - canvasBox.width / 2,
            point.y - canvasBox.height / 2,
          );
        },
        { timeout: 5_000 },
      )
      .toBeLessThan(60);

    // Motion can be paused and resumed without losing the current selection.
    await page.getByRole('button', { name: 'Pause orbital motion' }).click();
    await expect(page.getByRole('button', { name: 'Resume orbital motion' })).toBeVisible();
    expect(await page.evaluate(() => window.__astrolab?.getState().motionOn)).toBe(false);
    await page.getByRole('button', { name: 'Resume orbital motion' }).click();
    expect(await page.evaluate(() => window.__astrolab?.getState().motionOn)).toBe(true);

    // Return to the overview, then pick the Sun by clicking the canvas itself.
    await page.getByRole('button', { name: 'Overview', exact: true }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'The Solar System' }),
    ).toBeVisible();
    // On a phone the expanded card covers the lower half of the scene, so
    // collapse it before interacting with the canvas itself.
    const hideDetails = page.getByRole('button', { name: 'Hide details' });
    if (await hideDetails.isVisible()) await hideDetails.click();
    // Let the camera return to the overview before projecting a world.
    await page.waitForTimeout(1_400);
    await expect
      .poll(
        async () => {
          const point = await page.evaluate(() => window.__astrolab?.projectBody('sun'));
          return point?.y ?? Number.POSITIVE_INFINITY;
        },
        { timeout: 5_000 },
      )
      .toBeLessThan(700);
    const sunPoint = await page.evaluate(() => window.__astrolab?.projectBody('sun'));
    expect(sunPoint).not.toBeNull();
    if (test.info().project.name.startsWith('mobile')) {
      await page.touchscreen.tap(sunPoint!.x, sunPoint!.y);
    } else {
      await page.mouse.click(sunPoint!.x, sunPoint!.y);
    }
    await expect(page.getByRole('heading', { level: 2, name: 'Sun' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sun', exact: true })).toHaveAttribute(
      'aria-current',
      'true',
    );

    expect(errors).toEqual([]);
  });

  test('opens directly at a deep-linked world', async ({ page }) => {
    await page.goto('/#mars');
    await expect(page.getByRole('heading', { level: 2, name: 'Mars' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mars', exact: true })).toHaveAttribute(
      'aria-current',
      'true',
    );
    const facts = page.locator('#info-facts');
    if (
      await page
        .locator('#info-panel')
        .evaluate((element) => element.classList.contains('is-collapsed'))
    ) {
      await page.getByRole('button', { name: 'Show details' }).click();
    }
    await expect(facts).toContainText('6,792 km');
    await expect(facts).toContainText('687 days');
    await expect(facts).toContainText('25.2°');
  });

  test('keeps music opt-in and toggles the generative ambient soundtrack', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });

    const play = page.getByRole('button', { name: 'Play ambient music' });
    await expect(play).toBeVisible();
    await expect(play).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => window.__astrolab?.getState().musicOn)).toBe(false);

    await play.click();
    const pause = page.getByRole('button', { name: 'Pause ambient music' });
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().musicOn))
      .toBe(true);
    await expect
      .poll(
        () => page.evaluate(() => window.__astrolab?.getState().musicAudioState),
        { timeout: 5_000 },
      )
      .toBe('running');

    await pause.click();
    await expect(page.getByRole('button', { name: 'Play ambient music' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(await page.evaluate(() => window.__astrolab?.getState().musicOn)).toBe(false);
    await expect
      .poll(
        () => page.evaluate(() => window.__astrolab?.getState().musicAudioState),
        { timeout: 5_000 },
      )
      .toBe('closed');

    expect(errors).toEqual([]);
  });
});

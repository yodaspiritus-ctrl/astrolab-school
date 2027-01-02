import { test, expect, type Page } from '@playwright/test';

async function lessonRockPosition(page: Page): Promise<number[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.lesson-rock')).map((rock) =>
      Math.round(rock.getBoundingClientRect().left),
    ),
  );
}

test.describe('AstroLab School v0.2 Solar System labs', () => {
  test('loads the 3D scene and lets a student explore worlds', async ({ page }) => {
    // Software WebGL in headless Chromium can take tens of seconds for the
    // first interaction; keep this end-to-end walkthrough generous.
    test.setTimeout(90_000);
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

  test('explores Kepler orbits in the Orbit lab', async ({ page }) => {
    // The shared WebGL sky adds a second context; software rendering is slow.
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#orbit-lab');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(
      page.getByRole('button', { name: 'Orbit lab', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Shape an orbit' }),
    ).toBeVisible();
    await expect(page.locator('canvas.orbit-lab-canvas')).toBeVisible();
    expect(await page.evaluate(() => window.__astrolab?.getState())).toMatchObject({
      mode: 'orbit-lab',
      orbitReady: true,
      orbitPresetId: 'earth',
      orbitA: 1,
      orbitE: 0.017,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);

    // Earth's reference elements and Kepler's third law.
    await expect(page.locator('#orbit-period')).toHaveText('1.00 years');
    await expect(page.locator('#orbit-perihelion')).toHaveText('0.983 AU');
    await expect(page.locator('#orbit-aphelion')).toHaveText('1.017 AU');
    await expect(page.locator('#orbit-kepler')).toHaveText('1.000 = 1.000');
    await expect(
      page.getByRole('button', { name: 'Earth', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');

    // A comet preset stretches the ellipse to e = 0.80.
    await page.getByRole('button', { name: 'Comet', exact: true }).click();
    await expect(page.locator('#orbit-e-value')).toHaveText('0.800');
    await expect(page.locator('#orbit-period')).toHaveText('3.95 years');
    await expect(page.locator('#orbit-perihelion')).toHaveText('0.500 AU');
    await expect(page.locator('#orbit-aphelion')).toHaveText('4.500 AU');
    await expect(page.locator('#orbit-reset')).toHaveText('Reset to Comet');
    await expect(
      page.getByRole('button', { name: 'Comet', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.__astrolab?.getState().orbitPresetId)).toBe(
      'comet',
    );

    // A running simulation changes its live distance readout.
    const firstDistance = await page.locator('#orbit-live-distance').textContent();
    await expect
      .poll(() => page.locator('#orbit-live-distance').textContent(), { timeout: 6_000 })
      .not.toBe(firstDistance);

    // Equal-area wedges can be switched on.
    await page.locator('#orbit-sectors').check();
    expect(await page.evaluate(() => window.__astrolab?.getState().orbitShowSectors)).toBe(
      true,
    );

    // Dragging eccentricity makes the orbit custom while keeping the comet look.
    await page.locator('#orbit-e').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0.500';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#orbit-e-value')).toHaveText('0.500');
    await expect(
      page.getByRole('button', { name: 'Comet', exact: true }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => window.__astrolab?.getState())).toMatchObject({
      orbitPresetId: 'comet',
      orbitE: 0.5,
    });
    await expect(page.locator('#orbit-reset')).toHaveText('Reset to Comet');

    // Reset restores the comet preset.
    await page.getByRole('button', { name: 'Reset to Comet' }).click();
    await expect(page.locator('#orbit-e-value')).toHaveText('0.800');

    // Pausing stops the clock; resuming starts it again.
    await page.getByRole('button', { name: 'Pause orbit simulation' }).click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().motionOn))
      .toBe(false);
    const pausedDistance = await page.locator('#orbit-live-distance').textContent();
    await page.waitForTimeout(500);
    expect(await page.locator('#orbit-live-distance').textContent()).toBe(pausedDistance);
    await page.getByRole('button', { name: 'Resume orbit simulation' }).click();
    expect(await page.evaluate(() => window.__astrolab?.getState().motionOn)).toBe(true);

    // Switching back keeps the planetarium available.
    await page.getByRole('button', { name: 'Planetarium', exact: true }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'The Solar System' }),
    ).toBeVisible();
    await expect(page.locator('canvas.planetarium-canvas')).toBeVisible();
    expect(await page.evaluate(() => window.__astrolab?.getState().mode)).toBe(
      'planetarium',
    );
    expect(errors).toEqual([]);
  });

  test('explores Moon phases and the view from Earth', async ({ page }) => {
    // The shared WebGL sky adds a second context; software rendering is slow.
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#moon-phases');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(
      page.getByRole('button', { name: 'Moon phases', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Phases of the Moon' }),
    ).toBeVisible();
    await expect(page.locator('canvas.moon-lab-canvas')).toBeVisible();
    expect(await page.evaluate(() => window.__astrolab?.getState())).toMatchObject({
      mode: 'moon-phases',
      moonReady: true,
    });

    // The cycle auto-advances when motion is enabled.
    const startDay = await page.evaluate(
      () => window.__astrolab?.getState().moonDay ?? 0,
    );
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().moonDay ?? 0), {
        timeout: 6_000,
      })
      .not.toBe(startDay);

    // Jumping to a principal phase pauses the cycle for inspection.
    await page.getByRole('button', { name: 'Full', exact: true }).click();
    await expect(page.locator('#moon-phase-name')).toHaveText('Full Moon');
    await expect(page.locator('#moon-illumination')).toHaveText('100% illuminated');
    await expect(page.locator('#moon-day')).toHaveValue('14.77');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().motionOn))
      .toBe(false);
    await expect(
      page.getByRole('button', { name: 'Resume lunar cycle' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'First quarter', exact: true }).click();
    await expect(page.locator('#moon-phase-name')).toHaveText('First Quarter');
    await expect(page.locator('#moon-illumination')).toHaveText('50% illuminated');

    // The slider supports manual exploration of the month.
    await page.locator('#moon-day').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '22.15';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#moon-phase-name')).toHaveText('Last Quarter');
    await expect(page.locator('#moon-illumination')).toHaveText('50% illuminated');

    // Resume the lunar cycle and confirm the day advances again.
    await page.getByRole('button', { name: 'Resume lunar cycle' }).click();
    await expect(page.getByRole('button', { name: 'Pause lunar cycle' })).toBeVisible();
    expect(await page.evaluate(() => window.__astrolab?.getState().motionOn)).toBe(true);
    const resumedDay = await page.evaluate(() => window.__astrolab?.getState().moonDay ?? 0);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().moonDay ?? 0), {
        timeout: 6_000,
      })
      .not.toBe(resumedDay);

    // The 3D planetarium is still one click away.
    await page.getByRole('button', { name: 'Planetarium', exact: true }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'The Solar System' }),
    ).toBeVisible();
    await expect(page.locator('canvas.planetarium-canvas')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('switches between overview simulation speed and real-time pace', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#orbit-lab');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    const timeNav = page.getByRole('group', { name: 'Time scale' });
    const simulation = timeNav.getByRole('button', { name: 'Simulation', exact: true });
    const realTime = timeNav.getByRole('button', { name: 'Real time', exact: true });
    await expect(simulation).toHaveAttribute('aria-pressed', 'true');
    await expect(realTime).toHaveAttribute('aria-pressed', 'false');

    // A comet has a large excursion, so fast simulation is easy to observe.
    await page.getByRole('button', { name: 'Comet', exact: true }).click();
    const simulationStart = await page.locator('#orbit-live-distance').textContent();
    await expect
      .poll(() => page.locator('#orbit-live-distance').textContent(), { timeout: 6_000 })
      .not.toBe(simulationStart);

    // Real time advances at one physical second per second: the rounded
    // distance readout barely changes over a short pause.
    await realTime.click();
    await expect(realTime).toHaveAttribute('aria-pressed', 'true');
    await expect(simulation).toHaveAttribute('aria-pressed', 'false');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().timeMode))
      .toBe('real');
    // In real time the comet moves only a tiny fraction of a pixel per second,
    // while the 3-decimal AU readout can still round to the next unit when a
    // slow headless frame lands on the boundary. Give the lab one readout
    // cycle to flush the last accelerated position, then compare the numeric
    // change over two seconds instead of demanding an identical rounded string.
    await page.waitForTimeout(800);
    const realStart = await page.locator('#orbit-live-distance').textContent();
    await page.waitForTimeout(2_000);
    const realEnd = await page.locator('#orbit-live-distance').textContent();
    const parseAu = (text: string | null): number => Number.parseFloat((text ?? '0').replace(' AU', ''));
    expect(Math.abs(parseAu(realEnd) - parseAu(realStart))).toBeLessThanOrEqual(0.001);

    await simulation.click();
    await expect(simulation).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.__astrolab?.getState().timeMode)).toBe(
      'simulation',
    );
    await expect
      .poll(() => page.locator('#orbit-live-distance').textContent(), { timeout: 6_000 })
      .not.toBe(realEnd);

    // The time scale is global and also governs the Moon-phase cycle.
    await page.getByRole('button', { name: 'Moon phases', exact: true }).click();
    await page.getByRole('button', { name: 'Full', exact: true }).click();
    await realTime.click();
    await page.getByRole('button', { name: 'Resume lunar cycle' }).click();
    const realDayStart = await page.evaluate(
      () => window.__astrolab?.getState().moonDay ?? 0,
    );
    await page.waitForTimeout(700);
    const realDayEnd = await page.evaluate(
      () => window.__astrolab?.getState().moonDay ?? 0,
    );
    expect(Math.abs(realDayEnd - realDayStart)).toBeLessThan(0.001);

    await simulation.click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().moonDay ?? 0), {
        timeout: 6_000,
      })
      .not.toBe(realDayEnd);
    expect(errors).toEqual([]);
  });

  test('keeps the star field alive with a quiet distant meteor', async ({ page }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
      .toBe(true);
    const initial = await page.evaluate(() => window.__astrolab?.getStarFieldState());
    expect(initial).not.toBeNull();
    expect(initial?.activeMeteors ?? 0).toBeLessThanOrEqual(2);
    await expect
      .poll(
        async () =>
          (await page.evaluate(() => window.__astrolab?.getStarFieldState()?.timeSeconds)) ??
          0,
        { timeout: 8_000 },
      )
      .toBeGreaterThan(initial?.timeSeconds ?? 0);

    // Meteors are sparse by design; the debug hook releases one for the check.
    expect(await page.evaluate(() => window.__astrolab?.spawnMeteor())).toBe(true);
    const spawned = await page.evaluate(() => window.__astrolab?.getStarFieldState());
    expect(spawned?.activeMeteors ?? 0).toBeGreaterThanOrEqual(1);
    expect(spawned?.activeMeteors ?? 0).toBeLessThanOrEqual(2);
    expect(spawned?.meteorsSpawned ?? 0).toBeGreaterThanOrEqual(1);

    // Pausing the orbital clock also freezes the star field and its meteors.
    await page.getByRole('button', { name: 'Pause orbital motion' }).click();
    await page.waitForTimeout(250);
    const pausedStart = await page.evaluate(() =>
      window.__astrolab?.getStarFieldState(),
    );
    await page.waitForTimeout(500);
    const pausedEnd = await page.evaluate(() =>
      window.__astrolab?.getStarFieldState(),
    );
    expect(pausedEnd?.timeSeconds).toBe(pausedStart?.timeSeconds);

    await page.getByRole('button', { name: 'Resume orbital motion' }).click();
    await expect
      .poll(
        async () =>
          (await page.evaluate(() => window.__astrolab?.getStarFieldState()?.timeSeconds)) ??
          0,
        { timeout: 6_000 },
      )
      .toBeGreaterThan(pausedEnd?.timeSeconds ?? 0);
    expect(errors).toEqual([]);
  });
});
test.describe('AstroLab School mini-lessons', () => {
  test('guides a learner through the Moon lesson, into the lab, and saves progress', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(
      page.getByRole('button', { name: 'Lessons', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Astronomy, one idea at a time' }),
    ).toBeVisible();
    await expect(page.locator('.lesson-progress-stat--lessons .lesson-progress-value')).toContainText(
      /0\s+of\s+\d+\s+lessons?\s+complete/,
    );
    await expect(page.locator('.lesson-card')).toHaveCount(10);

    await page
      .getByRole('button', { name: /Why does the Moon change shape\?/ })
      .click();
    await expect(page).toHaveURL(/#lesson-moon-phases$/);
    await expect(page.locator('#lesson-title')).toHaveText(
      'Why does the Moon change shape?',
    );
    await expect(page.locator('#lesson-panel .lesson-step.is-current')).toContainText(
      'Goal',
    );

    await page.getByRole('button', { name: 'Start with the idea' }).click();
    await expect(page.locator('#lesson-panel .lesson-step.is-current')).toContainText(
      'Idea',
    );
    await page.getByRole('button', { name: 'Try it in the lab' }).click();
    await expect(page.locator('#lesson-panel .lesson-step.is-current')).toContainText(
      'Try it',
    );
    await page.getByRole('button', { name: 'Open Moon lab' }).click();

    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('moon-phases');
    expect(await page.evaluate(() => window.__astrolab?.getState().motionOn)).toBe(false);
    expect(
      await page.evaluate(() => window.__astrolab?.getState().moonDay),
    ).toBeCloseTo(7.38, 2);
    await expect(page.locator('#moon-phase-name')).toHaveText('First Quarter');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Phases of the Moon' }),
    ).toBeVisible();

    // The Lessons tab brings the learner back to the same step.
    await page.getByRole('button', { name: 'Lessons', exact: true }).click();
    await expect(page).toHaveURL(/#lesson-moon-phases$/);
    await expect(page.locator('#lesson-panel .lesson-step.is-current')).toContainText(
      'Try it',
    );
    await expect(page.getByRole('button', { name: 'Reopen Moon lab' })).toBeVisible();

    await page.getByRole('button', { name: 'Check what you noticed' }).click();
    await expect(page.locator('.lesson-check-count')).toContainText('Question 1 of 3');

    // A wrong answer is low-stakes: it explains and lets the learner try again.
    await page
      .getByRole('button', {
        name: 'It gives off its own light that fades and grows.',
        exact: true,
      })
      .click();
    await expect(page.locator('.lesson-feedback')).toContainText('Not quite yet.');
    expect(
      await page.evaluate(() => window.__astrolab?.getState().lessonsCompleted),
    ).toBe(0);

    await page
      .getByRole('button', {
        name: 'We see part of the Moon’s sun-lit half.',
        exact: true,
      })
      .click();
    await expect(page.locator('.lesson-feedback')).toContainText('Correct.');
    await page.getByRole('button', { name: 'Next question' }).click();
    await expect(page.locator('.lesson-check-count')).toContainText('Question 2 of 3');
    await page
      .getByRole('button', { name: 'Between Earth and the Sun.', exact: true })
      .click();
    await page.getByRole('button', { name: 'Next question' }).click();
    await expect(page.locator('.lesson-check-count')).toContainText('Question 3 of 3');
    await page
      .getByRole('button', {
        name: 'Our changing view of the Moon’s sun-lit half as it orbits Earth.',
        exact: true,
      })
      .click();
    await page.getByRole('button', { name: 'Finish lesson' }).click();
    await expect(
      page.getByRole('heading', { level: 3, name: 'Lesson complete' }),
    ).toBeVisible();
    await expect(page.locator('.achievement-unlock')).toContainText('Badge unlocked');
    await expect(page.locator('.achievement-unlock')).toContainText('First steps');
    expect(
      await page.evaluate(() => window.__astrolab?.getState().lessonsCompleted),
    ).toBe(1);

    await page.getByRole('button', { name: 'Back to lessons' }).click();
    await expect(page.locator('.lesson-progress-stat--lessons .lesson-progress-value')).toContainText(
      /1\s+of\s+\d+\s+lessons?\s+complete/,
    );
    await expect(page.locator('.lesson-progress-overall strong')).toHaveText('8%');
    await expect(
      page.locator('.lesson-progress-stat--quizzes .lesson-progress-value'),
    ).toContainText('0 of 3 passed');
    await expect(
      page.locator('.lesson-progress-stat--streak .lesson-progress-value'),
    ).toContainText(/^1\s+day$/);
    await expect(page.locator('#achievements-title')).toHaveText('Achievements');
    await expect(page.locator('.achievement-card')).toHaveCount(10);
    await expect(page.locator('.achievements-section .lesson-section-note')).toHaveText(
      '1 of 10 earned',
    );
    await expect(page.locator('.achievement-card.is-earned')).toHaveCount(1);
    await expect(
      page.locator('.achievement-card.is-earned .achievement-title'),
    ).toHaveText('First steps');
    await expect(page.locator('.lesson-card.is-complete .lesson-status')).toHaveText(
      'Completed',
    );

    // Progress lives in this browser and survives a reload.
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.lesson-progress-stat--lessons .lesson-progress-value')).toContainText(
      /1\s+of\s+\d+\s+lessons?\s+complete/,
    );
    await expect(page.locator('.lesson-progress-overall strong')).toHaveText('8%');
    await expect(
      page.locator('.lesson-progress-stat--streak .lesson-progress-value'),
    ).toContainText(/^1\s+day$/);
    await expect(page.locator('.achievements-section .lesson-section-note')).toHaveText(
      '1 of 10 earned',
    );
    await expect(page.locator('.lesson-card.is-complete .lesson-status')).toHaveText(
      'Completed',
    );

    expect(errors).toEqual([]);
  });

  test('opens the eclipse and Kepler lessons with their lab tasks ready', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.lesson-card')).toHaveCount(10);

    // Solar eclipse lesson from the hub.
    await page
      .getByRole('button', { name: /When the Moon covers the Sun/ })
      .click();
    await expect(page).toHaveURL(/#lesson-solar-eclipses$/);
    await page.getByRole('button', { name: 'Start with the idea' }).click();
    await page.getByRole('button', { name: 'Try it in the lab' }).click();
    await expect(page.locator('.lesson-lab-note')).toContainText('Solar mode');
    await page.getByRole('button', { name: 'Open Eclipse lab' }).click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('eclipses');
    expect(
      await page.evaluate(() => {
        const state = window.__astrolab?.getState();
        return {
          kind: state?.eclipseKind,
          node: state?.eclipseNodeDeg,
          inclination: state?.eclipseInclinationDeg,
        };
      }),
    ).toEqual({ kind: 'solar', node: 0, inclination: 5.1 });
    await expect(page.locator('#eclipse-result')).toHaveText('Annular solar eclipse');

    // Lunar eclipse lesson opens the same lab in Lunar mode.
    await page.evaluate(() => window.__astrolab?.openLesson('lunar-eclipses'));
    await expect(page.locator('#lesson-title')).toHaveText('Why not every full moon?');
    await page.getByRole('button', { name: 'Start with the idea' }).click();
    await page.getByRole('button', { name: 'Try it in the lab' }).click();
    await expect(page.locator('.lesson-lab-note')).toContainText('Lunar mode');
    await page.getByRole('button', { name: 'Open Eclipse lab' }).click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().eclipseKind))
      .toBe('lunar');
    await expect(page.locator('#eclipse-result')).toHaveText('Total lunar eclipse');

    // Kepler's second law: Comet preset, wedges on, simulation running.
    await page.evaluate(() => window.__astrolab?.openLesson('kepler-second-law'));
    await page.getByRole('button', { name: 'Start with the idea' }).click();
    await page.getByRole('button', { name: 'Try it in the lab' }).click();
    await expect(page.locator('.lesson-lab-note')).toContainText('equal-area wedges');
    await page.getByRole('button', { name: 'Open Orbit lab' }).click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('orbit-lab');
    expect(
      await page.evaluate(() => {
        const state = window.__astrolab?.getState();
        return {
          preset: state?.orbitPresetId,
          sectors: state?.orbitShowSectors,
          motion: state?.motionOn,
        };
      }),
    ).toEqual({ preset: 'comet', sectors: true, motion: true });
    await expect(page.locator('#orbit-sectors')).toBeChecked();
    const distanceAtStart = await page.locator('#orbit-live-distance').textContent();
    await expect
      .poll(() => page.locator('#orbit-live-distance').textContent(), { timeout: 6_000 })
      .not.toBe(distanceAtStart);

    // Kepler's first law reuses Orbit lab but pauses the comet and hides wedges.
    await page.evaluate(() => window.__astrolab?.openLesson('kepler-first-law'));
    await page.getByRole('button', { name: 'Start with the idea' }).click();
    await page.getByRole('button', { name: 'Try it in the lab' }).click();
    await page.getByRole('button', { name: 'Open Orbit lab' }).click();
    expect(
      await page.evaluate(() => {
        const state = window.__astrolab?.getState();
        return {
          preset: state?.orbitPresetId,
          sectors: state?.orbitShowSectors,
          motion: state?.motionOn,
        };
      }),
    ).toEqual({ preset: 'comet', sectors: false, motion: false });
    await expect(page.locator('#orbit-sectors')).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Resume orbit simulation' })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('opens the Kepler third law and planetarium lessons with their tasks ready', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.lesson-card')).toHaveCount(10);

    const openTask = async (lessonId: string, labLabel: string): Promise<void> => {
      await page.evaluate((id) => window.__astrolab?.openLesson(id), lessonId);
      await page.getByRole('button', { name: 'Start with the idea' }).click();
      await page.getByRole('button', { name: 'Try it in the lab' }).click();
      await page.getByRole('button', { name: `Open ${labLabel}`, exact: true }).click();
      // The Lessons window now dissolves before the lab settles into view.
      await expect(page.locator('#lesson-frame')).toBeHidden();
    };
    const labState = () =>
      page.evaluate(() => {
        const state = window.__astrolab?.getState();
        return {
          mode: state?.mode,
          selected: state?.selected,
          preset: state?.orbitPresetId,
          sectors: state?.orbitShowSectors,
          motion: state?.motionOn,
        };
      });

    // Kepler's third law: paused Earth preset with the T² = a³ check ready.
    await openTask('kepler-third-law', 'Orbit lab');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('orbit-lab');
    expect(await labState()).toMatchObject({
      preset: 'earth',
      sectors: false,
      motion: false,
    });
    await expect(page.locator('#orbit-kepler')).toHaveText('1.000 = 1.000');

    // A tour and the scale lesson open the planetarium paused on the overview.
    for (const lessonId of ['solar-system-tour', 'solar-system-scale']) {
      await openTask(lessonId, 'Planetarium');
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
        .toBe('planetarium');
      expect(await labState()).toMatchObject({
        selected: 'overview',
        motion: false,
      });
      await expect(
        page.getByRole('heading', { level: 2, name: 'The Solar System' }),
      ).toBeVisible();
    }

    // Earth's day/year lesson opens focused on Earth with motion running.
    await openTask('earth-day-year-tilt', 'Planetarium');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().selected))
      .toBe('earth');
    expect(await labState()).toMatchObject({ mode: 'planetarium', motion: true });
    await expect(page.getByRole('heading', { level: 2, name: 'Earth' })).toBeVisible();
    await expect(page.locator('#info-facts')).toContainText('Rotation period');
    await expect(page.locator('#info-facts')).toContainText('23.4°');

    // The planet-family lesson opens paused on Jupiter.
    await openTask('rocky-and-giant-planets', 'Planetarium');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().selected))
      .toBe('jupiter');
    expect(await labState()).toMatchObject({ motion: false });
    await expect(page.getByRole('heading', { level: 2, name: 'Jupiter' })).toBeVisible();

    expect(errors).toEqual([]);
  });

});

test.describe('AstroLab School unit quizzes', () => {
  test('takes a unit quiz, reviews answers, retries, and keeps the best score', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.lesson-card')).toHaveCount(10);
    await expect(page.locator('.quiz-card')).toHaveCount(3);
    await expect(page.locator('.quiz-section')).toContainText('0 of 3 tried');
    await expect(page.locator('[data-quiz-id="moon-and-eclipses"]')).toHaveAttribute(
      'aria-label',
      'Quiz 1: Moon and eclipses — Not tried yet',
    );

    await page.locator('[data-quiz-id="moon-and-eclipses"]').click();
    await expect(page).toHaveURL(/#quiz-moon-and-eclipses$/);
    await expect(page.locator('#quiz-title')).toHaveText('Moon and eclipses');
    await expect(page.locator('.quiz-question')).toHaveCount(5);
    const submit = page.locator('[data-action="submit-quiz"]');
    await expect(submit).toBeDisabled();
    await expect(page.locator('[data-quiz-progress]')).toHaveText('Answered 0 of 5');

    const option = (question: number, answer: number) =>
      page.locator(
        `[data-action="quiz-answer"][data-question-index="${question}"][data-option-index="${answer}"]`,
      );

    // An answer can be changed before the quiz is checked.
    await option(0, 2).click();
    await expect(option(0, 2)).toHaveAttribute('aria-pressed', 'true');
    await option(0, 1).click();
    await expect(option(0, 1)).toHaveAttribute('aria-pressed', 'true');
    await expect(option(0, 2)).toHaveAttribute('aria-pressed', 'false');

    // First attempt: four correct answers and one mistake.
    for (const [question, answer] of [
      [1, 0],
      [2, 2],
      [3, 1],
      [4, 0],
    ]) {
      await option(question!, answer!).click();
    }
    await expect(page.locator('[data-quiz-progress]')).toHaveText('All 5 answered');
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.locator('.quiz-score strong')).toHaveText('4');
    await expect(page.locator('.quiz-results-title')).toHaveText('So close!');
    await expect(page.locator('.quiz-review-item.is-wrong')).toHaveCount(1);
    await expect(page.locator('.quiz-review-item.is-correct')).toHaveCount(4);
    await expect(page.locator('.quiz-review-answer--correct')).toContainText(
      'Correct answer',
    );
    await expect(page.locator('.quiz-result-note')).toContainText('Best score: 4 of 5');
    await expect(page.locator('.quiz-result-note')).toContainText('1 attempt');

    // Try again starts a blank attempt but keeps the saved score.
    await page.locator('[data-action="retry-quiz"]').click();
    await expect(page.locator('.quiz-questions')).toBeVisible();
    await expect(submit).toBeDisabled();
    await expect(page.locator('.quiz-option.is-selected')).toHaveCount(0);
    await expect(page.locator('[data-quiz-progress]')).toHaveText('Answered 0 of 5');

    for (const [question, answer] of [
      [0, 1],
      [1, 0],
      [2, 2],
      [3, 1],
      [4, 1],
    ]) {
      await option(question!, answer!).click();
    }
    await submit.click();
    await expect(page.locator('.quiz-score strong')).toHaveText('5');
    await expect(page.locator('.quiz-results-title')).toHaveText('Perfect score!');
    await expect(page.locator('.achievement-unlock')).toContainText('Perfect score');
    await expect(page.locator('.quiz-result-note')).toContainText('Best score: 5 of 5');
    await expect(page.locator('.quiz-result-note')).toContainText('2 attempts');
    await expect(page.locator('.quiz-review-item.is-wrong')).toHaveCount(0);

    await page
      .locator('.lesson-stage--quiz .lesson-actions [data-action="open-hub"]')
      .click();
    await expect(page).toHaveURL(/#lessons$/);
    await expect(page.locator('.quiz-section')).toContainText('1 of 3 tried');
    await expect(page.locator('.lesson-progress-overall strong')).toHaveText('8%');
    await expect(
      page.locator('.lesson-progress-stat--quizzes .lesson-progress-value'),
    ).toContainText('1 of 3 passed');
    await expect(
      page.locator('.lesson-progress-stat--streak .lesson-progress-value'),
    ).toContainText(/^1\s+day$/);
    await expect(page.locator('.achievements-section .lesson-section-note')).toHaveText(
      '1 of 10 earned',
    );
    await expect(
      page.locator('.achievement-card.is-earned .achievement-title'),
    ).toHaveText('Perfect score');
    const quizCard = page.locator('[data-quiz-id="moon-and-eclipses"]');
    await expect(quizCard).toHaveAttribute(
      'aria-label',
      'Quiz 1: Moon and eclipses — Best: 5 of 5 — perfect',
    );
    await expect(quizCard.locator('.quiz-status')).toHaveText('Best: 5 of 5 — perfect');
    await expect(
      page.locator('[data-quiz-id="orbits-and-kepler"] .quiz-status'),
    ).toHaveText('Not tried yet');

    // Best score and attempt count persist after a reload.
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(quizCard.locator('.quiz-status')).toHaveText('Best: 5 of 5 — perfect');
    await expect(page.locator('.quiz-section')).toContainText('1 of 3 tried');

    // A deep link to an attempted quiz reopens its results.
    await page.goto('/#quiz-moon-and-eclipses');
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.quiz-result')).toBeVisible();
    await expect(page.locator('.quiz-score strong')).toHaveText('5');

    // An unattempted quiz deep link opens a blank quiz.
    await page.goto('/#quiz-orbits-and-kepler');
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.quiz-questions')).toBeVisible();
    await expect(page.locator('#quiz-title')).toHaveText('Orbits and Kepler');
    await expect(submit).toBeDisabled();

    // Taking quizzes does not change lesson completion.
    await page.locator('.lesson-back').click();
    await expect(page.locator('.lesson-progress-stat--lessons .lesson-progress-value')).toContainText(
      /0\s+of\s+10\s+lessons?\s+complete/,
    );

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School learning progress', () => {
  test('summarizes lessons, quizzes, and streaks, then resets after confirmation', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await page.evaluate(() => {
      const dayKey = (offset: number) => {
        const date = new Date();
        const shifted = new Date(
          date.getFullYear(),
          date.getMonth(),
          date.getDate() + offset,
        );
        const pad = (value: number) => String(value).padStart(2, '0');
        return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}-${pad(shifted.getDate())}`;
      };
      localStorage.setItem(
        'astrolab-school.lesson-progress.v1',
        JSON.stringify({
          version: 1,
          lessons: {
            'moon-phases': {
              solved: {
                'moon-phases-q1': 1,
                'moon-phases-q2': 0,
                'moon-phases-q3': 2,
              },
            },
            'solar-eclipses': {
              solved: {
                'solar-eclipses-q1': 0,
                'solar-eclipses-q2': 0,
                'solar-eclipses-q3': 2,
              },
            },
            'lunar-eclipses': {
              solved: {
                'lunar-eclipses-q1': 1,
                'lunar-eclipses-q2': 1,
                'lunar-eclipses-q3': 2,
              },
            },
          },
        }),
      );
      localStorage.setItem(
        'astrolab-school.quiz-progress.v1',
        JSON.stringify({
          version: 1,
          quizzes: {
            'moon-and-eclipses': {
              bestScore: 5,
              attempts: 2,
              lastAnswers: [1, 0, 2, 1, 1],
            },
            'orbits-and-kepler': {
              bestScore: 4,
              attempts: 1,
              lastAnswers: [1, 1, 1, 1, 0],
            },
          },
        }),
      );
      localStorage.setItem(
        'astrolab-school.activity-progress.v1',
        JSON.stringify({
          version: 1,
          activeDays: [dayKey(-2), dayKey(-1), dayKey(0)],
        }),
      );
    });
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });

    await expect(page.locator('.lesson-progress-overall strong')).toHaveText('31%');
    await expect(
      page.locator('.lesson-progress-track--overall'),
    ).toHaveAttribute('aria-valuenow', '31');
    await expect(
      page.locator('.lesson-progress-stat--lessons .lesson-progress-value'),
    ).toContainText('3 of 10 lessons complete');
    await expect(
      page.locator('.lesson-progress-stat--lessons .lesson-progress-detail'),
    ).toHaveText('30% done');
    await expect(
      page.locator('.lesson-progress-stat--quizzes .lesson-progress-value'),
    ).toContainText('1 of 3 passed');
    await expect(page.locator('.lesson-progress-stat--quizzes .lesson-progress-detail')).toHaveText(
      '2 of 3 tried',
    );
    await expect(
      page.locator('.lesson-progress-stat--streak .lesson-progress-value'),
    ).toContainText(/^3\s+days$/);
    await expect(page.locator('.lesson-progress-stat--streak .lesson-progress-detail')).toHaveText(
      'Best streak: 3 days',
    );
    await expect(page.locator('.lesson-progress-summary')).toContainText(
      'Saved only in this browser. No account or tracking.',
    );
    await expect(page.locator('#achievements-title')).toHaveText('Achievements');
    await expect(page.locator('.achievement-card')).toHaveCount(10);
    await expect(page.locator('.achievements-section .lesson-section-note')).toHaveText(
      '4 of 10 earned',
    );
    await expect(page.locator('.achievement-card.is-earned')).toHaveCount(4);
    await expect(
      page.locator('.achievement-card.is-earned .achievement-title'),
    ).toHaveText([
      'First steps',
      'Perfect score',
      'Moon and eclipses mastery',
      'Three-day streak',
    ]);

    // Resetting needs an explicit second click, and Cancel keeps everything.
    const reset = page.getByRole('button', { name: 'Reset progress', exact: true });
    await reset.click();
    await expect(page.locator('.lesson-progress-confirm')).toContainText(
      'Reset all lessons, quizzes, and streak data?',
    );
    expect(
      await page.evaluate(() => localStorage.getItem('astrolab-school.lesson-progress.v1')),
    ).not.toBeNull();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.locator('.lesson-progress-confirm')).toHaveCount(0);
    expect(
      await page.evaluate(() => localStorage.getItem('astrolab-school.quiz-progress.v1')),
    ).not.toBeNull();

    await reset.click();
    await page.getByRole('button', { name: 'Reset everything', exact: true }).click();
    await expect(page.locator('.lesson-progress-overall strong')).toHaveText('0%');
    await expect(
      page.locator('.lesson-progress-stat--lessons .lesson-progress-value'),
    ).toContainText('0 of 10 lessons complete');
    await expect(
      page.locator('.lesson-progress-stat--quizzes .lesson-progress-value'),
    ).toContainText('0 of 3 passed');
    await expect(
      page.locator('.lesson-progress-stat--streak .lesson-progress-value'),
    ).toContainText(/^0\s+days$/);
    await expect(page.locator('.achievements-section .lesson-section-note')).toHaveText(
      '0 of 10 earned',
    );
    await expect(page.locator('.achievement-card.is-earned')).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        [
          'astrolab-school.lesson-progress.v1',
          'astrolab-school.quiz-progress.v1',
          'astrolab-school.activity-progress.v1',
        ].map((key) => localStorage.getItem(key)),
      ),
    ).toEqual([null, null, null]);
    expect(
      await page.evaluate(() => {
        const state = window.__astrolab?.getState();
        return {
          lessonsCompleted: state?.lessonsCompleted,
          quizzesAttempted: state?.quizzesAttempted,
        };
      }),
    ).toEqual({ lessonsCompleted: 0, quizzesAttempted: 0 });

    // The cleared state also survives a reload.
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.lesson-progress-overall strong')).toHaveText('0%');
    await expect(page.locator('.quiz-section')).toContainText('0 of 3 tried');
    await expect(page.locator('.lesson-card.is-complete')).toHaveCount(0);
    await expect(page.locator('.achievements-section .lesson-section-note')).toHaveText(
      '0 of 10 earned',
    );
    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School languages', () => {
  test('switches among English, Spanish, Russian, and Turkish', async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    const translations = [
      {
        locale: 'es',
        selectLabel: 'Planetario',
        hub: 'Astronomía, una idea a la vez',
        lesson: '¿Por qué la Luna cambia de forma?',
        quiz: 'Luna y eclipses',
        overview: 'El Sistema Solar',
        starFact: 'Estrella',
        goalStep: 'Objetivo',
        achievements: 'Logros',
      },
      {
        locale: 'ru',
        selectLabel: 'Планетарий',
        hub: 'Астрономия, одна идея за раз',
        lesson: 'Почему Луна меняет форму?',
        quiz: 'Луна и затмения',
        overview: 'Солнечная система',
        starFact: 'Звезда',
        goalStep: 'Цель',
        achievements: 'Достижения',
      },
      {
        locale: 'tr',
        selectLabel: 'Planetaryum',
        hub: 'Astronomi, her seferinde bir fikir',
        lesson: 'Ay neden şekil değiştiriyor?',
        quiz: 'Ay ve tutulmalar',
        overview: 'Güneş Sistemi',
        starFact: 'Yıldız',
        goalStep: 'Hedef',
        achievements: 'Başarımlar',
      },
    ] as const;

    for (const item of translations) {
      await page.goto(`/?lang=${item.locale}#lessons`);
      await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
      await expect(page.locator('html')).toHaveAttribute('lang', item.locale);
      await expect(page.locator('#language-select')).toHaveValue(item.locale);
      await expect(page.locator('#lesson-hub-title')).toHaveText(item.hub);
      await expect(page.locator('#achievements-title')).toHaveText(item.achievements);
      await expect(page.locator('[data-lesson-id="moon-phases"]')).toContainText(
        item.lesson,
      );
      await expect(page.locator('[data-quiz-id="moon-and-eclipses"]')).toContainText(
        item.quiz,
      );

      // A quiz and a lesson keep their ids and answer structure in translation.
      await page.locator('[data-quiz-id="moon-and-eclipses"]').click();
      await expect(page.locator('#quiz-title')).toHaveText(item.quiz);
      await expect(page.locator('.quiz-question')).toHaveCount(5);
      await page.locator('.lesson-back').click();
      await expect(page.locator('.quiz-list')).toBeVisible();

      await page.locator('[data-lesson-id="moon-phases"]').click();
      await expect(page.locator('#lesson-title')).toHaveText(item.lesson);
      await expect(page.locator('.lesson-step').first()).toContainText(item.goalStep);

      // The planetarium, fact card, and mode labels use the same language.
      await page.locator('button[data-mode="planetarium"]').click();
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
        .toBe(true);
      await expect(page.locator('#info-title')).toHaveText(item.overview);
      await expect(page.locator('#info-facts')).toContainText(item.starFact);
      await expect(page.locator('button[data-mode="planetarium"]')).toHaveAttribute(
        'aria-label',
        item.selectLabel,
      );
    }

    // The selector changes the language, updates the URL, and remembers it.
    await page.goto('/?lang=en#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await page.locator('#language-select').selectOption('es');
    await page.waitForURL(/\?lang=es/);
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('#lesson-hub-title')).toHaveText(
      'Astronomía, una idea a la vez',
    );
    await page.reload();
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('#language-select')).toHaveValue('es');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School accessibility', () => {
  test('offers a working, localized skip link to the main landmark', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    const main = page.getByRole('main');
    await expect(main).toHaveCount(1);
    await expect(main).toHaveAttribute('id', 'main-content');

    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toHaveAttribute('href', '#main-content');
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(main).toBeFocused();
    await expect(page).toHaveURL(/#lessons$/);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('lessons');

    for (const item of [
      { locale: 'es', label: 'Ir al contenido principal' },
      { locale: 'ru', label: 'Перейти к основному содержимому' },
      { locale: 'tr', label: 'Ana içeriğe atla' },
    ]) {
      await page.goto(`/?lang=${item.locale}#lessons`);
      await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
      await expect(page.locator('html')).toHaveAttribute('lang', item.locale);
      const localized = page.getByRole('link', { name: item.label });
      await expect(localized).toHaveAttribute('href', '#main-content');
      await page.keyboard.press('Tab');
      await expect(localized).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(main).toBeFocused();
      await expect(page).toHaveURL(/#lessons$/);
    }

    expect(errors).toEqual([]);
  });

  test('keeps touch targets at least 44px without mobile layout overlap', async ({
    page,
  }) => {
    test.setTimeout(360_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/?lang=en#planetarium');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);

    for (const [width, height] of [
      [390, 844],
      [320, 700],
    ] as const) {
      await page.setViewportSize({ width, height });
      for (const mode of [
        'planetarium',
        'orbit-lab',
        'moon-phases',
        'eclipses',
        'compendium',
        'starship',
        'lessons',
      ]) {
        await page.locator(`.mode-button[data-mode="${mode}"]`).click();
        await expect
          .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
          .toBe(mode);
        await expect
          .poll(() =>
            page.evaluate(() => {
              const button = document.getElementById(
                'toggle-motion',
              ) as HTMLButtonElement | null;
              return Boolean(button && (button.hidden || !button.disabled));
            }),
          )
          .toBe(true);
        await expect
          .poll(() =>
            page.locator('#lesson-frame').evaluate((frame) => {
              return (
                frame.hasAttribute('hidden') ||
                (!frame.classList.contains('is-entering') &&
                  !frame.classList.contains('is-leaving'))
              );
            }),
          )
          .toBe(true);
        await page.waitForTimeout(150);

        const issues = await page.evaluate(() => {
          const problems: string[] = [];
          const viewportWidth = window.innerWidth;
          const box = (element: Element) => {
            const rect = element.getBoundingClientRect();
            return {
              left: rect.left,
              right: rect.right,
              top: rect.top,
              bottom: rect.bottom,
              width: rect.width,
              height: rect.height,
            };
          };
          const visible = (element: Element) => {
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return (
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              rect.width > 1 &&
              rect.height > 1 &&
              !element.closest('[hidden]')
            );
          };
          const overlaps = (
            first: ReturnType<typeof box>,
            second: ReturnType<typeof box>,
          ) =>
            first.left < second.right - 0.5 &&
            first.right > second.left + 0.5 &&
            first.top < second.bottom - 0.5 &&
            first.bottom > second.top + 0.5;
          const named = (selector: string) => {
            const element = document.querySelector(selector);
            return element && visible(element) ? element : null;
          };
          const brand = named('.brand');
          const actions = named('.topbar-actions');
          const navigation = named('.mode-nav');
          const timeNavigation = named('.time-nav');
          const lessonFrame = named('.lesson-frame');
          const panel = named('.lab-panel') ?? named('.info-panel');
          const worldNavigation = named('.world-nav');
          const infoPanel = named('#info-panel');
          const photoToggle = named('#photo-mode-toggle');
          const vrToggle = named('#vr-mode-toggle');

          for (const [name, element] of [
            ['brand', brand],
            ['actions', actions],
            ['mode navigation', navigation],
            ['time navigation', timeNavigation],
          ] as const) {
            if (!element) continue;
            const rect = box(element);
            if (rect.left < -0.5 || rect.right > viewportWidth + 0.5) {
              problems.push(`${name} overflows horizontally`);
            }
          }
          if (brand && actions && overlaps(box(brand), box(actions))) {
            problems.push('brand overlaps the topbar actions');
          }
          if (brand && navigation && overlaps(box(brand), box(navigation))) {
            problems.push('brand overlaps the mode navigation');
          }
          if (actions && navigation && overlaps(box(actions), box(navigation))) {
            problems.push('topbar actions overlap the mode navigation');
          }
          if (navigation && timeNavigation && overlaps(box(navigation), box(timeNavigation))) {
            problems.push('mode navigation overlaps the time navigation');
          }
          if (navigation && lessonFrame && overlaps(box(navigation), box(lessonFrame))) {
            problems.push('mode navigation overlaps the lesson frame');
          }
          if (timeNavigation && panel && overlaps(box(timeNavigation), box(panel))) {
            problems.push('time navigation overlaps the lab panel');
          }
          for (const [name, toggle] of [
            ['photo toggle', photoToggle],
            ['VR toggle', vrToggle],
          ] as const) {
            if (!toggle) continue;
            const rect = box(toggle);
            if (rect.left < -0.5 || rect.right > viewportWidth + 0.5) {
              problems.push(`${name} overflows horizontally`);
            }
            if (worldNavigation && overlaps(rect, box(worldNavigation))) {
              problems.push(`${name} overlaps the world navigation`);
            }
            if (infoPanel && overlaps(rect, box(infoPanel))) {
              problems.push(`${name} overlaps the info panel`);
            }
          }
          if (document.documentElement.scrollWidth > viewportWidth + 1) {
            problems.push('page overflows horizontally');
          }

          for (const element of document.querySelectorAll('button, select, a, input')) {
            if (!visible(element)) continue;
            if (element.closest('.world-nav')) continue;
            if (
              element.matches('a') &&
              getComputedStyle(element).display === 'inline'
            ) {
              continue;
            }
            const target = element.matches('input[type="checkbox"]')
              ? element.closest('.lab-check') ?? element
              : element;
            const rect = box(target);
            if (rect.width < 43.5 || rect.height < 43.5) {
              problems.push(
                `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''} is ${Math.round(rect.width)}×${Math.round(rect.height)}`,
              );
            }
          }
          return problems;
        });

        expect(issues, `${width}px ${mode}`).toEqual([]);
      }
    }

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School solar and lunar eclipses', () => {
  test('explores eclipses, the eclipse season, and why they do not happen every month', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#eclipses');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(
      page.getByRole('button', { name: 'Eclipses', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Eclipses' }),
    ).toBeVisible();
    await expect(page.locator('canvas.eclipse-lab-canvas')).toBeVisible();
    expect(await page.evaluate(() => window.__astrolab?.getState())).toMatchObject({
      mode: 'eclipses',
      eclipseReady: true,
      eclipseKind: 'solar',
      eclipseNodeDeg: 0,
    });

    const panel = page.locator('#eclipse-panel');
    if (
      await panel.evaluate((element) => element.classList.contains('is-collapsed'))
    ) {
      await panel.getByRole('button', { name: 'Show controls' }).click();
    }

    // At the node, a mean-distance new moon gives an annular solar eclipse.
    await expect(page.locator('#eclipse-result')).toHaveText('Annular solar eclipse');
    await expect(page.locator('#eclipse-coverage')).toContainText('covered');
    await expect(page.locator('#eclipse-season')).toContainText('Eclipse season');

    // Moving the node line far from the Sun–Earth line removes the eclipse.
    await page.locator('#eclipse-node').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '20';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#eclipse-node-value')).toHaveText('20°');
    await expect(page.locator('#eclipse-result')).toHaveText('No eclipse');
    await expect(page.locator('#eclipse-season')).toContainText('Outside the eclipse season');

    // A small offset still yields a partial eclipse inside the season.
    await page.locator('#eclipse-node').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '4';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#eclipse-result')).toHaveText('Partial solar eclipse');

    // Node aligned again, switch to the lunar view at full moon.
    await page.locator('#eclipse-node').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await panel.getByRole('button', { name: 'Lunar', exact: true }).click();
    await expect(page.locator('#eclipse-result')).toHaveText('Total lunar eclipse');
    expect(await page.evaluate(() => window.__astrolab?.getState().eclipseKind)).toBe(
      'lunar',
    );
    await expect(
      panel.getByRole('button', { name: 'Lunar', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');

    // A moderate node offset keeps the Moon inside the umbra; raising the
    // inclination then increases the miss until only a partial eclipse remains.
    await page.locator('#eclipse-node').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '4';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#eclipse-result')).toHaveText('Total lunar eclipse');
    await page.locator('#eclipse-inclination').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '10';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#eclipse-inclination-value')).toHaveText('10.0°');
    await expect(page.locator('#eclipse-result')).toHaveText('Partial lunar eclipse');
    expect(await page.evaluate(() => window.__astrolab?.getState().eclipseInclinationDeg)).toBe(
      10,
    );

    // Going back to a small inclination and aligned nodes restores the eclipse;
    // zero inclination makes both every-month eclipses possible.
    await page.locator('#eclipse-node').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#eclipse-inclination').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#eclipse-result')).toHaveText('Total lunar eclipse');

    // Pause/resume works in this lab too.
    await page.getByRole('button', { name: 'Pause animation' }).click();
    await expect(page.getByRole('button', { name: 'Resume animation' })).toBeVisible();
    await page.getByRole('button', { name: 'Resume animation' }).click();

    // The other labs remain reachable.
    await page.getByRole('button', { name: 'Moon phases', exact: true }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Phases of the Moon' }),
    ).toBeVisible();
    await expect(page.locator('canvas.moon-lab-canvas')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School lesson ambience', () => {
  test('draws a moving sky behind lesson and quiz windows', async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#lessons');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('#lesson-frame')).toBeVisible();
    await expect(page.locator('#lesson-space')).toBeVisible();
    await expect(page.locator('.lesson-rock')).toHaveCount(3);
    await expect(page.locator('.lesson-rock--small')).toHaveCount(1);
    await expect(page.locator('.lesson-rock--medium')).toHaveCount(1);
    await expect(page.locator('.lesson-rock--large')).toHaveCount(1);
    const sizes = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.lesson-rock'))
        .map((rock) => rock.offsetWidth)
        .sort((a, b) => a - b),
    );
    expect(sizes).toEqual([9, 18, 32]);
    const rockDurations = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.lesson-rock')).map((rock) =>
        Number.parseFloat(getComputedStyle(rock).animationDuration),
      ),
    );
    expect(rockDurations[0]).toBeGreaterThanOrEqual(23);
    expect(rockDurations[0]).toBeLessThan(28);
    expect(rockDurations[1]).toBeGreaterThanOrEqual(30);
    expect(rockDurations[1]).toBeLessThan(35);
    expect(rockDurations[2]).toBeGreaterThanOrEqual(39);
    expect(rockDurations[2]).toBeLessThan(44);

    // The live star field is now the same WebGL deep-sky background used by
    // the Planetarium; the old CSS star layers are gone.
    await expect(page.locator('.lesson-star-layer')).toHaveCount(0);
    await expect(page.locator('.deep-sky-canvas')).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getDeepSkyBackdropState()?.active))
      .toBe(true);
    const firstSkyTime = await page.evaluate(
      () => window.__astrolab?.getDeepSkyBackdropState()?.timeSeconds ?? 0,
    );
    await expect
      .poll(
        () =>
          page.evaluate(
            () => window.__astrolab?.getDeepSkyBackdropState()?.timeSeconds ?? 0,
          ),
        { timeout: 10_000 },
      )
      .toBeGreaterThan(firstSkyTime);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceActive))
      .toBe(true);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceAnimating))
      .toBe(true);

    const first = await lessonRockPosition(page);
    await expect
      .poll(() => lessonRockPosition(page), { timeout: 6_000 })
      .not.toEqual(first);
    await page.evaluate(() => {
      const frame = document.getElementById('lesson-frame');
      if (!frame) throw new Error('Lesson frame is missing');
      const animations: string[] = [];
      Object.assign(window, { __frameAnimations: animations });
      frame.addEventListener('animationstart', (event) => {
        if (event.target === frame) {
          animations.push((event as AnimationEvent).animationName);
        }
      });
    });

    await page.getByRole('button', { name: 'Planetarium', exact: true }).click();
    await expect(page.locator('#lesson-frame')).toBeHidden();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __frameAnimations?: string[] })
              .__frameAnimations ?? [],
        ),
      )
      .toContain('lesson-frame-leave');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceActive))
      .toBe(false);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceAnimating))
      .toBe(false);

    await page.getByRole('button', { name: 'Lessons', exact: true }).click();
    await expect(page.locator('#lesson-frame')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __frameAnimations?: string[] })
              .__frameAnimations ?? [],
        ),
      )
      .toContain('lesson-frame-enter');
    await expect
      .poll(() =>
        page
          .locator('#lesson-frame')
          .evaluate((frame) => frame.classList.contains('is-entering')),
      )
      .toBe(false);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceActive))
      .toBe(true);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceAnimating))
      .toBe(true);
    expect(errors).toEqual([]);
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('keeps the lesson sky still', async ({ page }) => {
      test.setTimeout(60_000);
      await page.goto('/#lessons');
      await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().lessonSpaceActive))
        .toBe(true);
      expect(
        await page.evaluate(() => window.__astrolab?.getState().lessonSpaceAnimating),
      ).toBe(false);
      const first = await lessonRockPosition(page);
      await page.waitForTimeout(400);
      expect(await lessonRockPosition(page)).toEqual(first);
      await expect(page.locator('.lesson-rock').first()).toHaveCSS(
        'animation-play-state',
        'paused',
      );
      await expect(page.locator('.lesson-star-layer')).toHaveCount(0);
      const firstSky = await page.evaluate(
        () => window.__astrolab?.getDeepSkyBackdropState() ?? null,
      );
      expect(firstSky?.active).toBe(true);
      expect(firstSky?.running).toBe(false);
      await page.waitForTimeout(400);
      expect(
        await page.evaluate(
          () => window.__astrolab?.getDeepSkyBackdropState()?.timeSeconds ?? -1,
        ),
      ).toBe(firstSky?.timeSeconds ?? -2);
    });
  });
});

test.describe('AstroLab School 2D star fields', () => {
  test('keeps the sky twinkling in every Canvas lab and freezes it with motion', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#orbit-lab');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().motionOn))
      .toBe(true);

    for (const lab of [
      { mode: 'orbit-lab', ready: 'orbitReady' },
      { mode: 'moon-phases', ready: 'moonReady' },
      { mode: 'eclipses', ready: 'eclipseReady' },
    ] as const) {
      await page.locator(`.mode-button[data-mode="${lab.mode}"]`).click();
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
        .toBe(lab.mode);
      await expect
        .poll(() =>
          page.evaluate((ready) => {
            const state = window.__astrolab?.getState();
            if (!state) return false;
            if (ready === 'orbitReady') return state.orbitReady;
            if (ready === 'moonReady') return state.moonReady;
            return state.eclipseReady;
          }, lab.ready),
        )
        .toBe(true);
      await page.waitForTimeout(300);
      expect(
        await page.evaluate(
          () => window.__astrolab?.getDeepSkyBackdropState()?.active,
        ),
        lab.mode,
      ).toBe(true);

      const before = await page.evaluate(
        () => window.__astrolab?.getState().backdropTime ?? 0,
      );
      await expect
        .poll(
          () =>
            page.evaluate(() => window.__astrolab?.getState().backdropTime ?? 0),
          { timeout: 8_000 },
        )
        .toBeGreaterThan(before);

      await page.locator('#toggle-motion').click();
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().motionOn))
        .toBe(false);
      await page.waitForTimeout(120);
      const pausedAt = await page.evaluate(
        () => window.__astrolab?.getState().backdropTime ?? 0,
      );
      await page.waitForTimeout(400);
      expect(
        await page.evaluate(() => window.__astrolab?.getState().backdropTime ?? 0),
        lab.mode,
      ).toBe(pausedAt);

      await page.locator('#toggle-motion').click();
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().motionOn))
        .toBe(true);
      await expect
        .poll(
          () =>
            page.evaluate(() => window.__astrolab?.getState().backdropTime ?? 0),
          { timeout: 8_000 },
        )
        .toBeGreaterThan(pausedAt);
    }

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School photo mode', () => {
  test('toggles the photo switch and enters at maximum wheel zoom', async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#planetarium');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
      .toBe(true);

    const photo = page.locator('#photo-mode-toggle');
    const photoSwitch = page.getByRole('switch', { name: 'Photo mode', exact: true });
    const controls = page.locator('#scene-controls');
    await expect(photoSwitch).toBeVisible();
    await expect(photoSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#photo-toggle-label')).toHaveText('Photo mode');
    await expect(page.locator('#vr-mode-toggle')).toBeVisible();
    const buttonBox = await photo.boundingBox();
    expect(buttonBox?.width).toBeGreaterThanOrEqual(44);
    expect(buttonBox?.height).toBeGreaterThanOrEqual(44);

    const layout = await page.evaluate(() => {
      const rect = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const bounds = element.getBoundingClientRect();
        return {
          left: bounds.left,
          right: bounds.right,
          top: bounds.top,
          bottom: bounds.bottom,
        };
      };
      return {
        photo: rect('#photo-mode-toggle'),
        vr: rect('#vr-mode-toggle'),
        world: rect('.world-nav'),
        info: rect('#info-panel'),
        width: window.innerWidth,
      };
    });
    const overlaps = (
      first: { left: number; right: number; top: number; bottom: number } | null,
      second: { left: number; right: number; top: number; bottom: number } | null,
    ) =>
      Boolean(
        first &&
          second &&
          first.left < second.right - 0.5 &&
          first.right > second.left + 0.5 &&
          first.top < second.bottom - 0.5 &&
          first.bottom > second.top + 0.5,
      );
    for (const control of [layout.photo, layout.vr]) {
      expect(control).not.toBeNull();
      expect(overlaps(control, layout.world)).toBe(false);
      expect(overlaps(control, layout.info)).toBe(false);
      if (control) {
        expect(control.left).toBeGreaterThanOrEqual(-0.5);
        expect(control.right).toBeLessThanOrEqual(layout.width + 0.5);
      }
    }

    const hiddenUi = [
      '.topbar',
      '#mode-nav',
      '#time-nav',
      '#world-nav',
      '#info-panel',
    ];

    await photoSwitch.click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(true);
    await expect(photoSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#photo-toggle-label')).toHaveText('Photo mode');
    for (const selector of hiddenUi) {
      await expect(page.locator(selector)).toHaveAttribute('inert', '');
      await expect(page.locator(selector)).toBeHidden();
    }
    await expect(page.locator('.skip-link')).toHaveAttribute('inert', '');
    await expect(page.locator('.label-layer')).toBeHidden();
    // Photo mode hides the schematic constellation figures but keeps the real
    // stars and the deep-sky nebulae in the scene.
    expect(
      await page.evaluate(() => window.__astrolab?.getConstellationState()?.linesVisible),
    ).toBe(false);
    // The planet and Moon orbit lines disappear too.
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().orbitLinesVisible))
      .toBe(false);

    // The whole scene-control cluster fades away and returns on pointer input.
    await expect(controls).toHaveCSS('opacity', '0', { timeout: 5_000 });
    await page.mouse.move(40, 40);
    await expect(controls).toHaveCSS('opacity', '1', { timeout: 2_000 });

    await photoSwitch.click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(false);
    await expect(photoSwitch).toHaveAttribute('aria-checked', 'false');
    for (const selector of hiddenUi) {
      await expect(page.locator(selector)).not.toHaveAttribute('inert', '');
      await expect(page.locator(selector)).toBeVisible();
    }
    await expect(page.locator('.skip-link')).not.toHaveAttribute('inert', '');
    await expect(page.locator('.label-layer')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => window.__astrolab?.getConstellationState()?.linesVisible),
      )
      .toBe(true);
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().orbitLinesVisible))
      .toBe(true);

    await photoSwitch.click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(true);
    await page.keyboard.press('Escape');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(false);
    await expect(photoSwitch).toHaveAttribute('aria-checked', 'false');

    const viewport = page.viewportSize();
    if (!viewport) throw new Error('Playwright viewport is missing');
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    let enteredByWheel = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      await page.mouse.wheel(0, 700);
      await page.waitForTimeout(40);
      enteredByWheel = await page.evaluate(
        () => window.__astrolab?.getState().photoMode === true,
      );
      if (enteredByWheel) break;
    }
    expect(enteredByWheel).toBe(true);
    await expect(photoSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('.topbar')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(false);

    await page.locator('.mode-button[data-mode="orbit-lab"]').click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('orbit-lab');
    await expect(photo).toBeHidden();
    await expect(page.locator('#vr-mode-toggle')).toBeHidden();

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School nearby constellations', () => {
  test('breathes, highlights the Big Dipper, and opens its info panel', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#planetarium');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
      .toBe(true);

    const constellations = () =>
      page.evaluate(() => window.__astrolab?.getConstellationState() ?? null);
    const opacityOf = async (id: string): Promise<number | null> => {
      const state = await constellations();
      return state?.constellations.find((item) => item.id === id)?.lineOpacity ?? null;
    };
    await expect
      .poll(async () => (await constellations())?.constellations.map((item) => item.id))
      .toEqual([
        'ur-major',
        'cassiopeia',
        'orion',
        'leo',
        'cygnus',
        'lyra',
        'canis-major',
        'scorpius',
      ]);
    const initial = await constellations();
    expect(initial?.hovered).toBeNull();
    expect(initial?.pinned).toBeNull();
    expect(initial?.timeSeconds ?? 0).toBeGreaterThan(0);
    for (const item of initial?.constellations ?? []) {
      expect(item.labelVisible).toBe(false);
      expect(item.lineOpacity).toBeLessThan(0.25);
    }

    // The baseline figures breathe between nearly absent and visible.
    const firstOrion = await opacityOf('orion');
    await expect
      .poll(
        async () => {
          const value = await opacityOf('orion');
          return firstOrion === null || value === null
            ? 0
            : Math.abs(value - firstOrion);
        },
        { timeout: 8_000 },
      )
      .toBeGreaterThan(0.015);

    // Pick whichever Dipper star is actually hittable through the overlays.
    const target = await page.evaluate(() => {
      const ids = ['merak', 'dubhe', 'phecda', 'megrez', 'alioth', 'mizar', 'alkaid'];
      for (const id of ids) {
        const point = window.__astrolab?.projectNearbyStar(id);
        if (!point) continue;
        const element = document.elementFromPoint(point.x, point.y);
        if (element?.classList.contains('planetarium-canvas')) {
          return { id, x: point.x, y: point.y };
        }
      }
      return null;
    });
    expect(target).not.toBeNull();
    if (!target) return;

    const touch = test.info().project.name.startsWith('mobile');
    const photoSwitch = page.getByRole('switch', { name: 'Photo mode', exact: true });
    const label = page.locator('.constellation-label');
    const panel = page.locator('#constellation-panel');
    const infoPanel = page.locator('#info-panel');

    if (touch) {
      await page.touchscreen.tap(target.x, target.y);
    } else {
      await page.mouse.move(target.x, target.y);
    }
    await expect
      .poll(async () => {
        const state = await constellations();
        return state ? (touch ? state.pinned : state.hovered) : null;
      })
      .toBe('ur-major');
    await expect
      .poll(async () => {
        const state = await constellations();
        return state?.constellations.find((item) => item.id === 'ur-major')?.lineOpacity ?? 0;
      })
      .toBeGreaterThan(0.5);
    await expect
      .poll(async () => {
        const state = await constellations();
        return state?.constellations.find((item) => item.id === 'ur-major')?.glowOpacity ?? 0;
      })
      .toBeGreaterThan(0.5);

    await expect(label).toBeVisible();
    await expect(label).toHaveText('Ursa Major');
    await expect
      .poll(async () => {
        const state = await constellations();
        return state?.constellations.find((item) => item.id === 'ur-major')?.labelVisible;
      })
      .toBe(true);
    const labelBox = await label.boundingBox();
    const viewport = page.viewportSize();
    expect(labelBox).not.toBeNull();
    if (labelBox && viewport) {
      expect(labelBox.x).toBeGreaterThanOrEqual(0);
      expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(labelBox.y).toBeGreaterThanOrEqual(0);
      expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    // Naming a constellation is not selecting a world.
    expect(await page.evaluate(() => window.__astrolab?.getState().selected)).toBe('overview');

    const expectPanelContent = async (): Promise<void> => {
      await expect(panel).toBeVisible();
      await expect(infoPanel).toBeHidden();
      await expect(page.locator('#constellation-title')).toHaveText('Ursa Major');
      await expect(page.locator('#constellation-facts .fact')).toHaveCount(4);
      await expect(page.locator('#constellation-facts')).toContainText('Stars in figure');
      await expect(page.locator('#constellation-facts')).toContainText('Alioth');
      await expect(page.locator('#constellation-facts')).toContainText('80–123 light-years');
      await expect(page.locator('#constellation-description')).not.toBeEmpty();
      await expect(page.locator('#constellation-highlight')).not.toBeEmpty();
      const closeBox = await page.locator('#constellation-close').boundingBox();
      expect(closeBox?.width).toBeGreaterThanOrEqual(44);
      expect(closeBox?.height).toBeGreaterThanOrEqual(44);
    };

    if (touch) {
      expect(await page.evaluate(() => window.__astrolab?.getState().constellationId)).toBe(
        'ur-major',
      );
      await expectPanelContent();

      await page.locator('#constellation-close').click();
      await expect(panel).toBeHidden();
      await expect(infoPanel).toBeVisible();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBeNull();
      await expect(label).toBeHidden();

      await page.touchscreen.tap(target.x, target.y);
      await expect(panel).toBeVisible();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBe('ur-major');
      const empty = await page.evaluate(() => {
        for (let y = 190; y <= 220; y += 5) {
          for (const x of [20, window.innerWidth - 20]) {
            if (document.elementFromPoint(x, y)?.classList.contains('planetarium-canvas')) {
              return { x, y };
            }
          }
        }
        return null;
      });
      expect(empty).not.toBeNull();
      if (empty) await page.touchscreen.tap(empty.x, empty.y);
      await expect(panel).toBeHidden();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBeNull();
      await expect(label).toBeHidden();
    } else {
      expect(await page.evaluate(() => window.__astrolab?.getState().constellationId)).toBeNull();
      await expect(infoPanel).toBeVisible();

      // Leaving the figure clears the hover-only highlight.
      await page.mouse.move(20, 200);
      await expect
        .poll(async () => (await constellations())?.hovered)
        .toBeNull();
      await expect(label).toBeHidden();
      await expect
        .poll(async () => opacityOf('ur-major'))
        .toBeLessThan(0.3);

      // A click opens the info panel and pins the highlight.
      await page.mouse.click(target.x, target.y);
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().constellationId))
        .toBe('ur-major');
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBe('ur-major');
      await expectPanelContent();

      await page.mouse.move(20, 200);
      await expect
        .poll(async () => (await constellations())?.hovered)
        .toBeNull();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBe('ur-major');
      await expect(label).toBeVisible();

      await page.locator('#constellation-close').click();
      await expect(panel).toBeHidden();
      await expect(infoPanel).toBeVisible();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBeNull();

      await page.mouse.click(target.x, target.y);
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().constellationId))
        .toBeNull();

      await page.mouse.click(target.x, target.y);
      await expect(panel).toBeVisible();
      await page.mouse.click(20, 300);
      await expect(panel).toBeHidden();
      await expect(infoPanel).toBeVisible();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBeNull();

      // Photo mode closes the panel and keeps the sky calm until Escape.
      await page.mouse.click(target.x, target.y);
      await expect(panel).toBeVisible();
      await photoSwitch.click();
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
        .toBe(true);
      await expect(panel).toBeHidden();
      await expect
        .poll(async () => (await constellations())?.pinned)
        .toBeNull();
      // The controls auto-hide in photo mode; moving the pointer reveals them
      // again, but does not resurrect the constellation name.
      await page.mouse.move(target.x, target.y);
      await page.waitForTimeout(500);
      expect((await constellations())?.hovered).toBeNull();
      await expect(label).toBeHidden();
      await page.keyboard.press('Escape');
      await expect
        .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
        .toBe(false);
      await page.mouse.move(target.x + 1, target.y + 1);
      await expect
        .poll(async () => (await constellations())?.hovered)
        .toBe('ur-major');
    }

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School VR notice', () => {
  test('explains that VR mode needs an external device', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#planetarium');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
      .toBe(true);

    const vr = page.getByRole('button', { name: 'VR mode', exact: true });
    await expect(vr).toBeVisible();
    const vrBox = await vr.boundingBox();
    expect(vrBox?.width).toBeGreaterThanOrEqual(44);
    expect(vrBox?.height).toBeGreaterThanOrEqual(44);

    await vr.click();
    const dialog = page.getByRole('dialog', { name: 'Connect a VR headset' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('#vr-dialog-message')).toContainText(
      'external VR headset',
    );
    await expect(page.locator('#vr-dialog-message')).toContainText(
      'does not start a VR session',
    );
    await expect(page.locator('#vr-dialog-close')).toBeFocused();
    await page.locator('#vr-dialog-close').click();
    await expect(dialog).toBeHidden();

    await vr.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await page.locator('.mode-button[data-mode="orbit-lab"]').click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('orbit-lab');
    await expect(vr).toBeHidden();

    expect(errors).toEqual([]);
  });
});


test.describe('AstroLab School deep-sky nebulae', () => {
  test('reveals the Owl Nebula, labels it on hover, and opens its fact card', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/#planetarium');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().sceneReady))
      .toBe(true);

    const deepState = () =>
      page.evaluate(() => window.__astrolab?.getDeepSkyState() ?? null);
    await expect
      .poll(async () => (await deepState())?.objects.map((object) => object.id))
      .toEqual(['m42', 'm1', 'm45', 'm8', 'm16', 'm17', 'm57', 'm27', 'm97']);
    const initial = await deepState();
    expect(initial?.hovered).toBeNull();
    expect(initial?.pinned).toBeNull();
    for (const object of initial?.objects ?? []) {
      expect(object.labelVisible).toBe(false);
      expect(object.opacity).toBeGreaterThan(0.2);
    }

    // The Owl Nebula lies in Ursa Major, so it is visible in the default view
    // just above the Big Dipper's bowl.
    const target = await page.evaluate(() => {
      const point = window.__astrolab?.projectDeepSky('m97');
      if (!point) return null;
      const element = document.elementFromPoint(point.x, point.y);
      return {
        x: point.x,
        y: point.y,
        hittable: element?.classList.contains('planetarium-canvas') ?? false,
      };
    });
    expect(target).not.toBeNull();
    if (!target) return;
    expect(target.hittable).toBe(true);

    const touch = test.info().project.name.startsWith('mobile');
    const label = page.locator('.deep-sky-label[data-deep-sky="m97"]');
    const panel = page.locator('#deep-sky-panel');
    const infoPanel = page.locator('#info-panel');
    await expect(label).toBeHidden();

    if (touch) {
      await page.touchscreen.tap(target.x, target.y);
    } else {
      await page.mouse.move(target.x, target.y);
    }
    await expect
      .poll(async () => {
        const state = await deepState();
        return state ? state.hovered ?? state.pinned : null;
      })
      .toBe('m97');
    await expect(label).toBeVisible();
    await expect(label).toHaveText('Owl Nebula');
    const labelBox = await label.boundingBox();
    const viewport = page.viewportSize();
    expect(labelBox).not.toBeNull();
    if (labelBox && viewport) {
      expect(labelBox.x).toBeGreaterThanOrEqual(0);
      expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(labelBox.y).toBeGreaterThanOrEqual(0);
      expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    // Hovering the nebula leaves the constellation hover and world selection alone.
    expect(await page.evaluate(() => window.__astrolab?.getConstellationState()?.hovered)).toBeNull();
    expect(await page.evaluate(() => window.__astrolab?.getState().selected)).toBe('overview');

    if (!touch) {
      expect(await page.evaluate(() => window.__astrolab?.getState().deepSkyId)).toBeNull();
      await page.mouse.click(target.x, target.y);
    }
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().deepSkyId))
      .toBe('m97');
    await expect(panel).toBeVisible();
    await expect(infoPanel).toBeHidden();
    await expect(page.locator('#constellation-panel')).toBeHidden();
    await expect(page.locator('#deep-sky-title')).toHaveText('Owl Nebula');
    await expect(page.locator('#deep-sky-tagline')).toHaveText('M97 · Planetary nebula');
    await expect(page.locator('#deep-sky-description')).not.toBeEmpty();
    await expect(page.locator('#deep-sky-highlight')).not.toBeEmpty();
    await expect(page.locator('#deep-sky-facts .fact')).toHaveCount(4);
    await expect(page.locator('#deep-sky-facts')).toContainText('Planetary nebula');
    await expect(page.locator('#deep-sky-facts')).toContainText('2,600 light-years');
    await expect(page.locator('#deep-sky-facts')).toContainText('3.4 arcmin');
    const closeBox = await page.locator('#deep-sky-close').boundingBox();
    expect(closeBox?.width).toBeGreaterThanOrEqual(44);
    expect(closeBox?.height).toBeGreaterThanOrEqual(44);

    await page.locator('#deep-sky-close').click();
    await expect(panel).toBeHidden();
    await expect(infoPanel).toBeVisible();
    await expect
      .poll(async () => (await deepState())?.pinned)
      .toBeNull();

    // Reopen by click/tap, then close with Escape.
    if (touch) {
      await page.touchscreen.tap(target.x, target.y);
    } else {
      await page.mouse.click(target.x, target.y);
    }
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().deepSkyId))
      .toBe('m97');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().deepSkyId))
      .toBeNull();

    // Reopen, then click/tap empty sky to close.
    if (touch) {
      await page.touchscreen.tap(target.x, target.y);
    } else {
      await page.mouse.click(target.x, target.y);
    }
    await expect(panel).toBeVisible();
    const empty = await page.evaluate(() => {
      for (const y of [190, 200, 210, 220, 300, 620]) {
        for (const x of [20, window.innerWidth - 20]) {
          if (document.elementFromPoint(x, y)?.classList.contains('planetarium-canvas')) {
            return { x, y };
          }
        }
      }
      return null;
    });
    expect(empty).not.toBeNull();
    if (empty) {
      if (touch) await page.touchscreen.tap(empty.x, empty.y);
      else await page.mouse.click(empty.x, empty.y);
    }
    await expect(panel).toBeHidden();
    await expect(infoPanel).toBeVisible();
    await expect
      .poll(async () => (await deepState())?.pinned)
      .toBeNull();

    // Photo mode leaves the nebulae in the sky but silences every label and
    // hides the constellation lines.
    const photoSwitch = page.getByRole('switch', { name: 'Photo mode', exact: true });
    await photoSwitch.click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(true);
    await page.mouse.move(target.x, target.y);
    await page.waitForTimeout(500);
    const photoState = await deepState();
    expect(photoState?.hovered).toBeNull();
    expect(photoState?.pinned).toBeNull();
    for (const object of photoState?.objects ?? []) {
      expect(object.labelVisible).toBe(false);
    }
    await expect(label).toBeHidden();
    expect(
      await page.evaluate(() => window.__astrolab?.getConstellationState()?.linesVisible),
    ).toBe(false);
    await page.keyboard.press('Escape');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().photoMode))
      .toBe(false);
    await expect
      .poll(() =>
        page.evaluate(() => window.__astrolab?.getConstellationState()?.linesVisible),
      )
      .toBe(true);

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School celestial compendium', () => {
  test('lists all nineteen objects, shows a planet and a nebula, and deep-links', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    // Deep link straight into the Compendium at Mars.
    await page.goto('/?lang=en#compendium-mars');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('compendium');
    expect(await page.evaluate(() => window.__astrolab?.getState().compendiumId)).toBe(
      'mars',
    );
    await expect(page.locator('.compendium-name')).toHaveText('Mars');
    await expect(page.locator('#compendium-view .compendium-item')).toHaveCount(19);
    await expect(page.locator('#compendium-view .compendium-group')).toHaveCount(4);

    // The AI prompt details hold the copy-ready English prompt and paths.
    await page.locator('.compendium-details[open] , .compendium-details').first().evaluate((el) => {
      if (!el.hasAttribute('open')) el.setAttribute('open', '');
    });
    await expect(page.locator('.compendium-prompt').first()).toContainText(
      'equirectangular',
    );
    await expect(page.locator('.compendium-file-list code').first()).toContainText(
      'art-source/objects/mars',
    );

    // Pick a planet from the list through the hash and the debug API.
    const earthItem = page.locator('.compendium-item').filter({ hasText: 'Earth' });
    await earthItem.click();
    await expect(page.locator('.compendium-name')).toHaveText('Earth');
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().compendiumId))
      .toBe('earth');
    await expect(page).toHaveURL(/#compendium-earth/);
    await expect(page.locator('.compendium-badge')).toContainText('CC BY');

    // Open a deep-sky object; the preview is a procedural canvas sprite.
    await page.evaluate(() => window.__astrolab?.openCompendium('m42'));
    await expect(page.locator('.compendium-name')).toHaveText('Orion Nebula');
    await expect(page.locator('.compendium-badge')).toContainText('Procedural');
    await expect(page.locator('.compendium-preview canvas')).toBeVisible();
    const nonEmpty = await page.evaluate(() => {
      const canvas = document.querySelector('.compendium-preview canvas') as
        | HTMLCanvasElement
        | null;
      if (!canvas) return false;
      const data = canvas
        .getContext('2d')!
        .getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 16) {
        if (data[i] + data[i + 1] + data[i + 2] > 24) return true;
      }
      return false;
    });
    expect(nonEmpty).toBe(true);

    // Switching modes hides the compendium and shows the planetarium.
    await page.locator('button[data-mode="planetarium"]').click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('planetarium');
    await expect(page.locator('#compendium-frame')).toBeHidden();

    expect(errors).toEqual([]);
  });
});

test.describe('AstroLab School Starflight', () => {
  test('flies the Starship, burns warp energy, switches views and ships, and logs an arrival', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const shipState = () =>
      page.evaluate(() => window.__astrolab!.getStarshipState());

    await page.goto('/?lang=en#starship');
    await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 30_000 });
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('starship');
    await expect(page.locator('#starship-frame')).toBeVisible();
    await expect(page.locator('.starship-heading')).toHaveText('Moon');
    await expect(page.locator('.starship-mission-title')).toHaveText('First Flight');
    await expect(page.locator('.starship-charge-value')).toHaveText('100%');
    await expect(page.locator('.starship-warp')).toBeDisabled();

    // The tab tooltip explains the future unlock condition and new quests.
    const tooltip = page.locator('#starship-lock-hint');
    await page.locator('.mode-button--starship').hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('passing at least one unit quiz');
    await expect(tooltip).toContainText('new quests and missions');
    await page.mouse.move(10, 400);

    // On narrow screens the bottom dock starts collapsed; open it first.
    const dockToggle = page.locator('.starship-dock-toggle');
    if (await dockToggle.isVisible()) {
      await dockToggle.click();
      await expect(dockToggle).toHaveAttribute('aria-expanded', 'true');
    }

    // Flagship speed: hold the plaque and watch speed rise while charge falls.
    await page.getByRole('button', { name: 'Flagship speed', exact: true }).click();
    await expect.poll(async () => (await shipState()).mode).toBe('flagship');
    const warp = page.locator('.starship-warp');
    await warp.scrollIntoViewIfNeeded();
    let box = await warp.boundingBox();
    if (!box) throw new Error('Warp plaque has no layout box');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect
      .poll(async () => (await shipState()).charge, { timeout: 10_000 })
      .toBeLessThan(0.995);
    await expect
      .poll(async () => (await shipState()).speedC, { timeout: 10_000 })
      .toBeGreaterThan(0.1);
    await page.mouse.up();
    await expect.poll(async () => (await shipState()).warpHeld).toBe(false);

    // Ship picker and the three views.
    await page.getByRole('button', { name: /Vesper/ }).click();
    await expect.poll(async () => (await shipState()).shipId).toBe('vesper');
    await page.getByRole('button', { name: 'Left porthole view', exact: true }).click();
    await expect(page.locator('#starship-stage')).toHaveAttribute('data-view', 'left');
    await page.getByRole('button', { name: 'Right porthole view', exact: true }).click();
    await expect(page.locator('#starship-stage')).toHaveAttribute('data-view', 'right');
    await page.getByRole('button', { name: 'Cockpit view', exact: true }).click();
    await expect(page.locator('#starship-stage')).toHaveAttribute('data-view', 'cockpit');

    // Comfort mode keeps the cockpit still and is remembered.
    await page.locator('.starship-comfort input').check();
    await expect.poll(async () => (await shipState()).comfort).toBe(true);

    // Overdrive: burns the remaining charge and arrives at the Moon.
    await page.getByRole('button', { name: 'Overdrive', exact: true }).click();
    await expect.poll(async () => (await shipState()).mode).toBe('overdrive');
    await warp.scrollIntoViewIfNeeded();
    box = await warp.boundingBox();
    if (!box) throw new Error('Warp plaque has no layout box');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect
      .poll(async () => {
        const state = await shipState();
        return state.arrived && state.currentLocation === 'moon';
      }, { timeout: 40_000 })
      .toBe(true);
    await page.mouse.up();
    await expect(page.locator('.starship-status')).toHaveText('At Moon');
    await expect(page.locator('.starship-mission-title')).toHaveText('Red Frontier');
    await expect(page.locator('.starship-mission-progress')).toHaveText('1 of 4 missions');
    await expect(page.locator('.starship-log-list')).toContainText('Moon');
    expect((await shipState()).completedMissions).toContain('first-flight');

    // Open the route chart, check Escape, then pick Mars as a route point.
    await page.locator('#starship-destination').click();
    await expect(page.locator('#starship-chart')).toBeVisible();
    await expect(page.locator('.starship-route-node')).toHaveCount(22);
    await expect(page.locator('.starship-route-node.is-selected')).toHaveAttribute(
      'data-destination',
      'moon',
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('#starship-chart')).toBeHidden();
    await page.locator('#starship-destination').click();
    await page.locator('.starship-route-node[data-destination="mars"]').click();
    await expect(page.locator('#starship-chart')).toBeHidden();
    await expect(page.locator('.starship-heading')).toHaveText('Mars');
    await expect.poll(async () => (await shipState()).destinationId).toBe('mars');
    await page.locator('.starship-compendium').click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('compendium');
    await expect(page.locator('.compendium-name')).toHaveText('Mars');
    await page.locator('button[data-mode="starship"]').click();
    await expect
      .poll(() => page.evaluate(() => window.__astrolab?.getState().mode))
      .toBe('starship');

    expect(errors).toEqual([]);
  });
});

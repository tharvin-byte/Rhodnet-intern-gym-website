import { test } from '@playwright/test';

test('Capture My Fitness updated UI', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.locator('button', { hasText: '1-Click Demo Login' }).click();
  await page.waitForURL(/.*\/portal\/client\/home/);

  await page.goto('/portal/client/fitness');
  await page.waitForTimeout(600);

  // Click on Day 1 to open the inspection drawer
  const day1Card = page.locator('text=Day 1').first();
  await day1Card.click();
  await page.waitForTimeout(400);

  // Take screenshot of the complete updated fitness page
  await page.screenshot({ path: 'test-results/screenshots/my-fitness-elevated-ui.png', fullPage: true });
});


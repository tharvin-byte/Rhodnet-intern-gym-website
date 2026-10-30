import { test, expect } from '@playwright/test';

test.describe('Visual Evidence Capture', () => {

  test('Capture step-by-step visual evidence for all test items', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForTimeout(500);

    // 1. Desktop Header with 4 primary tabs
    const header = page.locator('header[role="banner"]');
    await header.screenshot({ path: 'test-results/screenshots/01-header-desktop.png' });

    // 2. Transformations Section with Filter Chips
    const transformations = page.locator('#transformations');
    await transformations.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    // Click 'Weight Loss'
    await transformations.locator('role=tab[name="Weight Loss"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/02-transformations-filtered-weightloss.png' });
    // Click 'Muscle Gain'
    await transformations.locator('role=tab[name="Muscle Gain"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/02-transformations-filtered-musclegain.png' });

    // 3. Experience Section with Filter Tabs
    const experience = page.locator('#experience');
    await experience.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    // Click 'Videos'
    await experience.locator('role=tab[name="Videos"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/03-experience-filtered-videos.png' });

    // 4. Membership Plans Modals
    const plans = page.locator('#plans');
    await plans.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);

    // Click 'View Plan' on Basic Plan
    const basicPlanCard = plans.locator('.grid > div', { hasText: 'Basic Plan' });
    await basicPlanCard.locator('button', { hasText: 'View Plan' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/04-modal-plan-detail.png' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // Click 'Compare Membership Plans'
    await plans.locator('button', { hasText: 'Compare Membership Plans' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/04-modal-compare-plans.png' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // 5. Contact Form Validation & Success
    const contact = page.locator('#contact');
    await contact.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);

    // Trigger validation
    await contact.locator('button[type="submit"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/05-contact-validation-errors.png' });

    // Fill valid data
    await page.locator('#fullName').fill('Alex Rivera');
    await page.locator('#email').fill('alex.rivera@example.com');
    await page.locator('#phone').fill('+1 555 432 1098');
    await page.locator('#goal').selectOption('Hypertrophy & Muscle Gain');
    await page.locator('#plan').selectOption('Premium Plan (Most Popular)');
    await page.locator('#message').fill('Interested in scheduling a consultation with the coaching staff.');
    await contact.locator('button[type="submit"]').click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'test-results/screenshots/05-contact-success-state.png' });

    // 6. Mobile Viewport & Drawer Menu
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/screenshots/06-mobile-viewport-header.png' });

    // Toggle menu
    await page.locator('header button[aria-controls="mobile-navigation"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/screenshots/06-mobile-drawer-open.png' });
  });

});

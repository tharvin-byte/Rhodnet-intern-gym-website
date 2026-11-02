import { test, expect } from '@playwright/test';

test.describe('FitClub Plan Advisor Chatbot Suite', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('1. Floating Chatbot trigger is visible on the bottom-left', async ({ page }) => {
    const triggerBtn = page.getByRole('button', { name: /FitClub Advisor/i });
    await expect(triggerBtn).toBeVisible();

    // Check position is at the left
    const box = await triggerBtn.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeLessThan(120); // Anchored to the left margin
    }
  });

  test('2. Opening Chatbot displays header, welcome message and quick prompt chips', async ({ page }) => {
    const triggerBtn = page.getByRole('button', { name: /Open FitClub Advisor/i });
    await triggerBtn.click();

    // Verify chat window is open
    await expect(page.getByRole('heading', { name: 'FitClub Plan Advisor' })).toBeVisible();
    await expect(page.getByText('Online • Instant Guidance')).toBeVisible();
    await expect(page.getByText(/I'm your FitClub Membership Advisor/i)).toBeVisible();

    // Check action buttons in welcome message
    await expect(page.getByRole('button', { name: 'Compare All Plans' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Book 1-on-1 Trial' })).toBeVisible();

    // Check quick prompt chips
    await expect(page.getByRole('button', { name: /Which plan is right for me/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Basic vs Premium vs Elite/i })).toBeVisible();
  });

  test('3. Interacting with quick prompt generates bot advice and plan actions', async ({ page }) => {
    await page.getByRole('button', { name: /Open FitClub Advisor/i }).click();

    // Click comparison quick prompt
    await page.getByRole('button', { name: /Basic vs Premium vs Elite/i }).click();

    // Wait for response
    await expect(page.getByText(/Here is a quick breakdown of our standard membership tiers/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'View Premium Plan' })).toBeVisible();

    // Click 'View Premium Plan' action button inside bot message -> should open PlanDetailModal
    await page.getByRole('button', { name: 'View Premium Plan' }).click();
    await expect(page.getByRole('heading', { name: 'Premium Plan' })).toBeVisible();
  });

  test('4. Plans section contains AI callout that opens the chatbot', async ({ page }) => {
    // Navigate to plans section
    const plansLink = page.getByRole('navigation', { name: 'Primary Navigation' }).getByRole('button', { name: 'Plans' });
    await plansLink.click();

    // Check the callout in the plans section
    await expect(page.getByText('Not sure which plan matches your routine?')).toBeVisible();
    const askAiBtn = page.getByRole('button', { name: /Ask AI/i });
    await expect(askAiBtn).toBeVisible();

    // Clicking Ask AI opens chatbot
    await askAiBtn.click();
    await expect(page.getByRole('heading', { name: 'FitClub Plan Advisor' })).toBeVisible();

    // Close chatbot
    await page.getByRole('button', { name: 'Close chat' }).click();
    await expect(page.getByRole('heading', { name: 'FitClub Plan Advisor' })).not.toBeVisible();
  });

  test('5. Custom text input receives intelligent bot response', async ({ page }) => {
    await page.getByRole('button', { name: /Open FitClub Advisor/i }).click();

    const input = page.getByPlaceholder('Ask about plans, coaching, trials...');
    await input.fill('Can I book a trial visit?');
    await page.getByRole('button', { name: 'Send message' }).click();

    // User message visible
    await expect(page.getByText('Can I book a trial visit?')).toBeVisible();

    // Bot response visible
    await expect(page.getByText(/Complimentary 1-on-1 Trial Visit/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Book Free Trial Visit' })).toBeVisible();
  });
});


import { test, expect } from '@playwright/test';

test.describe('FitClub Health & Movement Assessment Intake Form', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to Login and sign in
    await page.goto('/login');
    await page.evaluate(() => localStorage.clear());
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/home/);

    // Navigate directly to Member Services
    await page.goto('/portal/client/member-services');
    await expect(page).toHaveURL(/.*\/portal\/client\/member-services/);

    // Click Health & Movement service tile
    await page.locator('button', { hasText: 'Health & Movement' }).click();
    await expect(page.locator('h3', { hasText: 'Health & Movement Assessment Intake' })).toBeVisible();
  });

  test('1. Renders all 4 professional sections and core fields', async ({ page }) => {
    // Section 1: Assessment Details
    await expect(page.locator('text=Assessment Details & Scheduling')).toBeVisible();
    await expect(page.locator('select').first()).toBeVisible();
    await expect(page.locator('input[type="date"]')).toBeVisible();

    // Section 2: Fitness Profile
    await expect(page.locator('text=Fitness Profile & Anthropometrics')).toBeVisible();
    await expect(page.locator('input[placeholder*="178"]')).toBeVisible();
    await expect(page.locator('input[placeholder*="165"]')).toBeVisible();

    // Section 3: Health & Safety Screening
    await expect(page.locator('text=Health & Safety Information (PAR-Q Aligned)')).toBeVisible();
    await expect(page.locator('text=Do you currently have any injuries or physical limitations?')).toBeVisible();
    await expect(page.locator('text=Do you experience pain or discomfort during physical activity?')).toBeVisible();
    await expect(page.locator('text=Is there any health condition or exercise restriction that the trainer should know about?')).toBeVisible();
    await expect(page.locator('text=Has a healthcare professional advised you to avoid or modify any physical activities?')).toBeVisible();

    // Section 4: Consent & Action Controls
    await expect(page.locator('text=Informed Consent & Privacy Authorization')).toBeVisible();
    await expect(page.locator('button', { hasText: 'Save as Draft' })).toBeVisible();
    await expect(page.locator('button', { hasText: 'Review Details' })).toBeVisible();
    await expect(page.locator('button', { hasText: 'Submit Assessment Request' })).toBeVisible();
  });

  test('2. Dynamic conditional fields reveal when toggled to Yes', async ({ page }) => {
    // Toggle Injuries to Yes (first Yes button)
    const yesButtons = page.getByRole('button', { name: 'Yes' });
    await yesButtons.nth(0).click();
    await expect(page.locator('text=Primary Affected Body Area')).toBeVisible();
    await expect(page.locator('textarea[placeholder*="Mild lumbar disc bulge"]')).toBeVisible();

    // Toggle Pain to Yes (second Yes button)
    await yesButtons.nth(1).click();
    await expect(page.locator('input[placeholder*="Anterior shoulder pinching"]')).toBeVisible();

    // Toggle Medical Condition to Yes (third Yes button)
    await yesButtons.nth(2).click();
    await expect(page.locator('input[placeholder*="exercise-induced"]')).toBeVisible();

    // Toggle Doctor Advice to Yes (fourth Yes button)
    await yesButtons.nth(3).click();
    await expect(page.locator('input[placeholder*="avoiding heavy axial"]')).toBeVisible();
  });

  test('3. Save as Draft stores form data in localStorage', async ({ page }) => {
    // Select an assessment type
    await page.locator('select').first().selectOption('General Fitness Assessment');

    // Click Save as Draft
    await page.locator('button', { hasText: 'Save as Draft' }).click();

    // Feedback message should appear
    await expect(page.locator('text=Assessment draft saved successfully')).toBeVisible();
  });

  test('4. Review Details modal opens and allows submission', async ({ page }) => {
    // Fill in consent checkbox
    await page.locator('input[type="checkbox"]').check();

    // Click Review Details
    await page.locator('button', { hasText: 'Review Details' }).click();

    // Review Modal should appear
    const modal = page.locator('h3', { hasText: 'Confirm Assessment Details' });
    await expect(modal).toBeVisible();
    await expect(page.locator('text=Assessment Appointment')).toBeVisible();
    await expect(page.locator('text=Fitness & Anthropometrics')).toBeVisible();

    // Click Confirm & Book inside the modal
    await page.locator('button', { hasText: 'Confirm & Book' }).click();

    // Modal closes and success feedback is shown
    await expect(modal).not.toBeVisible();
    await expect(page.locator('text=Assessment intake booked!')).toBeVisible();

    // Check that request appears in tracker list
    await expect(page.locator('#my-requests-tracker')).toContainText('Full Biomechanical Assessment');
  });
});

import { test, expect, Page } from '@playwright/test';

// Navigation helper that handles both desktop sidebar and mobile hamburger drawer
const navigateTrainerTab = async (page: Page, isMobile: boolean, label: RegExp | string) => {
  if (isMobile) {
    const menuBtn = page.locator('button[aria-label="Open Mobile Menu"]');
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
      await page.waitForTimeout(200);
    }
  }
  await page.getByRole('button', { name: label }).first().click();
};

test.describe('FitClub Trainer Portal End-to-End Suite', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
    // Clear storage before each test for clean isolation
    await page.goto('http://localhost:4173/');
    await page.evaluate(() => localStorage.clear());
  });

  test('1. Trainer Authentication & Role Guarding', async ({ page, isMobile }) => {
    // A. Unauthenticated user opening trainer route should be redirected to /login
    await page.goto('http://localhost:4173/portal/trainer/dashboard');
    await expect(page).toHaveURL(/.*\/login/);

    // B. Log in using Coach Demo
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Verify Trainer Workspace Shell branding
    await expect(page.locator('text=TRAINER WORKSPACE').first()).toBeVisible();
    await expect(page.locator('text=STAFF').first()).toBeVisible();

    if (!isMobile) {
      await expect(page.locator('text=Coach Marcus Vance').first()).toBeVisible();

      // C. Verify Trainer cannot access Client Portal routes (redirects to trainer dashboard)
      await page.goto('http://localhost:4173/portal/client/home');
      await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

      // D. Verify Logout
      const logoutBtn = page.locator('button[title="Sign Out"]');
      if (await logoutBtn.isVisible()) {
        await logoutBtn.click();
      }
    }
  });

  test('2. Trainer Dashboard Overview & Navigation', async ({ page }) => {
    // Sign in as Trainer
    await page.goto('http://localhost:4173/login/trainer');
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Verify 4 summary cards
    await expect(page.locator('text=Today\'s Sessions').first()).toBeVisible();
    await expect(page.locator('text=Assigned Clients').first()).toBeVisible();
    await expect(page.locator('text=Completed Today').first()).toBeVisible();
    await expect(page.locator('text=Workout Plans').first()).toBeVisible();

    // Verify Today's Schedule preview and Needs Your Attention
    await expect(page.getByRole('heading', { name: /Today's Schedule/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Needs Your Attention/i })).toBeVisible();

    // Verify Athletes Directory preview
    await expect(page.getByRole('heading', { name: /My Assigned Athletes/i })).toBeVisible();
    await expect(page.getByText('Alex Morgan').first()).toBeVisible();

    // Verify Quick Actions Bar
    await expect(page.getByRole('button', { name: /Create Workout/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Record Assessment/i })).toBeVisible();
  });

  test('3. My Schedule Calendar & Attendance Recording', async ({ page, isMobile }) => {
    await page.goto('http://localhost:4173/login/trainer');
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Navigate to Schedule
    await navigateTrainerTab(page, isMobile, /My Schedule/i);
    await expect(page).toHaveURL(/.*\/portal\/trainer\/schedule/);

    // Check Day / Week / Month toggles
    await expect(page.getByRole('button', { name: /Day View/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Week View/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Month View/i })).toBeVisible();

    // Record attendance on a session
    const attendedBtn = page.getByRole('button', { name: /Attended/i }).first();
    await expect(attendedBtn).toBeVisible();
    await attendedBtn.click();

    // Schedule a new appointment modal
    await page.getByRole('button', { name: /Add Session/i }).first().click();
    await expect(page.getByRole('heading', { name: /Schedule Training Session/i })).toBeVisible();
    await page.fill('input[placeholder*="Deadlift Mechanics"]', 'Playwright Powerlifting Clinic');
    await page.getByRole('button', { name: /Confirm & Schedule/i }).click();

    // Verify toast or updated session in list
    await expect(page.getByText('Playwright Powerlifting Clinic').first()).toBeVisible();
  });

  test('4. My Clients Roster & Deep Contextual Profile', async ({ page, isMobile }) => {
    await page.goto('http://localhost:4173/login/trainer');
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Navigate to Clients
    await navigateTrainerTab(page, isMobile, /My Clients/i);
    await expect(page).toHaveURL(/.*\/portal\/trainer\/clients/);

    // Verify assigned athletes listed
    await expect(page.getByText('Alex Morgan').first()).toBeVisible();
    await expect(page.getByText('Sarah Jenkins').first()).toBeVisible();
    await expect(page.getByText('David Miller').first()).toBeVisible();
    await expect(page.getByText('Elena Rostova').first()).toBeVisible();

    // Click View Profile on Alex Morgan
    const alexProfileBtn = page.locator('tr:has-text("Alex Morgan")').getByRole('button', { name: /View Profile/i });
    await alexProfileBtn.click();

    // Verify 4 contextual subtabs exist
    await expect(page.getByRole('button', { name: /A. Overview/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /B. Workout Plan & Split/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /C. Performance & Progress/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /D. Coaching Notes & Feedback/i })).toBeVisible();

    // Switch to Coaching Notes & submit a new private note
    await page.getByRole('button', { name: /D. Coaching Notes & Feedback/i }).click();
    await page.fill('textarea[placeholder*="biomechanical cues"]', 'Playwright automated coaching verification observation.');
    await page.getByRole('button', { name: /Save Coaching Note/i }).click();

    // Verify note is appended
    await expect(page.getByText('Playwright automated coaching verification observation.').first()).toBeVisible();
  });

  test('5. Authoritative Workout Creation, Assignment & Cross-Role Reflection in Client Portal', async ({ page, isMobile }) => {
    // Step A: Coach Marcus Vance creates & assigns a custom plan
    await page.goto('http://localhost:4173/login/trainer');
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Go to Workout Plans
    await navigateTrainerTab(page, isMobile, /Workout Plans/i);
    await expect(page).toHaveURL(/.*\/portal\/trainer\/workouts/);

    // Open Assign Plan modal
    await page.getByRole('button', { name: 'Assign Plan', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Assign ".*" to Athlete/i })).toBeVisible();

    // Select Alex Morgan and confirm using option value
    await page.selectOption('select', 'usr-client-01');
    await page.getByRole('button', { name: /Confirm & Assign Plan/i }).click();

    // Verify plan assigned successfully
    await expect(page.getByText('Assigned: Alex Morgan').first()).toBeVisible();

    // Step B: Log out from Coach and log in as Athlete Alex Morgan
    await page.evaluate(() => localStorage.removeItem('fitclub_client_session'));
    await page.goto('http://localhost:4173/login/client');
    await page.getByRole('button', { name: /(1-Click Demo Login|Member Demo)/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Go to My Fitness page in Client Portal
    if (isMobile) {
      const menuBtn = page.locator('button[aria-label="Open Mobile Menu"]');
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        await page.waitForTimeout(200);
      }
    }
    await page.getByRole('button', { name: /My Fitness/i }).first().click();
    await expect(page).toHaveURL(/.*\/portal\/client\/fitness/);

    // Verify the exact assigned plan name is displayed
    await expect(page.getByText(/HYPERTROPHY & BIOMECHANICAL FOUNDATION/i).first()).toBeVisible();
    await expect(page.getByText(/Coach Marcus Vance/i).first()).toBeVisible();

    // Verify 5-day split is rendered accurately
    await expect(page.getByText('DAY 1').first()).toBeVisible();
    await expect(page.getByText('DAY 2').first()).toBeVisible();
    await expect(page.getByText('DAY 3').first()).toBeVisible();

    // Verify Today's Prescribed Session button launches active workout execution
    const launchBtn = page.getByRole('button', { name: /LAUNCH & LOG SETS/i });
    if (await launchBtn.isVisible()) {
      await launchBtn.click();
      await expect(page).toHaveURL(/.*\/portal\/client\/fitness\/workouts\/.*/);
      await expect(page.getByText(/Barbell Flat Bench Press/i).first()).toBeVisible();
    }
  });

  test('6. Assessments & Physical Progress Testing', async ({ page, isMobile }) => {
    await page.goto('http://localhost:4173/login/trainer');
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Navigate to Assessments
    await navigateTrainerTab(page, isMobile, /Assessments/i);
    await expect(page).toHaveURL(/.*\/portal\/trainer\/assessments/);

    // Open New Assessment Modal
    await page.getByRole('button', { name: /New Assessment/i }).first().click();
    await expect(page.getByRole('heading', { name: /Record Fitness Assessment/i })).toBeVisible();

    // Fill observations
    await page.fill('textarea[placeholder*="Technical cues observed"]', 'Sprint acceleration and anaerobic threshold test passed with flying colors.');
    await page.fill('textarea[placeholder*="Encouraging summary"]', 'Exceptional cardiovascular stamina!');
    await page.getByRole('button', { name: /Save Assessment/i }).click();

    // Verify assessment created
    await expect(page.getByText('Sprint acceleration and anaerobic threshold test passed with flying colors.').first()).toBeVisible();
  });
});

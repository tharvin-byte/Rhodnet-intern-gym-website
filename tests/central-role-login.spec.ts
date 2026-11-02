import { test, expect } from '@playwright/test';

test.describe('FitClub Centralized Role-Based Login Integration Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage before each test for clean session state
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('1. Public Header: Contains single unified LOGIN button directing to /login', async ({ page, isMobile }) => {
    await page.goto('/');

    if (isMobile) {
      // Open mobile drawer
      await page.locator('button[aria-label="Open navigation menu"]').click();
      const mobileLoginBtn = page.locator('#mobile-navigation a:has-text("LOGIN")');
      await expect(mobileLoginBtn).toBeVisible();
      await mobileLoginBtn.click();
    } else {
      // Desktop header
      const loginBtn = page.getByRole('button', { name: /^LOGIN$/i });
      await expect(loginBtn).toBeVisible();

      // Ensure "Get in Touch" is preserved and no separate role buttons pollute the header
      await expect(page.getByRole('button', { name: 'Get in Touch', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Client Login' })).not.toBeVisible();
      await expect(page.getByRole('button', { name: 'Trainer Login' })).not.toBeVisible();

      await loginBtn.click();
    }

    // Navigates to central role selection page
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByRole('heading', { name: 'WELCOME TO FITCLUB' })).toBeVisible();
    await expect(page.getByText('Choose your portal to continue.')).toBeVisible();
  });

  test('2. Role Selection Page: Displays 3 prominent cards and navigates to Owner Login', async ({ page }) => {
    await page.goto('/login');

    // 1. Verify Card 1 — Client Portal
    await expect(page.getByRole('heading', { name: 'Client Login' })).toBeVisible();
    await expect(page.getByText('Access your workouts, membership, fitness progress, bookings and personal account.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue as Client/i })).toBeVisible();

    // 2. Verify Card 2 — Trainer Portal
    await expect(page.getByRole('heading', { name: 'Trainer Login' })).toBeVisible();
    await expect(page.getByText('Manage assigned clients, training schedules, workout plans, fitness assessments and client progress.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue as Trainer/i })).toBeVisible();

    // 3. Verify Card 3 — Gym Owner Portal (Live state)
    await expect(page.getByRole('heading', { name: 'Gym Owner Login' })).toBeVisible();
    await expect(page.getByText('Manage gym operations, members, trainers, branches, finances and business performance.')).toBeVisible();
    const ownerBtn = page.getByRole('button', { name: /Continue as Owner/i });
    await expect(ownerBtn).toBeVisible();

    // Click Continue as Owner -> Navigates to /login/owner
    await ownerBtn.click();
    await expect(page).toHaveURL(/.*\/login\/owner/);
    await expect(page.getByRole('heading', { name: 'Gym Owner Login' })).toBeVisible();
    await expect(page.getByText(/Executive Portal • Live Operations/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /1-Click Executive Demo Login/i })).toBeVisible();
  });

  test('3. Client Portal Login Experience & Role Rejection', async ({ page }) => {
    await page.goto('/login');

    // Navigate to Client Login via Card 1
    await page.getByRole('button', { name: /Continue as Client/i }).click();
    await expect(page).toHaveURL(/.*\/login\/client/);
    await expect(page.getByRole('heading', { name: 'Member Sign In' })).toBeVisible();

    // Verify Change Role button works
    await page.getByRole('button', { name: /Change Role/i }).click();
    await expect(page).toHaveURL(/.*\/login/);

    // Return to client login
    await page.getByRole('button', { name: /Continue as Client/i }).click();

    // Attempting to log in with Trainer credentials in Client Login
    await page.locator('#login-email').fill('marcus.vance@fitclub.com');
    await page.locator('#login-password').fill('Password123!');
    await page.getByRole('button', { name: /Sign In to Member Portal/i }).click();

    // Should reject with helpful message
    await expect(page.getByText(/Trainer credentials detected/i)).toBeVisible();

    // Use 1-Click Demo Login as Client Alex Morgan
    await page.getByRole('button', { name: /1-Click Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);
    await expect(page.getByRole('heading', { name: /Welcome back, Alex/i })).toBeVisible();
  });

  test('4. Trainer Portal Login Experience & Role Rejection', async ({ page }) => {
    await page.goto('/login');

    // Navigate to Trainer Login via Card 2
    await page.getByRole('button', { name: /Continue as Trainer/i }).click();
    await expect(page).toHaveURL(/.*\/login\/trainer/);
    await expect(page.getByRole('heading', { name: 'Trainer Sign In' })).toBeVisible();
    await expect(page.getByText(/Certified Staff Workspace/i)).toBeVisible();

    // Verify password visibility toggle
    const pwdInput = page.locator('#trainer-login-password');
    await pwdInput.fill('Password123!');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.locator('button[title="Show password"]').click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await page.locator('button[title="Hide password"]').click();
    await expect(pwdInput).toHaveAttribute('type', 'password');

    // Attempting to log in with Client credentials in Trainer Login
    await page.locator('#trainer-login-email').fill('alex.morgan@fitclub.com');
    await page.locator('#trainer-login-password').fill('Password123!');
    await page.getByRole('button', { name: /Sign In to Trainer Workspace/i }).click();

    // Should reject with helpful message
    await expect(page.getByText(/Access denied.*member permissions/i)).toBeVisible();

    // Use Coach Demo login
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);
    await expect(page.getByText(/Welcome, Coach Marcus Vance/i)).toBeVisible();
  });

  test('5. Cross-Role Access Control Guards', async ({ page }) => {
    // A. Unauthenticated access redirects to role login
    await page.goto('/portal/client/dashboard');
    await expect(page).toHaveURL(/.*\/login\/client/);

    await page.goto('/portal/trainer/dashboard');
    await expect(page).toHaveURL(/.*\/login\/trainer/);

    await page.goto('/portal/owner/dashboard');
    await expect(page).toHaveURL(/.*\/login\/owner/);

    // B. Authenticate as Client Alex Morgan
    await page.goto('/login/client');
    await page.getByRole('button', { name: /1-Click Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Attempt to access Trainer Portal as Client -> Kicked back to client dashboard
    await page.goto('/portal/trainer/dashboard');
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Attempt to access Owner Portal as Client -> Kicked back to client dashboard
    await page.goto('/portal/owner/dashboard');
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // C. Sign out and authenticate as Trainer Marcus Vance
    await page.evaluate(() => localStorage.clear());
    await page.goto('/login/trainer');
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Attempt to access Client Portal as Trainer -> Redirected to trainer dashboard
    await page.goto('/portal/client/dashboard');
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // Attempt to access Owner Portal as Trainer -> Redirected to trainer dashboard
    await page.goto('/portal/owner/dashboard');
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);
  });

  test('6. Session Persistence Across Page Reloads and Clean Logout', async ({ page }) => {
    // 1. Authenticate as client
    await page.goto('/login/client');
    await page.getByRole('button', { name: /1-Click Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // 2. Reload page on protected route
    await page.reload();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);
    await expect(page.getByRole('heading', { name: /Welcome back, Alex/i })).toBeVisible();

    // 3. Clear session via logout
    await page.evaluate(() => localStorage.clear());
    await page.goto('/portal/client/dashboard');
    await expect(page).toHaveURL(/.*\/login\/client/);
  });

  test('7. End-to-End Flow: Header LOGIN always navigates to /login authentication page even with active session', async ({ page, isMobile }) => {
    // 1. Visit homepage unauthenticated
    await page.goto('/');
    if (isMobile) {
      await page.locator('button[aria-label="Open navigation menu"]').click();
      await page.locator('#mobile-navigation a:has-text("LOGIN")').click();
    } else {
      await page.getByRole('button', { name: /^LOGIN$/i }).click();
    }
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByRole('heading', { name: 'WELCOME TO FITCLUB' })).toBeVisible();

    // 2. Select Trainer -> Log in as Trainer Marcus Vance
    await page.getByRole('button', { name: /Continue as Trainer/i }).click();
    await expect(page).toHaveURL(/.*\/login\/trainer/);
    await page.getByRole('button', { name: /Coach Demo/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/trainer\/dashboard/);

    // 3. Navigate back to public website while session is active
    await page.goto('/');
    // Clicking LOGIN must NOT auto-redirect into /portal/trainer/dashboard; it MUST navigate to /login
    if (isMobile) {
      await page.locator('button[aria-label="Open navigation menu"]').click();
      await page.locator('#mobile-navigation a:has-text("LOGIN")').click();
    } else {
      await page.getByRole('button', { name: /^LOGIN$/i }).click();
    }
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByRole('heading', { name: 'WELCOME TO FITCLUB' })).toBeVisible();

    // 4. On /login, clicking Switch logs out and clears the banner
    await page.getByRole('button', { name: /Switch/i }).click();
    await expect(page.getByText(/Currently signed in as/i)).not.toBeVisible();

    // 5. Select Client -> Log in as Client Alex Morgan
    await page.getByRole('button', { name: /Continue as Client/i }).click();
    await expect(page).toHaveURL(/.*\/login\/client/);
    await page.getByRole('button', { name: /1-Click Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);
  });
});

import { test, expect } from '@playwright/test';

test.describe('FitClub Client Portal & Member Authentication Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test for clean session state
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('1. Protected Route: Unauthenticated access to portal redirects to /login', async ({ page }) => {
    await page.goto('/portal/client/home');

    // Should be redirected to /login with returnUrl
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.locator('h1')).toContainText('Member Sign In');
    await expect(page.locator('text=Sign in to continue to your requested page')).toBeVisible();
  });

  test('2. Authentication: Invalid credentials display error message', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('#login-email').fill('unknown@fitclub.com');
    await page.locator('#login-password').fill('WrongPassword123!');
    await page.locator('button[type="submit"]').click();

    // Error alert should be visible
    const errorAlert = page.locator('text=Invalid email or password');
    await expect(errorAlert).toBeVisible();
  });

  test('3. Authentication: 1-Click Demo Login authenticates Alex Morgan and enters portal', async ({ page }) => {
    await page.goto('/login/client');
    
    // Click 1-Click Demo Login
    const demoBtn = page.locator('button', { hasText: '1-Click Demo Login' });
    await expect(demoBtn).toBeVisible();
    await demoBtn.click();

    // Should redirect to portal dashboard / home
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);
    await expect(page.locator('h1')).toContainText('Welcome back, Alex');
    await expect(page.locator('main').locator('text=FC-84920')).toBeVisible();
  });

  test('4. Authentication: New Visitor Client Registration creates CLIENT account', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('h1')).toContainText('Join FitClub');

    // Fill registration form
    const uniqueEmail = `test.client.${Date.now()}@example.com`;
    await page.locator('input[placeholder="e.g. Jordan Miller"]').fill('Jordan Test');
    await page.locator('input[placeholder="jordan@example.com"]').fill(uniqueEmail);
    await page.locator('input[placeholder="Min 6 chars"]').fill('SecurePass123!');
    await page.locator('input[type="checkbox"]').check();

    await page.locator('button', { hasText: 'Create Client Account' }).click();

    // Auto-login into client workspace
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/, { timeout: 8000 });
    await expect(page.locator('h1')).toContainText('Welcome back, Jordan');
  });

  test('5. Authentication: Existing Member Activation links without duplicate record', async ({ page }) => {
    await page.goto('/register');
    
    // Switch to Activate Member ID tab
    await page.locator('button', { hasText: 'Activate Member ID' }).click();

    // Fill Sarah Jenkins demo record
    await page.locator('input[placeholder="e.g. FC-10244 or FC-99120"]').fill('FC-10244');
    await page.locator('input[placeholder="sarah.j@example.com"]').fill('sarah.j@example.com');

    await page.locator('button', { hasText: 'Verify & Activate Portal' }).click();

    // Auto-login into client workspace
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/, { timeout: 8000 });
    await expect(page.locator('h1')).toContainText('Welcome back, Sarah');
    await expect(page.locator('main').locator('text=FC-10244')).toBeVisible();
  });

  test('6. Authentication: Password Recovery and Reset flow works', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.locator('input[type="email"]').fill('alex.morgan@fitclub.com');
    await page.locator('button', { hasText: 'Send Reset Instructions' }).click();

    await expect(page.locator('text=Instructions Dispatched')).toBeVisible();

    // Simulate reset link
    await page.locator('button', { hasText: 'Simulate Open Reset Link' }).click();
    await expect(page).toHaveURL(/.*\/reset-password/);

    await page.locator('input[placeholder="Minimum 8 characters"]').fill('NewPassword999!');
    await page.locator('input[placeholder="Re-enter password"]').fill('NewPassword999!');
    await page.locator('button', { hasText: 'Save Password & Sign In' }).click();

    // Redirects back to login
    await expect(page).toHaveURL(/.*\/login/, { timeout: 6000 });
  });

  test('7. Client Portal Shell: Exactly 4 primary destinations in exact order', async ({ page }) => {
    // Log in as demo client
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Desktop nav items in left sidebar
    const navButtons = page.locator('nav[aria-label="Portal Navigation"] button:not(:has-text("Member Services"))');
    await expect(navButtons).toHaveCount(4);

    const labels = await navButtons.allInnerTexts();
    const cleanLabels = labels.map(l => l.trim().split('\n')[0]);
    expect(cleanLabels).toEqual([
      'Home',
      'My Fitness',
      'Schedule & Activity',
      'Membership',
    ]);
  });

  test('8. Home Page: Content blocks (Summary, Today\'s Workout, Streak, Announcements)', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Check Membership summary card
    await expect(page.locator('text=Active Tier')).toBeVisible();
    await expect(page.locator('text=Elite Coaching & Recovery Plan')).toBeVisible();

    // Check Today\'s Workout prominent card
    await expect(page.locator('text=Upper Body Hypertrophy & Core Stability')).toBeVisible();
    await expect(page.locator('button', { hasText: 'Resume Active Workout' })).toBeVisible();

    // Check Performance Consistency (streak tracker)
    await expect(page.locator('text=This Week at a Glance')).toBeVisible();
    await expect(page.getByText('Mon', { exact: true }).first()).toBeVisible();

    // Check Trainer Note & Achievements
    await expect(page.locator('main').locator('text=Coach Marcus Vance').first()).toBeVisible();
    await expect(page.locator('text=Trap Bar Deadlift')).toBeVisible();
    await expect(page.locator('text=405 lbs')).toBeVisible();
  });

  test('9. My Fitness & Workout Execution: Set logging, timer & completion flow', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Navigate to My Fitness
    await page.goto('/portal/client/fitness');
    await expect(page).toHaveURL(/.*\/portal\/client\/fitness/);

    // Launch Today's Workout
    await page.locator('button', { hasText: 'Launch & Log Sets' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/fitness\/workouts\/wkt-today-01/);

    // Check workout title
    await expect(page.locator('h1')).toContainText('Upper Body Hypertrophy & Core Stability');

    // Rest Timer should be present with controls
    await expect(page.locator('text=Recovery Rest Timer')).toBeVisible();
    const startRestBtn = page.locator('button', { hasText: 'Start Rest' });
    await expect(startRestBtn).toBeVisible();
    await startRestBtn.click();
    await expect(page.locator('button', { hasText: 'Pause' })).toBeVisible();

    // Log a set by clicking the set completion button
    const setCompleteButtons = page.locator('button[aria-label*="Mark set"]');
    const firstSetBtn = setCompleteButtons.first();
    await firstSetBtn.click();

    // Finish workout modal
    await page.locator('button', { hasText: 'Finish Session' }).click();
    await expect(page.locator('h3', { hasText: 'Complete Session' })).toBeVisible();

    await page.locator('textarea').fill('Great workout session, felt strong on bench press.');
    await page.locator('button', { hasText: 'Save & Finish' }).click();

    // Navigates back to My Fitness
    await expect(page).toHaveURL(/.*\/portal\/client\/fitness/);
  });

  test('10. Schedule & Activity: Explore classes, book spot, cancel booking', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Navigate to Schedule
    await page.goto('/portal/client/schedule');
    await expect(page).toHaveURL(/.*\/portal\/client\/schedule/);

    // Check nearest confirmed session
    await expect(page.locator('text=Nearest Confirmed Session')).toBeVisible();
    await expect(page.getByText(/1-on-1 Biomechanics/i).first()).toBeVisible();

    // Switch to Explore Classes tab
    await page.locator('button', { hasText: 'Explore Classes' }).click();
    await expect(page.locator('text=Filter By Type:')).toBeVisible();

    // Find a class with reserve spot button
    const reserveButtons = page.locator('button', { hasText: 'Reserve Spot' });
    if (await reserveButtons.count() > 0) {
      await reserveButtons.first().click();
      await expect(page.locator('text=Spot Reserved').first()).toBeVisible();
    }

    // Switch back to Upcoming Sessions and test cancellation dialog
    await page.locator('button', { hasText: 'Upcoming Sessions' }).click();
    const cancelBtn = page.locator('button', { hasText: 'Cancel Booking' }).first();
    await cancelBtn.click();

    // Modal opens
    await expect(page.locator('h3', { hasText: 'Cancel Reservation?' })).toBeVisible();
    await page.locator('button', { hasText: 'Confirm Cancel' }).click();
  });

  test('11. Membership: 3 Internal Subdivisions (My Membership, Explore Plans, Billing & Payments)', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Navigate to Membership
    await page.goto('/portal/client/membership');
    await expect(page).toHaveURL(/.*\/portal\/client\/membership/);

    // Verify all 3 subdivision tabs are present
    const subTabs = page.locator('div[role="tablist"][aria-label="Membership subdivisions"] button');
    await expect(subTabs).toHaveCount(3);
    await expect(page.locator('button', { hasText: 'My Membership' })).toBeVisible();
    await expect(page.locator('button', { hasText: 'Explore Plans' })).toBeVisible();
    await expect(page.locator('button', { hasText: 'Billing & Payments' })).toBeVisible();

    // --- Subdivision 1: My Membership ---
    await expect(page.locator('text=Digital Pass')).toBeVisible();
    await expect(page.locator('main').locator('text=Alex Morgan').first()).toBeVisible();
    await expect(page.locator('text=Plan Benefits & Entitlements')).toBeVisible();

    // Open Pause Membership modal
    await page.locator('button', { hasText: 'Request Pause' }).click();
    await expect(page.locator('h3', { hasText: 'Freeze Facility Access' })).toBeVisible();
    await page.locator('input[type="date"]').first().fill('2026-11-20');
    await page.locator('input[type="date"]').nth(1).fill('2026-12-05');
    await page.locator('input[placeholder*="Work travel"]').fill('International travel');
    await page.locator('button', { hasText: 'Confirm Pause Request' }).click();

    // --- Subdivision 2: Explore Plans ---
    await page.locator('button', { hasText: 'Explore Plans' }).click();
    await expect(page.locator('h3', { hasText: 'Explore FitClub Memberships' })).toBeVisible();

    // 1. Standard Memberships (Basic, Premium, Elite)
    await expect(page.locator('h4', { hasText: 'Basic Plan' })).toBeVisible();
    await expect(page.locator('h4', { hasText: 'Premium Plan' })).toBeVisible();
    await expect(page.locator('h4', { hasText: 'Elite Plan' })).toBeVisible();
    await expect(page.locator('text=Current Active Plan')).toBeVisible();

    // 2. Specialized Coaching (Prenatal/Pregnancy, Calisthenics, Active Aging, Competition)
    await page.locator('button', { hasText: 'Specialized Coaching' }).click();
    await expect(page.locator('h4', { hasText: 'Prenatal & Postnatal Coaching' })).toBeVisible();
    await expect(page.locator('h4', { hasText: 'Calisthenics & Bodyweight Mastery' })).toBeVisible();
    await expect(page.locator('h4', { hasText: 'Active Aging & Longevity (50+)' })).toBeVisible();
    await expect(page.locator('h4', { hasText: 'Competition & Athlete Peaking' })).toBeVisible();

    // 3. View All Plans
    await page.locator('button', { hasText: 'View All Plans' }).click();
    await expect(page.locator('h4', { hasText: 'Basic Plan' })).toBeVisible();
    await expect(page.locator('h4', { hasText: 'Prenatal & Postnatal Coaching' })).toBeVisible();

    // Test Billing Frequency Toggle
    await page.locator('button', { hasText: 'Quarterly' }).click();
    await expect(page.locator('text=-10%').first()).toBeVisible();
    await page.locator('button', { hasText: 'Yearly' }).click();
    await expect(page.locator('text=-20%').first()).toBeVisible();

    // Open Compare Plans Modal
    await page.locator('button', { hasText: 'Compare Membership Plans' }).first().click();
    await expect(page.getByText(/Compare FitClub Plans & Programs/i).first()).toBeVisible();
    // Test Specialized Comparison in Compare Modal
    await page.locator('button', { hasText: 'Specialized Coaching (4 Programs)' }).click();
    await expect(page.locator('text=OB-GYN safe protocol').first()).toBeVisible();
    // Select a plan inside Compare Modal to dismiss it and test plan selection from compare
    await page.locator('button', { hasText: 'Choose Prenatal' }).click();
    await expect(page.locator('h3', { hasText: 'Confirm Plan Switch' })).toBeVisible();
    // Dismiss confirmation modal
    await page.locator('button', { hasText: 'Cancel' }).click();

    // --- Subdivision 3: Billing & Payments ---
    await page.locator('button', { hasText: 'Billing & Payments' }).click();
    await expect(page.locator('text=Payment & Invoice History')).toBeVisible();
    await expect(page.locator('text=Visa •••• 4242').first()).toBeVisible();
    await expect(page.locator('text=$0.00 Dues')).toBeVisible();

    // View Receipt
    const viewReceiptBtn = page.locator('button', { hasText: 'View Receipt' }).first();
    await viewReceiptBtn.click();

    // Receipt modal opens
    await expect(page.locator('text=Official Payment Receipt')).toBeVisible();
    await expect(page.locator('button', { hasText: 'Print or Save PDF' })).toBeVisible();
    // Close receipt modal
    await page.locator('button[aria-label="Close receipt"]').click();
    await expect(page.locator('text=Official Payment Receipt')).not.toBeVisible();
  });

  test('12. Member Services (Auxiliary): Coach change, health checkup, QR issue report', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Open Member Services
    await page.goto('/portal/client/member-services');
    await expect(page).toHaveURL(/.*\/portal\/client\/member-services/);

    // 4 Service tiles
    await expect(page.locator('text=Change Coach')).toBeVisible();
    await expect(page.locator('text=Health & Movement')).toBeVisible();
    await expect(page.locator('text=Report Facility Issue')).toBeVisible();
    await expect(page.locator('text=Member Support')).toBeVisible();

    // Select Report Facility Issue
    await page.locator('button', { hasText: 'Report Facility Issue' }).click();
    await expect(page.locator('h3', { hasText: 'Report Gym Issue or Fault' })).toBeVisible();

    // Simulate QR code click
    await page.locator('button', { hasText: 'Bench 04' }).click();
    await page.locator('textarea[placeholder*="Provide details"]').fill('Cable pulley sticking at low pin setting.');
    await page.locator('button', { hasText: 'Submit Ticket to Maintenance' }).click();

    // Ticket generated in tracking list
    await expect(page.locator('text=Cable pulley sticking at low pin setting.')).toBeVisible();
  });

  test('13. Explore Plans: Selecting plan opens confirmation modal, requires authorization checkbox, updates membership', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Navigate to Membership -> Explore Plans
    await page.goto('/portal/client/membership');
    await page.locator('button', { hasText: 'Explore Plans' }).click();

    // Initially on Elite tier; click Switch to Premium Plan
    const switchPremiumBtn = page.locator('button', { hasText: 'Switch to Premium Plan' });
    await expect(switchPremiumBtn).toBeVisible();
    await switchPremiumBtn.scrollIntoViewIfNeeded();
    await switchPremiumBtn.click();

    // Confirmation modal opens
    await expect(page.locator('h3', { hasText: 'Confirm Plan Switch' })).toBeVisible();
    await expect(page.locator('text=Premium Plan').first()).toBeVisible();

    // Confirm button should be disabled without checking authorization
    const confirmBtn = page.locator('button', { hasText: 'Confirm Plan Change' });
    await expect(confirmBtn).toBeDisabled();

    // Check authorization box
    await page.locator('input[type="checkbox"]').check();
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    // Verify feedback message & updated tier
    await expect(page.locator('text=Success! Your membership has been updated to Premium Plan')).toBeVisible();
    await expect(page.locator('text=Premium Tier • Active')).toBeVisible();
  });

  test('14. Ask Chatbot (Auxiliary): ChatGPT-style AI assistant answers queries and creates threads', async ({ page }) => {
    await page.goto('/login/client');
    await page.locator('button', { hasText: '1-Click Demo Login' }).click();
    await expect(page).toHaveURL(/.*\/portal\/client\/(dashboard|home)/);

    // Open Ask Chatbot via Profile Menu (accessible on both desktop & mobile)
    await page.locator('button[aria-label="Member profile menu"]').click();
    await page.locator('button', { hasText: 'Ask Chatbot' }).last().click();

    await expect(page).toHaveURL(/.*\/portal\/client\/chatbot/);
    await expect(page.locator('h1', { hasText: 'How can I help you today' })).toBeVisible();

    // Click a suggestion card
    await page.locator('button', { hasText: "What's my workout today?" }).click();
    await expect(page.locator('text=Upper Body Hypertrophy & Core Stability').first()).toBeVisible();

    // Send a custom question about membership
    await page.locator('textarea[aria-label="Message FitClub AI"]').fill('When does my membership renew?');
    await page.locator('button[aria-label="Send message"]').click();
    await expect(page.locator('text=Elite Coaching & Recovery Plan').first()).toBeVisible();

    // Start a new chat
    await page.locator('button', { hasText: 'New Chat' }).first().click();
    await expect(page.locator('h1', { hasText: 'How can I help you today' })).toBeVisible();
  });
});


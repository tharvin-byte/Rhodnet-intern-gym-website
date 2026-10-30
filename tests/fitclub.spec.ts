import { test, expect } from '@playwright/test';

test.describe('FitClub Gym Homepage - Comprehensive E2E Verification', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for header to be visible
    await expect(page.locator('header[role="banner"]')).toBeVisible({ timeout: 10000 });
  });

  /* -------------------------------------------------------------------------- */
  /* 1. Header Navigation                                                       */
  /* -------------------------------------------------------------------------- */
  test.describe('1. Header Navigation', () => {
    test('Header contains exactly 4 primary navigation tabs on desktop', async ({ page, isMobile }) => {
      test.skip(isMobile, 'Desktop navigation tested on desktop viewport');

      // Primary navigation container
      const primaryNav = page.locator('header nav[aria-label="Primary Navigation"]');
      await expect(primaryNav).toBeVisible();

      // Get all navigation buttons inside primary nav
      const navButtons = primaryNav.locator('button');
      await expect(navButtons).toHaveCount(4);

      // Verify exact tab labels
      const tabLabels = await navButtons.allInnerTexts();
      expect(tabLabels.map((t) => t.trim())).toEqual([
        'Home',
        'Transformations',
        'Experience',
        'Plans',
      ]);
    });

    test('Clicking navigation tabs scrolls to their respective sections', async ({ page, isMobile }) => {
      test.skip(isMobile, 'Desktop navigation tested on desktop viewport');

      const primaryNav = page.locator('header nav[aria-label="Primary Navigation"]');

      // 1. Click Transformations tab
      const transformationsBtn = primaryNav.locator('button', { hasText: 'Transformations' });
      await transformationsBtn.click();
      await expect(page).toHaveURL(/#transformations/);
      const transformationsSection = page.locator('#transformations');
      await expect(transformationsSection).toBeInViewport();

      // 2. Click Experience tab
      const experienceBtn = primaryNav.locator('button', { hasText: 'Experience' });
      await experienceBtn.click();
      await expect(page).toHaveURL(/#experience/);
      const experienceSection = page.locator('#experience');
      await expect(experienceSection).toBeInViewport();

      // 3. Click Plans tab
      const plansBtn = primaryNav.locator('button', { hasText: 'Plans' });
      await plansBtn.click();
      await expect(page).toHaveURL(/#plans/);
      const plansSection = page.locator('#plans');
      await expect(plansSection).toBeInViewport();

      // 4. Click Home tab
      const homeBtn = primaryNav.locator('button', { hasText: 'Home' });
      await homeBtn.click();
      await expect(page).toHaveURL(/#home/);
      const homeSection = page.locator('#home');
      await expect(homeSection).toBeInViewport();
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 2. Transformations Section Filter Chips                                    */
  /* -------------------------------------------------------------------------- */
  test.describe('2. Transformations Section Filters', () => {
    test('Filter chips appropriately filter transformation cards', async ({ page }) => {
      const transformationsSection = page.locator('#transformations');
      await transformationsSection.scrollIntoViewIfNeeded();

      const filterList = transformationsSection.locator('[role="tablist"][aria-label="Filter transformations by category"]');
      await expect(filterList).toBeVisible();

      const chips = ['All', 'Weight Loss', 'Muscle Gain', 'Strength', 'Fitness'];

      // Verify all 5 filter chips exist
      for (const chip of chips) {
        await expect(filterList.locator(`role=tab[name="${chip}"]`)).toBeVisible();
      }

      // Helper function to click category and verify all visible cards match
      const selectCategoryAndVerify = async (categoryName: string, expectedCategoryUpper: string, expectedCount: number) => {
        await filterList.locator(`role=tab[name="${categoryName}"]`).click();

        // Auto-wait for the expected count of cards to render
        const cards = transformationsSection.locator('.grid.grid-cols-1 > div');
        await expect(cards).toHaveCount(expectedCount);

        for (let i = 0; i < expectedCount; i++) {
          const badge = cards.nth(i).locator('.absolute.top-2\\.5.left-2\\.5');
          const text = await badge.innerText();
          expect(text.trim().toUpperCase()).toBe(expectedCategoryUpper);
        }
      };

      // 1. Initial State: 'All' has 4 cards (from 6 total in dataset)
      const initialCards = transformationsSection.locator('.grid.grid-cols-1 > div');
      await expect(initialCards).toHaveCount(4);

      // 2. Filter: 'Weight Loss' (2 items: Jordan M. and Derek S.)
      await selectCategoryAndVerify('Weight Loss', 'WEIGHT LOSS', 2);

      // 3. Filter: 'Muscle Gain' (1 item: Kavita R.)
      await selectCategoryAndVerify('Muscle Gain', 'MUSCLE GAIN', 1);

      // 4. Filter: 'Strength' (2 items: Liam K. and Chloe B.)
      await selectCategoryAndVerify('Strength', 'STRENGTH', 2);

      // 5. Filter: 'Fitness' (1 item: Maya T.)
      await selectCategoryAndVerify('Fitness', 'FITNESS', 1);

      // 6. Reset Filter: 'All' (4 visible in carousel)
      await filterList.locator('role=tab[name="All"]').click();
      await expect(transformationsSection.locator('.grid.grid-cols-1 > div')).toHaveCount(4);
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 3. Experience Section Filter Tabs                                          */
  /* -------------------------------------------------------------------------- */
  test.describe('3. Experience Section Filters', () => {
    test('Filter tabs filter experience media cards properly', async ({ page }) => {
      const experienceSection = page.locator('#experience');
      await experienceSection.scrollIntoViewIfNeeded();

      const filterList = experienceSection.locator('[role="tablist"][aria-label="Filter experience by type"]');
      await expect(filterList).toBeVisible();

      const tabs = ['All', 'Videos', 'Images', 'Member Stories'];

      // Verify all 4 filter tabs exist
      for (const tab of tabs) {
        await expect(filterList.locator(`role=tab[name="${tab}"]`)).toBeVisible();
      }

      // Helper function to click tab and verify filtered cards
      const selectTabAndVerify = async (tabName: string, expectedBadgesUpper: string[]) => {
        await filterList.locator(`role=tab[name="${tabName}"]`).click();

        const cards = experienceSection.locator('.grid.grid-cols-1 > div');
        await expect(cards).toHaveCount(expectedBadgesUpper.length);

        for (let i = 0; i < expectedBadgesUpper.length; i++) {
          const badge = cards.nth(i).locator('.absolute.top-3.left-3 span');
          const text = await badge.innerText();
          expect(expectedBadgesUpper).toContain(text.trim().toUpperCase());
        }
      };

      // 1. Click 'Videos' tab
      await selectTabAndVerify('Videos', ['VIDEO SPOTLIGHT', 'COACHING CLIP']);
      // Verify play icons exist on video cards
      const playIcons = experienceSection.locator('.grid.grid-cols-1 > div svg.fill-current');
      expect(await playIcons.count()).toBe(2);

      // 2. Click 'Images' tab
      await selectTabAndVerify('Images', ['FACILITY GALLERY', 'FACILITY GALLERY']);

      // 3. Click 'Member Stories' tab
      await selectTabAndVerify('Member Stories', ['MEMBER STORY', 'MEMBER STORY']);

      // 4. Return to 'All'
      await filterList.locator('role=tab[name="All"]').click();
      await expect(experienceSection.locator('.grid.grid-cols-1 > div')).toHaveCount(4);
    });

    test('Clicking Explore All Experiences navigates to dedicated /experience page and back', async ({ page }) => {
      const experienceSection = page.locator('#experience');
      await experienceSection.scrollIntoViewIfNeeded();

      // Click 'Explore All Experiences' button
      const exploreBtn = experienceSection.locator('button', { hasText: 'Explore All Experiences' });
      await expect(exploreBtn).toBeVisible();
      await exploreBtn.click();

      // Should navigate to /experience
      await expect(page).toHaveURL(/\/experience/);
      await expect(page.locator('h1', { hasText: 'REAL MEMBERS. AUTHENTIC EXPERIENCES.' })).toBeVisible();

      // Check format filter dropdown exists
      const formatSelect = page.locator('#filter-type');
      await expect(formatSelect).toBeVisible();

      // Verify cards render on dedicated experience page
      const cards = page.locator('.grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3 > div');
      expect(await cards.count()).toBeGreaterThanOrEqual(6);

      // Click 'Back to Home'
      const backBtn = page.locator('button', { hasText: 'Back to Home' }).first();
      await backBtn.click();

      // Should return to home /#experience
      await expect(page).toHaveURL(/\/#experience/);
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 4. Membership Plans Section Modals                                         */
  /* -------------------------------------------------------------------------- */
  test.describe('4. Membership Plans Section Modals', () => {
    test('Clicking View Plan opens detail modal and closing works', async ({ page }) => {
      const plansSection = page.locator('#plans');
      await plansSection.scrollIntoViewIfNeeded();

      // Find the 'View Plan' button on the Basic Plan card
      const basicPlanCard = plansSection.locator('.grid > div', { hasText: 'Basic Plan' });
      const viewPlanBtn = basicPlanCard.locator('button', { hasText: 'View Plan' });
      await viewPlanBtn.click();

      // Detail modal should open
      const modal = page.locator('div[role="dialog"]');
      await expect(modal).toBeVisible();
      await expect(modal.locator('#modal-title')).toHaveText('Basic Plan');
      await expect(modal.locator('text=Core Inclusions')).toBeVisible();
      await expect(modal.locator('text=Gym access')).toBeVisible();

      // Close modal using close button
      const closeBtn = modal.locator('button[aria-label="Close dialog"]');
      await closeBtn.click();
      await expect(modal).not.toBeVisible();
    });

    test('Clicking Compare Membership Plans opens comparison modal', async ({ page }) => {
      const plansSection = page.locator('#plans');
      await plansSection.scrollIntoViewIfNeeded();

      const compareBtn = plansSection.locator('button', { hasText: 'Compare Membership Plans' });
      await expect(compareBtn).toBeVisible();
      await compareBtn.click();

      // Comparison modal should open
      const modal = page.locator('div[role="dialog"]');
      await expect(modal).toBeVisible();
      await expect(modal.locator('#modal-title')).toHaveText('Compare FitClub Membership Plans');

      // Check table columns & structure
      const table = modal.locator('table');
      await expect(table).toBeVisible();
      await expect(table.locator('th', { hasText: 'Basic' })).toBeVisible();
      await expect(table.locator('th', { hasText: 'Premium' })).toBeVisible();
      await expect(table.locator('th', { hasText: 'Elite' })).toBeVisible();

      // Close modal using escape key
      await page.keyboard.press('Escape');
      await expect(modal).not.toBeVisible();
    });

    test('Specialized coaching programs tab displays 4 specialized tracks and syncs with contact form', async ({ page }) => {
      const plansSection = page.locator('#plans');
      await plansSection.scrollIntoViewIfNeeded();

      // Switch to Specialized Coaching tab
      const specTab = plansSection.locator('role=tab[name*="Specialized Coaching"]');
      await expect(specTab).toBeVisible();
      await specTab.click();

      // Verify all 4 programs are visible
      const specCards = plansSection.locator('.grid > div');
      await expect(specCards).toHaveCount(4);
      await expect(plansSection.locator('.grid > div', { hasText: 'PRENATAL & POSTNATAL' })).toBeVisible();
      await expect(plansSection.locator('.grid > div', { hasText: 'CALISTHENICS' })).toBeVisible();
      await expect(plansSection.locator('.grid > div', { hasText: 'ACTIVE AGING' })).toBeVisible();
      await expect(plansSection.locator('.grid > div', { hasText: 'COMPETITION' })).toBeVisible();

      // Open Prenatal & Postnatal Coaching modal
      const prenatalCard = plansSection.locator('.grid > div', { hasText: 'PRENATAL & POSTNATAL' });
      await prenatalCard.locator('button', { hasText: 'View Plan' }).click();

      const modal = page.locator('div[role="dialog"]');
      await expect(modal).toBeVisible();
      await expect(modal.locator('#modal-title')).toHaveText('Prenatal & Postnatal Coaching');

      // Click Inquire About This Plan -> scrolls to Contact form and preselects plan
      await modal.locator('button', { hasText: 'Inquire About This Plan' }).click();
      await expect(modal).not.toBeVisible();

      const planSelect = page.locator('#plan');
      await expect(planSelect).toHaveValue('Prenatal & Postnatal Coaching');
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 5. Contact Form in Ready to Start Section                                  */
  /* -------------------------------------------------------------------------- */
  test.describe('5. Contact Form Validation and Submission', () => {
    test('Shows validation errors on invalid empty submit', async ({ page }) => {
      const contactSection = page.locator('#contact');
      await contactSection.scrollIntoViewIfNeeded();

      const submitBtn = contactSection.locator('button[type="submit"]');
      await submitBtn.click();

      // Error messages should appear
      await expect(page.locator('#name-error')).toBeVisible();
      await expect(page.locator('#name-error')).toHaveText('Please enter your full name');

      await expect(page.locator('#email-error')).toBeVisible();
      await expect(page.locator('#email-error')).toHaveText('Please enter your email address');

      await expect(page.locator('#message-error')).toBeVisible();
      await expect(page.locator('#message-error')).toHaveText('Please let us know how we can help you');
    });

    test('Shows email format validation error when invalid email entered', async ({ page }) => {
      const contactSection = page.locator('#contact');
      await contactSection.scrollIntoViewIfNeeded();

      await page.locator('#fullName').fill('Test User');
      await page.locator('#email').fill('not-an-email');
      await page.locator('#message').fill('Testing inquiries');

      const submitBtn = contactSection.locator('button[type="submit"]');
      await submitBtn.click();

      await expect(page.locator('#email-error')).toBeVisible();
      await expect(page.locator('#email-error')).toHaveText('Please enter a valid email address');
    });

    test('Submitting valid form displays success confirmation state and allows reset', async ({ page }) => {
      const contactSection = page.locator('#contact');
      await contactSection.scrollIntoViewIfNeeded();

      // Fill in valid details
      await page.locator('#fullName').fill('Morgan Chase');
      await page.locator('#email').fill('morgan.chase@example.com');
      await page.locator('#phone').fill('+1 555 987 6543');
      await page.locator('#goal').selectOption('Strength & Powerlifting');
      await page.locator('#plan').selectOption('Premium Plan (Most Popular)');
      await page.locator('#message').fill('I want to schedule a strength assessment this Saturday morning.');

      // Submit
      const submitBtn = contactSection.locator('button[type="submit"]');
      await submitBtn.click();

      // Verify success confirmation state appears
      const successState = contactSection.locator('[role="status"]');
      await expect(successState).toBeVisible({ timeout: 5000 });
      await expect(successState.locator('h3')).toHaveText('Enquiry Received!');
      await expect(successState).toContainText('Morgan Chase');
      await expect(successState).toContainText('Premium Plan (Most Popular)');

      // Verify reset button works
      const resetBtn = successState.locator('button', { hasText: 'Submit Another Inquiry' });
      await resetBtn.click();

      // Form should be visible again with empty inputs
      await expect(page.locator('#fullName')).toBeVisible();
      await expect(page.locator('#fullName')).toHaveValue('');
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 6. Mobile Viewport & Mobile Drawer Menu Toggle                             */
  /* -------------------------------------------------------------------------- */
  test.describe('6. Mobile Viewport & Drawer Menu', () => {
    test('Mobile view shows hamburger toggle and drawer menu functions properly', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/');
      await expect(page.locator('header[role="banner"]')).toBeVisible();
      // Desktop nav should be hidden
      const desktopNav = page.locator('header nav[aria-label="Primary Navigation"]');
      await expect(desktopNav).toBeHidden();

      // Hamburger button should be visible
      const menuBtn = page.locator('header button[aria-controls="mobile-navigation"]');
      await expect(menuBtn).toBeVisible();
      await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');

      // Click to open drawer
      await menuBtn.click();
      await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');

      // Mobile navigation drawer should appear
      const mobileDrawer = page.locator('#mobile-navigation');
      await expect(mobileDrawer).toBeVisible();

      // Verify exactly 4 primary tabs inside mobile drawer
      const drawerNavButtons = mobileDrawer.locator('button:not(:has-text("Contact Our Team"))');
      await expect(drawerNavButtons).toHaveCount(4);
      const tabTexts = await drawerNavButtons.allInnerTexts();
      expect(tabTexts.map((t) => t.trim().split('\n')[0])).toEqual([
        'Home',
        'Transformations',
        'Experience',
        'Plans',
      ]);

      // Click a navigation link (e.g. 'Transformations')
      const transformationsBtn = mobileDrawer.locator('button', { hasText: 'Transformations' });
      await transformationsBtn.click();

      // Drawer should close
      await expect(mobileDrawer).not.toBeVisible();

      // Page should have navigated to Transformations section
      await expect(page).toHaveURL(/#transformations/);
      const transformationsHeading = page.locator('#transformations-heading');
      await expect(transformationsHeading).toBeInViewport();

      // Re-open menu to test close (X) toggle
      await menuBtn.click();
      await expect(mobileDrawer).toBeVisible();
      await menuBtn.click();
      await expect(mobileDrawer).not.toBeVisible();
    });
  });

});

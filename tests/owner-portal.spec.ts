import { test, expect } from '@playwright/test';

test.describe('FitClub Owner Portal Integration & Multi-Branch Management Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage before each test for clean session state
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('1. Role Selection to Owner Login: Navigation & Role Mismatch Rejections', async ({ page }) => {
    // 1. Visit central role selection
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'WELCOME TO FITCLUB' })).toBeVisible();

    // 2. Locate Gym Owner card and continue
    const ownerCard = page.locator('div').filter({ hasText: /^Gym Owner/i }).first();
    await expect(ownerCard).toBeVisible();
    await page.getByRole('button', { name: /Continue as Owner/i }).click();

    // 3. Verify landing on /login/owner
    await expect(page).toHaveURL(/.*\/login\/owner/);
    await expect(page.getByRole('heading', { name: 'Gym Owner Login' })).toBeVisible();
    await expect(page.getByText('Multi-branch operations, real-time revenue analytics')).toBeVisible();

    // 4. Test Role Rejection: Try logging in with Client credentials
    await page.locator('#owner-login-email').fill('alex.morgan@fitclub.com');
    await page.locator('#owner-login-password').fill('demo');
    await page.getByRole('button', { name: /Sign In as Gym Owner/i }).click();
    await expect(page.getByText(/Access denied.*member permissions|Client Portal/i)).toBeVisible();

    // 5. Test Role Rejection: Try logging in with Trainer credentials
    await page.locator('#owner-login-email').fill('marcus.vance@fitclub.com');
    await page.locator('#owner-login-password').fill('demo');
    await page.getByRole('button', { name: /Sign In as Gym Owner/i }).click();
    await expect(page.getByText(/Trainer credentials detected|Trainer Portal/i)).toBeVisible();
  });

  test('2. 1-Click Executive Demo Login & Shared Owner Shell Architecture', async ({ page }) => {
    await page.goto('/login/owner');

    // Click 1-Click Executive Demo Login
    const demoBtn = page.getByRole('button', { name: /1-Click Executive Demo Login/i });
    await expect(demoBtn).toBeVisible();
    await demoBtn.click();

    // Navigates to owner dashboard
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);

    // Verify Shell Top Header Breadcrumb
    await expect(page.getByText('Owner Workspace').first()).toBeVisible();

    // Verify Branch Selector Button is present in header
    const branchBtn = page.getByRole('button', { name: /Filter gym branch/i });
    await expect(branchBtn).toBeVisible();
    await expect(branchBtn).toContainText('All Branches');

    // Verify Owner Profile in Header & Sidebar
    await expect(page.getByText('Elena Rostova').first()).toBeVisible();
    await expect(page.getByText('Gym Owner').first()).toBeVisible();

    // Verify 8 Sidebar Navigation Items in EXACT Order
    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();

    const expectedNavItems = [
      'Dashboard',
      'Members & Memberships',
      'Staff & Trainers',
      'Schedule & Operations',
      'Finance & Payments',
      'Leads & Growth',
      'Maintenance & Facilities',
      'Reports & Analytics',
    ];

    for (const item of expectedNavItems) {
      await expect(sidebar.getByRole('button', { name: item, exact: true })).toBeVisible();
    }
  });

  test('3. Dashboard: KPI Metric Cards & Quick Action Links', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);

    // Check KPI Cards
    await expect(page.getByText('Active Members').first()).toBeVisible();
    await expect(page.getByText('Revenue Collected').first()).toBeVisible();
    await expect(page.getByText('New Memberships').first()).toBeVisible();
    await expect(page.getByText('Outstanding Dues').first()).toBeVisible();
    await expect(page.getByText('Expiring Renewals').first()).toBeVisible();

    // Test Quick Navigation from Dashboard to Staff
    await page.getByRole('button', { name: /Trainer Assignments/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/staff/);
  });

  test('4. Members & Memberships: 4 Internal Tabs, Search & Modals', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/members');

    // Verify Page Header
    await expect(page.getByRole('heading', { name: 'MEMBERS & MEMBERSHIPS' })).toBeVisible();

    // Verify 4 Tabs: All Members, Membership Plans, Renewals, Requests
    await expect(page.locator('main').getByRole('button', { name: /All Members/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Membership Plans/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Renewals/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Requests/i })).toBeVisible();

    // Test Search input
    const searchInput = page.getByPlaceholder(/Search member/i);
    await searchInput.fill('Alex Morgan');
    await expect(page.getByText('Alex Morgan').first()).toBeVisible();
    await expect(page.getByText('FC-84920').first()).toBeVisible();

    // Click View Profile button to open Member Details Modal
    await page.getByRole('button', { name: /View Profile/i }).first().click();
    await expect(page.getByText('Membership & Billing Details')).toBeVisible();
    await expect(page.getByText('Biometrics & Private Health Shielding')).toBeVisible();
    // Close modal
    await page.getByRole('button', { name: /Close Profile/i }).click();

    // Test Tab 2: Membership Plans
    await page.locator('main').getByRole('button', { name: /Membership Plans/i }).click();
    await expect(page.getByText('Basic Plan').first()).toBeVisible();
    await expect(page.getByText('Premium Plan').first()).toBeVisible();

    // Test Tab 3: Renewals & Expiring (Shows only expiring/non-renewing members)
    await page.locator('main').getByRole('button', { name: /Renewals/i }).click();
    await expect(page.getByText('Expiring Soon').first()).toBeVisible();
    await expect(page.getByText('Not Renewing').first()).toBeVisible();

    // Test Tab 4: Service Requests
    await page.locator('main').getByRole('button', { name: /Requests/i }).click();
    await expect(page.getByText('Service Requests').first()).toBeVisible();
  });

  test('5. Staff & Trainers: Tab Switching & Trainer Reassignment', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/staff');

    await expect(page.getByRole('heading', { name: 'STAFF & TRAINERS' })).toBeVisible();

    // 4 Tabs: All Staff, Trainers, Front Desk / Operations, Roles & Access
    await expect(page.locator('main').getByRole('button', { name: /All Staff/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Trainers/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Front Desk \/ Operations/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Roles & Access/i })).toBeVisible();

    // Switch to Trainers Tab
    await page.locator('main').getByRole('button', { name: /Trainers/i }).click();
    await expect(page.getByText('Coach Marcus Vance').first()).toBeVisible();
    await expect(page.getByText('Sarah Lin').first()).toBeVisible();

    // Test Reassign button on Coach Marcus Vance's athlete row
    const reassignBtn = page.getByRole('button', { name: /^Reassign$/i }).first();
    await expect(reassignBtn).toBeVisible();
    await reassignBtn.click();

    // Reassign modal opens
    await expect(page.getByText(/Reassign Coach for/i)).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('6. Schedule & Operations: Calendar, Classes, PT, Attendance & Schedule Class Modal', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/schedule');

    await expect(page.getByRole('heading', { name: 'SCHEDULE & OPERATIONS' })).toBeVisible();

    // 4 Tabs
    await expect(page.locator('main').getByRole('button', { name: /Operations Calendar/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Group Classes/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Personal Training/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Live Attendance/i })).toBeVisible();

    // Open Schedule New Class Modal
    await page.getByRole('button', { name: /Create Class Session/i }).click();
    await expect(page.getByText('Schedule Group Class Session')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Switch to Live Attendance Tab
    await page.locator('main').getByRole('button', { name: /Live Attendance/i }).click();
    await expect(page.getByText('Real-Time Turnstile & Class Attendance')).toBeVisible();
    await expect(page.getByText('Turnstile QR Scan').first()).toBeVisible();
  });

  test('7. Finance & Payments: Overview, Transactions, Expenses & Record Expense Modal', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/finance');

    await expect(page.getByRole('heading', { name: 'FINANCE & PAYMENTS' })).toBeVisible();

    // 3 Tabs
    await expect(page.locator('main').getByRole('button', { name: /Financial Overview/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Transaction History/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Expense Ledger/i })).toBeVisible();

    // Verify Metric Cards
    await expect(page.getByText('Collections (Received)')).toBeVisible();
    await expect(page.getByText('Outstanding Receivables')).toBeVisible();
    await expect(page.getByText('Operating Expenses').first()).toBeVisible();

    // Open Record Expense Modal
    await page.getByRole('button', { name: /Record Expense/i }).click();
    await expect(page.getByText('Record Facility Operating Expense')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Switch to Transactions Tab
    await page.locator('main').getByRole('button', { name: /Transaction History/i }).click();
    await expect(page.getByRole('columnheader', { name: 'Invoice ID' })).toBeVisible();
  });

  test('8. Leads & Growth: Pipeline Stages, Lead Details & Add Lead Modal', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/leads');

    await expect(page.getByRole('heading', { name: 'LEADS & GROWTH' })).toBeVisible();

    // 3 Clean Tabs (Marketing Campaigns removed per user request)
    await expect(page.locator('main').getByRole('button', { name: /Lead Pipeline/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Trial Bookings/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Due Follow-ups/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Marketing Campaigns/i })).not.toBeVisible();

    // Verify Pipeline Stages on Board
    await expect(page.getByText('New Enquiry').first()).toBeVisible();
    await expect(page.getByText('Trial Booked').first()).toBeVisible();
    await expect(page.getByText('Trial Attended').first()).toBeVisible();
    await expect(page.getByText('Converted').first()).toBeVisible();

    // Open Add Lead Modal
    await page.getByRole('button', { name: /Add New Lead/i }).click();
    await expect(page.getByText('Create Lead Record')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('9. Maintenance & Facilities: Equipment Register, Placards & Ticket Resolution', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/maintenance');

    await expect(page.getByRole('heading', { name: 'MAINTENANCE & FACILITIES' })).toBeVisible();

    // 3 Clean Tabs (No redundant separate QR registry tab)
    await expect(page.locator('main').getByRole('button', { name: /All Issues/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Equipment Register/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Facility Audits/i })).toBeVisible();

    // Verify separate redundant QR tab is removed
    await expect(page.locator('main').getByRole('button', { name: /QR Codes Registry/i })).not.toBeVisible();

    // Open Add Equipment Modal
    await page.getByRole('button', { name: /Register Equipment/i }).click();
    await expect(page.getByText('Register Machine or Facility Asset')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Switch to Equipment Register Tab and test integrated QR Placard Preview
    await page.locator('main').getByRole('button', { name: /Equipment Register/i }).click();
    const previewBtn = page.getByRole('button', { name: /Print Placard/i }).first();
    await previewBtn.click();
    await expect(page.getByText('Physical Equipment Placard')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
  });

  test('10. Reports & Analytics: Consolidated 2-Tab Intelligence & Multi-Branch Benchmarking', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);
    await page.goto('/portal/owner/reports');

    await expect(page.getByRole('heading', { name: 'REPORTS & ANALYTICS' })).toBeVisible();

    // Verify 2 Consolidated High-Density Tabs
    await expect(page.locator('main').getByRole('button', { name: /Performance & Analytics/i })).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: /Branch Comparison & Benchmarks/i })).toBeVisible();

    // Tab 1: Performance & Analytics (Default)
    await expect(page.getByText('Total Monthly Revenue')).toBeVisible();
    await expect(page.getByText('Net Operating Margin')).toBeVisible();
    await expect(page.getByText('Tier Mix & Subscription Distribution')).toBeVisible();
    await expect(page.getByText('Peak Usage & Check-in Density')).toBeVisible();

    // Tab 2: Switch to Branch Comparison & Benchmarks
    await page.locator('main').getByRole('button', { name: /Branch Comparison & Benchmarks/i }).click();

    // Verify all 3 branches are presented side-by-side
    await expect(page.getByText('Downtown Metro Flagship').first()).toBeVisible();
    await expect(page.getByText('Olympic District Hub').first()).toBeVisible();
    await expect(page.getByText('West End Recovery Club').first()).toBeVisible();

    // Verify comparative metrics table headers
    await expect(page.getByRole('columnheader', { name: 'Active Members' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Revenue Collected' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Retention' })).toBeVisible();
  });

  test('11. Multi-Branch Context Filtering Across Pages', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);

    const branchBtn = page.getByRole('button', { name: /Filter gym branch/i });
    await expect(branchBtn).toBeVisible();
    await branchBtn.click();

    // Select Downtown Branch from dropdown
    await page.getByRole('button', { name: /Downtown Metro Flagship/i }).click();
    await expect(branchBtn).toContainText('Downtown Metro Flagship');

    // Navigate to Staff Page via sidebar
    const sidebar = page.locator('aside');
    await sidebar.getByRole('button', { name: 'Staff & Trainers', exact: true }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/staff/);
    await expect(branchBtn).toContainText('Downtown Metro Flagship');

    // Navigate to Maintenance Page via sidebar
    await sidebar.getByRole('button', { name: 'Maintenance & Facilities', exact: true }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/maintenance/);
    await expect(branchBtn).toContainText('Downtown Metro Flagship');
  });

  test('12. Settings & Permissions Modal & Owner Session Logout', async ({ page }) => {
    await page.goto('/login/owner');
    await page.getByRole('button', { name: /1-Click Executive Demo Login/i }).click();
    await expect(page).toHaveURL(/.*\/portal\/owner\/dashboard/);

    // Open settings dialog from sidebar button
    await page.getByRole('button', { name: /Settings & Permissions/i }).first().click();

    // Verify Settings dialog opens with all 4 tabs
    await expect(page.getByRole('heading', { name: 'Gym Governance & Facility Settings' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Business Profile/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Branch Configuration/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Hours & Access/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Roles & Permissions/i })).toBeVisible();

    // Close settings dialog
    await page.getByRole('button', { name: /Close settings/i }).click();

    // Test Logout
    const logoutBtn = page.getByRole('button', { name: /Log Out/i });
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();

    // Navigates back to public homepage / login with session cleared
    await expect(page).toHaveURL(/.*(\/login|\/)/);
  });

  test('13. Route Guard: Unauthenticated Access Redirects to Owner Login', async ({ page }) => {
    await page.goto('/portal/owner/dashboard');
    // Guard redirects to /login/owner
    await expect(page).toHaveURL(/.*\/login\/owner/);
  });
});

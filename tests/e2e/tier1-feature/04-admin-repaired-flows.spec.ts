import { test, expect } from '../fixtures';
import { TEST_USERS } from '../fixtures/test-users';

test.describe('Tier 1: Admin Modules Smoke & Superadmin Impersonation F5', () => {
  const academicRoutes = [
    '/kepala-muhafidz/program',
    '/kepala-muhafidz/tahun-ajaran',
    '/kepala-muhafidz/rubrik',
    '/kepala-muhafidz/murajaah',
    '/kepala-muhafidz/rapor',
    '/kepala-muhafidz/ijazah',
    '/kepala-muhafidz/sanad',
  ];

  const ecosystemRoutes = [
    '/kepala-muhafidz/pengumuman',
    '/kepala-muhafidz/izin',
    '/kepala-muhafidz/events',
    '/kepala-muhafidz/dokumen',
    '/kepala-muhafidz/approvals',
    '/kepala-muhafidz/subscription',
    '/kepala-muhafidz/roles',
    '/kepala-muhafidz/developer',
    '/kepala-muhafidz/privacy',
  ];

  test('Academic and certification modules render cleanly for Admin', async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[name="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*kepala-muhafidz.*/, { timeout: 15000 });

    for (const route of academicRoutes) {
      await page.goto(route);
      await expect(page).not.toHaveURL(/.*login.*/, { timeout: 10000 });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 10000 });
    }

    await context.close();
  });

  test('Communication, SaaS, RBAC, and privacy modules render cleanly for Admin', async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.fill('input[type="email"]', 'koordinator@halaqah.id');
    await page.fill('input[name="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*kepala-muhafidz.*/, { timeout: 15000 });

    for (const route of ecosystemRoutes) {
      await page.goto(route);
      await expect(page).not.toHaveURL(/.*login.*/, { timeout: 10000 });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 10000 });
    }

    await context.close();
  });

  test('Superadmin impersonation survives F5 reload via HttpOnly cookie and exits cleanly', async ({
    browser,
  }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.fill('input[type="email"]', TEST_USERS.superadmin.email);
    await page.fill('input[name="password"]', TEST_USERS.superadmin.password);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*superadmin.*/, { timeout: 15000 });

    await page.goto('/superadmin/users');
    const searchInput = page.locator('input[placeholder*="Cari" i]').first();
    if (await searchInput.isVisible({ timeout: 5000 }).catch(() => false)) {
      await searchInput.fill(TEST_USERS.muhafiz.email);
    }

    const row = page.locator('table tbody tr').filter({ hasText: TEST_USERS.muhafiz.email }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    await row.locator('button').last().click();

    await page.getByRole('menuitem', { name: /Login As/i }).click();
    await expect(page).toHaveURL(/.*muhafidz.*/, { timeout: 15000 });

    // Reload browser (F5) and verify impersonation state persists
    await page.reload();
    await expect(page).toHaveURL(/.*muhafidz.*/, { timeout: 15000 });

    const exitImpBtn = page.locator('button:has-text("Kembali ke Superadmin")').first();
    await expect(exitImpBtn).toBeVisible({ timeout: 10000 });
    await exitImpBtn.click();
    await expect(page).toHaveURL(/.*superadmin.*/, { timeout: 15000 });

    await context.close();
  });

  test('Superadmin Tenants & Whitelabel and Admin Synced Modules render cleanly', async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    // 1. Login as Superadmin and verify /superadmin/tenants & /superadmin/settings SEO redirects
    await page.goto('/login');
    await page.fill('input[type="email"]', TEST_USERS.superadmin.email);
    await page.fill('input[name="password"]', TEST_USERS.superadmin.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*superadmin.*/, { timeout: 15000 });

    await page.goto('/superadmin/tenants');
    await expect(page.getByRole('heading', { name: /Kelola Tenant/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('default').first()).toBeVisible({ timeout: 10000 });

    const seoResPromise = page.waitForResponse((r) => r.url().includes('/api/seo') && !r.url().includes('/settings'));
    await page.goto('/superadmin/settings');
    const seoRes = await seoResPromise;
    expect(seoRes.status()).toBe(200);

    await context.close();

    // 2. Login as Admin and verify Mutasyabihat curated matches + Progres Surah/Snapshot sections
    const adminCtx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const adminPage = await adminCtx.newPage();

    await adminPage.goto('/login');
    await adminPage.fill('input[type="email"]', TEST_USERS.admin.email);
    await adminPage.fill('input[name="password"]', TEST_USERS.admin.password);
    await adminPage.click('button[type="submit"]');
    await expect(adminPage).toHaveURL(/.*kepala-muhafidz.*/, { timeout: 15000 });

    await adminPage.goto('/kepala-muhafidz/murajaah');
    await adminPage.getByRole('tab', { name: /Ayat Mutasyabihat/i }).click();
    await adminPage.locator('input[placeholder*="Ketik kata" i]').fill('اسكن انت وزوجك الجنة');
    await adminPage.getByRole('button', { name: /^Cari$/i }).click();
    await expect(adminPage.getByText(/QS\./i).first()).toBeVisible({ timeout: 10000 });

    await adminPage.goto('/kepala-muhafidz/halaqah');
    const firstHalaqahTrigger = adminPage.locator('button[data-slot="accordion-trigger"]').first();
    await expect(firstHalaqahTrigger).toBeVisible({ timeout: 10000 });
    await firstHalaqahTrigger.click();
    await adminPage.getByRole('link', { name: /Progres/i }).first().click();
    await expect(adminPage).toHaveURL(/.*\/progres/, { timeout: 10000 });

    const firstSantriAccordion = adminPage.locator('button[data-slot="accordion-trigger"]').first();
    await expect(firstSantriAccordion).toBeVisible({ timeout: 10000 });
    const tourCloseBtn = adminPage.locator('.driver-popover-close-btn');
    await tourCloseBtn
      .waitFor({ state: 'visible', timeout: 1500 })
      .then(() => tourCloseBtn.click())
      .catch(() => {});
    await firstSantriAccordion.click();
    await expect(adminPage.getByText(/Tren Snapshot Progres Harian/i)).toBeVisible({ timeout: 10000 });
    await expect(adminPage.getByText(/Ringkasan Al-Qur'an & Progres per Surah/i)).toBeVisible({ timeout: 10000 });

    await adminCtx.close();
  });
});

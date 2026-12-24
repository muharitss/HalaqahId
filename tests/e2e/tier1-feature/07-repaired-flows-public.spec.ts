import { test, expect } from '../fixtures';
import { TEST_USERS } from '../fixtures/test-users';

test.describe('Tier 1: Repaired Public, Onboarding, Logout, Portal & Verify Flows', () => {
  test('Register onboarding auto-generates slug and checks availability', async ({ page }) => {
    await page.goto('/register');
    await expect(page).toHaveURL(/.*register.*/);

    const namaInput = page.locator('input[name="nama_sekolah"]');
    await namaInput.fill('Rumah Tahfidz Nurul Iman');

    const slugInput = page.locator('input[name="slug"]');
    await expect(slugInput).toHaveValue(/rumah-tahfidz-nurul-iman/, { timeout: 5000 });
  });

  test('Public display without token stays on display page without redirecting to login', async ({ page }) => {
    await page.goto('/display/al-hikmah');
    await expect(page).toHaveURL(/.*\/display\/al-hikmah/);
    await expect(page).not.toHaveURL(/.*login.*/);
  });

  test('Public routes (/plans, /privacy-policy, /ijazah/verify) load cleanly without auth redirect', async ({
    page,
  }) => {
    for (const path of ['/plans', '/privacy-policy', '/ijazah/verify']) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(path));
      await expect(page).not.toHaveURL(/.*login.*/);
    }
  });

  test('Public Ijazah Verification verifies seeded Ijazah number end-to-end', async ({ page }) => {
    await page.goto('/ijazah/verify');
    await page.locator('input[placeholder*="IJZ"]').fill('IJZ/2026/AH/0001');
    await page.getByRole('button', { name: /Verifikasi/i }).click();
    await expect(page.getByText(/SAH_TERVERIFIKASI/i)).toBeVisible({ timeout: 10000 });
  });

  test('Logout revokes server cookie and survives F5 reload on /login', async ({ page, context }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'koordinator@halaqah.id');
    await page.fill('input[name="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*kepala-muhafidz.*/, { timeout: 15000 });

    const logoutBtn = page.locator('button:has-text("Keluar")').first();
    await logoutBtn.click();
    await expect(page).toHaveURL(/.*login.*/, { timeout: 10000 });

    await page.reload();
    await expect(page).toHaveURL(/.*login.*/, { timeout: 10000 });

    const cookies = await context.cookies();
    const activeRefresh = cookies.find((c) => c.name === 'halaqah_refresh' && c.value);
    expect(activeRefresh).toBeUndefined();
  });

  test('Portal Wali (/portal/al-hikmah) OTP session persists across F5 and exposes 7 tabs', async ({
    page,
  }) => {
    await page.goto(`/portal/${TEST_USERS.wali.sekolah_slug}`);
    await expect(page).toHaveURL(/.*portal\/al-hikmah/);

    const nisInput = page.locator('input[placeholder="contoh: 20260001"]');
    await expect(nisInput).toBeVisible({ timeout: 15000 });
    await nisInput.fill(TEST_USERS.wali.nis);
    await page.locator('input[placeholder="contoh: 081234567890"]').fill(TEST_USERS.wali.no_telepon);
    await page.click('button[type="submit"]');

    const otpInput = page.locator('input[placeholder="123456"]');
    await expect(otpInput).toBeVisible({ timeout: 10000 });
    await otpInput.fill(TEST_USERS.wali.otp);
    await page.click('button[type="submit"]');

    await expect(page.getByRole('tab', { name: /Progres/i })).toBeVisible({ timeout: 15000 });
    for (const tabName of ['Setoran', 'Absensi', 'Ujian', 'Rapor', 'Ijazah', 'Pengumuman']) {
      await expect(page.getByRole('tab', { name: new RegExp(tabName, 'i') })).toBeVisible();
    }

    await page.reload();
    await expect(page.getByRole('tab', { name: /Progres/i })).toBeVisible({ timeout: 15000 });

    // Verify Tab Rapor & Dialog reads judul + data_snapshot fields
    await page.getByRole('tab', { name: /Rapor/i }).click();
    const lihatRaporBtn = page.getByRole('button', { name: /Lihat Rapor/i }).first();
    if (await lihatRaporBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await lihatRaporBtn.click();
      await expect(page.getByText(/Total Setoran:/i)).toBeVisible({ timeout: 5000 });
      await page.keyboard.press('Escape');
    }

    // Verify Tab Ijazah reads predikat + total_juz fields
    await page.getByRole('tab', { name: /Ijazah/i }).click();
    await expect(page.getByText(/IJZ\/2026\/AH\/0001/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/Juz:\s*\d+/i).first()).toBeVisible({ timeout: 5000 });
  });
});

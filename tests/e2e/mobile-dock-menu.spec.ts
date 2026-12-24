import { test, expect } from '@playwright/test';
import { TEST_USERS } from './fixtures/test-users';

test.describe('Mobile Dock & Slide-Up Menu Drawer', () => {
  test('Mobile viewport renders MobileDock and opens Menu drawer with Keluar & Settings', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', TEST_USERS.muhafiz2.email);
    await page.fill('input[name="password"]', TEST_USERS.muhafiz2.password);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*muhafidz.*/, { timeout: 15000 });

    // Navigasi ke halaman tanpa tour auto-popup lalu buka drawer Menu dari MobileDock
    await page.goto('/muhafidz/settings');
    const menuButton = page.getByRole('button', { name: /Menu Lainnya/i });
    await expect(menuButton).toBeVisible({ timeout: 10000 });
    await menuButton.click();

    await expect(page.getByText('Menu Navigasi')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('link', { name: /Pengaturan/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Keluar Aplikasi/i })).toBeVisible();
  });
});

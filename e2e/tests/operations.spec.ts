import { test, expect } from '@playwright/test';

test.describe('Operations & WMS (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i]').first();
    if (await emailInput.isVisible()) {
      await emailInput.fill('agente@agd.com');
      await page.locator('input[type="password"]').first().fill('demo123');
      await page.locator('button[type="submit"]').first().click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('should access operations list', async ({ page }) => {
    await page.goto('/dashboard/operations');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });

  test('should access WMS inventory dashboard', async ({ page }) => {
    await page.goto('/dashboard/wms/inventory');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access TOS appointments page', async ({ page }) => {
    await page.goto('/dashboard/tos/appointments');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access risk dashboard', async ({ page }) => {
    await page.goto('/dashboard/risk/alerts');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access SIDUNEA mirror', async ({ page }) => {
    await page.goto('/dashboard/sidunea/mirror');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access finance dashboard', async ({ page }) => {
    await page.goto('/dashboard/billing');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access analytics dashboard', async ({ page }) => {
    await page.goto('/dashboard/analytics');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });
});

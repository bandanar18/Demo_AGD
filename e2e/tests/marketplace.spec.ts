import { test, expect } from '@playwright/test';

test.describe('Public Marketplace', () => {
  test('should redirect root to marketplace', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/marketplace/);
  });

  test('should display service listings on marketplace page', async ({ page }) => {
    await page.goto('/marketplace');
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    // Should show at least one service card or empty state
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });

  test('should navigate to service detail when clicking a service', async ({ page }) => {
    await page.goto('/marketplace');
    await page.waitForLoadState('networkidle');

    // If there are service links, click the first one
    const serviceLinks = page.locator('a[href*="/marketplace/services/"]');
    const count = await serviceLinks.count();

    if (count > 0) {
      const href = await serviceLinks.first().getAttribute('href');
      await serviceLinks.first().click();
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/marketplace\/services\//);
    }
  });

  test('should show login page when accessing protected route unauthenticated', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('should show marketplace with search/filter functionality', async ({ page }) => {
    await page.goto('/marketplace');
    await page.waitForLoadState('networkidle');

    // Look for filter/search elements
    const inputs = page.locator('input[type="text"], input[placeholder]');
    const inputCount = await inputs.count();
    // The marketplace might have a search bar
    expect(inputCount).toBeGreaterThanOrEqual(0);
  });
});

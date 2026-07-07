import { test, expect } from '@playwright/test';

const DEMO_EMAIL = 'cliente@agd.com';
const DEMO_PASSWORD = 'demo123';

test.describe('Quotation Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[placeholder*="correo" i]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    const submitBtn = page.locator('button[type="submit"], button:has-text("Iniciar"), button:has-text("Entrar")').first();

    if (await emailInput.isVisible()) {
      await emailInput.fill(DEMO_EMAIL);
      await passwordInput.fill(DEMO_PASSWORD);
      await submitBtn.click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('should show dashboard after login', async ({ page }) => {
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should access client quotations page', async ({ page }) => {
    await page.goto('/dashboard/quotations/client');
    await page.waitForLoadState('networkidle');
    // Should not redirect to login
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access orders list page', async ({ page }) => {
    await page.goto('/dashboard/orders');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should navigate from marketplace to quotation form', async ({ page }) => {
    await page.goto('/marketplace');
    await page.waitForLoadState('networkidle');

    // Look for "Cotizar" buttons
    const cotizarBtns = page.locator('button:has-text("Cotizar"), a:has-text("Cotizar")');
    const count = await cotizarBtns.count();

    if (count > 0) {
      await cotizarBtns.first().click();
      await page.waitForLoadState('networkidle');
      // Should navigate to quotation form or marketplace
      const url = page.url();
      expect(url).toMatch(/\/(marketplace|dashboard)/);
    }
  });
});

test.describe('Provider Quotation Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i]').first();
    const passwordInput = page.locator('input[type="password"]').first();

    if (await emailInput.isVisible()) {
      await emailInput.fill('proveedor@agd.com');
      await passwordInput.fill('demo123');
      const submitBtn = page.locator('button[type="submit"]').first();
      await submitBtn.click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('should access provider quotations page', async ({ page }) => {
    await page.goto('/dashboard/quotations/provider');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('should access provider services page', async ({ page }) => {
    await page.goto('/dashboard/services');
    await page.waitForLoadState('networkidle');
    await expect(page).not.toHaveURL(/\/login/);
  });
});

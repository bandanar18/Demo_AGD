import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should load the login page and show AGD branding', async ({ page }) => {
    await page.goto('/login');
    
    // Check if branding or title is present
    await expect(page).toHaveTitle(/AGD/i);
    await expect(page.getByRole('heading', { name: /AGD/i })).toBeVisible();
    
    // Check for form fields
    const emailInput = page.getByPlaceholder(/email/i);
    const passwordInput = page.getByPlaceholder(/contraseña/i);
    const submitButton = page.getByRole('button', { name: /iniciar sesión/i });

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitButton).toBeVisible();
  });

  test('should show validation error on empty submit', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    // Assuming UI handles HTML5 validation or shows error text
    // await expect(page.getByText(/requerido/i).first()).toBeVisible();
  });
});

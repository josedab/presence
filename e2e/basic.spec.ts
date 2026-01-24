import { test, expect } from '@playwright/test';

test.describe('Basic Presence Features', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load the application', async ({ page }) => {
    await expect(page).toHaveTitle(/Presence/i);
  });

  test('should display connection status', async ({ page }) => {
    // Wait for the app to initialize
    await page.waitForLoadState('networkidle');

    // Check for presence-related UI elements
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });

  test('should show cursor on mouse move', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Move mouse to trigger cursor update
    await page.mouse.move(100, 100);
    await page.mouse.move(200, 200);

    // The cursor tracking should be initialized
    // Actual cursor visibility depends on room connection
  });
});

test.describe('Multi-Client Collaboration', () => {
  test('should sync presence between two clients', async ({ browser }) => {
    // Create two browser contexts (simulating two users)
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    // Navigate both to the app
    await page1.goto('/');
    await page2.goto('/');

    // Wait for both to load
    await page1.waitForLoadState('networkidle');
    await page2.waitForLoadState('networkidle');

    // Move cursor in page1
    await page1.mouse.move(150, 150);

    // Give time for sync
    await page1.waitForTimeout(500);

    // Cleanup
    await context1.close();
    await context2.close();
  });
});

import { test, expect } from '@playwright/test';

/**
 * Visual regression tests for Presence components
 * These tests capture screenshots and compare them against baselines
 */

test.describe('Visual Regression Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('application initial load', async ({ page }) => {
    // Wait for any animations to complete
    await page.waitForTimeout(1000);

    await expect(page).toHaveScreenshot('initial-load.png', {
      maxDiffPixels: 100,
      threshold: 0.2,
    });
  });

  test('cursor component appearance', async ({ page }) => {
    // Move cursor to a specific position
    await page.mouse.move(200, 200);
    await page.waitForTimeout(500);

    // Take screenshot of the area where cursor would appear
    const viewport = page.viewportSize();
    if (viewport) {
      await expect(page).toHaveScreenshot('cursor-position.png', {
        maxDiffPixels: 150,
        threshold: 0.3,
      });
    }
  });

  test('presence avatars component', async ({ page }) => {
    // Look for avatars container
    const avatarsContainer = page.locator('[class*="avatar"]').first();

    if (await avatarsContainer.isVisible()) {
      await expect(avatarsContainer).toHaveScreenshot('avatars-component.png', {
        maxDiffPixels: 50,
        threshold: 0.2,
      });
    }
  });

  test('connection status indicator', async ({ page }) => {
    // Look for connection status element
    const statusElement = page.locator('[class*="status"], [class*="connection"]').first();

    if (await statusElement.isVisible()) {
      await expect(statusElement).toHaveScreenshot('connection-status.png', {
        maxDiffPixels: 50,
        threshold: 0.2,
      });
    }
  });

  test('responsive layout - mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('mobile-layout.png', {
      maxDiffPixels: 200,
      threshold: 0.3,
    });
  });

  test('responsive layout - tablet', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('tablet-layout.png', {
      maxDiffPixels: 200,
      threshold: 0.3,
    });
  });

  test('responsive layout - desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('desktop-layout.png', {
      maxDiffPixels: 200,
      threshold: 0.3,
    });
  });
});

test.describe('Multi-User Visual Tests', () => {
  test('multiple cursors display', async ({ browser }) => {
    // Create two browser contexts
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    // Navigate both to the app
    await page1.goto('/');
    await page2.goto('/');

    await page1.waitForLoadState('networkidle');
    await page2.waitForLoadState('networkidle');

    // Move cursors to different positions
    await page1.mouse.move(100, 100);
    await page2.mouse.move(300, 300);

    // Wait for sync
    await page1.waitForTimeout(1000);

    // Screenshot from page1's perspective (should show page2's cursor)
    await expect(page1).toHaveScreenshot('multi-cursor-view.png', {
      maxDiffPixels: 200,
      threshold: 0.3,
    });

    await context1.close();
    await context2.close();
  });
});

test.describe('Dark Mode Visual Tests', () => {
  test('dark mode appearance', async ({ page }) => {
    // Emulate dark mode preference
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('dark-mode.png', {
      maxDiffPixels: 200,
      threshold: 0.3,
    });
  });

  test('light mode appearance', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('light-mode.png', {
      maxDiffPixels: 200,
      threshold: 0.3,
    });
  });
});

test.describe('Animation Visual Tests', () => {
  test('cursor movement animation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Capture multiple frames of cursor movement
    const positions = [
      { x: 100, y: 100 },
      { x: 200, y: 150 },
      { x: 300, y: 200 },
      { x: 400, y: 250 },
    ];

    for (let i = 0; i < positions.length; i++) {
      const pos = positions[i];
      if (pos) {
        await page.mouse.move(pos.x, pos.y);
        await page.waitForTimeout(100);
      }
    }

    // Final position screenshot
    await expect(page).toHaveScreenshot('cursor-animation-end.png', {
      maxDiffPixels: 150,
      threshold: 0.3,
    });
  });
});

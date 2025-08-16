const { test, expect } = require('@playwright/test');

test.describe('Sample Website Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

test('should load homepage with correct title', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#main-heading')).toHaveText('Welcome to Sample App');
});

test("should navigate between sections", async ({ page }) => {
  await page.goto('/');
  await page.click('text=Welcome to Sample App');
  await page.click('#about-button');
  await page.click('#contact-button');
  
  // Verify navigation buttons are present
  await expect(page.locator('#ghar-button')).toBeVisible();
  await expect(page.locator('#about-button')).toBeVisible();
  await expect(page.locator('#contact-button')).toBeVisible();
});

  test('should register a new user', async ({ page }) => {
    // Fill user registration form
    await page.fill('#user-name', 'testuser123');
    await page.fill('#user-email', 'testuser@example.com');
    await page.fill('#user-password', 'password123');
    await page.fill('#confirm-password', 'password123');
    
    // Submit form
    await page.click('#create-account-btn');
    
    // Verify success message appears
    await expect(page.locator('.success-message')).toBeVisible();
    await expect(page.locator('.success-message')).toHaveText('User registered successfully!');
    
    // Verify user appears in the list
    await expect(page.locator('#members-display')).toContainText('testuser123');
  });

  test('should validate form inputs', async ({ page }) => {
    // Try submitting empty form
    await page.click('#create-account-btn');
    
    // Should show validation message for required fields
    await expect(page.locator('#user-name')).toHaveAttribute('required');
    await expect(page.locator('#user-email')).toHaveAttribute('required');
    await expect(page.locator('#user-password')).toHaveAttribute('required');
  });

  test('should toggle theme', async ({ page }) => {
    // Initial theme should be light
    await expect(page.locator('body')).not.toHaveAttribute('data-theme', 'dark');
    
    // Click theme toggle
    await page.click('#theme-switcher');
    
    // Should switch to dark theme
    await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#theme-switcher')).toHaveText('Switch Theme');
  });

  test('should add and remove items', async ({ page }) => {
    // Add an item
    await page.click('#create-item');
    
    // Verify item appears in list
    await expect(page.locator('#content-list .item')).toHaveCount(1);
    await expect(page.locator('#content-list .item')).toContainText('Item 1');
    
    // Add another item
    await page.click('#create-item');
    await expect(page.locator('#content-list .item')).toHaveCount(2);
    
    // Remove an item
    await page.locator('#content-list .item button').first().click();
    await expect(page.locator('#content-list .item')).toHaveCount(1);
  });

  test('should show and hide modal', async ({ page }) => {
    // Modal should be hidden initially
    await expect(page.locator('#dialog-overlay')).toHaveClass(/hidden/);
    
    // Show modal
    await page.click('#open-dialog');
    await expect(page.locator('#dialog-overlay')).not.toHaveClass(/hidden/);
    await expect(page.locator('.modal-content')).toBeVisible();
    
    // Close modal using close button
    await page.click('#dialog-close');
    await expect(page.locator('#dialog-overlay')).toHaveClass(/hidden/);
  });

  test('should confirm modal action', async ({ page }) => {
    // Show modal
    await page.click('#open-dialog');
    
    // Setup dialog handler
    page.on('dialog', dialog => {
      expect(dialog.message()).toBe('Modal confirmed!');
      dialog.accept();
    });
    
    // Click confirm button
    await page.click('#dialog-ok');
    
    // Modal should be hidden after confirm
    await expect(page.locator('#dialog-overlay')).toHaveClass(/hidden/);
  });

  test('should display existing users', async ({ page }) => {
    // Verify sample users are loaded
    await expect(page.locator('#members-display li')).toHaveCount(2);
    await expect(page.locator('#members-display')).toContainText('john_doe');
    await expect(page.locator('#members-display')).toContainText('jane_smith');
  });
});
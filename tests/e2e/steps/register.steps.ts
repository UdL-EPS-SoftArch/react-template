import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';

// Usernames are unique per run so repeated runs against the same backend do not collide.
const runId = Date.now().toString(36);
let lastUsername = '';

function newUsername(): string {
  lastUsername = `e2e${runId}${Math.random().toString(36).slice(2, 6)}`;
  return lastUsername;
}

async function submitRegistration(page: Page, username: string, password: string, email?: string) {
  await page.fill('#username', username);
  await page.fill('#fullName', 'E2E Test User');
  await page.fill('#email', email ?? `${username}@example.com`);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');
}

Given('I open the registration page', async function () {
  await this.page.goto('http://localhost:3000/users/register');
});

When(/^I register a new user with password "([^"]*)"$/, async function (password: string) {
  await submitRegistration(this.page, newUsername(), password);
});

When(/^I register with username "([^"]*)" and password "([^"]*)"$/,
  async function (username: string, password: string) {
    await submitRegistration(this.page, username, password);
  });

When(/^I register the same username again with password "([^"]*)"$/, async function (password: string) {
  await submitRegistration(this.page, lastUsername, password, `other-${lastUsername}@example.com`);
});

Then('I should be on the login page', async function () {
  await expect(this.page).toHaveURL(/\/login$/);
});

Then(/^I should see the error "([^"]*)" next to the (username|password) field$/,
  async function (message: string, field: string) {
    const input = this.page.locator(`#${field}`);
    await expect(input.locator('xpath=ancestor::div[1]').getByText(message, { exact: true })).toBeVisible();
  });

import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Route } from 'playwright';

const API = 'http://127.0.0.1:8080';
const WEB = 'http://localhost:3000';

// Usernames are unique per run so repeated runs against the same backend do not collide.
const runId = Date.now().toString(36);
let username = '';

Given(/^I have a registered user with password "([^"]*)"$/, async function (password: string) {
  username = `pb${runId}${Math.random().toString(36).slice(2, 6)}`;
  const res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username,
      fullName: 'E2E Profile User',
      email: `${username}@example.com`,
      password,
    }),
  });
  expect(res.status, 'registration through the API').toBe(201);
});

Given('I am logged in as that user', async function () {
  await this.page.goto(`${WEB}/login`);
  await this.page.fill('#username', username);
  await this.page.fill('#password', 'password123');
  await this.page.click('button[type="submit"]');
  await expect(this.page.getByRole('link', { name: username, exact: true })).toBeVisible();
});

When('I open my profile', async function () {
  await this.page.goto(`${WEB}/profile`);
  await expect(this.page.locator('h1')).toContainText('Your profile');
});

When('I open the public profile of {string}', async function (name: string) {
  await this.page.goto(`${WEB}/users/${name}`);
  await expect(this.page.locator('h1')).toContainText(name);
});

When(/^I change my full name to "([^"]*)" and my email$/, async function (fullName: string) {
  await this.page.fill('#fullName', fullName);
  await this.page.fill('#email', `${username}.new@example.com`);
});

When('I save my profile', async function () {
  await this.page.getByRole('button', { name: 'Save changes' }).click();
});

When(/^I enter the new password "([^"]*)" and save$/, async function (password: string) {
  await this.page.fill('#password', password);
  await this.page.getByRole('button', { name: 'Save changes' }).click();
});

Then(/^I should see the status "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByRole('status').filter({ hasText: message })).toBeVisible();
});

Then(/^the full name field should show "([^"]*)"$/, async function (fullName: string) {
  await expect(this.page.locator('#fullName')).toHaveValue(fullName);
});

Then('the username field should be disabled', async function () {
  await expect(this.page.locator('#username')).toBeDisabled();
});

Then(/^I should not see the link "([^"]*)"$/, async function (label: string) {
  await expect(this.page.getByRole('link', { name: label, exact: true })).toHaveCount(0);
});

// There is no admin in the local seed to suspend a real account, so the API answer is simulated.
// The backend's 403 for suspended users is checked separately against the real API.
Given('the API reports the account as suspended', async function () {
  await this.page.route('**/identity', (route: Route) =>
    route.fulfill({
      status: 403,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Account suspended' }),
    }),
  );
});

Then('I should still be logged in as that user', async function () {
  await expect(this.page.getByRole('link', { name: username, exact: true })).toBeVisible();
  await expect(this.page.locator('#username')).toHaveValue(username);
});

When(/^I change my email to "([^"]*)" and save$/, async function (email: string) {
  await this.page.fill('#email', email);
  await this.page.getByRole('button', { name: 'Save changes' }).click();
});

Then(/^I should see the error "([^"]*)" next to the email field$/, async function (message: string) {
  const input = this.page.locator('#email');
  await expect(input.locator('xpath=ancestor::div[1]').getByText(message, { exact: true })).toBeVisible();
});

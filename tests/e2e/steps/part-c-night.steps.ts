import { After, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { api } from '../support/api.ts';

const created: { username: string; auth: string }[] = [];

After(async function () {
  for (const { username, auth } of created.splice(0)) {
    await api(`/users/${username}`, { method: 'DELETE', headers: { Authorization: auth } });
  }
});

When(/^I type the password "([^"]*)"$/, async function (password: string) {
  // The toggle only works once the page is interactive.
  await this.page.waitForLoadState('networkidle');
  await this.page.fill('#password', password);
});

When(/^I click the password button "([^"]*)"$/, async function (label: string) {
  await this.page.getByRole('button', { name: label, exact: true }).click();
});

Then('the password is hidden', async function () {
  await expect(this.page.locator('#password')).toHaveAttribute('type', 'password');
});

Then('the password is readable', async function () {
  await expect(this.page.locator('#password')).toHaveAttribute('type', 'text');
});

When('I press Enter in the chat', async function () {
  await this.page.getByLabel('Add a comment').press('Enter');
});

Given('another student is logged in', async function () {
  const username = `e2eguest${Date.now().toString(36)}`;
  const password = 'password';
  // Registration is anonymous, so it cannot go through api(), which logs in as demo.
  const registered = await fetch('http://127.0.0.1:8080/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, fullName: 'E2E Guest', email: `${username}@example.com`, password }),
  });
  expect(registered.status).toBe(201);
  created.push({ username, auth: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}` });

  await this.page.goto('http://localhost:3000/login');
  await this.page.fill('#username', username);
  await this.page.fill('#password', password);
  await this.page.click('button[type="submit"]');
  await expect(this.page.locator('h1')).toContainText(username);
});

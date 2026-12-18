import { After, Before, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';
import { api, findEvents } from '../support/api.ts';

const WEB = 'http://localhost:3000';
const API = 'http://127.0.0.1:8080';
const basic = (username: string, password: string) =>
  `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;

const usersToDelete = new Set<string>();

// The API only has an admin when it was started with ADMIN_PASSWORD.
Before({ tags: '@admin' }, function () {
  return process.env.ADMIN_PASSWORD ? undefined : 'skipped';
});

After(async function () {
  for (const username of usersToDelete) {
    await api(`/users/${username}`, {
      method: 'DELETE',
      headers: { Authorization: basic('admin', process.env.ADMIN_PASSWORD!) },
    });
  }
  usersToDelete.clear();
});

async function report(target: { event?: string; comment?: string }) {
  const res = await api('/reports', { method: 'POST', body: JSON.stringify(target) });
  expect(res.status).toBe(201);
}

Given(/^the event "([^"]*)" has been reported$/, async function (title: string) {
  const [event] = await findEvents(title);
  await report({ event: event.uri });
});

Given(/^a reported comment "([^"]*)" on the event "([^"]*)" exists$/, async function (content: string, title: string) {
  const [event] = await findEvents(title);
  const res = await api('/comments', { method: 'POST', body: JSON.stringify({ content, event: event.uri }) });
  expect(res.status).toBe(201);
  const comment = await res.json() as { uri: string };
  await report({ comment: comment.uri });
});

Given(/^a student "([^"]*)" exists$/, async function (prefix: string) {
  this.student = `${prefix}${Date.now().toString(36)}`;
  // Registration is anonymous, so it cannot go through api(), which logs in as demo.
  const res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: this.student, fullName: 'E2E Student', email: `${this.student}@example.com`, password: 'password',
    }),
  });
  expect(res.status).toBe(201);
  usersToDelete.add(this.student);
});

async function login(page: Page, username: string, password: string) {
  await page.goto(`${WEB}/login`);
  await page.fill('#username', username);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');
  await expect(page.locator('h1')).toContainText(username);
}

// Client-side navigation keeps the session, as a user clicking the navbar would.
When('I log in as the admin and open the admin page', async function () {
  await login(this.page, 'admin', process.env.ADMIN_PASSWORD!);
  await this.page.getByRole('link', { name: 'Admin', exact: true }).click();
});

When('I log in as a student and open the admin page', async function () {
  await login(this.page, 'demo', 'password');
  await expect(this.page.getByRole('link', { name: 'Admin', exact: true })).toHaveCount(0);
  await this.page.goto(`${WEB}/admin`);
});

When('I open the admin page', async function () {
  await this.page.goto(`${WEB}/admin`);
});

Given(/^the report list (is empty|cannot be loaded)$/, async function (kind: string) {
  await this.page.route(/:8080\/reports\?/, (route: import('playwright').Route) => route.fulfill({
    status: kind === 'is empty' ? 200 : 500,
    contentType: 'application/hal+json',
    headers: { 'Access-Control-Allow-Origin': WEB, 'Access-Control-Allow-Credentials': 'true' },
    body: '{"_embedded":{"reports":[]},"_links":{}}',
  }));
});

const item = (page: Page, name: string) => page.getByRole('listitem', { name, exact: true });

When(/^I click "([^"]*)" on "([^"]*)"$/, async function (button: string, name: string) {
  await item(this.page, name).getByRole('button', { name: button, exact: true }).click();
});

Then(/^I should see "([^"]*)" on "([^"]*)"$/, async function (text: string, name: string) {
  await expect(item(this.page, name).getByText(text, { exact: true })).toBeVisible();
});

Then(/^"([^"]*)" should not be listed$/, async function (name: string) {
  await expect(item(this.page, name)).toHaveCount(0);
});

Then(/^I should see the admin message "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByRole('main').getByText(message)).toBeVisible();
});

async function studentState(username: string) {
  const res = await api(`/users/${username}`);
  return (await res.json() as { suspended: boolean }).suspended;
}

When(/^I click "([^"]*)" on the student$/, async function (button: string) {
  await item(this.page, `User ${this.student}`).getByRole('button', { name: button, exact: true }).click();
});

Then(/^the student should be (suspended|active)$/, async function (state: string) {
  const row = item(this.page, `User ${this.student}`);
  await expect(row.getByText(state === 'active' ? 'Active' : 'Suspended', { exact: true })).toBeVisible();
  expect(await studentState(this.student)).toBe(state === 'suspended');
});

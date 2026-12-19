import { randomUUID } from 'node:crypto';
import { After, Before, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';
import { api, findEvents } from '../support/api.ts';

const WEB = 'http://localhost:3000';
const API = 'http://127.0.0.1:8080';
const basic = (username: string, password: string) =>
  `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;

const usersToDelete = new Set<string>();
const eventsToDelete = new Set<string>();
const asAdmin = () => ({ Authorization: basic('admin', process.env.ADMIN_PASSWORD!) });

// The API only has an admin when it was started with ADMIN_PASSWORD.
Before({ tags: '@admin' }, function () {
  return process.env.ADMIN_PASSWORD ? undefined : 'skipped';
});

After({ timeout: 30000 }, async function () {
  for (const username of usersToDelete) {
    await api(`/users/${username}`, { method: 'DELETE', headers: asAdmin() });
  }
  usersToDelete.clear();
  for (const uri of eventsToDelete) await api(uri, { method: 'DELETE' });
  eventsToDelete.clear();
});

async function report(target: { event?: string; comment?: string }) {
  const res = await api('/reports', { method: 'POST', body: JSON.stringify(target) });
  expect(res.status).toBe(201);
  return (await res.json() as { uri: string }).uri;
}

async function reportComment(content: string, title: string) {
  const [event] = await findEvents(title);
  const res = await api('/comments', { method: 'POST', body: JSON.stringify({ content, event: event.uri }) });
  expect(res.status).toBe(201);
  const comment = (await res.json() as { uri: string }).uri;
  return { comment, report: await report({ comment }) };
}

Given(/^the event "([^"]*)" has been reported$/, async function (title: string) {
  const [event] = await findEvents(title);
  this.report = await report({ event: event.uri });
});

Given(/^a reported comment "([^"]*)" on the event "([^"]*)" exists$/, async function (content: string, title: string) {
  Object.assign(this, await reportComment(content, title));
});

async function register(username: string) {
  // Registration is anonymous, so it cannot go through api(), which logs in as demo.
  const res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username, fullName: 'E2E Student', email: `${randomUUID()}@example.com`, password: 'password',
    }),
  });
  expect(res.status).toBe(201);
  usersToDelete.add(username);
}

Given(/^a student "([^"]*)" exists$/, async function (prefix: string) {
  this.student = `${prefix}${Date.now().toString(36)}`;
  await register(this.student);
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
const section = (page: Page, name: 'Reported content' | 'Users') => page.getByRole('region', { name, exact: true });
const pagination = (page: Page, name: 'Report pages' | 'User pages') => page.getByRole('navigation', { name });

async function currentPage(page: Page, name: 'Report pages' | 'User pages') {
  const nav = pagination(page, name);
  if (await nav.count() === 0) return { number: 1, total: 1 };
  const [number, total] = (await nav.getByText(/^Page /).innerText()).match(/\d+/g)!.map(Number);
  return { number, total };
}

async function openNext(page: Page, name: 'Report pages' | 'User pages') {
  const { number, total } = await currentPage(page, name);
  await pagination(page, name).getByRole('button', { name: 'Next' }).click();
  await expect(pagination(page, name)).toContainText(`Page ${number + 1} of ${total}`);
}

/** Opens the page that lists the item: older data may push it past the first one. */
async function find(page: Page, name: string) {
  const isUser = name.startsWith('User ');
  const pages = isUser ? 'User pages' : 'Report pages';
  await expect(section(page, isUser ? 'Users' : 'Reported content').getByRole('listitem').first()).toBeVisible();
  for (;;) {
    const { number, total } = await currentPage(page, pages);
    if (await item(page, name).count() > 0 || number === total) return item(page, name);
    await openNext(page, pages);
  }
}

When(/^I click "([^"]*)" on "([^"]*)"$/, async function (button: string, name: string) {
  await (await find(this.page, name)).getByRole('button', { name: button, exact: true }).click();
});

Then(/^I should see "([^"]*)" on "([^"]*)"$/, async function (text: string, name: string) {
  await expect((await find(this.page, name)).getByText(text, { exact: true })).toBeVisible();
});

Then(/^"([^"]*)" should not be listed$/, async function (name: string) {
  await expect(item(this.page, name)).toHaveCount(0);
});

Then(/^I should see the admin message "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByRole('main').getByText(message)).toBeVisible();
});

async function studentState(username: string) {
  // Only the owner or an admin can read the account status.
  const res = await api(`/users/${username}`, { headers: asAdmin() });
  return (await res.json() as { suspended: boolean }).suspended;
}

When(/^I click "([^"]*)" on the student$/, async function (button: string) {
  await (await find(this.page, `User ${this.student}`)).getByRole('button', { name: button, exact: true }).click();
});

Then(/^the student should be (suspended|active)$/, async function (state: string) {
  const row = item(this.page, `User ${this.student}`);
  await expect(row.getByText(state === 'active' ? 'Active' : 'Suspended', { exact: true })).toBeVisible();
  expect(await studentState(this.student)).toBe(state === 'suspended');
});

async function reportStatus(uri: string) {
  return (await api(uri, { headers: asAdmin() })).status;
}

Then('the report no longer exists', async function () {
  expect(await reportStatus(this.report)).toBe(404);
});

Then('the report still exists', async function () {
  expect(await reportStatus(this.report)).toBe(200);
});

Then('the reported comment still exists', async function () {
  expect((await api(this.comment)).status).toBe(200);
});

Given('reports cannot be dismissed', async function () {
  await this.page.route(/:8080\/reports\/\d+$/, (route: import('playwright').Route) =>
    route.request().method() !== 'DELETE' ? route.continue() : route.fulfill({
      status: 500,
      headers: { 'Access-Control-Allow-Origin': WEB, 'Access-Control-Allow-Credentials': 'true' },
    }));
});

When(/^I click "([^"]*)" twice on "([^"]*)"$/, async function (button: string, name: string) {
  this.dismissals = 0;
  this.page.on('request', (request: import('playwright').Request) => {
    if (request.method() === 'DELETE' && /\/reports\/\d+$/.test(request.url())) this.dismissals += 1;
  });
  // Two clicks in the same frame, before React can disable the button.
  await item(this.page, name).getByRole('button', { name: button, exact: true })
    .evaluate((element: HTMLElement) => {
      element.click();
      element.click();
    });
});

Then('only one dismissal was sent', async function () {
  expect(this.dismissals).toBe(1);
});

Then('the API refuses to let "demo" dismiss the report', async function () {
  expect((await api(this.report, { method: 'DELETE' })).status).toBe(403);
});

Given('the last page of reports has a single report', { timeout: 60000 }, async function () {
  const res = await api('/reports?size=1', { headers: asAdmin() });
  const { page } = await res.json() as { page: { totalElements: number } };
  let total = page.totalElements;
  do {
    const created = await api('/events', {
      method: 'POST',
      body: JSON.stringify({
        title: `E2E Paged ${total}`, description: 'Created by an e2e test', address: 'Test street 1',
        dateTime: '2030-12-31T18:00:00Z', maxParticipants: 5, estimatedCost: 0, subcategory: '/subcategories/1',
      }),
    });
    expect(created.status).toBe(201);
    const { uri } = await created.json() as { uri: string };
    eventsToDelete.add(uri);
    await report({ event: uri });
    total += 1;
  } while (total <= 10 || total % 10 !== 1);
  this.reportPages = Math.ceil(total / 10);
});

Then('I should be on the first page of reports', async function () {
  await expect(pagination(this.page, 'Report pages')).toContainText(`Page 1 of ${this.reportPages}`);
  await expect(pagination(this.page, 'Report pages').getByRole('button', { name: 'Previous' })).toBeDisabled();
  await expect(section(this.page, 'Reported content').getByRole('listitem')).toHaveCount(10);
});

When('I browse to the last page of reports', { timeout: 60000 }, async function () {
  for (let number = 1; number < this.reportPages; number++) await openNext(this.page, 'Report pages');
  await expect(section(this.page, 'Reported content').getByRole('listitem')).toHaveCount(1);
  await expect(pagination(this.page, 'Report pages').getByRole('button', { name: 'Next' })).toBeDisabled();
});

When(/^I click "([^"]*)" on the last report$/, async function (button: string) {
  await section(this.page, 'Reported content').getByRole('listitem')
    .getByRole('button', { name: button, exact: true }).click();
});

Then(/^I should be on the new last page of reports with (\d+) reports$/, async function (count: string) {
  await expect(section(this.page, 'Reported content').getByRole('listitem')).toHaveCount(Number(count));
  const pages = this.reportPages - 1;
  expect(await currentPage(this.page, 'Report pages')).toEqual({ number: pages, total: pages });
});

Given(/^(\d+) students whose name starts with "([^"]*)" exist$/, { timeout: 60000 },
  async function (count: string, prefix: string) {
    this.student = `${prefix}${Date.now().toString(36)}`;
    for (let i = 0; i < Number(count); i++) await register(`${this.student}x${i}`);
  });

When(/^I search the users by the (?:new students' prefix|student's name) and status "([^"]*)"$/,
  async function (status: string) {
    const users = section(this.page, 'Users');
    // Upper case shows that the search ignores case.
    await users.getByLabel('Username').fill(this.student.toUpperCase());
    await users.getByLabel('Status').selectOption(status);
    await Promise.all([
      this.page.waitForResponse(/:8080\/users\/search\//),
      users.getByRole('button', { name: 'Search', exact: true }).click(),
    ]);
    await expect(users.locator('[aria-busy="true"]')).toHaveCount(0);
  });

Then(/^I should see (\d+) users and "([^"]*)"$/, async function (count: string, text: string) {
  await expect(pagination(this.page, 'User pages')).toContainText(text);
  await expect(section(this.page, 'Users').getByRole('listitem')).toHaveCount(Number(count));
});

When(/^I open the "(Next|Previous)" page of users$/, async function (button: string) {
  await pagination(this.page, 'User pages').getByRole('button', { name: button }).click();
});

Then(/^the admin account should be marked "([^"]*)" and have no actions$/, async function (label: string) {
  const row = await find(this.page, 'User admin');
  await expect(row.getByText(label, { exact: true })).toBeVisible();
  await expect(row.getByRole('button')).toHaveCount(0);
});

Given(/^a very long reported comment on the event "([^"]*)" exists$/, async function (title: string) {
  this.longComment = `E2E${'w'.repeat(600)} ${'many words '.repeat(200)}`.trim();
  Object.assign(this, await reportComment(this.longComment, title));
});

Given('a student with a very long name exists', async function () {
  this.student = `e2elong${Date.now().toString(36)}${'m'.repeat(120)}`;
  await register(this.student);
});

When('I log in as the admin and open the admin page on a phone', async function () {
  await this.page.setViewportSize({ width: 320, height: 640 });
  await login(this.page, 'admin', process.env.ADMIN_PASSWORD!);
  await this.page.goto(`${WEB}/admin`);
});

When('I open every confirmation of the long comment and the long name', async function () {
  const comment = await find(this.page, `Reported comment: ${this.longComment}`);
  await comment.getByRole('button', { name: 'Dismiss report' }).click();
  await comment.getByRole('button', { name: 'Remove comment' }).click();
  await (await find(this.page, `User ${this.student}`)).getByRole('button', { name: 'Suspend' }).click();
  await expect(this.page.getByRole('alertdialog')).toHaveCount(3);
});

Then('the page should not scroll sideways', async function () {
  const overflow = await this.page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

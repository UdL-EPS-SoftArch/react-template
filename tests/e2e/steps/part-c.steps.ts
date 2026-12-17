import { After, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { api, findEvents } from '../support/api.ts';

const WEB = 'http://localhost:3000';
const FUTURE_DATE = '2030-12-31T18:00';

const titlesToClean = new Set<string>();

// Removes the events these scenarios created, so reruns start clean.
After(async function () {
  for (const title of titlesToClean) {
    for (const event of await findEvents(title)) await api(event.uri, { method: 'DELETE' });
  }
  titlesToClean.clear();
});

Given(/^an event titled "([^"]*)" created by "demo" exists$/, async function (title: string) {
  titlesToClean.add(title);
  const res = await api('/events', {
    method: 'POST',
    body: JSON.stringify({
      title, description: 'Created by an e2e test', address: 'Test street 1',
      dateTime: '2030-12-31T18:00:00Z', maxParticipants: 5, estimatedCost: 0, subcategory: '/subcategories/1',
    }),
  });
  expect(res.status).toBe(201);
});

When('I open the new event page', async function () {
  await this.page.goto(`${WEB}/events/new`);
  await this.page.waitForSelector('#subcategory option:nth-child(2)', { state: 'attached' });
});

async function fillEventForm(page: import('playwright').Page, title: string, dateTime: string) {
  await page.fill('#title', title);
  await page.fill('#description', 'Created by an e2e test');
  await page.fill('#address', 'Test street 1');
  await page.fill('#dateTime', dateTime);
  await page.fill('#maxParticipants', '5');
  await page.fill('#estimatedCost', '0');
  await page.selectOption('#subcategory', { index: 1 });
}

When(/^I fill the event form with title "([^"]*)" and a future date$/, async function (title: string) {
  titlesToClean.add(title);
  await fillEventForm(this.page, title, FUTURE_DATE);
});

When(/^I fill the event form with title "([^"]*)" and the date "([^"]*)"$/,
  async function (title: string, dateTime: string) {
    await fillEventForm(this.page, title, dateTime);
  });

When('I submit the event form', async function () {
  await this.page.click('button[type="submit"]');
});

Then(/^I should be on the page of the event "([^"]*)"$/, async function (title: string) {
  await expect(this.page).toHaveURL(/\/events\/\d+$/);
  expect(await findEvents(title)).toHaveLength(1);
});

Then(/^I should see the form error "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByText(message)).toBeVisible();
});

When(/^I open the edit page of the event "([^"]*)"$/, async function (title: string) {
  const [event] = await findEvents(title);
  await this.page.goto(`${WEB}${event.uri}/edit`);
  await expect(this.page.locator('#title')).toHaveValue(title);
});

When(/^I change the event title to "([^"]*)" and save$/, async function (title: string) {
  titlesToClean.add(title);
  await this.page.fill('#title', title);
  await this.page.click('button[type="submit"]');
  await expect(this.page).toHaveURL(/\/events\/\d+$/);
});

Then(/^the event "([^"]*)" exists$/, async function (title: string) {
  expect(await findEvents(title)).toHaveLength(1);
});

// Delete, join/leave and comments, on the event detail page.

Given(/^the event "([^"]*)" is full$/, async function (title: string) {
  const [event] = await findEvents(title);
  const patched = await api(event.uri, { method: 'PATCH', body: JSON.stringify({ maxParticipants: 1 }) });
  expect(patched.ok).toBe(true);

  // Somebody else takes the only place. A unique name keeps reruns independent.
  const username = `e2efull${Date.now().toString(36)}`;
  const password = 'password';
  // Registration is anonymous, so it cannot go through api(), which logs in as demo.
  const registered = await fetch('http://127.0.0.1:8080/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, fullName: 'E2E Test User', email: `${username}@example.com`, password }),
  });
  expect(registered.status).toBe(201);
  const joined = await api(`${event.uri}/participants`, {
    method: 'POST',
    body: `/users/${username}`,
    headers: {
      Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
      'Content-Type': 'text/uri-list',
    },
  });
  expect(joined.status).toBe(204);
});

When(/^I open the page of the event "([^"]*)"$/, async function (title: string) {
  const [event] = await findEvents(title);
  await this.page.goto(`${WEB}${event.uri}`);
  await expect(this.page.getByRole('heading', { name: title, exact: true })).toBeVisible();
});

Then('I should be back on the event list', async function () {
  await expect(this.page).toHaveURL(/\/events$/);
});

Then(/^the event "([^"]*)" no longer exists$/, async function (title: string) {
  expect(await findEvents(title)).toHaveLength(0);
});

Then(/^I should see the text "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByText(text, { exact: true })).toBeVisible();
});

Then(/^I should not see the button "([^"]*)"$/, async function (label: string) {
  await expect(this.page.getByRole('button', { name: label, exact: true })).toHaveCount(0);
});

Then(/^the button "([^"]*)" should be disabled$/, async function (label: string) {
  await expect(this.page.getByRole('button', { name: label, exact: true })).toBeDisabled();
});

When(/^I write the comment "([^"]*)"$/, async function (content: string) {
  await this.page.getByLabel('Add a comment').fill(content);
});

When('I reload the page', async function () {
  await this.page.reload();
});

Then(/^I should see "([^"]*)" in the comment list$/, async function (content: string) {
  const list = this.page.getByRole('region', { name: 'Comments', exact: true });
  await expect(list.getByRole('listitem').filter({ hasText: content })).toHaveCount(1);
});

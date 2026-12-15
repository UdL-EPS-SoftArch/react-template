import { After, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const WEB = 'http://localhost:3000';
const API = 'http://127.0.0.1:8080';
const AUTH = `Basic ${Buffer.from('demo:password').toString('base64')}`;
const FUTURE_DATE = '2030-12-31T18:00';

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: AUTH, Accept: 'application/hal+json', 'Content-Type': 'application/json', ...init.headers },
  });
}

async function findEvents(title: string): Promise<{ uri: string; title: string }[]> {
  const res = await api(`/events/search/findByTitleContainingIgnoreCase?keyword=${encodeURIComponent(title)}`);
  const body = await res.json();
  return (body._embedded?.events ?? []).filter((e: { title: string }) => e.title === title);
}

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

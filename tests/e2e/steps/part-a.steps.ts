import { After, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { api, findEvents } from '../support/api.ts';

const sampleEvents = [
  {
    title: 'Part A E2E: Erasmus Study Meetup',
    address: 'Universitat de Lleida, Plaça de Víctor Siurana 1, Lleida',
    subcategory: 'Meetings',
  },
  {
    title: 'Part A E2E: Erasmus Running Group',
    address: 'Parc de la Mitjana, Lleida',
    subcategory: 'Running',
  },
  {
    title: 'Part A E2E: Weekend Trip to Tarragona',
    address: "Estacio d'autobusos, Lleida",
    subcategory: 'Weekend getaway',
  },
];

const titlesToClean = new Set<string>();
const pagingUris = new Set<string>();

async function getSubcategoryUri(name: string): Promise<string> {
  const response = await api(`/subcategories/search/findByName?name=${encodeURIComponent(name)}`);
  if (!response.ok) {
    throw new Error(`Could not find subcategory "${name}" (${response.status})`);
  }

  const body = await response.json() as {
    _embedded?: { subcategories?: { name: string; uri: string }[] };
  };
  const subcategory = body._embedded?.subcategories?.find((item) => item.name === name);
  if (!subcategory?.uri) {
    throw new Error(`Subcategory "${name}" was not returned by the API`);
  }
  return subcategory.uri;
}

Given('the Part A test events exist', async function () {
  const dateTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  for (const event of sampleEvents) {
    const existing = await findEvents(event.title);
    expect(existing, `Test event "${event.title}" already exists`).toHaveLength(0);
    const subcategory = await getSubcategoryUri(event.subcategory);

    titlesToClean.add(event.title);
    const response = await api('/events', {
      method: 'POST',
      body: JSON.stringify({
        title: event.title,
        description: 'Created for the Part A E2E tests',
        address: event.address,
        dateTime,
        maxParticipants: 5,
        estimatedCost: 0,
        subcategory,
      }),
    });
    const responseBody = await response.text();
    expect(response.status, `Could not create test event "${event.title}": ${responseBody}`).toBe(201);
  }
});

After(async function () {
  for (const uri of pagingUris) {
    expect([200, 204]).toContain((await api(uri, { method: 'DELETE' })).status);
  }
  pagingUris.clear();
  for (const title of titlesToClean) {
    for (const event of await findEvents(title)) {
      const response = await api(event.uri, { method: 'DELETE' });
      expect([200, 204], `Could not remove test event "${title}"`).toContain(response.status);
    }
  }
  titlesToClean.clear();
});

When(/^I click the link "([^"]*)"$/, async function (linkText: string) {
  await this.page.getByRole('link', { name: linkText, exact: true }).click();
});

Then('I should see the events page', async function () {
  await expect(this.page).toHaveURL(/\/events(?:\?.*)?$/);
  await expect(this.page.getByRole('heading', { name: 'Explore events', exact: true })).toBeVisible();
});

When(/^I search events for keyword "([^"]*)"$/, async function (keyword: string) {
  await this.page.getByLabel('Keyword (event title)').fill(keyword);
  await this.page.getByRole('button', { name: 'Search events', exact: true }).click();
});

When(/^I filter events by category "([^"]*)"$/, async function (category: string) {
  await this.page.selectOption('#event-category', { label: category });
  await this.page.getByRole('button', { name: 'Search events', exact: true }).click();
});

When(/^I filter events by subcategory "([^"]*)"$/, async function (subcategory: string) {
  await this.page.selectOption('#event-subcategory', { label: subcategory });
  await this.page.getByRole('button', { name: 'Search events', exact: true }).click();
});

When(/^I filter events by subcategory "([^"]*)" and category "([^"]*)"$/, async function (
  subcategory: string,
  category: string,
) {
  await this.page.selectOption('#event-category', { label: category });
  await this.page.selectOption('#event-subcategory', { label: subcategory });
  await this.page.getByRole('button', { name: 'Search events', exact: true }).click();
});

When(/^I search events for keyword "([^"]*)" and category "([^"]*)"$/, async function (
  keyword: string,
  category: string,
) {
  await this.page.getByLabel('Keyword (event title)').fill(keyword);
  await this.page.selectOption('#event-category', { label: category });
  await this.page.getByRole('button', { name: 'Search events', exact: true }).click();
});

Then(/^I should see the event "([^"]*)" in results$/, async function (title: string) {
  await expect(this.page.getByRole('link', { name: title, exact: true })).toBeVisible();
});

Then(/^the event result "([^"]*)" should show subcategory "([^"]*)"$/, async function (
  title: string,
  subcategory: string,
) {
  const eventLink = this.page.getByRole('link', { name: title, exact: true });
  const eventCard = this.page.getByRole('listitem').filter({ has: eventLink });
  await expect(eventCard.getByText(subcategory, { exact: true })).toBeVisible();
});

Then(/^I should not see the event "([^"]*)" in results$/, async function (title: string) {
  await expect(this.page.getByRole('link', { name: title, exact: true })).toHaveCount(0);
});

When(/^I click on the event link "([^"]*)"$/, async function (title: string) {
  await this.page.getByRole('link', { name: title, exact: true }).click();
  await this.page.waitForURL(/\/events\/\d+$/);
});

Then(/^I should see the event detail page for "([^"]*)"$/, async function (title: string) {
  await expect(this.page.getByRole('heading', { name: 'Event details', exact: true })).toBeVisible();
  await expect(this.page.getByRole('heading', { name: title, exact: true })).toBeVisible();
});

Then(/^I should see the event address "([^"]*)"$/, async function (address: string) {
  await expect(this.page.getByText(address, { exact: true })).toBeVisible();
});

Then(/^I should see the event subcategory "([^"]*)"$/, async function (subcategory: string) {
  await expect(this.page.getByText(subcategory, { exact: true })).toBeVisible();
});

Then('I should see the empty event search message', async function () {
  await expect(
    this.page.getByText('No events match your search. Try another keyword, category, or subcategory.', { exact: true }),
  ).toBeVisible();
});

Given('eleven running events exist for the pagination test', {timeout: 30000}, async function () {
  const subcategory = await getSubcategoryUri('Running');
  for (let i = 1; i <= 11; i++) {
    const response = await api('/events', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Part A Paging ' + i, description: 'Pagination test', address: 'Lleida',
        dateTime: new Date(Date.now() + 86400000).toISOString(), maxParticipants: 5, estimatedCost: 0, subcategory,
      }),
    });
    expect(response.status).toBe(201);
    const location = response.headers.get('location');
    expect(location).toBeTruthy();
    pagingUris.add(new URL(location!, 'http://127.0.0.1:8080').pathname);
  }
});

Given('the demo user joins the eleven pagination events', {timeout: 30000}, async function () {
  expect(pagingUris.size).toBe(11);
  for (const uri of pagingUris) {
    const response = await api(uri + '/participants', {
      method: 'POST',
      headers: { 'Content-Type': 'text/uri-list' },
      body: '/users/demo',
    });
    expect(response.ok, `Could not join ${uri} (${response.status})`).toBeTruthy();
  }
});

Then('I see page {int} of {int} with {int} event cards', async function (page: number, pages: number, count: number) {
  await expect(this.page.getByText(`Page ${page} of ${pages}`, {exact: true})).toBeVisible();
  await expect(this.page.locator('main li a[href^="/events/"]')).toHaveCount(count);
});

Then('the paging search and category are preserved', async function () {
  await expect(this.page.getByLabel('Keyword (event title)')).toHaveValue('Part A Paging');
  await expect(this.page.locator('#event-category')).toHaveValue('Sport');
});

When('I browse the next public page of events', async function () {
  const cards = this.page.locator('main li a[href^="/events/"]');
  await expect(cards).toHaveCount(10);
  const first = await cards.allTextContents();
  await this.page.getByRole('link', {name: 'Next', exact: true}).click();
  await expect(this.page.getByText(/^Page 2 of /)).toBeVisible();
  await expect(cards.first()).toBeVisible();
  expect(await cards.allTextContents()).not.toEqual(first);
});

Then('the map and directions use {string}', async function (address: string) {
  const map = this.page.getByTitle('Event location');
  await expect(map).toBeVisible();
  expect(new URL((await map.getAttribute('src'))!).searchParams.get('q')).toBe(address);
  const link = this.page.getByRole('link', {name: 'Get directions'});
  expect(new URL((await link.getAttribute('href'))!).searchParams.get('destination')).toBe(address);
});

When('I open My Events directly', async function () {
  await this.page.goto('http://localhost:3000/events/mine');
});

Then('I am asked to log in to view my events', async function () {
  await expect(this.page.getByText('Log in to see your events.')).toBeVisible();
});

Then('the joined list no longer includes {string}', async function (title: string) {
  await expect(this.page.getByRole('link', {name: 'Joined', exact: true})).toHaveAttribute('aria-current', 'page');
  await expect(this.page.locator('main').getByRole('alert')).toHaveCount(0);
  await expect(this.page.getByRole('link', {name: title, exact: true})).toHaveCount(0);
});

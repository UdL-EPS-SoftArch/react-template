import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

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

Then('I should see the empty event search message', async function () {
  await expect(
    this.page.getByText('No events match your search. Try another keyword or category.', { exact: true }),
  ).toBeVisible();
});

import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

Given('I open the main page', async function () {
  await this.page.goto('http://localhost:3000');
});

When(/^I click the button "([^"]*)"$/, async function (buttonText: string) {
  await this.page.click(`text="${buttonText}"`);
});

Given('I open the login page', async function () {
  await this.page.goto('http://localhost:3000/login');
});

When(/^I enter "([^"]*)" and "([^"]*)"$/, async function (username: string, password: string) {
  await this.page.fill('#username', username);
  await this.page.fill('#password', password);
  await this.page.click('button[type="submit"]');
});

Then(/^I should see the user page for "([^"]*)"$/, async function (username: string) {
  await expect(this.page.locator('h1')).toContainText(username);
});

Then(/^I should see the message "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByRole('alert').filter({ hasText: message })).toBeVisible();
});

Then(/^the session cookie "([^"]*)" should be set as Secure$/, async function (name: string) {
  const cookies = await this.page.context().cookies();
  const cookie = cookies.find((c: { name: string }) => c.name === name);
  expect(cookie, `cookie ${name} should be set`).toBeDefined();
  expect(cookie?.secure).toBe(true);
});

Then(/^the session cookie "([^"]*)" should not be set$/, async function (name: string) {
  const cookies = await this.page.context().cookies();
  expect(cookies.find((c: { name: string }) => c.name === name)).toBeUndefined();
});

Then(/^I should see the button "([^"]*)" in the navbar$/, async function (label: string) {
  await expect(this.page.getByRole('link', { name: label, exact: true }).first()).toBeVisible();
});

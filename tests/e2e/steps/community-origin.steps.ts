import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

When('I set my country to {string} and my home city to {string}', async function (country: string, city: string) {
  await this.page.fill('#originCountry', country);
  await this.page.fill('#homeCity', city);
});

When(/^I turn (on|off) community map sharing$/, async function (mode: string) {
  await this.page.locator('#showOnCommunityMap').setChecked(mode === 'on');
});

Then('community map sharing is enabled', async function () {
  await expect(this.page.locator('#showOnCommunityMap')).toBeChecked();
});

Then('my private origin is {string} and {string}', async function (country: string, city: string) {
  await expect(this.page.locator('#originCountry')).toHaveValue(country);
  await expect(this.page.locator('#homeCity')).toHaveValue(city);
  await expect(this.page.locator('#showOnCommunityMap')).not.toBeChecked();
});

Then('only Lleida is available on the community map', async function () {
  const map = this.page.getByRole('group', { name: 'Community world map' });
  await expect(map.getByRole('button')).toHaveCount(1);
  await expect(map.getByRole('button', { name: 'Focus on Lleida, Spain' })).toBeVisible();
  await expect(this.page.getByLabel('Focus on a city').locator('option')).toHaveCount(2);
});

When('I explore Sarajevo on the community map at phone width', async function () {
  await this.page.setViewportSize({ width: 390, height: 844 });
  const cities = this.page.getByLabel('Focus on a city');
  await cities.selectOption('3191281');
  await expect(this.page.getByRole('button', { name: 'Zoom out', exact: true })).toBeEnabled();
  await expect(this.page.getByRole('button', { name: /^Focus on Sarajevo,/ })).toHaveCount(1);
  await expect(this.page.getByRole('group', { name: 'Community world map' }).getByText('Sarajevo')).toBeVisible();
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

Then('I can pause the map and reset the world view', async function () {
  await this.page.getByRole('button', { name: 'Pause map animation' }).click();
  await expect(this.page.getByRole('button', { name: 'Play map animation' })).toBeVisible();
  await this.page.getByRole('button', { name: 'Reset world view' }).click();
  await expect(this.page.getByLabel('Focus on a city')).toHaveValue('');
  await expect(this.page.getByRole('button', { name: 'Zoom out', exact: true })).toBeDisabled();
});

import { After, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';
import { api, findEvents } from '../support/api.ts';

const WEB = 'http://localhost:3000';
const runId = Date.now().toString(36);
let eventSequence = 0;

type InteractionWorld = {
  page: Page;
  interactionEventUri?: string;
  interactionEventTitle?: string;
  interactionCommentUri?: string;
  interactionCommentContent?: string;
  interactionUser?: { username: string; password: string };
};

async function findComments(eventUri: string): Promise<{ uri: string; content: string }[]> {
  const response = await api(`/comments/search/findByEvent?event=${encodeURIComponent(eventUri)}`);
  if (!response.ok) {
    throw new Error(`Could not load comments for interaction test event (${response.status})`);
  }
  const body = await response.json() as {
    _embedded?: { comments?: { uri?: string; content: string }[] };
  };
  return (body._embedded?.comments ?? [])
    .filter((comment): comment is { uri: string; content: string } => !!comment.uri);
}

function requireEvent(world: InteractionWorld): { uri: string; title: string } {
  if (!world.interactionEventUri || !world.interactionEventTitle) {
    throw new Error('The interaction test event has not been created.');
  }
  return { uri: world.interactionEventUri, title: world.interactionEventTitle };
}

async function requireComment(world: InteractionWorld): Promise<{ uri: string; content: string }> {
  const event = requireEvent(world);
  if (!world.interactionCommentContent) {
    throw new Error('The interaction test comment has not been created.');
  }
  const comment = (await findComments(event.uri))
    .find(item => item.content === world.interactionCommentContent);
  if (!comment) {
    throw new Error(`Could not find interaction test comment "${world.interactionCommentContent}".`);
  }
  world.interactionCommentUri = comment.uri;
  return comment;
}

async function signIn(page: Page, username: string, password: string): Promise<void> {
  await page.goto(`${WEB}/login`);
  await page.fill('#username', username);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');
  await expect(page.locator('h1')).toContainText(username);
}

Given('a fresh event is available for interaction tests', async function (this: InteractionWorld) {
  const title = `E2E interactions ${runId}-${++eventSequence}`;
  const subcategoryResponse = await api(
    `/subcategories/search/findByName?name=${encodeURIComponent('Meetings')}`,
  );
  expect(subcategoryResponse.status).toBe(200);
  const subcategoryBody = await subcategoryResponse.json() as {
    _embedded?: { subcategories?: { name: string; uri: string }[] };
  };
  const subcategory = subcategoryBody._embedded?.subcategories?.find(item => item.name === 'Meetings');
  expect(subcategory?.uri, 'The Meetings subcategory should be available').toBeTruthy();

  const response = await api('/events', {
    method: 'POST',
    body: JSON.stringify({
      title,
      description: 'Created for event interaction E2E tests',
      address: 'Test street 1',
      dateTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      maxParticipants: 5,
      estimatedCost: 0,
      subcategory: subcategory?.uri,
    }),
  });
  expect(response.status, await response.text()).toBe(201);
  const [event] = await findEvents(title);
  expect(event?.uri, 'The created test event should have a HAL URI').toBeTruthy();
  this.interactionEventTitle = title;
  this.interactionEventUri = event.uri;
});

Given('this event has a comment {string}', async function (this: InteractionWorld, content: string) {
  const event = requireEvent(this);
  this.interactionCommentContent = content;
  const response = await api('/comments', {
    method: 'POST',
    body: JSON.stringify({ content, event: event.uri }),
  });
  expect(response.status, await response.text()).toBe(201);
  await requireComment(this);
});

Given('this event has already been reported by the signed-in user', async function (this: InteractionWorld) {
  const event = requireEvent(this);
  const response = await api('/reports', {
    method: 'POST',
    body: JSON.stringify({ event: event.uri }),
  });
  expect(response.status, await response.text()).toBe(201);
});

Given('this comment has already been reported by the signed-in user', async function (this: InteractionWorld) {
  const comment = await requireComment(this);
  const response = await api('/reports', {
    method: 'POST',
    body: JSON.stringify({ comment: comment.uri }),
  });
  expect(response.status, await response.text()).toBe(201);
});

Given('I am signed out', async function (this: InteractionWorld) {
  await this.page.context().clearCookies();
});

Given(/^I sign in as "([^"]*)" with password "([^"]*)"$/, async function (
  this: InteractionWorld,
  username: string,
  password: string,
) {
  await signIn(this.page, username, password);
});

When('I open the interaction event', async function (this: InteractionWorld) {
  const event = requireEvent(this);
  await this.page.goto(`${WEB}${event.uri}`);
  await expect(this.page.getByRole('heading', { name: event.title, exact: true })).toBeVisible();
});

When('I report the event', async function (this: InteractionWorld) {
  await this.page.getByRole('button', { name: 'Report event', exact: true }).click();
  await this.page.getByRole('button', { name: 'Confirm report', exact: true }).click();
});

When('I report the comment', async function (this: InteractionWorld) {
  await this.page.getByRole('button', { name: 'Report comment', exact: true }).click();
  await this.page.getByRole('button', { name: 'Confirm report', exact: true }).click();
});

Then('I see confirmation that my event report was submitted', async function (this: InteractionWorld) {
  await expect(this.page.getByRole('status').filter({ hasText: 'Your event report has been submitted.' })).toBeVisible();
});

Then('I see confirmation that my comment report was submitted', async function (this: InteractionWorld) {
  await expect(this.page.getByRole('status').filter({ hasText: 'Your comment report has been submitted.' })).toBeVisible();
});

Then('I am prompted to log in or register before reporting', async function (this: InteractionWorld) {
  const prompt = this.page.locator('p').filter({ hasText: 'to report this event.' });
  await expect(prompt.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
  await expect(this.page.getByRole('link', { name: 'register', exact: true })).toBeVisible();
  await expect(prompt).toContainText('to report this event.');
});

Then('I see a warning that I have already reported this event', async function (this: InteractionWorld) {
  await expect(this.page.locator('p[role="alert"]')).toContainText('You have already reported this event.');
});

Then('I see a warning that I have already reported this comment', async function (this: InteractionWorld) {
  await expect(this.page.locator('p[role="alert"]')).toContainText('You have already reported this comment.');
});

When(/^I edit my comment to "([^"]*)"$/, async function (this: InteractionWorld, updatedContent: string) {
  await this.page.getByRole('button', { name: 'Edit comment', exact: true }).click();
  await this.page.getByLabel('Edit your comment').fill(updatedContent);
  await this.page.getByRole('button', { name: 'Save comment', exact: true }).click();
});

Then('I see my updated comment', async function (this: InteractionWorld) {
  await expect(this.page.getByText('Updated comment from the author', { exact: true })).toBeVisible();
});

When('I delete my comment', async function (this: InteractionWorld) {
  await this.page.getByRole('button', { name: 'Delete comment', exact: true }).click();
  await this.page.getByRole('button', { name: 'Confirm delete', exact: true }).click();
});

Then('my comment is removed from the event', async function (this: InteractionWorld) {
  await expect(this.page.getByText('Updated comment from the author', { exact: true })).toHaveCount(0);
});

When('I register and sign in as another user', async function (this: InteractionWorld) {
  const username = `a${runId}${Math.random().toString(36).slice(2, 6)}`;
  const password = 'password123';
  this.interactionUser = { username, password };
  await this.page.goto(`${WEB}/users/register`);
  await this.page.fill('#username', username);
  await this.page.fill('#fullName', 'Event Interaction E2E User');
  await this.page.fill('#originCountry', 'Spain');
  await this.page.fill('#homeCity', 'Lleida');
  await this.page.fill('#email', `${username}@example.com`);
  await this.page.fill('#password', password);
  await this.page.click('button[type="submit"]');
  await expect(this.page).toHaveURL(/\/login$/);
  await signIn(this.page, username, password);
});

Then('I do not see controls to edit or delete the comment', async function (this: InteractionWorld) {
  await expect(this.page.getByRole('button', { name: 'Edit comment', exact: true })).toHaveCount(0);
  await expect(this.page.getByRole('button', { name: 'Delete comment', exact: true })).toHaveCount(0);
});

After(async function (this: InteractionWorld) {
  if (this.interactionEventUri) {
    const response = await api(this.interactionEventUri, { method: 'DELETE' });
    expect([200, 204, 404], 'The interaction test event should be cleaned up').toContain(response.status);
  }

  if (this.interactionUser) {
    const { username, password } = this.interactionUser;
    const authorization = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
    const response = await api(`/users/${encodeURIComponent(username)}`, {
      method: 'DELETE',
      headers: { Authorization: authorization },
    });
    expect([200, 204, 404], 'The interaction test user should be cleaned up').toContain(response.status);
  }
});

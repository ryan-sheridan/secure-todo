// USE CASE 3, manage todos flow, which has 4 main flows and no alternate flow
// normal: create a todo
// normal: toggle done / undo
// normal: delete a todo
// normal: search todos
// exception: empty title should be rejected

import { test, expect } from '@playwright/test';
import { getCsrfToken, registerAccount, makeTestAccount, login } from './helpers.js';

const account = makeTestAccount('todos');

// unique prefix for the todos created in this run
const TODO_PREFIX = `uc3`;

test.describe('UC-3: Manage Todos', () => {
// account the todos tests run against
test.beforeAll(async ({ request }) => {
  const response = await registerAccount(request, account);
  expect(response.ok()).toBeTruthy();
});

test('normal flow: create a todo', async ({ page }) => {
  await login(page, account);

  const title = `${TODO_PREFIX}-buy-milk`;
  await page.getByPlaceholder('New todo...').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();

  // todo appears in the list as not done
  const item = page.locator('li', { hasText: title });
  await expect(item).toBeVisible();
  await expect(item.getByRole('button', { name: 'Done' })).toBeVisible();
});

test('normal flow: toggle done / undo', async ({ page }) => {
  await login(page, account);

  const title = `${TODO_PREFIX}-toggle-me`;
  await page.getByPlaceholder('New todo...').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
  const item = page.locator('li', { hasText: title });

  // toggle to done
  await item.getByRole('button', { name: 'Done' }).click();
  await expect(item.getByRole('button', { name: 'Undo' })).toBeVisible();
  await expect(item.locator('span').first()).toHaveClass(/text-decoration-line-through/);

  // toggle back
  await item.getByRole('button', { name: 'Undo' }).click();
  await expect(item.getByRole('button', { name: 'Done' })).toBeVisible();
  await expect(item.locator('span').first()).not.toHaveClass(/text-decoration-line-through/);
});

test('normal flow: delete a todo', async ({ page }) => {
  await login(page, account);

  const title = `${TODO_PREFIX}-delete-me`;
  await page.getByPlaceholder('New todo...').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
  const item = page.locator('li', { hasText: title });
  await expect(item).toBeVisible();

  await item.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('li', { hasText: title })).toHaveCount(0);
});

test('normal flow: search todos', async ({ page }) => {
  await login(page, account);

  // create two todos, only one matches the search term
  await page.getByPlaceholder('New todo...').fill(`${TODO_PREFIX}-alpha`);
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByPlaceholder('New todo...').fill(`${TODO_PREFIX}-beta`);
  await page.getByRole('button', { name: 'Add' }).click();

  await page.getByPlaceholder('Search todos...').fill(`${TODO_PREFIX}-alpha`);
  await page.getByRole('button', { name: 'Search' }).click();

  await expect(page.locator('li', { hasText: `${TODO_PREFIX}-alpha` })).toHaveCount(1);
  await expect(page.locator('li', { hasText: `${TODO_PREFIX}-beta` })).toHaveCount(0);
});

test('exception flow: empty title is rejected', async ({ request }) => {
  // authenticate the request
  const loginResponse = await request.post('/login', {
    form: { _csrf: await getCsrfToken(request), email: account.email, password: account.password },
  });
  expect(loginResponse.ok()).toBeTruthy();

  const before = await request.get('/todos');
  const beforeCount = (await before.text()).split('list-group-item d-flex').length - 1;

  const response = await request.post('/todos', { form: { title: '   ', _csrf: await getCsrfToken(request) } });
  expect(response.ok()).toBeTruthy();
  expect(response.url()).toContain('/todos');

  const after = await request.get('/todos');
  const afterCount = (await after.text()).split('list-group-item d-flex').length - 1;
  expect(afterCount).toBe(beforeCount);
});
});

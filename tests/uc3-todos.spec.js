// UC-3, manage todos flow, which has 4 main flows and no alternate flow
// normal: create a todo
// normal: toggle done / undo
// normal: delete a todo
// normal: search todos
// exception: empty title should be rejected

import { test, expect } from '@playwright/test';
import crypto from 'crypto';

const runId = crypto.randomBytes(4).toString('hex');
const TEST_EMAIL = `todos-${runId}@test.com`;
const TEST_USERNAME = `todos-${runId}`;
const TEST_PASSWORD = 'TestPassword123!';

const TODO_PREFIX = `uc3-${runId}`;

test.describe('UC-3: Manage Todos', () => {
// account the todos tests run against
test.beforeAll(async ({ request }) => {
  const response = await request.post('/register', {
    form: { email: TEST_EMAIL, username: TEST_USERNAME, password: TEST_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
});

async function login(page) {
  await page.request.post('/login', {
    form: { email: TEST_EMAIL, password: TEST_PASSWORD },
  });
  await page.goto('/todos');
}

test('normal flow: create a todo', async ({ page }) => {
  await login(page);

  const title = `${TODO_PREFIX}-buy-milk`;
  await page.getByPlaceholder('New todo...').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();

  // todo appears in the list as not done
  const item = page.locator('li', { hasText: title });
  await expect(item).toBeVisible();
  await expect(item.getByRole('button', { name: 'Done' })).toBeVisible();
});

test('normal flow: toggle done / undo', async ({ page }) => {
  await login(page);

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
  await login(page);

  const title = `${TODO_PREFIX}-delete-me`;
  await page.getByPlaceholder('New todo...').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
  const item = page.locator('li', { hasText: title });
  await expect(item).toBeVisible();

  await item.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('li', { hasText: title })).toHaveCount(0);
});

test('normal flow: search todos', async ({ page }) => {
  await login(page);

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
  // authenticate the request context
  const loginResponse = await request.post('/login', {
    form: { email: TEST_EMAIL, password: TEST_PASSWORD },
  });
  expect(loginResponse.ok()).toBeTruthy();

  // empty title rejected
  const before = await request.get('/todos');
  const beforeCount = (await before.text()).split('list-group-item d-flex').length - 1;

  const response = await request.post('/todos', { form: { title: '   ' } });
  expect(response.ok()).toBeTruthy();
  expect(response.url()).toContain('/todos');

  // todo count didnt change, nothing created
  const after = await request.get('/todos');
  const afterCount = (await after.text()).split('list-group-item d-flex').length - 1;
  expect(afterCount).toBe(beforeCount);
});
});

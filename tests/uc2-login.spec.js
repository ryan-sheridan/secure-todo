// UC-2, login flow, which has 3 main flows
// normal: valid login redirects to /todos
// alternate: wrong password should be rejected
// exception: unknown email should be rejected, protected routes redirect

import { test, expect } from '@playwright/test';
import crypto from 'crypto';

// again unique suffix
const runId = crypto.randomBytes(4).toString('hex');
const TEST_EMAIL = `login-${runId}@test.com`;
const TEST_USERNAME = `login-${runId}`;
const TEST_PASSWORD = 'TestPassword123!';

test.describe('UC-2: Login', () => {
// account the login tests run against
test.beforeAll(async ({ request }) => {
  const response = await request.post('/register', {
    form: { email: TEST_EMAIL, username: TEST_USERNAME, password: TEST_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
});

// regular flow for UC-2
test('normal flow: valid login redirects to /todos', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  // successful login lands on the todos page
  await expect(page).toHaveURL(/\/todos$/);
});

test('alternate flow: wrong password is rejected', async ({ request }) => {
  const response = await request.post('/login', {
    form: { email: TEST_EMAIL, password: 'WrongPassword456@' },
  });
  expect(response.ok()).toBeTruthy();
  expect(response.url()).toContain('/login?error=1');
});

test('exception flow: unknown email is rejected and protected route redirects', async ({ request }) => {
  // login with an email that has no account
  const login = await request.post('/login', {
    form: { email: `unknown-${runId}@test.com`, password: TEST_PASSWORD },
  });
  expect(login.ok()).toBeTruthy();
  expect(login.url()).toContain('/login?error=1');

  // protected route without a session redirects to login
  const todos = await request.get('/todos');
  expect(todos.ok()).toBeTruthy();
  expect(todos.url()).toContain('/login');
});
});

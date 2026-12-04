// UC-4, session flow
// normal: logout ends the session, /todos then redirects to /login

import { test, expect } from '@playwright/test';
import crypto from 'crypto';

const runId = crypto.randomBytes(4).toString('hex');
const TEST_EMAIL = `session-${runId}@test.com`;
const TEST_USERNAME = `session-${runId}`;
const TEST_PASSWORD = 'TestPassword123!';

test.describe('UC-4: Session', () => {
// account the session tests run against
test.beforeAll(async ({ request }) => {
  const response = await request.post('/register', {
    form: { email: TEST_EMAIL, username: TEST_USERNAME, password: TEST_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
});

// regular flow for UC-4
test('normal flow: logout ends session, /todos then redirects', async ({ page }) => {
  // log in and reach the todos page
  await page.goto('/login');
  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/todos$/);

  // log out via the navbar
  await page.getByRole('button', { name: 'Log out' }).click();

  // session ended, back on the login page
  await expect(page).toHaveURL(/\/login$/);

  // visiting the protected route now redirects to /login
  await page.goto('/todos');
  await expect(page).toHaveURL(/\/login$/);
});
});

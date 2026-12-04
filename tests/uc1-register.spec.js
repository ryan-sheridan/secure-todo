// USE CASE 1, register flow, which has 3 main flows
// normal: register redirects to /login
// alternate: duplicate email/username should be rejected
// exception: missing fields should be rejected

import { test, expect } from '@playwright/test';
import crypto from 'crypto';

// unique suffix for each account username and email, cleaned up by teardown.js
const runId = crypto.randomBytes(4).toString('hex');
const TEST_EMAIL = `register-${runId}@test.com`;
const TEST_USERNAME = `register-${runId}`;
const TEST_PASSWORD = 'TestPassword123!';

test.describe('UC-1: Register', () => {
// regular flow for UC-1
test('normal flow: register and redirect to login', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Username').fill(TEST_USERNAME);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();

  // successful registration redirects to the login page
  await expect(page).toHaveURL(/\/login$/);
});

test('alternate flow: duplicate email/username is rejected', async ({ request }) => {
  // first registration succeeds
  const first = await request.post('/register', {
    form: { email: TEST_EMAIL, username: TEST_USERNAME, password: TEST_PASSWORD },
  });
  expect(first.ok()).toBeTruthy();

  // second registration with the same email must be rejected
  const second = await request.post('/register', {
    form: { email: TEST_EMAIL, username: TEST_USERNAME, password: TEST_PASSWORD },
  });
  expect(second.ok()).toBeTruthy();
  expect(second.url()).toContain('/register?error=1');
});

test('exception flow: missing fields are rejected', async ({ request }) => {
  for (const form of [
    // missing each required field in turn
    { username: TEST_USERNAME, password: TEST_PASSWORD },
    { email: TEST_EMAIL, password: TEST_PASSWORD },
    { email: TEST_EMAIL, username: TEST_USERNAME },
  ]) {
    const response = await request.post('/register', { form });
    expect(response.ok()).toBeTruthy();
    expect(response.url()).toContain('/register?error=1');
  }
});
});

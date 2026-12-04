// USE CASE 1, register flow, which has 3 main flows
// normal: register redirects to /login
// alternate: duplicate email/username should be rejected
// exception: missing fields should be rejected

import { test, expect } from '@playwright/test';
import { getCsrfToken, registerAccount, makeTestAccount } from './helpers.js';

const account = makeTestAccount('register');

test.describe('UC-1: Register', () => {
// regular flow for UC-1
test('normal flow: register and redirect to login', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Username').fill(account.username);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Create account' }).click();

  // successful registration redirects to the login page
  await expect(page).toHaveURL(/\/login$/);
});

test('alternate flow: duplicate email/username is rejected', async ({ request }) => {
  // first registration succeeds
  const first = await registerAccount(request, account);
  expect(first.ok()).toBeTruthy();

  // second registration with the same email must be rejected
  const second = await registerAccount(request, account);
  expect(second.ok()).toBeTruthy();
  expect(second.url()).toContain('/register?error=1');
});

test('exception flow: missing fields are rejected', async ({ request }) => {
  const csrfToken = await getCsrfToken(request);
  for (const form of [
    // missing each required field in turn
    { username: account.username, password: account.password },
    { email: account.email, password: account.password },
    { email: account.email, username: account.username },
  ]) {
    const response = await request.post('/register', { form: { ...form, _csrf: csrfToken } });
    expect(response.ok()).toBeTruthy();
    expect(response.url()).toContain('/register?error=1');
  }
});
});

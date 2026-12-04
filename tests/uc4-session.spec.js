// USE CASE 4, session flow, which has 1 main flow and no alternate flow and no exception flow
// normal: logout ends the session, /todos then redirects to /login

import { test, expect } from '@playwright/test';
import { registerAccount, makeTestAccount } from './helpers.js';

const account = makeTestAccount('session');

test.describe('UC-4: Session', () => {
// account the session tests run against
test.beforeAll(async ({ request }) => {
  const response = await registerAccount(request, account);
  expect(response.ok()).toBeTruthy();
});

// regular flow for UC-4
test('normal flow: logout ends session, /todos then redirects', async ({ page }) => {
  // log in and reach the todos page
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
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

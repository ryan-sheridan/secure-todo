// shared test helpers: unique per-run account creation
import crypto from 'crypto';

// unique suffix per test run so accounts never collide between runs, cleaned up by teardown.js
export const runId = crypto.randomBytes(4).toString('hex');
export const TEST_PASSWORD = 'TestPassword123!';

// unique account details for a use case prefix, e.g. makeTestAccount('register')
export function makeTestAccount(prefix) {
  return {
    email: `${prefix}-${runId}@test.com`,
    username: `${prefix}-${runId}`,
    password: TEST_PASSWORD,
  };
}

// register an account via the API, returns the response
export async function registerAccount(request, account) {
  const response = await request.post('/register', {
    form: {
      email: account.email,
      username: account.username,
      password: account.password,
    },
  });
  return response;
}

// log the page's browser context in via the API so protected pages are reachable
export async function login(page, account) {
  await page.request.post('/login', {
    form: {
      email: account.email,
      password: account.password,
    },
  });
  await page.goto('/todos');
}

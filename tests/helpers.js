import crypto from 'crypto';

// unique suffix
export const runId = crypto.randomBytes(4).toString('hex');
export const TEST_PASSWORD = 'TestPassword123!';

// unique prefix per UC, login, register, todos etc
export function makeTestAccount(prefix) {
  return {
    email: `${prefix}-${runId}@test.com`,
    username: `${prefix}-${runId}`,
    password: TEST_PASSWORD,
  };
}

// fetch _csrf
export async function getCsrfToken(request) {
  const response = await request.get('/login');
  const html = await response.text();
  return html.match(/name="_csrf" value="([^"]+)"/)[1];
}

// register acc through api
export async function registerAccount(request, account) {
  const response = await request.post('/register', {
    form: {
      _csrf: await getCsrfToken(request),
      email: account.email,
      username: account.username,
      password: account.password,
    },
  });
  return response;
}

// login so we dont 403
export async function login(page, account) {
  await page.request.post('/login', {
    form: {
      _csrf: await getCsrfToken(page.request),
      email: account.email,
      password: account.password,
    },
  });
  await page.goto('/todos');
}

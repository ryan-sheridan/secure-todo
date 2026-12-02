const { test, expect } = require('@playwright/test');

// unique suffix so tests stay valid across repeated runs against the same DB
const run = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

const userEmail = `e2e-${run}@securetodo.local`;
const userName = `e2e-${run}`;
const userPassword = 'correct-horse-battery';

async function register(page, email, username, password) {
  await page.goto('/register');
  await page.fill('#email', email);
  await page.fill('#username', username);
  await page.fill('#password', password);
  await page.click('#register-form button[type="submit"]');
}

test.describe('public pages', () => {
  test('index page renders', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/SecureTodo/i);
  });

  test('login page renders', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#login-form')).toBeVisible();
  });
});

test.describe('registration', () => {
  test('new user can register and is redirected to login', async ({ page }) => {
    await register(page, userEmail, userName, userPassword);
    await expect(page).toHaveURL(/\/login$/);
  });

  test('duplicate registration shows error', async ({ page }) => {
    await register(page, userEmail, userName + '-dup', userPassword); // first one may have run already
    await page.goto('/register');
    await page.fill('#email', userEmail);
    await page.fill('#username', userName);
    await page.fill('#password', userPassword);
    await page.click('#register-form button[type="submit"]');
    await expect(page).toHaveURL(/\/register\?error=1$/);
  });

  test('missing fields shows error', async ({ page }) => {
    await page.goto('/register');
    await page.fill('#email', `e2e-missing-${run}@securetodo.local`);
    await page.fill('#username', `e2e-missing-${run}`);
    // no password -> HTML5 validation blocks submission if enforced; force it
    await page.evaluate(() => {
      document.querySelectorAll('#register-form input').forEach((i) => (i.required = false));
    });
    await page.click('#register-form button[type="submit"]');
    await expect(page).toHaveURL(/\/register\?error=1$/);
  });
});

test.describe('login', () => {
  test('registered user can log in and reaches todos', async ({ page }) => {
    await register(page, userEmail, userName, userPassword);
    await page.goto('/login');
    await page.fill('#email', userEmail);
    await page.fill('#password', userPassword);
    await page.click('#login-form button[type="submit"]');
    await expect(page).toHaveURL(/\/todos$/);
    await expect(page.locator('#create-form')).toBeVisible();
  });

  test('wrong password shows error and stays on login', async ({ page }) => {
    await register(page, userEmail, userName, userPassword);
    await page.goto('/login');
    await page.fill('#email', userEmail);
    await page.fill('#password', 'wrong-password');
    await page.click('#login-form button[type="submit"]');
    await expect(page).toHaveURL(/\/login\?error=1$/);
  });

  test('unknown email shows error', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', `nosuchuser-${run}@securetodo.local`);
    await page.fill('#password', 'whatever');
    await page.click('#login-form button[type="submit"]');
    await expect(page).toHaveURL(/\/login\?error=1$/);
  });

  test('protected /todos redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/todos');
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('todos', () => {
  // log the shared user in for each test in this block
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', userEmail);
    await page.fill('#password', userPassword);
    await page.click('#login-form button[type="submit"]');
    await expect(page).toHaveURL(/\/todos$/);
  });

  test('create a todo', async ({ page }) => {
    const title = `e2e todo ${run}`;
    await page.fill('#title', title);
    await page.click('#create-form button[type="submit"]');
    await expect(page.locator('#todo-list')).toContainText(title);
  });

  test('toggle a todo to done and back', async ({ page }) => {
    const title = `e2e toggle ${run}`;
    await page.fill('#title', title);
    await page.click('#create-form button[type="submit"]');

    const item = page.locator('#todo-list li', { hasText: title });
    await item.locator('button', { hasText: 'Done' }).click();
    const afterToggle = page.locator('#todo-list li', { hasText: title });
    await expect(afterToggle.locator('span').first()).toHaveClass(/line-through/);
    await afterToggle.locator('button', { hasText: 'Undo' }).click();
    await expect(page.locator('#todo-list li', { hasText: title }).locator('span').first()).not.toHaveClass(/line-through/);
  });

  test('delete a todo', async ({ page }) => {
    const title = `e2e delete ${run}`;
    await page.fill('#title', title);
    await page.click('#create-form button[type="submit"]');
    await expect(page.locator('#todo-list')).toContainText(title);

    await page.locator('#todo-list li', { hasText: title }).locator('button', { hasText: 'Delete' }).click();
    await expect(page.locator('#todo-list')).not.toContainText(title);
  });

  test('search filters todos', async ({ page }) => {
    const a = `e2e alpha ${run}`;
    const b = `e2e beta ${run}`;
    await page.fill('#title', a);
    await page.click('#create-form button[type="submit"]');
    await page.fill('#title', b);
    await page.click('#create-form button[type="submit"]');

    await page.fill('#search', 'alpha');
    await page.click('#search-form button[type="submit"]');
    await expect(page.locator('#todo-list')).toContainText(a);
    await expect(page.locator('#todo-list')).not.toContainText(b);
  });

  test('empty todo title is rejected', async ({ page }) => {
    // use a fresh user so the list is guaranteed empty
    const fresh = `e2e-fresh-${run}@securetodo.local`;
    await register(page, fresh, `e2e-fresh-${run}`, userPassword);
    await page.goto('/login');
    await page.fill('#email', fresh);
    await page.fill('#password', userPassword);
    await page.click('#login-form button[type="submit"]');
    await expect(page).toHaveURL(/\/todos$/);

    await page.click('#create-form button[type="submit"]');
    await expect(page).toHaveURL(/\/todos$/);
    await expect(page.locator('#todo-list')).toContainText('No todos yet.');
  });
});

test.describe('session', () => {
  test('logout ends the session', async ({ page }) => {
    await register(page, `e2e-logout-${run}@securetodo.local`, `e2e-logout-${run}`, userPassword);
    await page.goto('/login');
    await page.fill('#email', `e2e-logout-${run}@securetodo.local`);
    await page.fill('#password', userPassword);
    await page.click('#login-form button[type="submit"]');
    await expect(page).toHaveURL(/\/todos$/);

    await page.locator('form[action="/logout"] button').first().click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/todos');
    await expect(page).toHaveURL(/\/login$/);
  });
});

const { test, expect } = require('@playwright/test');

// Direct HTTP endpoint tests: no browser, just the API/form endpoints.
// Walks the full flow: create account -> login -> create todo -> toggle -> logout.
// Unique suffix keeps it safe against the persistent dev database.
const run = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

const user = {
  email: `api-${run}@securetodo.local`,
  username: `api-${run}`,
  password: 'correct-horse-battery',
};

// one shared request context (keeps session cookies across calls)
let api;

test.beforeAll(async ({ playwright }) => {
  api = await playwright.request.newContext({
    baseURL: 'http://127.0.0.1:3210',
  });
});

test.afterAll(async () => {
  await api.dispose();
});

// POST /todos redirects to /todos and re-renders the list; the id of a todo
// only appears there, so scrape it out of the form action for the created title.
async function getTodoId(title) {
  const res = await api.get('/todos');
  const html = await res.text();
  // match the li containing the title, then the first /todos/<id> action after it
  const idx = html.indexOf(title);
  expect(idx, `todo "${title}" should appear in the list`).toBeGreaterThan(-1);
  const m = html.slice(idx).match(/\/todos\/(\d+)/);
  expect(m, `form action for "${title}" should exist`).not.toBeNull();
  return Number(m[1]);
}

// fetch /todos and return the full <li> markup for the todo with this title
async function getTodoListItem(title) {
  const html = await (await api.get('/todos')).text();
  const idx = html.indexOf(title);
  expect(idx, `todo "${title}" should appear in the list`).toBeGreaterThan(-1);
  const start = html.lastIndexOf('<li', idx);
  const end = html.indexOf('</li>', idx);
  return html.slice(start, end);
}

test('create account -> login -> todo -> toggle -> logout', async () => {
  // 1. create account: redirects to /login on success
  await api.post('/register', { form: user });

  // 2. login: sets session cookie, redirects to /todos
  const login = await api.post('/login', {
    form: { email: user.email, password: user.password },
  });
  expect(login.url()).toMatch(/\/todos$/);

  // 3. create todo: redirects to /todos and the todo is listed
  const title = `api test todo ${run}`;
  const create = await api.post('/todos', { form: { title } });
  expect(create.url()).toMatch(/\/todos$/);
  expect(await create.text()).toContain(title);
  const todoId = await getTodoId(title);

  // toggle: done -> todo shows as done (re-fetch to verify persistence)
  await api.post(`/todos/${todoId}`, { form: { action: 'toggle' } });
  let li = await getTodoListItem(title);
  expect(li).toContain('text-decoration-line-through');

  // toggle back
  await api.post(`/todos/${todoId}`, { form: { action: 'toggle' } });
  li = await getTodoListItem(title);
  expect(li).not.toContain('text-decoration-line-through');

  // 5. logout: destroys session, redirects to /login
  const logout = await api.post('/logout');
  expect(logout.url()).toMatch(/\/login$/);

  // session is really gone: /todos now redirects to /login
  const after = await api.get('/todos');
  expect(after.url()).toMatch(/\/login$/);
});

test('unauthenticated access to protected endpoints redirects to login', async () => {
  const todos = await api.get('/todos');
  expect(todos.url()).toMatch(/\/login$/);

  const create = await api.post('/todos', { form: { title: 'should not happen' } });
  expect(create.url()).toMatch(/\/login$/);

  const admin = await api.get('/admin');
  expect(admin.url()).toMatch(/\/login$/);
});

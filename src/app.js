const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');

const users = require('./services/userService');
const todos = require('./services/todoService');
const audit = require('./services/auditService');
const { getInstance } = require('./services/database');
const { ensureAdmin } = require('./services/bootstrap');

const app = express();
const PORT = process.env.PORT || 3000;

// create database on startup if not exists
getInstance();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-only-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 15 * 60 * 1000 }
  })
);

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
});

// verify token on every post request
app.use((req, res, next) => {
  if (req.method !== 'POST') return next();
  if (req.body._csrf !== req.session.csrfToken) {
    audit.record(req.session.user?.id ?? null, 'csrf_reject', req.ip);
    return res.status(403).render('403');
  }
  next();
});


function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  if (req.session.user.role !== 'admin') return res.status(403).render('403');
  next();
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/', (req, res) => res.render('index'));

// login page
app.get('/login', (req, res) => {
  res.render('login', { error: req.query.error ? 'Invalid email or password.' : null });
});

// register page
app.get('/register', (req, res) => {
  res.render('register', { error: req.query.error ? 'That email or username is already registered.' : null });
});

// todo page
app.get('/todos', requireAuth, (req, res) => {
  const q = (req.query.q || '').trim();
  const list = q ? todos.searchForUser(req.session.user.id, q) : todos.listForUser(req.session.user.id);
  res.render('todos', { todos: list, query: q, error: null });
});

// admin page requires valid admin session
app.get('/admin', requireAdmin, (req, res) => {
  res.render('admin', { todos: todos.listAll(), audit: audit.recent(50) });
});

// handle form post request register
app.post('/register', wrap(async (req, res) => {
  const { email, username, password } = req.body;

  if (!email || !username || !password) {
    return res.redirect('/register?error=1');
  }

  try {
    const id = await users.createUser(email.trim(), username.trim(), password);
    audit.record(id, 'register', req.ip);
    res.redirect('/login');
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) return res.redirect('/register?error=1');
    throw err;
  }
}));

// handle form post request login
app.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = users.findByEmail((email || '').trim());

  if (!user) {
    audit.record(null, 'login_fail', req.ip);
    return res.redirect('/login?error=1');
  }

  if (users.isLocked(user)) {
    audit.record(user.id, 'login_locked', req.ip);
    return res.redirect('/login?error=1');
  }

  const ok = await users.verifyPassword(password || '', user.password_hash);

  if (!ok) {
    users.recordFailedAttempt(user.id);
    audit.record(user.id, 'login_fail', req.ip);
    return res.redirect('/login?error=1');
  }

  users.resetFailedAttempts(user.id);
  audit.record(user.id, 'login_ok', req.ip);

  req.session.user = { id: user.id, username: user.username, role: user.role };
  res.redirect('/todos');
}));

// handle form post request logout
app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// handle form post request todo (craete todo)
app.post('/todos', requireAuth, (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return res.redirect('/todos');

  todos.create(req.session.user.id, title);
  audit.record(req.session.user.id, 'todo_create', req.ip);
  res.redirect('/todos');
});

// handle form post request todo toggle
app.post('/todos/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const action = req.body.action;

  if (action === 'delete') {
    todos.remove(req.session.user.id, id);
    audit.record(req.session.user.id, 'todo_delete', req.ip);
  } else if (action === 'toggle') {
    todos.toggle(req.session.user.id, id);
    audit.record(req.session.user.id, 'todo_toggle', req.ip);
  }

  res.redirect('/todos');
});

app.use((req, res) => res.status(404).render('error'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error');
});

async function start() {
  getInstance();        // create database + schema on first run
  await ensureAdmin();  // offer to create admin account if !exists

  app.listen(PORT, () => {
    console.log(`secure-todo running at http://127.0.0.1:${PORT}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});

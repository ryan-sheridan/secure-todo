# secure-todo

this is the **secure** version of the application. the three main vulnerabilities that are present in the **insecure** branch are fixed here, plus the extra hardening the brief asks for (csrf, session management, security headers, logging and monitoring).

## XSS

reflected, stored and dom-based xss are all fixed.

- all user content is output encoded with ejs `<%= %>` (never `<%- %>`)
- no `innerHTML` anywhere in the client side js, the search echo uses the url search params but writes text, not html
- a `content-security-policy` header is set with helmet so inline scripts don't execute

## SQLi

every query uses parameterised statements with `?` placeholders and values passed via `.run()`, `.get()` and `.all()`. user input is never concatenated into sql, so `' OR 1=1 --` is treated as a literal email and simply fails to log in.

## Sensitive data exposure

- passwords are hashed with argon2, never stored or logged in plaintext
- session cookie is `HttpOnly`, `SameSite=Lax` and `Secure` (under https), so xss cannot read the session id
- login is locked for 15 minutes after 5 failed attempts
- no secrets in source, the session secret comes from the environment
- errors return a generic page, no stack traces or sql
- the database file and `.env` are gitignored

## Running the application

```bash
npm i
npm run dev
```

the app runs at <http://127.0.0.1:3000>. use `npm start` instead of `npm run dev` to run without nodemon.

the sqlite database is created automatically on first start from `database/create.sql`, no manual setup needed. to reset it back to an empty state:

```bash
./database/init-db.sh --force
```

an admin account is offered on first start. to create one later:

```bash
npm run create-admin
```

## Tests

```bash
npm test
```

runs the playwright e2e and api suite.

## Licence

mit, see `LICENSE`.

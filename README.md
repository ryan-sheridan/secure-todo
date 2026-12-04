# (in)secure-todo

this is the **insecure** version of the application, there are 3 main vulnabilitys that are mitigated in the **secure** branch of this repo

## XSS

### Reflected

```uri
http://localhost:3000/todos?q="><img src=x onerror=alert(1)>
```

### Stored

> when creating a todo, enter this as the title. on every page load for us the script will execute, this will work for anyone else viewing the same todo also, (admin accounts)

```js
<script>alert(2)</script>
```

## SQLi

doing a search through todo's with query param of `' OR 1=1 --` will cause eveyr users todo to show in the list.

we are not using parameterised SQL, meaning we can inject, close the statement, turn the `WHERE` clause into an always-true condition, and comment out the remaining `user_id` filter with `--`

`http://localhost:3000/todos?q=%27%20OR%201=1%20--`

## Sensitive Data Exposure

doing a `?q='` will cause an `SQL_ERROR` which will reply with a body of interesting information leaked by the build, including node version, internal architecture, current working directory

## CSRF

this branch disables _csrf tokens, for privledge escalation we can do the following

on user account create a todo with this content

```html
<script>if(location.pathname==='/admin')fetch('/todos',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'title=pwned+by+xss'})</script>
```

## Running the application

```bash
npm i
npm run dev
```

runs at <http://127.0.0.1:3000>. use `npm start` instead of `npm run dev` to run without nodemon.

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

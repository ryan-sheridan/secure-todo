const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');

// middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.static(PUBLIC));

const page = (name) => (req, res) => res.sendFile(path.join(PUBLIC, name));

// pages
app.get('/', page('index.html'));
app.get('/login', page('login.html'));
app.get('/register', page('register.html'));
app.get('/todos', page('todos.html'));
app.get('/admin', page('admin.html'));
app.get('/403', page('403.html'));

const todo = (req, res) => res.status(501).send('Not implemented yet');
app.post('/login', todo);
app.post('/register', todo);
app.post('/logout', todo);
app.post('/todos', todo);       // create todo
app.post('/todos/:id', todo);   // toggle / delete todo

app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC, 'error.html')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).sendFile(path.join(PUBLIC, 'error.html'));
});

app.listen(PORT, () => {
  console.log(`secure-todo running at http://127.0.0.1:${PORT}`);
});

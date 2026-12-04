const { getInstance } = require('./database');

// CRUD

// todo list for userId
function listForUser(userId) {
  return getInstance()
    .prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY id DESC')
    .all(userId);
}

// search for user todo given id and query
function searchForUser(userId, query) {
  return getInstance()
    .prepare('SELECT * FROM todos WHERE user_id = ? AND title LIKE ? ORDER BY id DESC')
    .all(userId, `%${query}%`);
}

// create a todo
function create(userId, title) {
  const info = getInstance()
    .prepare('INSERT INTO todos (user_id, title) VALUES (?, ?)')
    .run(userId, title);
  return Number(info.lastInsertRowid);
}

// todo checkbox
function toggle(userId, todoId) {
  const info = getInstance()
    .prepare('UPDATE todos SET done = 1 - done WHERE id = ? AND user_id = ?')
    .run(todoId, userId);
  return info.changes > 0;
}

// delete todo
function remove(userId, todoId) {
  const info = getInstance()
    .prepare('DELETE FROM todos WHERE id = ? AND user_id = ?')
    .run(todoId, userId);
  return info.changes > 0;
}

// return all todos
// TODO (haha): pagination?
function listAll() {
  return getInstance()
    .prepare(
      `SELECT todos.id, todos.title, todos.done, users.username
         FROM todos
         JOIN users ON users.id = todos.user_id
        ORDER BY todos.id DESC`
    )
    .all();
}

module.exports = { listForUser, searchForUser, create, toggle, remove, listAll };

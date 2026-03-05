const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
const db = new sqlite3.Database('./users.db');

app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT, status TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, author TEXT, title TEXT, content TEXT, date TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, user TEXT, text TEXT, time TEXT)`);
});

app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    const status = username.toLowerCase().includes('main') ? 'Developer' : 'user';
    db.run(`INSERT INTO users (username, password, status) VALUES (?, ?, ?)`, [username, password, status], (err) => {
        if (err) return res.status(400).json({ error: "Ник занят" });
        res.json({ success: true });
    });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ? AND password = ?`, [username, password], (err, row) => {
        if (row) res.json({ success: true, user: row });
        else res.status(401).json({ error: "Ошибка входа" });
    });
});

app.get('/api/posts', (req, res) => {
    db.all(`SELECT * FROM posts ORDER BY id DESC`, [], (err, rows) => res.json(rows));
});

app.post('/api/posts', (req, res) => {
    const { author, title, content, status } = req.body;
    if (status !== 'Developer') return res.status(403).json({ error: "Нет прав" });
    const date = new Date().toLocaleString();
    db.run(`INSERT INTO posts (author, title, content, date) VALUES (?, ?, ?, ?)`, [author, title, content, date], () => res.json({ success: true }));
});

app.get('/api/chat', (req, res) => {
    db.all(`SELECT * FROM messages ORDER BY id DESC LIMIT 50`, [], (err, rows) => res.json(rows.reverse()));
});

app.post('/api/chat', (req, res) => {
    const { user, text } = req.body;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    db.run(`INSERT INTO messages (user, text, time) VALUES (?, ?, ?)`, [user, text, time], () => res.json({ success: true }));
});

app.listen(3000, () => console.log('MainClub Server: http://localhost:3000'));
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });

app.use(express.static('public'));
app.use(express.json());

let users = [];
let messages = [];

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

io.on('connection', (socket) => {
    console.log('Пользователь подключился');

    socket.on('register', (data, callback) => {
        const existing = users.find(u => u.username === data.username);
        if (existing) {
            callback({ success: false, error: 'Имя уже занято' });
        } else {
            users.push({ id: socket.id, username: data.username, password: data.password });
            callback({ success: true });
        }
    });

    socket.on('login', (data, callback) => {
        const user = users.find(u => u.username === data.username && u.password === data.password);
        if (user) {
            user.id = socket.id;
            callback({ success: true, username: user.username });
            socket.emit('history', messages);
            io.emit('userOnline', { username: user.username });
        } else {
            callback({ success: false, error: 'Неверные данные' });
        }
    });

    socket.on('sendMessage', (data) => {
        const msg = {
            id: Date.now(),
            username: data.username,
            text: data.text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        messages.push(msg);
        io.emit('newMessage', msg);
    });

    socket.on('getUsers', () => {
        socket.emit('usersList', users.map(u => ({ username: u.username })));
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Сервер на порту ${PORT}`));
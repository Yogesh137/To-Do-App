require('dotenv').config();
const express = require('express');
const bodyParser = require('express').json;
const cors = require('cors');          // ⬅ new
const { init } = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());                        // ⬅ allow frontend to call backend
app.use(bodyParser());
init();

app.get('/', (req, res) => res.json({ message: 'Todo API running' }));
app.use('/auth', require('./routes/auth'));
app.use('/todos', require('./routes/todos'));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

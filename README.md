## Setup

1. Node.js 18+ installed.

2. Clone or create folder and save files.

3. Install deps:

npm install

4. Create .env from .env.example:

cp .env.example .env
# edit .env and set JWT_SECRET

5. Start:

npm start
# or for dev:
npx nodemon server.js

The app initializes the SQLite DB on first run (todo.db) using the SQL in migrations/init.sql
# 🎱 Bingo Website

A full-stack real-time multiplayer bingo game built with React, Node.js/Express, Python Flask, MongoDB, and Socket.IO.

## ✨ Features

- **Real-time Multiplayer** – Up to 4 players per room via Socket.IO
- **Single-player Mode** – Play solo with automated number calling
- **User Accounts** – JWT-based authentication with bcrypt password hashing
- **Invitation Codes** – Share 6-character codes to invite friends
- **Live Chat** – In-game chat between players
- **Auto Win Detection** – Validates rows, columns, and diagonals instantly
- **Game Statistics** – Track win rates and game history
- **Docker Support** – One-command startup with docker-compose

## 🛠 Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, React Router v6, Socket.IO client, Axios |
| Backend | Node.js 18, Express, Socket.IO, Mongoose |
| API Service | Python 3.11, Flask, Flask-CORS |
| Database | MongoDB 6 |
| Container | Docker, docker-compose |

## 📁 Project Structure

```
bingo-website/
├── frontend/              # React application
│   ├── public/
│   ├── src/
│   │   ├── components/    # Login, Register, Dashboard, GameBoard, BingoCard, PlayerList, Chat
│   │   ├── services/      # Axios API client
│   │   ├── App.jsx        # Router + AuthContext
│   │   └── App.css        # Purple/gold theme styles
│   ├── nginx.conf         # Production nginx config
│   ├── Dockerfile
│   └── package.json
│
├── backend/               # Node.js/Express API + WebSocket
│   ├── controllers/       # authController, gameController, roomController
│   ├── middleware/        # JWT auth middleware
│   ├── models/            # User, Game, Room (Mongoose)
│   ├── routes/            # /api/auth, /api/games, /api/rooms
│   ├── socket.js          # Socket.IO event handlers
│   ├── server.js          # Express + MongoDB bootstrap
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
├── flask-api/             # Python Flask microservice
│   ├── services/
│   │   ├── game_logic.py  # Card generation, bingo validation
│   │   └── stats.py       # Win rate, ranking, card analysis
│   ├── app.py             # Flask routes
│   ├── config.py
│   ├── .env.example
│   ├── Dockerfile
│   └── requirements.txt
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone and start all services
git clone https://github.com/it26aman/bingo-website.git
cd bingo-website
docker-compose up --build
```

Open http://localhost:3000 in your browser.

### Option 2: Manual Setup

#### Prerequisites
- Node.js 18+
- Python 3.8+
- MongoDB (running locally or Atlas URI)

#### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm install
npm run dev
```

#### Flask API

```bash
cd flask-api
cp .env.example .env
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

#### Frontend

```bash
cd frontend
# Create .env with: REACT_APP_API_URL=http://localhost:3001/api
npm install
npm start
```

## ⚙️ Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/bingo` |
| `JWT_SECRET` | Secret key for JWT signing | *(required)* |
| `PORT` | Express server port | `3001` |
| `FLASK_API_URL` | URL of Flask microservice | `http://localhost:5000` |

### Flask API (`flask-api/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `FLASK_PORT` | Flask server port | `5000` |
| `FLASK_DEBUG` | Enable debug mode | `False` |
| `NODE_BACKEND_URL` | URL of Node.js backend | `http://localhost:3001` |

### Frontend (`frontend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend API base URL | `http://localhost:3001/api` |
| `REACT_APP_SOCKET_URL` | Socket.IO server URL | `http://localhost:3001` |

## 📡 API Reference

### Authentication (`/api/auth`)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/register` | Create new account | No |
| POST | `/login` | Login and get JWT | No |
| POST | `/logout` | Logout | Yes |
| GET | `/profile` | Get current user | Yes |

### Games (`/api/games`)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/create` | Create new game | Yes |
| GET | `/:gameId` | Get game state | Yes |
| POST | `/:gameId/call-number` | Host calls next number | Yes |

### Rooms (`/api/rooms`)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/create` | Create game room | Yes |
| GET | `/:roomId` | Get room info | Yes |
| POST | `/join` | Join by invitation code | Yes |

### Flask API (`/api`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/generate-card` | Generate bingo card |
| POST | `/validate-bingo` | Validate win claim |
| POST | `/generate-sequence` | Get random number sequence |
| POST | `/stats/win-rate` | Calculate win rate |
| POST | `/stats/card-analysis` | Analyse card coverage |
| GET | `/game-info` | Game rules info |

## 🔌 Socket.IO Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `joinGame` | `{ gameId, userId, username }` | Join game room |
| `callNumber` | `{ gameId, number }` | Host calls a number |
| `markNumber` | `{ gameId, userId, number }` | Mark number on card |
| `checkBingo` | `{ gameId, userId, card, markedNumbers }` | Claim bingo |
| `sendMessage` | `{ gameId, username, message }` | Send chat message |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `game:number-called` | `{ number, calledNumbers }` | New number announced |
| `game:player-marked` | `{ userId, number }` | Player marked a number |
| `game:bingo-claimed` | `{ userId, username }` | Player claimed bingo |
| `game:winner-declared` | `{ winner, pattern }` | Winner confirmed |
| `chat:message` | `{ username, message, time }` | New chat message |
| `player:status-changed` | `{ userId, isConnected }` | Player connected/disconnected |

## 🎮 How to Play

1. **Register** or **Login** to your account
2. **Start New Game** to create a room (you'll get a 6-character invitation code)
3. **Share the code** with up to 3 friends so they can join
4. Once all players are ready, the **Host** clicks "Call Number" to start
5. Numbers appear on all players' cards automatically
6. Click a cell to **mark** it (or it auto-marks when numbers are called)
7. When you complete a row, column, or diagonal – click **"Claim Bingo!"**
8. The server validates your claim and declares the winner instantly!

## 🔒 Security

- Passwords hashed with bcrypt (cost factor 12)
- JWT tokens expire after 7 days
- All game routes require authentication
- Invitation codes are 6-character alphanumeric (case-insensitive join)
- No sensitive data stored in frontend beyond JWT token in localStorage

## 📄 License

MIT

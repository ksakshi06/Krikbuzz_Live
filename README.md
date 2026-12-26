# Krikbuzz Live

> **Your Match. Your Moment. Live.**

Krikbuzz Live is an AI-powered real-time cricket match centre built for the **India AI Open Hackathon**. This repository currently contains **Step 1: Foundation and Infrastructure**.

---

## Technology Stack

**Frontend**
- React (with Vite)
- JavaScript (ES6+)
- Tailwind CSS
- React Router
- Axios
- Lucide React

**Backend**
- Node.js
- Express.js
- MongoDB with Mongoose
- Native WebSocket (`ws` package — ready for upcoming real-time steps)
- `dotenv`, `cors`, `helmet`

---

## Folder Structure

```text
Krikbuzz_Live/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── middleware/
│   │   ├── services/
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── package.json
├── .gitignore
└── README.md
```

---

## Installation

Install dependencies for the root, backend, and frontend:

```bash
npm run install:all
```

Or install each separately:

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

---

## Environment Configuration

### Backend

Copy `backend/.env.example` to `backend/.env` and update the values:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_here
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

- `MONGODB_URI`: Your MongoDB Atlas connection string. If not set, the backend will log a warning and still start cleanly for health-check verification.
- Never commit `.env` files or real credentials.

### Frontend

Copy `frontend/.env.example` to `frontend/.env` if you need a custom API base URL:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Running the Application

Start both backend and frontend concurrently from the root directory:

```bash
npm run dev
```

Or run them individually:

```bash
# Backend (http://localhost:5000)
npm run dev:backend

# Frontend (http://localhost:5173)
npm run dev:frontend
```

Build the frontend for production:

```bash
npm run build
```

---

## API Health Endpoint

```
GET /api/health
```

Response (`200 OK`):

```json
{
  "status": "ok"
}
```

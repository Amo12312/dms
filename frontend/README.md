# DMS Frontend

React + Vite + Tailwind CSS frontend for the Document Management System.

## Setup

```powershell
npm install
npm run dev       # http://localhost:5173
npm run build     # Production build
```

## Stack
- **React 19** + **Vite 8**
- **Tailwind CSS v4** (via `@tailwindcss/vite`)
- **React Router DOM v7**
- **Axios** (with JWT interceptors)
- **Lucide React** (icons)

## Environment
`.env` file at `frontend/.env`:
```
VITE_API_URL=http://localhost:5000/api
```

## API Proxy
All `/api/*` requests in dev are proxied to `http://localhost:5000` via `vite.config.js`. No CORS issues in development.

> See the root `README.md` for full project documentation.

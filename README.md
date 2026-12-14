# TaskFlow

A simple task-management dashboard built with React, Vite, Tailwind CSS, Express, and MongoDB/Mongoose.

## Project folders

- `frontend/` — React dashboard. See [frontend/README.md](frontend/README.md) for install and run instructions.
- `backend/` — Express REST API. See [backend/README.md](backend/README.md) for API routes and MongoDB setup.

## Quick start

Install and configure both apps in separate terminals:

1. In `backend/`, run `npm install`, copy `.env.example` to `.env`, add your MongoDB connection string, then run `npm run dev`.
2. In `frontend/`, run `npm install`, copy `.env.example` to `.env`, then run `npm run dev`.

Keep `.env` files private. They are excluded from Git; only `.env.example` templates belong in the repository.

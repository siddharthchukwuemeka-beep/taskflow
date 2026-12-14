# TaskFlow

A beginner-friendly task dashboard built with React, JavaScript, Vite, and Tailwind CSS. Task data is loaded from the Express API and persisted in MongoDB Atlas.

## Run locally

From this folder, set up the frontend API URL and start Vite:

```sh
npm install
cp .env.example .env
npm run dev
```

The default API URL is `http://localhost:5000/api`. Change `VITE_API_BASE_URL` in `.env` if the backend is hosted elsewhere. Vite reads environment variables at startup, so restart the development server after editing `.env`. Open the URL printed by Vite (usually `http://localhost:5173`). To create a production build, run `npm run build`; `npm run preview` serves that build locally.

Start the backend separately from the repository root with `cd backend`, `npm install`, `cp .env.example .env`, configure `MONGODB_URI`, then run `npm run dev`. The backend's `CORS_ORIGIN` must include the frontend's origin.

## Project structure

- `index.html` — page metadata and the root element where React mounts.
- `src/main.jsx` — React entry point; loads global styles and renders the app.
- `src/App.jsx` — dashboard state, statistics, filtering, search, task actions, loading/error states, and notifications.
- `src/api/tasks.js` — Fetch API helpers, response normalization, and API error handling.
- `src/components/Sidebar.jsx` — responsive navigation and workspace area.
- `src/components/StatCard.jsx` — reusable statistic card with optional progress bar.
- `src/components/TaskItem.jsx` — one task row, including completion, edit, and delete controls.
- `src/components/TaskForm.jsx` — reusable create/edit task dialog and validation.
- `src/components/Icon.jsx` — small inline SVG icon set, so no icon package is needed.
- `.env.example` — frontend API base URL template.
- `src/index.css` — Tailwind import, global defaults, and shared task-form field styling.
- `vite.config.js` — Vite React and Tailwind CSS plugin configuration.

## How the app works

When TaskFlow opens, `src/App.jsx` calls the Fetch helpers in `src/api/tasks.js`. The browser sends JSON requests to the configured Express API URL. Express validates the request, its task controller reads or writes documents through the Mongoose model, and Mongoose communicates with MongoDB Atlas. Express returns JSON; the frontend updates its React state from the response, which refreshes the dashboard. Network and API errors are shown in the page or form, and successful writes display a confirmation toast. The frontend keeps only the current UI copy of the tasks; MongoDB is the persistent source of truth.

# TaskFlow API

A small REST API using Node.js, Express 5, MongoDB Atlas, and Mongoose. This API is intentionally separate from the frontend; it does not change or connect the current frontend.

## Requirements

- Node.js 20 or newer and npm
- A MongoDB Atlas cluster and its connection URI

## Install and run

From the repository root:

```sh
cd backend
npm install
cp .env.example .env
```

Edit `.env` and replace the Atlas URI placeholders with the connection string from your Atlas cluster. In Atlas, create a database user and allow the development machine's IP in Network Access. Keep the `.env` file private; it is ignored by Git.

Then start the API:

```sh
npm run dev
```

The API listens on `http://localhost:5000` by default. `npm start` starts it without Node's watch mode. Set `PORT` to change the port. `CORS_ORIGIN` is a comma-separated allowlist; it defaults to the Vite origins `http://localhost:5173` and `http://127.0.0.1:5173`. Configure the deployed frontend origin explicitly before deployment.

## Environment variables

- `MONGODB_URI` — required MongoDB Atlas connection string.
- `PORT` — optional port number; defaults to `5000`.
- `NODE_ENV` — optional environment name.
- `CORS_ORIGIN` — optional comma-separated list of allowed browser origins.
- `RESEND_API_KEY` — optional Resend API key used to email password reset links.
- `RESEND_FROM_EMAIL` — optional sender identity for password reset emails.
- `APP_RESET_URL` — optional frontend reset URL; defaults to the TaskFlow GitHub Pages URL.

## API endpoints

All task routes are under `/api/tasks`. Requests and responses use JSON. Successful responses have a `success: true` property; errors use `success: false` and an `error` object.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check that the API process is responding. |
| `GET` | `/api/tasks` | Retrieve all tasks, newest first. |
| `GET` | `/api/tasks/:id` | Retrieve one task by its MongoDB id. |
| `POST` | `/api/tasks` | Create a task. Requires a non-empty `title`. |
| `PUT` | `/api/tasks/:id` | Replace task fields; `title` is required. |
| `PATCH` | `/api/tasks/:id` | Update one or more provided fields. |
| `DELETE` | `/api/tasks/:id` | Delete a task. |

Task fields are `title` (required, up to 120 characters), `description` (optional, up to 1000 characters), `priority` (`low`, `medium`, or `high`; case-insensitive), `dueDate` (optional `YYYY-MM-DD` or `null`), and `completed` (boolean). Defaults are an empty description, medium priority, no due date, and incomplete. Mongoose adds `createdAt` and `updatedAt` timestamps.

Example create body:

```json
{
  "title": "Review project proposal",
  "description": "Add final notes for the team.",
  "priority": "high",
  "dueDate": "2026-12-20",
  "completed": false
}
```

## Major files

- `src/server.js` — loads environment variables, connects to MongoDB, and starts the HTTP server.
- `src/app.js` — configures Express JSON parsing, the CORS allowlist, health check, routes, and error handlers.
- `src/config/database.js` — connects Mongoose using `MONGODB_URI`.
- `src/models/Task.js` — task schema, field defaults, model validation, and timestamps.
- `src/routes/taskRoutes.js` — maps HTTP methods and paths to controller functions.
- `src/controllers/taskController.js` — performs task database operations and returns API responses.
- `src/utils/taskInput.js` — validates and normalizes incoming task data before database writes.
- `src/middleware/errorHandler.js` — returns consistent JSON for validation, malformed JSON, unknown routes, and server errors.
- `.env.example` — safe template for local environment variables; copy to `.env` and fill in local values.
- `package.json` — dependencies and development/start scripts.

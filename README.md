<<<<<<< HEAD
# Relay Support Board

Relay is a customer support ticket board for the ARRAYS Track A challenge. Create tickets, search their title and description, filter by status and priority, and move tickets through Open → In progress → Resolved. Priority changes and deletions also persist in PostgreSQL.

## Run locally

Requires Git, Node.js 24, npm, and Docker with Compose. An existing PostgreSQL 17 instance works too. In that case, skip Docker and set `DATABASE_URL` in `.env` to a connection string for a database the app can create tables in.

```sh
cp .env.example .env
docker compose up -d --wait db
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite forwards `/api` requests to Express on port 3000 by default. The API creates its schema on startup and inserts five sample tickets once per database when `SEED_DEMO=true`.

To run the production build locally, stop the dev process and run:

```sh
npm run build
npm start
```

Open <http://localhost:3000>. Express serves the React build and API from the same origin.

## REST API

| Method | Path | Request and response |
| --- | --- | --- |
| POST | `/api/tickets` | JSON with `title`, `description`, `priority`, `status`. Returns the created ticket with HTTP 201. |
| GET | `/api/tickets` | Optional `status`, `priority`, and case-insensitive `search`. `page` defaults to 1 and `limit` defaults to 10, capped at 100. Returns `tickets`, `total`, `page`, `limit`, and `totalPages`, newest first. |
| PATCH | `/api/tickets/:id` | JSON with `status`, `priority`, or both. Returns the updated ticket or 404 for a missing ticket. |
| DELETE | `/api/tickets/:id` | Returns 204 on deletion or 404 for a missing ticket. |
| GET | `/api/health` | Returns `{"status":"ok"}` when the database responds, otherwise 503. |

Priority accepts `Low`, `Medium`, or `High`. Status accepts `Open`, `In-Progress`, or `Resolved`. Blank or invalid fields return HTTP 400 with `error.message` and, when applicable, `error.fields`.

```sh
curl -i http://localhost:3000/api/tickets \
  -H 'Content-Type: application/json' \
  -d '{"title":"Cannot sign in","description":"Reset link expires immediately.","priority":"High","status":"Open"}'

curl 'http://localhost:3000/api/tickets?status=Open&priority=High&search=reset&page=1&limit=5'
```

## Deploy to Render

1. Create an [empty public GitHub repository](https://github.com/new) with no generated README, gitignore, or license. From this project folder, replace `YOUR_GITHUB_USERNAME` in the URL and push the existing commits.

   ```sh
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/relay-support-board.git
   git push -u origin main
   ```

2. In the [Render dashboard](https://dashboard.render.com/), select **New → Blueprint**, connect the repository, select `main`, and use the root `render.yaml`. Review the two free resources and select **Deploy Blueprint**. The Blueprint links the managed PostgreSQL connection to the Node service through `DATABASE_URL`.
3. When the service is live, open its `onrender.com` URL. Append `/api/health` and confirm it returns `{"status":"ok"}`. Open the app in a private window, create a ticket, start progress, filter for it, refresh, and delete it to confirm the deployed workflow.

Render's free web service sleeps after inactivity and can take about a minute to wake. Free PostgreSQL expires after 30 days. The demo is a shared board with public write access. Use fictional ticket data. [Render Blueprint setup](https://render.com/docs/infrastructure-as-code) · [Render free tier](https://render.com/docs/free)

## Code walkthrough

- `src/TicketForm.jsx` validates draft fields and sends a JSON POST. `src/App.jsx` fetches a filtered page and refreshes it after mutations.
- `server/tickets.js` validates incoming fields and passes values to parameterized PostgreSQL queries. `server/db.js` defines the schema, constraints, and one-time sample data.
- A useful edge case is deleting the only ticket on the last page. The fresh API response reports the reduced page count, and React loads the new last page instead of leaving the user on an empty page.

## Record the 60-second submission video

| Time | Show and explain |
| --- | --- |
| 0–20 sec | On the live app, create a high-priority ticket, click **Start progress**, and select the matching status filter. |
| 20–45 sec | Open `src/TicketForm.jsx` and `server/tickets.js` in VS Code. Point from validation and the POST request to the parameterized INSERT and the returned ticket. |
| 45–60 sec | Explain the last-page deletion case, or show how an empty title produces inline validation and the API independently rejects it with HTTP 400. |

Record with your microphone enabled. Share the Loom or Drive link with anyone who has the link, then open it in a private window before sending it.
=======
# relay-support-board
>>>>>>> 22aeba298b458c2b70e8654b530e0521baf586af

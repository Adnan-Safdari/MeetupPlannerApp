# Hangout 🎉

Find a day everyone is free. Create an event, share the link, and each friend drags across the
calendar to mark days as **Lunch**, **Dinner**, **Both** or **Busy**. The Results tab shows a
heatmap and ranks the best date + meal.

No accounts. Each browser gets a secret key per event (kept in localStorage), and only that
browser can change or remove its own answers.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

Without `DATABASE_URL`, data goes in `.data/events.json`. Put `DATABASE_URL=...` in `.env.local`
to use Postgres locally instead.

## Deploy on Render (free) with Neon

1. Create a free project at [neon.tech](https://neon.tech) and copy its **connection string**
   (`postgresql://…neon.tech/neondb?sslmode=require`).
2. Push this folder to GitHub.
3. Render → **New → Blueprint** → pick the repo → paste the connection string as `DATABASE_URL`.

   (Or create a Web Service manually: build `npm ci && npm run build`, start `npm start`, env var `DATABASE_URL`.)

The `events` table is created automatically on first request.

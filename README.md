<div align="center">

# 🎉 Meetup Planner

**Find the day everyone is free. No sign-ups, just a link.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Postgres](https://img.shields.io/badge/Postgres-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech)
[![Render](https://img.shields.io/badge/Deployed_on-Render-46E3B7?style=flat-square&logo=render&logoColor=black)](https://meetupplannerapp.onrender.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

Create an event, drop the link in the group chat, and everyone paints the days they're free for
**lunch** or **dinner**. Meetup Planner ranks the best date and meal for the whole group.

### [🚀 Try the live demo →](https://meetupplannerapp.onrender.com/)

[Features](#key-features) • [Screenshots](#screenshots) • [Quick Start](#quick-start) • [Deploy](#deploy-on-render-free) • [How It Works](#how-it-works)

</div>

---

## Overview

Picking a date with friends usually means a long chat thread of "I can't do Tuesday." Meetup Planner
replaces that with a single link. Everyone marks their availability on a calendar, and a live
heatmap shows the day that works for the most people.

> **Note:** The demo runs on Render's free tier, so the first load after a quiet period can take
> 30 to 60 seconds while the server wakes up.

---

## Key Features

- 🔗 **No accounts.** Create an event and share the link. That's it.
- 🎨 **Paint your availability.** Pick a brush (**Both**, **Lunch**, **Dinner** or **Busy**) and tap or drag across days.
- ⚡ **Quick fill.** Fill all empty days or just weekends in one click.
- 🔥 **Group heatmap.** See at a glance which days have the most people free.
- 🏆 **Best pick and top options.** Ranked by date *and* meal, so you know whether it's a lunch or a dinner.
- 🔒 **Only you can edit your answers.** Each browser holds a private key per event, so nobody can change or delete someone else's response.
- 🍕 **Vibes.** Pick an emoji theme for the event: pizza, sushi, games, beach and more.
- 💾 **Zero-config local dev.** Without a database, data is saved to a local JSON file.

---

## Screenshots

### Create a hangout
![Create a hangout](screenshots/home.png)

### Mark your availability
![Mark your availability](screenshots/availability.png)

### See the results
![Results heatmap and top options](screenshots/results.png)

---

## Tech Stack

| Layer | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4, Motion, Lucide icons |
| Data | PostgreSQL ([Neon](https://neon.tech)) or a local JSON file |
| Hosting | [Render](https://render.com) (free tier) |

---

## Quick Start

**Requirements:** Node.js 22+ and npm.

```bash
git clone https://github.com/Adnan-Safdari/MeetupPlannerApp.git
cd MeetupPlannerApp
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without `DATABASE_URL`, events are stored in `.data/events.json` (git-ignored). To use Postgres
locally, copy `.env.example` to `.env.local` and set your connection string.

### Environment variables

| Variable | Where | What |
| --- | --- | --- |
| `DATABASE_URL` | Render (required), local (optional) | Neon Postgres connection string |

`PORT` is set by Render automatically.

---

## Deploy on Render (free)

1. Create a free project at [neon.tech](https://neon.tech) and copy its **connection string**
   (`postgresql://…neon.tech/neondb?sslmode=require`).
2. Fork or push this repo to your GitHub account.
3. On Render, choose **New → Blueprint**, pick the repo, and paste the connection string as `DATABASE_URL`.

   Or create a **Web Service** manually: build `npm ci && npm run build`, start `npm start`, and add the `DATABASE_URL` env var.

The `events` table is created automatically on the first request.

---

## How It Works

1. **Create.** The organizer picks a vibe, a title and a date range. The server returns a short event link.
2. **Share.** Friends open the link. Each browser generates a random ID and secret for that event and keeps it in `localStorage`.
3. **Respond.** Saving sends your name and painted days. The server stores only a SHA-256 hash of your secret, and any later edit or delete must present the matching secret.
4. **Pick.** The Results tab counts who is free for lunch and dinner on each day, builds the heatmap and ranks the top options.

```
src/
├── app/
│   ├── api/events/          # Create, read and respond to events
│   └── e/[id]/              # Event page
├── components/              # Calendar, results, home, UI primitives
└── lib/                     # Storage (Postgres / JSON), dates, types
```

---

## Limitations

- Identity is tied to the browser. Clearing site data or switching devices means you can't edit your earlier answer.
- Free Render instances sleep when idle, which causes a slow first load.

---

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

Made by **Adnan Safdari**

</div>

# FanficShelf

Modern, responsive full-stack app to store, browse, filter, and manage your fanfics with manual entry and bulk Excel/CSV import.

## Stack

- Backend: Node.js + Express + PostgreSQL
- Frontend: React (Vite) + Tailwind CSS

## Prerequisites

- Node 18+
- PostgreSQL 13+

## Setup

1. Clone the repo and open two terminals.
2. Backend env: create `backend/.env`:

```
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=postgres
PGDATABASE=fanfic_shelf
PORT=4000
```

3. Create the database:

```
createdb fanfic_shelf
```

4. Install deps and run migrations:

```
cd backend
npm install
npm run migrate
npm run dev
```

5. Frontend:

```
cd ../frontend
npm install
npm run dev
```

6. Open `http://localhost:5173` (Vite default) and ensure API at `http://localhost:4000`.

## Features

- Library with search and filters
- Upload with dry-run preview, duplicate detection, and apply
- Manual add form (toggle in Upload page)
- Import logs, Suggestions/Contact page, basic pages scaffold

## Import Notes

- Accepts .xlsx, .xls, .csv
- Auto-detects headers by scanning first 10 rows for tokens: Title, Author, Rating/Score, Word Count, URL
- Normalizes Word Count (supports K/M), Rating 0–10, Status, and lists
- Dedupe by Title+Author or SourceURL with merge/skip/keep-both

## Scripts

- Backend: `npm run dev`, `npm run migrate`, `npm test`
- Frontend: `npm run dev`, `npm run build`, `npm run preview`

## Tests

- Parser normalization and header detection covered in Jest tests

## Roadmap

- Column mapping UI and conflict resolution UI in import preview
- Advanced filters, pagination, and export to CSV/Excel
- Admin review for reports and duplicates

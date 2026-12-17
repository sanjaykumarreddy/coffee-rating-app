# Coffee Rating App

A persistent coffee voting app built with Node.js and SQLite.

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm start
```

Open `http://localhost:3000`.

## API

- `GET /items` - list coffees sorted by vote count
- `POST /items/:id/vote` - increment a coffee's vote count

Unknown item IDs return `404`.

## Tests

```bash
npm test
```

# LinkLens

LinkLens is a modern, high-performance URL shortener built on Cloudflare's edge network. It provides instant URL shortening, fast redirects, and detailed analytics for every click.

## Architecture

LinkLens is built with a modern edge-first architecture:

- **Frontend**: React, TypeScript, Tailwind CSS, Vite. Served globally via Cloudflare Pages.
- **Backend**: Cloudflare Workers (using Hono framework) running at the edge.
- **Database**: Cloudflare D1 (Serverless SQLite) for persistent data storage.
- **Rate Limiting**: Cloudflare KV for fast, edge-local rate limiting.

## Features

- **Shorten Links**: Instantly convert long URLs into memorable short links.
- **Analytics Dashboard**: Track clicks over time, browser usage, OS distribution, and geographic locations.
- **Edge Performance**: Redirects happen at the edge, ensuring ultra-low latency globally.
- **Rate Limiting**: Built-in rate limiting (10 requests/minute per IP) prevents abuse.

## Local Development

### Prerequisites

- Node.js (v24+)
- npm
- Wrangler CLI

### Setup

1. Install dependencies:
```bash
npm install
npm --prefix frontend install
```

2. Initialize the local D1 database:
```bash
npm run db:migrate:local
```

### Running the App

Start the backend (Cloudflare Worker) and frontend (Vite React app) concurrently:

```bash
# Start backend (runs on http://localhost:8788)
npm run dev:backend

# Start frontend (runs on http://localhost:5173)
npm run dev:frontend
```

## API Documentation

### POST /api/shorten
Create a new shortened URL.

**Request**
```json
{
  "url": "https://example.com"
}
```

**Response**
```json
{
  "short_url": "http://127.0.0.1:8788/ABCDEF",
  "short_code": "ABCDEF",
  "original_url": "https://example.com"
}
```

### GET /api/stats/:code
Retrieve analytics for a short link.

**Response**
```json
{
  "short_code": "ABCDEF",
  "original_url": "https://example.com",
  "total_clicks": 150,
  "browser_distribution": {
    "Chrome": 100,
    "Safari": 50
  },
  "os_distribution": {
    "Windows": 80,
    "Macintosh": 70
  },
  "country_distribution": {
    "US": 100,
    "UK": 50
  }
}
```

## Deployment

To deploy to Cloudflare:

1. Create a D1 database and a KV namespace in your Cloudflare dashboard.
2. Update `wrangler.jsonc` with the newly generated `database_id` and KV `id`.
3. Apply the database schema to the remote D1 instance:
   ```bash
   npm run db:migrate:remote
   ```
4. Deploy the backend worker:
   ```bash
   npx wrangler deploy
   ```
5. Deploy the frontend to Cloudflare Pages (configure the build command as `npm run build` and output directory as `frontend/dist`).

## Future Improvements

- Add custom alias support
- Implement password-protected links
- Add expiration dates for links
- Generate QR codes

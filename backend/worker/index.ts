import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { generateShortCode, isValidUrl } from './utils';

type Bindings = {
  DB: D1Database;
  RATE_LIMIT_KV: KVNamespace;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use('*', cors());

// Helper for KV Rate Limiting
async function checkRateLimit(ip: string, kv: KVNamespace): Promise<boolean> {
  const windowMinutes = 1;
  const maxRequests = 10;
  const key = `ratelimit:${ip}`;
  
  const currentVal = await kv.get(key);
  let count = currentVal ? parseInt(currentVal, 10) : 0;
  
  if (count >= maxRequests) {
    return false;
  }
  
  await kv.put(key, (count + 1).toString(), { expirationTtl: 60 * windowMinutes });
  return true;
}

// Analytics tracking
async function trackClick(c: any, shortCode: string, db: D1Database) {
  const ip = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'unknown';
  const userAgent = c.req.header('user-agent') || 'unknown';
  const referer = c.req.header('referer') || 'direct';
  
  // Basic parsing for analytics
  const browserMatch = userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera)/);
  const browser = browserMatch ? browserMatch[0] : 'Other';
  
  const osMatch = userAgent.match(/(Windows|Macintosh|Linux|Android|iOS)/);
  const os = osMatch ? osMatch[0] : 'Other';
  
  const country = c.req.header('cf-ipcountry') || 'Unknown';

  await db.prepare(`
    INSERT INTO clicks (short_code, ip_address, user_agent, browser, operating_system, country, referer)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(shortCode, ip, userAgent, browser, os, country, referer).run();
  
  await db.prepare(`
    UPDATE urls SET total_clicks = total_clicks + 1 WHERE short_code = ?
  `).bind(shortCode).run();
}

app.post('/api/shorten', async (c) => {
  const ip = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'unknown';
  const allowed = await checkRateLimit(ip, c.env.RATE_LIMIT_KV);
  
  if (!allowed) {
    return c.json({ error: 'Rate limit exceeded. Try again in a minute.' }, 429);
  }

  const body = await c.req.json().catch(() => ({}));
  const { url } = body;

  if (!url || !isValidUrl(url)) {
    return c.json({ error: 'Invalid URL provided.' }, 400);
  }

  // Check if URL already exists
  const existing = await c.env.DB.prepare('SELECT short_code FROM urls WHERE original_url = ?')
    .bind(url)
    .first<{ short_code: string }>();

  let shortCode = existing?.short_code;

  if (!shortCode) {
    // Generate unique short code
    let isUnique = false;
    while (!isUnique) {
      shortCode = generateShortCode();
      const check = await c.env.DB.prepare('SELECT short_code FROM urls WHERE short_code = ?')
        .bind(shortCode)
        .first();
      if (!check) {
        isUnique = true;
      }
    }

    await c.env.DB.prepare(`
      INSERT INTO urls (short_code, original_url) VALUES (?, ?)
    `).bind(shortCode, url).run();
  }

  const requestUrl = new URL(c.req.url);
  // Construct short URL using the worker's host
  const shortUrl = `${requestUrl.protocol}//${requestUrl.host}/${shortCode}`;

  return c.json({ short_url: shortUrl, short_code: shortCode, original_url: url });
});

app.get('/api/stats/:code', async (c) => {
  const code = c.req.param('code');
  
  const urlRecord = await c.env.DB.prepare('SELECT * FROM urls WHERE short_code = ?').bind(code).first();
  if (!urlRecord) {
    return c.json({ error: 'Not found' }, 404);
  }

  const { results: clicks } = await c.env.DB.prepare('SELECT * FROM clicks WHERE short_code = ? ORDER BY timestamp DESC').bind(code).all();

  // Aggregate stats
  const totalClicks = urlRecord.total_clicks;
  
  const browsers = clicks.reduce((acc: any, curr: any) => {
    acc[curr.browser] = (acc[curr.browser] || 0) + 1;
    return acc;
  }, {});

  const os = clicks.reduce((acc: any, curr: any) => {
    acc[curr.operating_system] = (acc[curr.operating_system] || 0) + 1;
    return acc;
  }, {});

  const countries = clicks.reduce((acc: any, curr: any) => {
    acc[curr.country] = (acc[curr.country] || 0) + 1;
    return acc;
  }, {});
  
  const referers = clicks.reduce((acc: any, curr: any) => {
    acc[curr.referer] = (acc[curr.referer] || 0) + 1;
    return acc;
  }, {});

  return c.json({
    short_code: code,
    original_url: urlRecord.original_url,
    created_at: urlRecord.created_at,
    total_clicks: totalClicks,
    browser_distribution: browsers,
    os_distribution: os,
    country_distribution: countries,
    referer_distribution: referers,
    recent_clicks: clicks.slice(0, 10)
  });
});

app.get('/:code', async (c) => {
  const code = c.req.param('code');
  const record = await c.env.DB.prepare('SELECT original_url FROM urls WHERE short_code = ?').bind(code).first<{ original_url: string }>();

  if (!record) {
    return c.html(`
      <html>
        <head>
          <title>404 Not Found</title>
          <style>
            body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #f9fafb; color: #111827; }
            .container { text-align: center; padding: 2rem; background: white; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            h1 { font-size: 3rem; margin-bottom: 0.5rem; color: #3b82f6; }
            p { font-size: 1.25rem; color: #4b5563; }
            a { color: #3b82f6; text-decoration: none; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>404</h1>
            <p>Oops! The link you are looking for doesn't exist.</p>
            <p>Create your own short links at <a href="/">LinkLens</a>.</p>
          </div>
        </body>
      </html>
    `, 404);
  }

  // Execute tracking without blocking the redirect
  c.executionCtx.waitUntil(trackClick(c, code, c.env.DB));

  return c.redirect(record.original_url, 302);
});

export default app;

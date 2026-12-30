import { createHmac, timingSafeEqual } from 'node:crypto';

export function secret() {
  const value = process.env.CAT_INBOX_HASH?.trim();
  return /^[a-f0-9]{64}$/.test(value || '') ? value : null;
}

export function tag(value) {
  return createHmac('sha256', secret()).update(value).digest('hex');
}

export function same(a, b) {
  return typeof a === 'string' && /^[0-9a-f]{64}$/.test(a) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function handle(action) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({});
    }
    if (req.headers.origin !== 'https://productlab-cat.siriai.co.kr') return res.status(403).json({});
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return res.status(415).json({});
    if (Number(req.headers['content-length']) > 12000) return res.status(413).json({});
    if (!secret()) return res.status(503).json({});
    let body;
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error();
    } catch { return res.status(400).json({}); }
    try { return await action(req, res, body); }
    catch { return res.status(503).json({}); }
  };
}

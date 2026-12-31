import { handle } from '../lib/requests.js';
import { events, increment } from '../lib/activity.js';

export default handle(async (req, res, body) => {
  if (Object.keys(body).length !== 1 || !events.includes(body.event)) return res.status(400).json({});
  // Region flag is used only for the current page, never saved with the counters.
  const basic = req.headers['x-vercel-ip-country'] === 'KR';
  try {
    await increment(body.event);
    return res.status(200).json({basic});
  } catch {
    return res.status(503).json({basic});
  }
});

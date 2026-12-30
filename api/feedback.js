import { put, head } from '@vercel/blob';
import { handle, tag } from '../lib/requests.js';

export default handle(async (req, res, {category, message, website}) => {
  if (website || !['제안','오류','설치 문제','기타'].includes(category) || typeof message !== 'string'
      || !message.trim() || message.length > 1000 || message.includes('\0')) {
    return res.status(400).json({});
  }
  const now = Date.now();
  // One write per network address per 15s window, even across function instances.
  // The opaque bucket identifier changes each window. No raw address in the inbox.
  const bucket = Math.floor(now / 15000);
  const ip = req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress;
  const id = tag('feedback:' + bucket + ':' + ip).slice(0,32);
  const path = 'notes/' + (9999999999 - bucket) + '-' + id + '.json';
  const data = { category, message: message.trim(), createdAt: new Date(now).toISOString() };
  try {
    await put(path, JSON.stringify(data), {
      access:'private', addRandomSuffix:false, allowOverwrite:false, contentType:'application/json'
    });
  } catch (error) {
    if (await head(path).catch(() => null)) return res.status(429).json({});
    throw error;
  }
  return res.status(201).json({ok:true});
});

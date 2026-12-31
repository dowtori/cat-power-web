import { lastWeek } from '../lib/activity.js';
import { createHash } from 'node:crypto';
import { get, list } from '@vercel/blob';
import { handle, secret, tag, same } from '../lib/requests.js';

const duration = 7 * 86400;
const cookieName = '__Host-cat-inbox';
function cookie(res, token, age) {
  res.setHeader('Set-Cookie', cookieName + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + age);
}

export default handle(async (req, res, {action, key, cursor}) => {
  if (action === 'logout') {
    cookie(res, '', 0);
    return res.status(200).json({});
  }
  if (action === 'login') {
    const digest = createHash('sha256').update(typeof key === 'string' ? key : '').digest('hex');
    if (!same(digest, secret())) return res.status(401).json({});
    const expires = Date.now() + duration * 1000;
    cookie(res, expires + '.' + tag('session:' + expires), duration);
    return res.status(200).json({});
  }
  const [, expires, signature] = (req.headers.cookie || '').match(/(?:^|;\s*)__Host-cat-inbox=(\d{13})\.([a-f0-9]{64})(?:;|$)/) || [];
  if (!(Number(expires) > Date.now()) || !same(signature, tag('session:' + expires))) return res.status(401).json({});
  if (action === 'activity') return res.status(200).json({days:await lastWeek()});
  if (action !== 'list' || (cursor != null && (typeof cursor !== 'string' || cursor.length > 2048))) return res.status(400).json({});
  const page = await list({prefix:'notes/', limit:20, cursor:cursor || undefined});
  const notes = await Promise.all(page.blobs.map(async item => {
    const file = await get(item.pathname, {access:'private'});
    if (file?.statusCode !== 200) throw Error();
    const {category, message, createdAt} = await new Response(file.stream).json();
    return {category, message, createdAt};
  }));
  notes.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  return res.status(200).json({notes, cursor:page.hasMore ? page.cursor : null});
});

import activity from '../api/activity.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import inbox from '../api/inbox.js';
import feedback from '../api/feedback.js';

const key = 'test-only';
process.env.CAT_INBOX_HASH = createHash('sha256').update(key).digest('hex');
const origin = 'https://productlab-cat.siriai.co.kr';
async function call(handler, body, extra = {}) {
  const res = {
    headers:{},
    status(code) { this.code = code; return this; },
    setHeader(k,v) { this.headers[k] = v; },
    json(data) { this.data = data; }
  };
  await handler({method:'POST',body,headers:{origin,'content-type':'application/json'},...extra},res);
  assert.match(res.headers['Cache-Control'],/no-store/);
  return res;
}
test('reject malformed submissions before storage',async () => {
  for (const message of [null,' ',{},'a'.repeat(1001)]) {
    assert.equal((await call(feedback,{category:'제안',message})).code,400);
  }
  assert.equal((await call(feedback,{category:'잘못된 값',message:'test'})).code,400);
  assert.equal((await call(feedback,{category:'오류',message:'test',website:'spam'})).code,400);
  assert.equal((await call(feedback,{}, {method:'GET'})).code,405);
  assert.equal((await call(feedback,{}, {headers:{origin:'https://example.org'}})).code,403);
});
test('inbox requires an authenticated session and rejects tampering',async () => {
  assert.equal((await call(inbox,{action:'activity'})).code,401);
  assert.equal((await call(inbox,{action:'list'})).code,401);
  assert.equal((await call(inbox,{action:'login',key:'wrong'})).code,401);
  const login = await call(inbox,{action:'login',key});
  assert.equal(login.code,200);
  const token = login.headers['Set-Cookie'];
  assert.match(token,/Secure; HttpOnly; SameSite=Strict/);
  const cookie = token.split(';')[0];
  const headers = {origin,'content-type':'application/json',cookie};
  assert.equal((await call(inbox,{action:'invalid'},{headers})).code,400);
  headers.cookie = cookie.replace(/=\d+/, '=9999999999999');
  assert.equal((await call(inbox,{action:'list'},{headers})).code,401);
  assert.match((await call(inbox,{action:'logout'})).headers['Set-Cookie'],/Max-Age=0/);
});

test('activity disallows identifiers, unknown events and cross-origin writes',async () => {
  assert.equal((await call(activity,{event:'page_view',id:'abc'})).code,400);
  assert.equal((await call(activity,{event:'unknown'})).code,400);
  assert.equal((await call(activity,{event:'page_view'},{headers:{origin:'https://example.org'}})).code,403);
});

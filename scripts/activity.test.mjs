import test from 'node:test';
import assert from 'node:assert/strict';
import { BlobPreconditionFailedError } from '@vercel/blob';
import { increment, lastWeek } from '../lib/activity.js';

test('daily totals use Korean midnight and handle competing writes', async () => {
  const files = new Map();
  let rev = 0;
  const storage = {
    async get(path) {
      const current = files.get(path);
      return current && {statusCode:200, stream:current.body, blob:{etag:current.etag}};
    },
    async put(path,body,{ifMatch}) {
      if (files.get(path)?.etag !== ifMatch) throw new BlobPreconditionFailedError();
      files.set(path, {body,etag:String(++rev)});
    }
  };
  const now = Date.parse('2026-12-31T15:00:00Z');
  await increment('page_view', now-1, storage);
  await Promise.all(['page_view','page_view','demo_spin'].map(event => increment(event,now,storage)));
  const week = await lastWeek(now,storage);
  assert.equal(week.length,7);
  assert.deepEqual(week[0], {date:'2027-01-01',page_view:2, demo_spin:1,install_click:0,store_click:0,feedback_submit:0});
  assert.equal(week[1].page_view,1);
  assert.equal(files.size,2);
});

import { get, put, BlobPreconditionFailedError } from '@vercel/blob';

export const events = ['page_view','demo_spin','install_click','store_click','feedback_submit'];
const storage = { get, put };
const dayKey = now => new Date(now + 9 * 3600000).toISOString().slice(0,10);
const path = date => 'activity/' + date + '.json';

async function readDay(date, store) {
  const file = await store.get(path(date), {access:'private', useCache:false});
  if (!file) return {counts:{}};
  if (file.statusCode !== 200 || !file.blob.etag) throw Error('Unavailable counter');
  return {counts:await new Response(file.stream).json(), etag:file.blob.etag};
}

// Only daily totals are persisted. Conditional writes protect concurrent updates.
export async function increment(event, now = Date.now(), store = storage) {
  if (!events.includes(event)) throw Error('Unknown event');
  const date = dayKey(now);
  for (let i = 0; i < 5; i++) {
    const {counts, etag} = await readDay(date, store);
    counts[event] = (counts[event] || 0) + 1;
    try {
      await store.put(path(date), JSON.stringify(counts), {
        access:'private', addRandomSuffix:false, contentType:'application/json',
        ...(etag ? {ifMatch:etag} : {allowOverwrite:false})
      });
      return;
    } catch (error) {
      if (i === 4 || (etag && !(error instanceof BlobPreconditionFailedError))) throw error;
      await new Promise(resolve => setTimeout(resolve, 60 * (i+1) + Math.random()*80));
    }
  }
}

export async function lastWeek(now = Date.now(), store = storage) {
  return Promise.all(Array.from({length:7},async (_,i) => {
    const date = dayKey(now - i * 86400000);
    const {counts} = await readDay(date, store);
    return {date, ...Object.fromEntries(events.map(name => [name, counts[name] || 0]))};
  }));
}

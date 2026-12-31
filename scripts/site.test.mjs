import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { validate, build, root, escape } from './build.mjs';
const data = JSON.parse(await readFile(path.join(root, 'content/releases.json'), 'utf8'));
test('release metadata rejects unsafe and mismatched downloads', () => {
  const bad = structuredClone(data);
  bad.releases[0].download = {url:'javascript:alert(1)',bytes:100,sha256:'a'.repeat(64)};
  assert.throws(() => validate(bad), /download/);
  bad.releases[0].download.url = `https://github.com/${data.repository}/releases/download/v0.4.2/CatPower-v0.4.2-windows.zip`;
  assert.throws(() => validate(bad), /download/);
});
test('the beta download requires the installer and guide ZIP', () => {
  const bad = structuredClone(data);
  bad.releases[0].download.url = `https://github.com/${data.repository}/releases/download/v${bad.releases[0].version}/CatPower-v${bad.releases[0].version}-windows.zip`;
  assert.throws(() => validate(bad), /download/);
});
test('release ordering and versions protect the latest download', () => {
  const bad = structuredClone(data); bad.releases.reverse();
  assert.throws(() => validate(bad), /newest/);
  const duplicate = structuredClone(data); duplicate.releases.push(duplicate.releases[0]);
  assert.throws(() => validate(duplicate), /duplicate/);
});
test('release content is escaped', () => assert.equal(escape('<script>"&'), '&lt;script&gt;&quot;&amp;'));
test('build produces real assets, anchor targets and rendered release notes', async () => {
  await build();
  const html = await readFile(path.join(root, 'dist/index.html'), 'utf8');
  assert.ok(!html.includes('{{'));
  assert.ok(html.includes('lang="ko"'));
  assert.ok(html.includes('<link rel="canonical" href="https://productlab-cat.siriai.co.kr/">'));
  assert.match(html, /<footer[\s\S]*SIRIAI Lab[\s\S]*data-feedback/);
  assert.doesNotMatch(html, /mailto:|@gmail/);
  assert.match(html, /<header[\s\S]*data-feedback[\s\S]*의견 보내기/);
  for (const pattern of [/<title>(.*?)<\/title>/, /og:title" content="(.*?)"/, /<h1[^>]*>(.*?)<\/h1>/]) {
    const title = html.match(pattern)[1].replace(/<[^>]*>/g, '');
    assert.equal(title.includes('(beta)'), data.releases[0].channel === 'preview');
  }
  assert.ok(html.includes(`v${data.releases[0].version}`));
  for (const match of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g)) await access(path.join(root, 'dist', match[1]));
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${match[1]}"`), `Missing anchor ${match[1]}`);
  assert.match(html, /<header[\s\S]*siriai\.webp/);
  for (const {version} of data.releases) assert.ok(html.includes(`id="v${version}"`));
  assert.ok(!html.includes('<details open'));
  assert.match(html, /<dialog id="notice"[\s\S]*디지털 서명/);
  assert.equal(html.match(/class="notice-link"/g)?.length, 2);
  assert.doesNotMatch(html, /Setup\.exe|Setup\.zip|ZIP 파일|서명 없는|github\.com\/dowtori/);
  assert.equal(html.match(/data-installer="https:\/\/get\.microsoft\.com\/installer\/download\/9PLGG1BD26SK/g)?.length, 2);
  assert.match(html, /href="https:\/\/apps\.microsoft\.com\/detail\/9PLGG1BD26SK"/);
});

test('only the landing page offers footer analytics settings and masks feedback', async () => {
  const read = file => readFile(path.join(root, file), 'utf8');
  const home = await read('src.html');
  assert.ok(home.includes('defer src="/analytics.js"'));
  assert.ok(home.includes('<dialog id="analytics-choice" aria-labelledby="analytics-title"'));
  assert.ok(home.includes('<dialog id="feedback" data-clarity-mask="true"'));
  assert.ok(home.includes('<textarea data-clarity-mask="true"'));
  for (const file of ['src.html', 'public/inbox.html', 'public/privacy.html']) {
    const html = await read(file);
    assert.doesNotMatch(html, /googletagmanager|clarity\.ms/);
    if (file !== 'src.html') assert.ok(!html.includes('/analytics.js'));
  }
  const js = await read('public/analytics.js');
  assert.doesNotMatch(home, /<aside id="analytics-choice"|실행 전 안내/);
  assert.ok(js.includes("const storage = choice === 'yes' ? 'granted' : 'denied'"));
  assert.ok(js.includes("if (basic && choice === 'basic') start()"));
  assert.doesNotMatch(js, /FormData|textarea|message\.value|innerText/);
  assert.ok(js.includes("if (choice === 'yes') start()"));
});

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
  assert.match(html, /설치전 꼭 읽어주세요\.txt/);
  assert.match(html, /ZIP 파일 확인/);
  const d = data.releases[0].download;
  if (d) assert.ok(d.url.endsWith('-Setup.zip') && !html.includes(data.releases[0].installer.url));
  assert.ok(d ? html.includes(d.url) && html.includes(d.sha256) : html.includes('다운로드 파일을 준비하고 있어요.'));
});

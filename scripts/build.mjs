import { readFile, mkdir, cp, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
export const root = fileURLToPath(new URL('../', import.meta.url));
export const escape = (value) => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function validate(data) {
  if (!/^[\w-]+\/[\w.-]+$/.test(data.repository) || !data.releases?.length) throw Error('Repository and releases are required');
  const versions = new Set();
  let previous = [Infinity, Infinity, Infinity];
  for (const release of data.releases) {
    if (!/^\d+\.\d+\.\d+$/.test(release.version) || versions.has(release.version)) throw Error('Invalid or duplicate version');
    const version = release.version.split('.').map(Number);
    const different = version.findIndex((n, i) => n !== previous[i]);
    if (different !== -1 && version[different] > previous[different]) throw Error('Releases must be newest first');
    previous = version; versions.add(release.version);
    if (!['preview', 'stable'].includes(release.channel) || !/^\d{4}-\d{2}-\d{2}$/.test(release.date)) throw Error('Invalid release metadata');
    if (!release.title || !release.summary || !release.changes?.length) throw Error('Release notes are required');
    for (const [kind, d] of Object.entries({download:release.download, archive:release.archive, installer:release.installer})) {
      if (!d) continue;
      const suffix = kind === 'installer' ? 'Setup.exe' :
        kind === 'archive' ? 'windows.zip' :
        release === data.releases[0] || d.url?.endsWith('-Setup.zip') ? 'Setup.zip' :
        d.url?.endsWith('-Setup.exe') ? 'Setup.exe' : 'windows.zip';
      const expected = `https://github.com/${data.repository}/releases/download/v${release.version}/CatPower-v${release.version}-${suffix}`;
      if (d.url !== expected || !/^[a-f0-9]{64}$/.test(d.sha256) || !Number.isSafeInteger(d.bytes) || d.bytes <= 0) throw Error('Invalid download URL, SHA256 or size');
    }
  }
}
export async function build() {
  const data = JSON.parse(await readFile(path.join(root, 'content/releases.json'), 'utf8'));
  validate(data);
  const latest = data.releases[0];
  const store = 'https://apps.microsoft.com/detail/9PLGG1BD26SK';
  const installer = 'https://get.microsoft.com/installer/download/9PLGG1BD26SK?referrer=appbadge&source=productlab-cat.siriai.co.kr';
  const label = latest.channel === 'preview' ? '개발판' : '정식 버전';
  let html = await readFile(path.join(root, 'src.html'), 'utf8');
  const button = `<a class="download" href="${store}" data-installer="${escape(installer)}"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 0h7.35v7.35H0zM8.65 0H16v7.35H8.65zM0 8.65h7.35V16H0zM8.65 8.65H16V16H8.65z"/></svg>무료로 설치하기 <span aria-hidden="true">↓</span></a>`;
  const notes = data.releases.map(r => `<details id="v${r.version}">
        <summary><b>v${r.version}</b> ${escape(r.title)} <time datetime="${r.date}">${r.date.replaceAll('-', '.')}</time></summary>
        <p>${escape(r.summary)}</p>
        <ul>${r.changes.map(c => `<li>${escape(c)}</li>`).join('')}</ul>
      </details>`).join('\n');
  const values = {
    BETA: latest.channel === 'preview' ? ' (beta)' : '',
    VERSION: latest.version, LABEL: label, BUTTON: button,
    STORE: store,
    NOTES: notes, COUNT: data.releases.length
  };
  html = html.replace(/\{\{([A-Z]+)\}\}/g, (_, key) => { if (!(key in values)) throw Error(`Unknown template key ${key}`); return values[key]; });
  await mkdir(path.join(root, 'dist'), {recursive:true});
  await cp(path.join(root, 'public'), path.join(root, 'dist'), {recursive:true});
  await writeFile(path.join(root, 'dist/index.html'), html);
  await writeFile(path.join(root, 'dist/releases.json'), JSON.stringify(data, null, 2));
  console.log(`Built site: v${latest.version}, Microsoft Store`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();

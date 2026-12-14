// Anonymous read-only verification of the exact corresponding sources for build 14.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
if (process.env.GITHUB_REPOSITORY !== 'shubhamgiri007/heyflicky-releases' || process.env.GITHUB_ACTIONS !== 'true') throw Error('Run only in the public release repository.');
const filename = 'heyflicky-0.1.13-darwin-arm64-corresponding-sources.zip';
const pins = [
  {name: filename, bytes: 1001624721, sha256: 'fcfdba5be3037e6a6affe6e77547e66b5996af050cf4e3010dc4afcb520dde0f'},
  {name: filename + '.sha256', bytes: 122, sha256: 'dee319eef79d83f06bf2f44acb28cba97126fcd7100b06f2be133e286ecabc21'},
];
const results = [];
for (const pin of pins) {
  const url = 'https://github.com/shubhamgiri007/heyflicky-releases/releases/download/v0.1.13/' + pin.name;
  const response = await fetch(url, {signal: AbortSignal.timeout(480000)});
  if (!response.ok || Number(response.headers.get('content-length')) !== pin.bytes) throw Error('Public source status or size differs.');
  const finalURL = new URL(response.url);
  if (finalURL.protocol !== 'https:' || !['github.com', 'release-assets.githubusercontent.com'].includes(finalURL.hostname)) throw Error('Unexpected source delivery host.');
  const hash = createHash('sha256'); let bytes = 0; const checksum = [];
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > pin.bytes) throw Error('Public source exceeds the pinned size.');
    hash.update(chunk);
    if (pin.bytes < 1024) checksum.push(chunk);
  }
  const sha256 = hash.digest('hex');
  if (bytes !== pin.bytes || sha256 !== pin.sha256) throw Error('Full public source checksum differs.');
  if (checksum.length && Buffer.concat(checksum).toString('utf8').trim() !== pins[0].sha256 + '  ' + filename) throw Error('Checksum sidecar refers to different bytes.');
  results.push({name: pin.name, bytes, sha256, url, anonymous: true, complete: true});
  console.log('Verified full anonymous transfer:', pin.name, bytes);
}
await fs.writeFile('mac-app-store-source-verification.json', JSON.stringify({passed: true, releaseID: 481759460, build: 14, checkedAt: new Date().toISOString(), results}, null, 2) + '\n');

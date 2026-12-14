// Anonymous read-only verification of the exact corresponding sources for build 16.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
if (process.env.GITHUB_REPOSITORY !== 'shubhamgiri007/heyflicky-releases' || process.env.GITHUB_ACTIONS !== 'true') throw Error('Run only in the public release repository.');
const filename = 'heyflicky-0.1.15-darwin-arm64-corresponding-sources.zip';
const pins = [
  {name: filename, bytes: 1001624721, sha256: '9bf214160816d533d6bf6e5a5a34afb4ea99a4ebb3613be1a06ae10db10ec370'},
  {name: filename + '.sha256', bytes: 122, sha256: 'c9cb69d8d3c759e1d6365d0b2c2d7503d27b4b5be2de336f95bd1a791deb9e49'},
];
const results = [];
for (const pin of pins) {
  const url = 'https://github.com/shubhamgiri007/heyflicky-releases/releases/download/v0.1.15/' + pin.name;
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
await fs.writeFile('mac-app-store-source-verification.json', JSON.stringify({passed: true, releaseID: 482074528, build: 16, checkedAt: new Date().toISOString(), results}, null, 2) + '\n');

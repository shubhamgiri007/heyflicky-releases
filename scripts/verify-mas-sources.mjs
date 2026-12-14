// Anonymous read-only verification of the exact corresponding sources for build 12.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
if (process.env.GITHUB_REPOSITORY !== 'shubhamgiri007/heyflicky-releases' || process.env.GITHUB_ACTIONS !== 'true') throw Error('Run only in the public release repository.');
const filename = 'heyflicky-0.1.11-darwin-arm64-corresponding-sources.zip';
const pins = [
  {name: filename, bytes: 1001624721, sha256: '3edba6243467ca01b86303c58146a2034256d529d24910067a5debd8f8f3f4e8'},
  {name: filename + '.sha256', bytes: 122, sha256: '4f6c43e34d367542be20930b47be4f6d667de9634aeaa03eb9ae3519116320ca'},
];
const results = [];
for (const pin of pins) {
  const url = 'https://github.com/shubhamgiri007/heyflicky-releases/releases/download/v0.1.11/' + pin.name;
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
await fs.writeFile('mac-app-store-source-verification.json', JSON.stringify({passed: true, releaseID: 481469834, build: 12, checkedAt: new Date().toISOString(), results}, null, 2) + '\n');

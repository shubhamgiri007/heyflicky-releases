// Anonymous read-only verification of the exact corresponding sources for build 15.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
if (process.env.GITHUB_REPOSITORY !== 'shubhamgiri007/heyflicky-releases' || process.env.GITHUB_ACTIONS !== 'true') throw Error('Run only in the public release repository.');
const filename = 'heyflicky-0.1.14-darwin-arm64-corresponding-sources.zip';
const pins = [
  {name: filename, bytes: 1001624721, sha256: '5c1ea8072ba4457a125780331a86937db584d634ac661b820276b87d09c24bb7'},
  {name: filename + '.sha256', bytes: 122, sha256: '379e219c91a0a49c643adb2539fd0acb35b4bc079746f6aea809bff7ea830f7d'},
];
const results = [];
for (const pin of pins) {
  const url = 'https://github.com/shubhamgiri007/heyflicky-releases/releases/download/v0.1.14/' + pin.name;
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
await fs.writeFile('mac-app-store-source-verification.json', JSON.stringify({passed: true, releaseID: 481864530, build: 15, checkedAt: new Date().toISOString(), results}, null, 2) + '\n');

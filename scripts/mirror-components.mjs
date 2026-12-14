// Transfer exact public processing assets; never accepts arbitrary URLs or files.
import fs from 'node:fs/promises';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
if(process.env.GITHUB_REPOSITORY!=='shubhamgiri007/heyflicky-releases'||process.env.GITHUB_ACTIONS!=='true')throw Error('Run only in this public release repository.');
const config=JSON.parse(await fs.readFile('release-assets/v0.1.12-win32-x64.json','utf8')),repo='/repos/shubhamgiri007/heyflicky-releases',version='0.1.12';
const ids=['core','ai-runtime','media','office','pdf-advanced','model-faces','model-segment','model-summarize','model-transcribe','model-translate-from-english','model-translate-to-english','model-upscale'];
if(config.version!==version||config.pins.length!==26||new Set(config.pins.map(p=>p.name)).size!==26||config.pins.some(p=>!Number.isSafeInteger(p.bytes)||p.bytes<1||p.bytes>=2**31||!/^[a-f0-9]{64}$/.test(p.sha256)))throw Error('Invalid public pins.');
const names=new Set(),prefix=`heyflicky-${version}-win32-x64-`;
for(const id of ids){
 const matches=config.pins.filter(p=>p.name===prefix+id+'.zip'||p.name===prefix+id+'.'+p.sha256.slice(0,16)+'.zip');
 if(matches.length!==1)throw Error('One exact content-bound archive is required per component.');
 names.add(matches[0].name);names.add(matches[0].name+'.sha256');
}
names.add(prefix+'corresponding-sources.zip');names.add(prefix+'corresponding-sources.zip.sha256');
if(names.size!==26||config.pins.some(p=>!names.has(p.name)))throw Error('Invalid public component filename or checksum pair.');
const headers={Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
async function api(endpoint,options={}){const r=await fetch('https://api.github.com'+endpoint,{headers,...options,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Release API HTTP '+r.status);return r.json();}
const release=await api(repo+'/releases/tags/v'+version);if(release.id!==481803098||release.draft)throw Error('Unexpected public release.');
const folder=await fs.mkdtemp(path.join(os.tmpdir(),'heyflicky-public-mirror-')),results=[];
try{for(const pin of config.pins){
 const old=release.assets.find(a=>a.name===pin.name);if(old){if(old.size!==pin.bytes||old.digest!=='sha256:'+pin.sha256||old.state!=='uploaded')throw Error('Never overwrite immutable release bytes.');results.push({id:old.id,...pin,url:old.browser_download_url});continue;}
 const file=path.join(folder,pin.name),hash=createHash('sha256');let bytes=0;
 const response=await fetch('https://heyflicky-downloads.heyflicky.workers.dev/v'+version+'/'+pin.name,{redirect:'error',signal:AbortSignal.timeout(600000)});if(!response.ok||Number(response.headers.get('content-length'))!==pin.bytes)throw Error('Public asset size or status differs.');
 await pipeline(response.body,new Transform({transform(chunk,encoding,cb){bytes+=chunk.length;if(bytes>pin.bytes)return cb(Error('Public asset exceeds its pin.'));hash.update(chunk);cb(null,chunk);}}),createWriteStream(file,{flags:'wx'}));
 if(bytes!==pin.bytes||hash.digest('hex')!==pin.sha256)throw Error('Public asset checksum differs.');
 const url=new URL(release.upload_url.split('{')[0]);if(url.protocol!=='https:'||url.hostname!=='uploads.github.com')throw Error('Unexpected release upload endpoint.');url.searchParams.set('name',pin.name);
 const upload=await fetch(url,{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream','Content-Length':String(pin.bytes)},body:createReadStream(file),duplex:'half',redirect:'error',signal:AbortSignal.timeout(600000)});
 if(!upload.ok)throw Error('Release upload HTTP '+upload.status);const a=await upload.json();if(a.size!==pin.bytes||a.digest!=='sha256:'+pin.sha256||a.state!=='uploaded')throw Error('Remote release digest differs.');results.push({id:a.id,...pin,url:a.browser_download_url});await fs.rm(file);console.log('Verified and published: '+pin.name);
 }
 const actual=await api(repo+'/releases/'+release.id);for(const pin of config.pins){if(!actual.assets.some(a=>a.name===pin.name&&a.size===pin.bytes&&a.digest==='sha256:'+pin.sha256))throw Error('Final release reconciliation failed.');}
 await fs.writeFile('windows-component-publication.json',JSON.stringify({version,releaseId:release.id,published:true,draft:false,passed:true,assets:results,checkedAt:new Date().toISOString()},null,2)+'\n');
}finally{await fs.rm(folder,{recursive:true,force:true});}

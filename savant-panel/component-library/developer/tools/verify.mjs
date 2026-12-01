#!/usr/bin/env node
/** Check an unpacked handoff for missing or edited files. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.argv[2]?path.resolve(process.argv[2]):path.resolve(here,'../build');
const expected=JSON.parse(await fs.readFile(path.join(root,'INTEGRITY.json'),'utf8'));
const failures=[];
for(const [file,hash] of Object.entries(expected)){try{const bytes=await fs.readFile(path.join(root,file));if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)failures.push(file+' changed');}catch{failures.push(file+' missing');}}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log(`Verified ${Object.keys(expected).length} packaged files. No drift.`);

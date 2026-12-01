#!/usr/bin/env node
/** Rebuild the handoff from the approved implementation. Never edit build/ by hand. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {patchMemory} from '../live/memory-patches.mjs';
const developer=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const library=path.dirname(developer), source=path.dirname(library), output=path.join(developer,'build');
const runtime=path.join(output,'savant-panel');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const manifest=[];
await fs.rm(output,{recursive:true,force:true});await fs.mkdir(runtime,{recursive:true});
async function copy(file,target=path.join(runtime,path.relative(source,file))){const bytes=await fs.readFile(file);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);manifest.push({path:path.relative(output,target),source:path.relative(source,file),sha256:sha(bytes)});}
async function copyTree(dir,exclude=[]){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(exclude.includes(entry.name))continue;const file=path.join(dir,entry.name);if(entry.isDirectory())await copyTree(file,exclude);else if(entry.isFile())await copy(file);}}
// Copy the component source, not the host application's CRM fixture data.
for(const entry of await fs.readdir(source,{withFileTypes:true}))if(entry.isFile()&&/^savant-.*\.(?:js|mjs|css|html)$/.test(entry.name))await copy(path.join(source,entry.name));
await copyTree(library,['build','releases','qa','.DS_Store']);
try{await copyTree(path.join(developer,'qa'));}catch(error){if(error.code!=='ENOENT')throw error;}
for(const dir of ['avatars','file-preview','source-logos','voice-membrane'])try{await copyTree(path.join(source,'assets',dir));}catch(error){if(error.code!=='ENOENT')throw error;}
// Resolve direct asset references, including image and file preview fixtures.
for(const entry of [...manifest]){if(!/\.(css|html|js|mjs)$/.test(entry.path))continue;const text=await fs.readFile(path.join(output,entry.path),'utf8');for(const match of text.matchAll(/(?:\.\/)?assets\/([A-Za-z0-9_./ -]+\.(?:png|jpg|jpeg|svg|webp|woff2?|mp4|webm|pdf|txt|csv|json))/g)){const rel='assets/'+match[1];try{await copy(path.join(source,rel));}catch(error){if(error.code!=='ENOENT')throw error;}}}
const patches=[];
async function patch(name, transform){const file=path.join(runtime,name);const original=await fs.readFile(file,'utf8'),next=transform(original);await fs.writeFile(file,next);patches.push({path:'savant-panel/'+name,sourceSha256:sha(original),sha256:sha(next)});}
function replaceOnce(source,from,to){if(source.split(from).length!==2)throw new Error('Source contract changed: '+from.slice(0,90));return source.replace(from,to);}
await patch('savant-topbar-component.js',text=>replaceOnce(text,"if(msg.role==='assistant'&&msg.text", "if(!window.__SAVANT_LIVE__&&msg.role==='assistant'&&msg.text"));
await patch('savant-studio-conversation.js',text=>{
 text=replaceOnce(text,'function submit(event) {','function submit(event) {\n    if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.submit(event.detail);');
 text=replaceOnce(text,'function execute(chatId, intent) {','function execute(chatId, intent) {\n    if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.execute(chatId,intent);');
 text=replaceOnce(text,'const values=Object.values(answers),choice=', 'if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.question(ctx,answers);\n    const values=Object.values(answers),choice=');
 text=replaceOnce(text,'let saved = null;','if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.confirm(ctx,name);\n      let saved = null;');
 return text.replace('Edits save your notes and order. This preview runs the original workflow.','Your edited steps and their order will be sent for approval.');
});
await patch('savant-studio-activity.js',text=>{
 text=replaceOnce(text,'function stream(messageId,text,{charactersPerSecond=240}={})','function stream(messageId,text,{charactersPerSecond=240,live=false}={})');
 text=replaceOnce(text,'const run={message,messageId,paragraph,text:finalText,','const run={live,ended:!live,message,messageId,paragraph,text:finalText,');
 text=replaceOnce(text,'run.cursor+=elapsed*run.rate/1000;','run.cursor+=elapsed*run.rate/1000;if(run.live&&!run.ended)run.cursor=Math.min(run.cursor,run.units.length+run.rate*.3);');
 text=replaceOnce(text,'if(run.cursor>=run.units.length+run.rate*.3)','if(run.ended&&run.cursor>=run.units.length+run.rate*.3)');
 const helpers=`
  let livePromise=null;
  function appendLiveChunk(messageId,chunk){
    if(streaming?.messageId===messageId&&streaming.live){
      const run=streaming,units=graphemesFor(chunk),offset=run.units.length;
      run.cursor=Math.min(run.cursor,offset);run.text+=chunk;run.units.push(...units);
      run.words.push(...streamWords(units).map(word=>({...word,start:word.start+offset,end:word.end+offset})));
      return livePromise;
    }
    const text=window.SavantChat?.getCurrent()?.messages.find(item=>item.id===messageId)?.text||chunk;
    livePromise=stream(messageId,text,{live:true});return livePromise;
  }
  function finishLive(messageId){if(streaming?.messageId===messageId)streaming.ended=true;return livePromise;}
`;
 text=replaceOnce(text,'window.SavantActivity={start,phase,finish,cancel,settle,stream,',helpers+'\n  window.SavantActivity={appendLiveChunk,finishLive,start,phase,finish,cancel,settle,stream,');return text;
});
await patch('savant-dictation.js',text=>replaceOnce(text,"function begin(next='listening',focus=true){","function begin(next='listening',focus=true){\n    if(window.__SAVANT_LIVE__){document.querySelector('#input-status').textContent='Connect your speech provider to enable dictation.';return;}"));
await patch('savant-main-input.js',text=>{
 text=text.replace('Voice preview started. Sample speech is used; your microphone is not accessed.','Connecting voice…');
 return replaceOnce(text,"if(detail.final){partialVoiceId='';", "if(detail.final){window.SavantLiveHooks?.voiceContext(detail.utteranceId,turnContext);partialVoiceId='';");
});
await patch('savant-input-component.js',text=>{
 text=replaceOnce(text,".disabled=composerBusy||['transcribing','error']", ".disabled=window.__SAVANT_LIVE__||composerBusy||['transcribing','error']");
 text=replaceOnce(text,"host.querySelector('[data-input-mode=\"Voice mode\"]').disabled=composerBusy;", "host.querySelector('[data-input-mode=\"Voice mode\"]').disabled=composerBusy||(window.__SAVANT_LIVE__&&!window.SavantLiveBridge?.capabilities.voice);");
 text=replaceOnce(text,'function setPlanMode(on,animate=false){','function setPlanMode(on,animate=false){\n    if(window.__SAVANT_LIVE__&&!window.SavantLiveBridge?.capabilities.plans)on=false;');
 text=replaceOnce(text,'function stageSkill(skill){',"function stageSkill(skill){\n    if(window.__SAVANT_LIVE__&&!window.SavantLiveBridge?.capabilities.skills){feedback.textContent='Skills have not been connected for this workspace.';return;}");
 return text;
});
await patch('savant-studio-destinations.js',text=>replaceOnce(text,'function open(kind){',"function open(kind){\n    if(window.__SAVANT_LIVE__&&kind!=='memory'){window.SavantLiveBridge?.error(new Error('Connect the '+kind+' settings in your application.'));return;}"));
await patch('savant-memory.js',patchMemory);
// Exclude autonomous demo engines from the live entry. Reference stories still use the original entry.
const excluded=new Set(['savant-studio-computer-use.js','savant-long-response.js','savant-demo-catalog.js','savant-showcase-runtime.js','savant-journey.js','savant-takeover.js','savant-global-search-preview.js','savant-host-client.js','savant-host-layout.js','savant-host-messages.js']);
let html=await fs.readFile(path.join(source,'savant-components.html'),'utf8');
html=html.replace(/<script\b[^>]*src="\.\/([^"?]+)(?:\?[^"\s]*)?"[^>]*><\/script>/g,(tag,name)=>excluded.has(name)?'':tag);
html=html.replace('<head>','<head>\n<script>window.__SAVANT_LIVE__=true;document.documentElement.classList.add("savant-demo-embed");document.documentElement.dataset.nativeHost="true";</script>');
html=html.replace(/(<script src="\.\/savant-voice-session[^\n]+\n)/,'$1<script src="./component-library/developer/live/panel.bundle.js"></script>\n');
// Keep the reference entry and its scripts untouched: live patches get their own folder.
await fs.mkdir(path.join(runtime,'live-runtime'),{recursive:true});
for(const entry of patches){const name=path.basename(entry.path);await fs.rename(path.join(runtime,name),path.join(runtime,'live-runtime',name));await fs.copyFile(path.join(source,name),path.join(runtime,name));html=html.replaceAll('./'+name,'./live-runtime/'+name);entry.path='savant-panel/live-runtime/'+name;}
await fs.writeFile(path.join(runtime,'live-panel.html'),html);
await build({entryPoints:[path.join(developer,'live/panel.js')],outfile:path.join(runtime,'component-library/developer/live/panel.bundle.js'),bundle:true,format:'iife',target:'es2022',sourcemap:true});
// Both the reference and the generated live entry load the packaged font offline.
const fontCSS=[500,600,700,800].map(weight=>`@font-face{font-family:Manrope;src:url('./component-library/foundations/fonts/Manrope-${weight}.ttf') format('truetype');font-style:normal;font-weight:${weight};font-display:swap}`).join('');
for(const name of ['live-panel.html','savant-components.html','savant-global-search-scene.html']){const file=path.join(runtime,name);let text=await fs.readFile(file,'utf8');text=text.replace(/<link[^>]*(?:fonts.googleapis.com|fonts.gstatic.com)[^>]*>/g,'');text=text.replace('</head>',`<style>${fontCSS}</style></head>`);await fs.writeFile(file,text);}
const portal=path.join(runtime,'component-library/library.js');await fs.writeFile(portal,(await fs.readFile(portal,'utf8')).replaceAll('developer/build/savant-panel/component-library/developer/example/index.html','developer/example/index.html').replaceAll('developer/releases/savant-handoff.zip','../../README.md').replaceAll('Download full package','Package README'));
const indexPath=path.join(runtime,'component-library/index.html');await fs.writeFile(indexPath,(await fs.readFile(indexPath,'utf8')).replaceAll('developer/releases/savant-handoff.zip','../../README.md').replaceAll('Download package','Package README').replaceAll('Download handoff','Package README').replaceAll('Get the code','Package README').replaceAll(' download','').replaceAll('../../?skipAuth=1','./developer/example/index.html').replaceAll('Working prototype','Integration example'));
await build({entryPoints:[path.join(developer,'sdk/react.tsx')],outfile:path.join(runtime,'component-library/developer/sdk/react.js'),bundle:false,format:'esm',jsx:'automatic',target:'es2022'});
const pkg={name:'@sprouts/savant-handoff',version:'1.0.0',private:true,type:'module',description:'Approved Savant components, reference states and provider integration',exports:{'.':{types:'./savant-panel/component-library/developer/sdk/index.d.ts',import:'./savant-panel/component-library/developer/sdk/index.js'},'./react':{types:'./savant-panel/component-library/developer/sdk/react.d.ts',import:'./savant-panel/component-library/developer/sdk/react.js'},'./computer-use':{types:'./savant-panel/component-library/developer/live/computer-use.d.ts',import:'./savant-panel/component-library/developer/live/computer-use.js'}},scripts:{verify:'node savant-panel/component-library/developer/tools/verify.mjs .',serve:'python3 -m http.server 8080 --bind 127.0.0.1',test:'node --test savant-panel/component-library/developer/tests/*.test.*'},peerDependencies:{react:'>=18'},peerDependenciesMeta:{react:{optional:true}}};
await fs.writeFile(path.join(output,'package.json'),JSON.stringify(pkg,null,2)+'\n');
await fs.writeFile(path.join(output,'README.md'),'# Savant developer handoff\n\nSource branch: `savant/finalized-handoff-2026-11-04`. Publication status and links: `savant-panel/component-library/developer/docs/PUBLICATION.md`.\n\nRun `npm run serve`, then open http://127.0.0.1:8080/savant-panel/component-library/.\n\nStart with `savant-panel/component-library/developer/docs/START-HERE.md`. The example provider is deliberately local. Connect your authenticated QA services before enabling real actions.\n\nComponent markup and styles are copied from the approved source. The packaged entry uses local fonts for offline preview. `live-panel.html` uses generated adapters to replace demonstration behavior. `SOURCE-MANIFEST.json` records original hashes and generated patches.\n');
await fs.writeFile(path.join(output,'SOURCE-MANIFEST.json'),JSON.stringify({version:1,source:'savant-clean-integration-2026-11-04/savant-panel',files:[...new Map(manifest.map(x=>[x.path,x])).values()],generatedPatches:patches,generatedEntries:['savant-panel/live-panel.html','savant-panel/component-library/developer/live/panel.bundle.js','savant-panel/component-library/developer/sdk/react.js'],assetNormalization:'HTML font links use packaged Manrope. Portal links resolve within the package.'},null,2));
const integrity={};
async function hashOutput(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await hashOutput(file);else integrity[path.relative(output,file)]=sha(await fs.readFile(file));}}
await hashOutput(output);await fs.writeFile(path.join(output,'INTEGRITY.json'),JSON.stringify(integrity,null,2));
await fs.mkdir(path.join(developer,'releases'),{recursive:true});
const zip=path.join(developer,'releases/savant-handoff.zip');await fs.rm(zip,{force:true});execFileSync('/usr/bin/zip',['-qr',zip,'.'],{cwd:output});
console.log(JSON.stringify({output,zip,sourceFiles:manifest.length,generatedPatches:patches.length},null,2));

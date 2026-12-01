import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {patchMemory} from '../live/memory-patches.mjs';
const code=await fs.readFile(new URL('../live/memory.js',import.meta.url),'utf8');
const {createLiveMemory}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const state={items:[{id:'m1',title:'Tone',text:'Keep it clear.',scope:'personal',paused:false,updatedAt:'2026-11-04T00:00:00Z'}],policy:{enabled:false,months:6},personalEnabled:true,role:'user',revision:1};
test('memory starts empty and waits for server results before saving',async()=>{
  const calls=[];let release;
  const store=createLiveMemory({getChatId:()=> 'chat1',getCapabilities:()=>({memory:true}),request:async(...args)=>{calls.push(args);return args[2].name==='memory.list'?state:await new Promise(r=>release=r);}});
  assert.equal(store.snapshot().unavailable,true);assert.deepEqual(store.read().items,[]);
  await store.refresh();assert.equal(store.read().items.length,1);
  const save=store.save({...state.items[0],text:'New text',_upload:{local:true}});
  assert.equal(store.read().items[0].text,'Keep it clear.');
  assert.equal(calls[1][2].background,true);assert.equal(calls[1][2].data.revision,1);assert.equal(calls[1][2].data.item._upload,undefined);
  release({...state,revision:2,items:[{...state.items[0],text:'New text'}]});await save;
  assert.equal(store.read().items[0].text,'New text');assert.equal(store.read().role,'user');
});
test('memory rejects unsupported, malformed and stale context results',async()=>{
  const unsupported=createLiveMemory({getChatId:()=> 'chat1',getCapabilities:()=>({}),request:()=>{throw Error('must not call');}});
  await assert.rejects(unsupported.refresh(),/not connected/);
  const invalid=createLiveMemory({getChatId:()=> 'chat1',getCapabilities:()=>({memory:true}),request:async()=>({items:[]})});
  await assert.rejects(invalid.refresh(),/incomplete/);assert.equal(invalid.isLoaded(),false);
  let resolve;
  const store=createLiveMemory({getChatId:()=> 'chat1',getCapabilities:()=>({memory:true}),request:()=>new Promise(r=>resolve=r)});
  const load=store.refresh();store.reset();resolve(state);
  await assert.rejects(load,{name:'AbortError'});assert.deepEqual(store.read().items,[]);
});
test('memory serializes writes and reports backend conflict without changing cache',async()=>{
  let fail=false;
  const store=createLiveMemory({getChatId:()=> 'chat1',getCapabilities:()=>({memory:true}),request:async()=>{if(fail)throw Error('This memory changed. Refresh before saving.');return state;}});
  await store.refresh();fail=true;
  const write=store.setPersonal(false);
  await assert.rejects(store.setPolicy({enabled:true,months:3}),/Wait/);
  await assert.rejects(write,/changed/);assert.equal(store.read().personalEnabled,true);
});
test('approved memory source patches fail on drift and contain no local persistence or simulated role',async()=>{
  const source=await fs.readFile(new URL('../../../savant-memory.js',import.meta.url),'utf8');
  const patched=patchMemory(source);new vm.Script(patched);
  assert.equal((patched.match(/await commit\(\(\)=>store\./g)||[]).length,5);
  assert.doesNotMatch(patched,/localStorage|SavantMemoryModel|Local preview|DETAIL_PREVIEW_DELAY/);
  assert.match(patched,/await store.refresh\(\)/);
  assert.throws(()=>patchMemory(source.replace('function openSettings(prefill){','function openSettings(other){')),/source changed/);
});

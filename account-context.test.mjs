import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('./account-intelligence-integration.js',import.meta.url),'utf8');
function setup(saved='{}'){
 const data=new Map([['sprouts-account-owners-v1',saved]]),calls=[];
 const window={top:{},self:{},addEventListener(){},paiAI4AssignOwner:(...args)=>calls.push(args)};
 const context={window,localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},PAI_AI4_ACCOUNTS:[{name:'Philips',domain:'philips.com',owner:'Kartikay D.',fit:'94%'}],paiAI4AccountFit:a=>a.fit,PAI_AI4_OWNER_META:{'Kartikay D.':[],You:[],Unassigned:[]},PAPER_AI:{ai4View:'accounts'}};
 runInNewContext(source,context);return {context,api:window.SproutsAccountContext,data,calls};
}
test('account detail reads the workspace owner and fit',()=>{const {api}=setup();assert.equal(api.get('Philips').owner,'Kartikay D.');assert.equal(api.get('Philips').fit,'94%');assert.equal(api.get('Unknown'),null)});
test('account assignment persists by domain and restores on next load',()=>{const {api,data}=setup();assert.equal(api.setOwner('Philips','You'),true);assert.equal(setup(data.get('sprouts-account-owners-v1')).api.get('Philips').owner,'You')});
test('invalid owners and unknown accounts cannot overwrite state',()=>{const {api}=setup();assert.equal(api.setOwner('Philips','Fake'),false);assert.equal(api.setOwner('Unknown','You'),false);assert.equal(api.get('Philips').owner,'Kartikay D.')});
test('contact assignment does not change account owner',()=>{const {context,api,calls}=setup();context.PAPER_AI.ai4View='contacts';context.window.paiAI4AssignOwner('Philips','You');assert.equal(api.get('Philips').owner,'Kartikay D.');assert.equal(calls.length,1)});
test('broken local storage falls back to current workspace state',()=>{assert.equal(setup('not-json').api.get('Philips').fit,'94%')});

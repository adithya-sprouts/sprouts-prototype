import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('let daiNavWasCollapsed=null;'),html.indexOf('function openAccountIntelligence(id)'));
function setup(paneOpen,collapsed=false){
  const classes=initial=>({values:new Set(initial),contains(k){return this.values.has(k)},add(k){this.values.add(k)},remove(k){this.values.delete(k)}});
  const nav={classList:classes(collapsed?['collapsed']:[])},app={classList:classes([])};
  const state={S:{paneOpen,userCollapsed:!paneOpen},document:{getElementById:id=>id==='nav'?nav:app}};
  state.openPane=open=>{state.S.paneOpen=open};
  runInNewContext(source,state);
  return {state,nav,app};
}
for(const initial of [true,false])test(`account entry closes Savant and restores its prior ${initial?'open':'closed'} state`,()=>{
  const {state,app}=setup(initial);
  state.prepareAccountIntelligencePage();
  assert.equal(state.S.paneOpen,false);
  assert.equal(app.classList.contains('account-page'),true);
  state.prepareAccountIntelligencePage();
  state.restoreAccountIntelligenceNav();
  assert.equal(state.S.paneOpen,initial);
  assert.equal(state.S.userCollapsed,!initial);
  assert.equal(app.classList.contains('account-page'),false);
  state.restoreAccountIntelligenceNav();
  assert.equal(state.S.paneOpen,initial);
});
test('explicitly opening Savant within an account survives account rerenders',()=>{
  const {state,nav}=setup(false,true);
  state.prepareAccountIntelligencePage();
  state.openPane(true);
  state.prepareAccountIntelligencePage();
  assert.equal(state.S.paneOpen,true);
  state.restoreAccountIntelligenceNav();
  assert.equal(state.S.paneOpen,false);
  assert.equal(nav.classList.contains('collapsed'),true);
});

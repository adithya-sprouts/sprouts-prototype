import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const start=html.indexOf('function initAuth(){');
const init=html.slice(start,html.indexOf('/* ════ boot',start));
function boot(search){
  const gate={addEventListener(){}};
  const ctx={URLSearchParams,location:{search,href:'https://prototype.test/'},document:{getElementById:id=>id==='authGate'?gate:{setAttribute(){}}},renderWorkspaceNotificationCount(){},authPopstateBound:true,renderAuth:mode=>ctx.mode=mode};
  vm.createContext(ctx);vm.runInContext(init+'\ninitAuth();',ctx);return {mode:ctx.mode,gate};
}
test('Sign up is the default with Sign in still explicitly reachable',()=>{
  assert.match(html,/let authMode='signup'/);
  assert.equal(boot('').mode,'signup');
  assert.equal(boot('?auth=signup').mode,'signup');
  assert.equal(boot('?auth=login').mode,'login');
  assert.match(html,/Already have an account\?[\s\S]*?authReturnToLogin\(\).*?Sign in/);
});
test('prototype skipAuth remains supported',()=>{
  const result=boot('?skipAuth=1');assert.equal(result.gate.hidden,true);assert.equal(result.mode,undefined);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
test('Account detail overrides the inherited 900px host floor only while mounted',()=>{
 const html=read('discover-prototype-v2.html');
 assert.match(html,/#app\{display:flex;height:100vh;min-width:900px\}/);
 assert.match(html,/#app:has\(#account-intelligence-surface\)\{min-width:0;width:100%;max-width:100vw\}/);
 assert.match(html,/#app:has\(#account-intelligence-surface\)>#content\{min-width:0;max-width:100%\}/);
});
test('embedded runtime removes its own inherited minimum width',()=>{
 assert.match(read('intelligence-lab/people-native.js'),/#app \{[^}]*width:100%!important; min-width:0!important; max-width:100%!important/);
});
test('navigation and wide data grids contain horizontal scroll',()=>{
 const nav=read('intelligence-lab/ai-02-navigation.css'),workspace=read('intelligence-lab/account-workspace.css');
 assert.match(nav,/#navigation\{[^}]*align-items:stretch;min-width:0;width:100%;max-width:100%/);
 assert.match(nav,/\.ai02-primary,\.ai02-research\)\{min-width:0;max-width:100%;overscroll-behavior-x:contain/);
 assert.match(workspace,/\.pai-org-table-scroll,\.pai-ai-matrix-scroll,\.pai-crm-grid-scroll\)\{max-width:100%;overscroll-behavior-x:contain/);
});
test('unready frame is not focusable or pointer-interactive; the loading status remains separate',()=>{
 const css=read('intelligence-lab/people-native.css');
 assert.match(css,/\.native-people iframe \{[^}]*visibility:hidden; pointer-events:none/);
 assert.match(css,/iframe.ready \{[^}]*visibility:visible; pointer-events:auto/);
 assert.match(css,/people-backdrop-copy \{[^}]*visibility:visible; pointer-events:none/);
 assert.doesNotMatch(css,/native-people-loading[^}]*visibility:hidden/);
});

test('Company loading height applies only to the unready owned runtime, never a backdrop copy',()=>{
 const css=read('intelligence-lab/company-components.css');
 assert.match(css,/\.company-workspace \.native-people:has\(>iframe#native-people:not\(\.ready\)\)>iframe#native-people\{height:0!important\}/);
 assert.doesNotMatch(css,/:has\(iframe:not\(\.ready\)\) iframe/);
});

test('coverage scrolls away while primary and Company tabs keep a single-line dock',()=>{
 const script=read('intelligence-lab/sticky-account-tabs.js');
 const css=read('intelligence-lab/sticky-account-tabs.css');
 assert.match(script,/const offset=main\.getBoundingClientRect\(\)\.top-header\.getBoundingClientRect\(\)\.top;header\.style\.top=-offset\+'px'/);
 assert.match(css,/\.account-subtab-dock\{[^}]*border-top:1px solid var\(--border\);border-bottom:1px solid var\(--border\)/);
 assert.doesNotMatch(css,/\.account-subtab-dock\{[^}]*box-shadow/);
});

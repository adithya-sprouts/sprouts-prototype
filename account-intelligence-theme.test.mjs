import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const script = read('./intelligence-lab/theme-sync.js');
const css = read('./intelligence-lab/global-search-components.css');
const tokens = block => Object.fromEntries([...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([,name,value])=>[name,value.replace(/\s+/g,'').toLowerCase()]));
function harness({hostTheme='dark',standalone=false,systemDark=false,ownTheme,enabled=true,crossOrigin=false}={}) {
  const root={dataset:ownTheme?{theme:ownTheme}:{}};
  const host={dataset:hostTheme?{theme:hostTheme}:{}};
  const callbacks=new Map(),mediaCallbacks=new Set(),observers=[];
  const backdrops=[];
  class Observer {
    constructor(fn){this.fn=fn;this.active=false;observers.push(this);}
    observe(target,options){this.target=target;this.options=options;this.active=true;}
    disconnect(){this.active=false;}
  }
  const media={matches:systemDark,addEventListener(type,fn){mediaCallbacks.add(fn);},removeEventListener(type,fn){mediaCallbacks.delete(fn);}};
  const document={documentElement:root,querySelectorAll(selector){assert.equal(selector,'iframe.people-backdrop-copy');return backdrops;}};
  const window={document,intelligenceNavigationEnabled:enabled,matchMedia(){return media;},addEventListener(type,fn){callbacks.set(type,fn);}};
  window.parent=standalone?window:crossOrigin?Object.defineProperty({},'document',{get(){throw Error('Cross origin');}}):{document:{documentElement:host}};
  vm.runInNewContext(script,{window,document,MutationObserver:Observer});
  const mutateHost=value=>{if(value)host.dataset.theme=value;else delete host.dataset.theme;observers.filter(x=>x.active&&x.target===host).forEach(x=>x.fn());};
  const prune=()=>observers.filter(x=>x.active&&x.target===root).forEach(x=>x.fn());
  const system=value=>{media.matches=value;for(const cb of mediaCallbacks)cb();};
  const event=(name,data={})=>callbacks.get(name)?.(data);
  return {root,host,window,observers,backdrops,mutateHost,prune,system,event,mediaCallbacks};
}
function nativeFrame(resetTheme=false) {
  const doc={documentElement:{dataset:{theme:'light'}}};
  const orb={dataset:{theme:'light'}},drawer={open:true};
  const original=function(value){if(resetTheme)doc.documentElement.dataset.theme='light';orb.dataset.theme=doc.documentElement.dataset.theme;return value;};
  return {isConnected:true,contentDocument:doc,contentWindow:{applyThemeUI:original},original,orb,drawer};
}
test('Account Intelligence dark tokens exactly match the live Global Search dark contract',()=>{
  const host=read('./discover-prototype-v2.html').match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)[1];
  const account=css.match(/:root\.gs-ui\.gs-ui\[data-theme="dark"\]\s*\{([^}]+)\}/)[1];
  assert.deepEqual(tokens(account),tokens(host));
  assert.match(account,/color-scheme:dark/);
  assert.match(css,/--text:var\(--ink\)/);
});
test('theme boot is before the body and follows an explicit host preference without changing it',()=>{
  const html=read('./intelligence-lab/index.html');
  assert.ok(html.indexOf('bootstrap.js')<html.indexOf('theme-sync.js'));
  assert.ok(html.indexOf('theme-sync.js')<html.indexOf('<body>'));
  const h=harness({hostTheme:'dark',systemDark:false});
  assert.equal(h.root.dataset.theme,'dark');assert.equal(h.host.dataset.theme,'dark');
  h.mutateHost('light');assert.equal(h.root.dataset.theme,'light');
  h.system(true);assert.equal(h.root.dataset.theme,'light');assert.equal(h.host.dataset.theme,'light');
  assert.doesNotMatch(script,/localStorage|sessionStorage|setItem/);
});
test('standalone and cross-origin previews follow system appearance without storing preferences',()=>{
  for(const option of [{standalone:true},{crossOrigin:true}]){
    const h=harness({...option,systemDark:true});assert.equal(h.root.dataset.theme,'dark');
    h.system(false);assert.equal(h.root.dataset.theme,'light');
  }
  const explicit=harness({standalone:true,ownTheme:'light',systemDark:true});
  assert.equal(explicit.root.dataset.theme,'light');explicit.system(false);assert.equal(explicit.root.dataset.theme,'light');
});
test('nested workspaces follow changes synchronously and survive native render theme refreshes',()=>{
  const h=harness(),frame=nativeFrame(true);
  h.window.connectIntelligenceTheme(frame);const wrapper=frame.contentWindow.applyThemeUI;
  assert.equal(frame.contentDocument.documentElement.dataset.theme,'dark');
  assert.equal(wrapper('preserved result'),'preserved result');
  assert.equal(frame.contentDocument.documentElement.dataset.theme,'dark');
  h.window.connectIntelligenceTheme(frame);assert.equal(frame.contentWindow.applyThemeUI,wrapper);
  h.mutateHost('light');assert.equal(frame.contentDocument.documentElement.dataset.theme,'light');
  h.mutateHost('dark');assert.equal(frame.contentDocument.documentElement.dataset.theme,'dark');
});
test('unmount releases native wrappers and the last lifetime observer, while remount follows current theme',()=>{
  const h=harness(),frame=nativeFrame();h.window.connectIntelligenceTheme(frame);
  frame.isConnected=false;h.prune();
  assert.equal(frame.contentWindow.applyThemeUI,frame.original);
  assert.equal(h.observers.filter(x=>x.active&&x.target===h.root).length,0);
  const next=nativeFrame();h.window.connectIntelligenceTheme(next);h.mutateHost('light');
  assert.equal(next.contentDocument.documentElement.dataset.theme,'light');
  assert.equal(frame.contentDocument.documentElement.dataset.theme,'dark');
});
test('live theme changes refresh native orb markers without replacing an open drawer or rerendering content',()=>{
  const h=harness(),frame=nativeFrame(),drawer=frame.drawer;h.window.connectIntelligenceTheme(frame);
  assert.equal(frame.orb.dataset.theme,'dark');h.mutateHost('light');assert.equal(frame.orb.dataset.theme,'light');
  h.mutateHost('dark');assert.equal(frame.orb.dataset.theme,'dark');
  assert.equal(frame.drawer,drawer);assert.equal(frame.drawer.open,true);
  assert.doesNotMatch(script,/renderPaperAIPage|innerHTML|closePop|closeOverlay/);
});
test('pagehide releases subscriptions and bfcache restoration reconnects them',()=>{
  const h=harness(),frame=nativeFrame();h.window.connectIntelligenceTheme(frame);
  h.event('pagehide',{persisted:true});
  assert.equal(h.observers.filter(x=>x.active).length,0);assert.equal(h.mediaCallbacks.size,0);
  h.mutateHost('light');h.event('pageshow',{persisted:true});
  assert.equal(h.root.dataset.theme,'light');assert.equal(frame.contentDocument.documentElement.dataset.theme,'light');
  h.event('pagehide',{persisted:false});assert.equal(frame.contentWindow.applyThemeUI,frame.original);
  assert.equal(h.observers.filter(x=>x.active).length,0);
});
test('passive drawer backdrop receives theme changes without scripts or sandbox expansion',()=>{
  const h=harness(),backdrop={srcdoc:'<!doctype html><html data-theme="dark" class="gs-ui"><head><style>:root[data-theme="dark"]{color:white}</style></head><body>Saved context<span class="savant-orb handoff-orb" data-theme="dark"></span></body></html>'};
  h.backdrops.push(backdrop);h.mutateHost('light');
  assert.match(backdrop.srcdoc,/<html data-theme="light" class="gs-ui">/);
  assert.match(backdrop.srcdoc,/<body>Saved context<span class="savant-orb handoff-orb" data-theme="light">/);
  assert.match(backdrop.srcdoc,/:root\[data-theme="dark"\]\{color:white\}/,'CSS theme selectors are not rewritten');
  const native=read('./intelligence-lab/people-native.js');
  assert.match(native,/mirror\.setAttribute\('sandbox',''\)/);
  assert.match(native,/data-theme="'\+doc\.documentElement\.dataset\.theme\+'/);
  assert.match(native,/connectIntelligenceTheme\(frame\)/);
  assert.doesNotMatch(script,/allow-same-origin|allow-scripts/);
});
test('legacy rollback is unchanged and no dark literals leak into light correction rules',()=>{
  const h=harness({enabled:false});assert.equal(h.root.dataset.theme,undefined);assert.equal(h.observers.length,0);
  const corrections=css.slice(css.indexOf('/* Dark-only role corrections'));
  for(const rule of corrections.replace(/\/\*[\s\S]*?\*\//g,'').split('}').filter(x=>x.trim()))assert.match(rule,/^\s*:root\.gs-ui\.gs-ui\[data-theme="dark"\]/);
  assert.doesNotMatch(corrections,/#[0-9a-f]{3,8}\b|background\s*:\s*white/i);
  assert.match(corrections,/dialog::backdrop\{background:var\(--overlay\)/);
  assert.match(corrections,/--p-surface:var\(--surface\)/);
});

test('dark iframe canvas excludes the live viewport overlay so its existing transparent background wins',()=>{
  const css=read('./intelligence-lab/global-search-components.css');
  const nativeCss=read('./intelligence-lab/people-native.css');
  assert.match(css,/:is\(body,\.native-people iframe:not\(\.viewport-overlay\)\)\{background:var\(--canvas\);color:var\(--ink\)\}/);
  assert.doesNotMatch(css,/:is\(body,\.native-people iframe\)\{background/);
  assert.match(nativeCss,/iframe\.viewport-overlay\s*\{[^}]*background:transparent/);
});

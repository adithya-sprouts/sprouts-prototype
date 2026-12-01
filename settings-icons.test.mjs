import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('./settings-system.js',import.meta.url),'utf8');
const context={window:{},document:{addEventListener(){}},structuredClone,console,Set,Date};
vm.createContext(context);
vm.runInContext(source.replace('window.SproutsSettings=api;','window.SproutsSettings=api;window.icons=SETTINGS_CENTRAL_ICONS;'),context);
const {icons,SproutsSettings}=context.window;
const normalize=svg=>svg.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>[\s\S]*$/,'').replace(/#171717|#000000|#000\b|black/g,'currentColor').trim();
for(const [name,glyph] of Object.entries(icons)){
  assert.ok(glyph.body.length>10,name+' cannot be blank');
  assert.ok(SproutsSettings.icon(name).includes('data-central-source='),name+' needs provenance');
  if(glyph.source.startsWith('assets/')){
    assert.equal(glyph.body,normalize(fs.readFileSync(new URL(glyph.source,import.meta.url),'utf8')),name+' geometry must match native export');
  }else assert.match(glyph.source,/^figma:CoUmfvn412vzCHe3L5KNul\/\d+:\d+$/);
}
for(const name of ['chevU','arrowR','arrowD'])assert.ok(SproutsSettings.icon(name).includes('rotate(180 12 12)'));
assert.throws(()=>SproutsSettings.icon('missing'),/Unmapped Settings Central icon/);
assert.ok(!source.includes("typeof ic==='function'"),'Settings cannot fall back to legacy glyphs');
console.log('PASS: '+Object.keys(icons).length+' sourced Central mappings; native local geometry; directional aliases; no silent legacy fallback.');

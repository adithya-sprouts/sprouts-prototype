import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');

test('signal removal keeps a single dropdown with icon-led options',()=>{
 const actions=read('signal-actions.js');
 const shell=read('discover-prototype-v2.html');
 assert.match(actions,/id="signalRemoveReasonTrigger"[^>]*aria-haspopup="listbox"/);
 assert.match(actions,/removalReasons\.map\(\(\[label,glyph\]\)=>`<button[^`]*role="option"[^`]*\$\{ic\(glyph,'ic sm'\)\}/);
 assert.match(actions,/popover\(event\.currentTarget,/);
 assert.doesNotMatch(actions,/type="radio" name="signalRemoveReason"/);
 assert.match(shell,/\.pai-whats-record-drawer,\.signal-edit-modal'\)\)el\.classList\.add\('pai-component-menu'\)/);
});

test('Account Intelligence signal cards keep evidence on the trailing edge and secondary actions in overflow',()=>{
 const actions=read('signal-actions.js');
 const shell=read('discover-prototype-v2.html');
 assert.match(actions,/class="signal-card-v2"/);
 assert.match(actions,/class="signal-card-v2-evidence"[^>]*SignalActions\.openEvidence/);
 assert.match(actions,/class="signal-card-v2-more"[^>]*SignalActions\.cardMenu/);
 assert.match(actions,/openEvidence\(title\)\{openPaperSignalDrawer\(title\);window\.SignalDrawer\?\.select\('evidence',true\)/);
 assert.match(shell,/\.signal-card-v2-evidence\{[^}]*margin-left:auto/);
 assert.match(shell,/\.signal-card-v2:hover \.signal-card-v2-more,\.signal-card-v2:focus-within \.signal-card-v2-more\{opacity:1/);
});

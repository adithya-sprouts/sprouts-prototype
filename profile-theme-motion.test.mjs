import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');

test('Dark selection gives the moon a short entrance without rotation or a fill sweep',()=>{
  assert.match(html,/\.profile-theme-thumb\{[^}]*transition:transform/);
  assert.match(html,/@keyframes profile-moon-enter\{from\{opacity:\.68;transform:translateY\(2px\)\}to\{opacity:1;transform:translateY\(0\)\}\}/);
  assert.match(html,/is-theme-animating\[data-profile-theme="dark"\] \.lucide-profile\{animation:profile-moon-enter var\(--m-standard\)/);
  assert.doesNotMatch(html,/profile-moon-settle|is-theme-animating\[data-profile-theme="dark"\] \.lucide-profile path/);
  assert.match(html,/button\[data-profile-theme="dark"\]\[aria-pressed="true"\] \.lucide-profile\{opacity:1;transform:none;transition:none\}/);
});

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const js=readFileSync(new URL('./settings-system.js',import.meta.url),'utf8');
const css=readFileSync(new URL('./settings-system.css',import.meta.url),'utf8');
const fixes=readFileSync(new URL('./settings-system-fixes.css',import.meta.url),'utf8');
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const tableTags=js.match(/<table\b[^>]*>/g)||[];
assert.ok(tableTags.length>0,'Settings table templates exist');
assert.ok(tableTags.every(tag=>tag.includes('data-column-reorder="off"')),'Every Settings table opts out of column reordering');

assert.match(html,/goModule\('settings'\)/,'profile menu opens Settings');
assert.match(html,/SproutsSettings\?\.render/,'Settings has a host route');
assert.match(html,/settings-system\.css/,'Settings styles are loaded');
assert.match(html,/settings-system\.js/,'Settings behavior is loaded');
assert.match(html,/has\('settings'\)/,'Settings has a direct review route');

for(const label of ['Account & security','Team members','Roles & permissions','Notifications','Exclusion list','Enrichment','Integrations'])assert.ok(js.includes(label),`${label} is present`);
for(const role of ['Admin','Tenant Member','User'])assert.ok(js.includes(role),`${role} is present`);
for(const status of ['Active','Invited','Deactivated'])assert.ok(js.includes(status),`${status} is present`);
for(const channel of ['app','email','slack','teams'])assert.ok(js.includes(channel),`${channel} channel is present`);

assert.match(js,/Separate multiple email addresses with commas/,'invite form explains multi-email entry');
assert.match(js,/split\(','\)/,'invite form parses comma-separated addresses');
assert.match(js,/Create custom role/,'full-page custom role editor exists');
assert.match(js,/Default role · locked/,'system roles are protected');
const accountSource=js.slice(js.indexOf('function account()'),js.indexOf('function memberRows()'));
assert.doesNotMatch(accountSource,/Sandbox|two-factor/i,'unapproved security controls stay removed from Account');
assert.match(js,/aria-label="Search exclusions"/,'exclusion search is present');

const notificationSource=js.slice(js.indexOf('function notifications'),js.indexOf('function exclusionsView'));
assert.doesNotMatch(notificationSource,/Appearance/,'Appearance is not duplicated in Notifications');
assert.doesNotMatch(notificationSource,/Auto-enrich new accounts/,'Auto-enrichment is not duplicated in Notifications');

assert.match(css,/prefers-reduced-motion|transition/,'motion is bounded in CSS');
assert.match(fixes,/repeat\(4,56px\)/,'notification matrix has a compact viewport treatment');

await import('./settings-behavior.test.mjs');
console.log('Settings host wiring and behavior checks passed; visual verification is recorded separately.');

const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('./model-loader.cjs');

const validProfile = () => ({firstName:'Mannat',lastName:'Singh',aliases:'',linkedin:'',timezone:'Asia/Kolkata'});
test('website accepts a complete URL and stores only its canonical domain', () => {
  assert.equal(model.domain(' https://WWW.Example.COM/products?source=test '), 'example.com');
  assert.equal(model.domain('example.com'), 'example.com');
});
test('website rejects unsupported protocols, credentials, ports, whitespace, and non-domains', () => {
  for (const value of ['', 'localhost', 'not a domain.com', 'ftp://example.com', 'https://user:pass@example.com', 'https://example.com:8123']) assert.equal(model.domain(value), null, value);
});
test('profile allows optional fields to remain empty', () => assert.deepEqual(model.profile(validProfile()), {}));
test('profile requires a nonblank first name while preserving optional surname', () => {
  assert.ok(model.profile({...validProfile(),firstName:'   '}).firstName);
  assert.deepEqual(model.profile({...validProfile(),lastName:''}), {});
});
test('profile accepts multiple aliases and identifies malformed addresses', () => {
  assert.deepEqual(model.profile({...validProfile(),aliases:'one@example.com; two@example.org\nthree@example.net'}), {});
  assert.ok(model.profile({...validProfile(),aliases:'one@example.com,invalid'}).aliases);
});
test('profile accepts a LinkedIn person URL and rejects company, insecure, and lookalike URLs', () => {
  assert.deepEqual(model.profile({...validProfile(),linkedin:'https://www.linkedin.com/in/mannat-singh/'}), {});
  for(const linkedin of ['http://linkedin.com/in/person','https://linkedin.com/company/sprouts','https://linkedin.com.example.org/in/person']) assert.ok(model.profile({...validProfile(),linkedin}).linkedin,linkedin);
});
test('profile validates IANA time zones including fractional offsets', () => {
  for(const timezone of ['Asia/Kolkata','Asia/Kathmandu','America/New_York','UTC']) assert.deepEqual(model.profile({...validProfile(),timezone}), {});
  for(const timezone of ['', 'Invalid/City']) assert.ok(model.profile({...validProfile(),timezone}).timezone);
});
const catalog = [
  {id:'salesforce',name:'Salesforce',category:'CRM & sales',description:'Accounts and contacts',connected:true},
  {id:'dynamics',name:'Microsoft Dynamics',category:'CRM & sales',description:'Accounts and contacts',connected:false},
  {id:'slack',name:'Slack',category:'Messaging',description:'Team notifications',connected:true}
];
test('connector query, category and connected status intersect without changing original rows', () => {
  const before=structuredClone(catalog);
  assert.deepEqual(model.connectors(catalog,' ACCOUNTS ','connected','CRM & sales').map(x=>x.id),['salesforce']);
  assert.deepEqual(catalog,before);
});
test('available filter excludes connected records and no-match returns an empty list', () => {
  assert.deepEqual(model.connectors(catalog,'','available','All categories').map(x=>x.id),['dynamics']);
  assert.deepEqual(model.connectors(catalog,'Unknown','all','All categories'),[]);
});
test('source search finds a data type or connection name absent from connector metadata',()=>{
  const rows=[{...catalog[0],objects:['Accounts','Opportunities'],instance:'Production workspace'},{...catalog[2],objects:['Approval requests'],instance:'Team space'}];
  assert.deepEqual(model.connectors(rows,'opportunities','connected','All categories').map(x=>x.id),['salesforce']);
  assert.deepEqual(model.connectors(rows,'approval requests','connected','All categories').map(x=>x.id),['slack']);
  assert.deepEqual(model.connectors(rows,'production workspace','connected','All categories').map(x=>x.id),['salesforce']);
});
test('mapping requires Company name even when all fields are skipped', () => {
  assert.match(model.mappings([{source:'Name',target:'Skip field'}]),/Company name/);
  assert.match(model.mappings([]),/Company name/);
});
test('mapping rejects duplicate targets but allows multiple intentionally skipped fields', () => {
  assert.match(model.mappings([{source:'Name',target:'Company name'},{source:'Legal name',target:'Company name'}]),/only once/);
  assert.equal(model.mappings([{source:'Name',target:'Company name'},{source:'A',target:'Skip field'},{source:'B',target:'Skip field'}]),'');
});
test('valid field mapping succeeds without mutating the mapping draft', () => {
  const rows=[{source:'Account',target:'Company name'},{source:'Domain',target:'Website'}],before=structuredClone(rows);
  assert.equal(model.mappings(rows),'');assert.deepEqual(rows,before);
});

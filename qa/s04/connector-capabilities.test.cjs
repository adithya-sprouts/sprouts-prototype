const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const holder={exports:{}};
new Function('module','exports',readFileSync(require.resolve('../../connector-capabilities.js'),'utf8'))(holder,holder.exports);
const capabilities=holder.exports;
test('Salesforce keeps existing CRM objects, directions, and legacy Accounts mapping',()=>{
  const c=capabilities.get('salesforce','CRM & sales');assert.deepEqual(c.objects,['Accounts','Contacts','Opportunities']);assert.deepEqual(c.directions,['Import to Sprouts','Two-way sync']);
  assert.deepEqual(capabilities.mappingFor('Accounts'),[{source:'Name',target:'Company name'},{source:'Website',target:'Website'},{source:'Industry',target:'Industry'},{source:'Number of employees',target:'Employee count'}]);
});
test('two-way sync is limited to CRM and sales engagement configuration',()=>{
  for(const [id,category] of [['gmail','Mail & calendar'],['slack','Messaging'],['webhooks','Developer'],['sheets','Lists & files'],['linkedin','Lists & files'],['gong','Meetings & conversations'],['api','Developer'],['mcp','Developer'],['apollo','Prospecting data']])assert.ok(!capabilities.get(id,category).directions.includes('Two-way sync'),id);
  assert.ok(capabilities.get('outreach','Sales engagement').directions.includes('Two-way sync'));
});
test('CSV import has manual cadence while webhook and Slack are event-driven',()=>{
  assert.deepEqual(capabilities.get('linkedin').cadences,['Manual']);assert.equal(capabilities.get('linkedin').workflowLabel,'Import CSV');
  assert.deepEqual(capabilities.get('webhooks').cadences,['Event-driven']);assert.deepEqual(capabilities.get('slack').directions,['Deliver to Slack']);assert.deepEqual(capabilities.get('slack').cadences,['Event-driven']);
});
test('mailbox, calendar, meetings and developer tools expose purpose-specific data',()=>{
  assert.deepEqual(capabilities.get('gmail').objects,['Mailbox','Reply activity']);assert.deepEqual(capabilities.get('calendar').objects,['Calendar availability','Meetings']);
  assert.deepEqual(capabilities.get('gong').objects,['Meeting notes','Contacts','Accounts']);
  for(const id of ['gmail','calendar','slack','api','mcp']){assert.equal(capabilities.get(id).mapping,false);assert.equal(capabilities.get(id).workflowLabel,'Check connection');}
  assert.deepEqual(capabilities.get('mcp').objects,['Agent tools']);
});
test('resource prompts distinguish a spreadsheet, Airtable view, database and Slack channel',()=>{
  assert.match(capabilities.get('sheets').scopeLabel,/worksheet/);assert.match(capabilities.get('airtable').scopeLabel,/view/);assert.equal(capabilities.get('notion').scopeLabel,'Database');assert.equal(capabilities.get('slack').scopeLabel,'Slack channel');
});
test('returned configuration and mapping drafts cannot mutate shared defaults',()=>{
  const c=capabilities.get('salesforce');c.objects.pop();c.descriptions.Accounts='Changed';assert.equal(capabilities.get('salesforce').objects.length,3);assert.notEqual(capabilities.get('salesforce').descriptions.Accounts,'Changed');
  const map=capabilities.mappingFor('Accounts');map[0].target='Skip field';assert.equal(capabilities.mappingFor('Accounts')[0].target,'Company name');
});
test('contact mappings require email and never offer company-only target fields',()=>{
  assert.equal(capabilities.validateMappings(capabilities.mappingFor('Contacts'),'Contacts'),'');
  assert.match(capabilities.validateMappings([{source:'Name',target:'First name'}],'Contacts'),/Email/);
  assert.ok(!capabilities.targetsFor('Contacts').includes('Annual revenue'));assert.equal(capabilities.mappingFor('Prospects')[0].target,'Email');
});
test('account identity accepts a name or domain and rejects skipped identity fields',()=>{
  assert.equal(capabilities.validateMappings([{source:'Domain',target:'Website'}],'Accounts'),'');
  assert.equal(capabilities.validateMappings([{source:'Name',target:'Company name'}],'Accounts'),'');
  assert.match(capabilities.validateMappings([{source:'Name',target:'Skip field'}],'Accounts'),/identify each account/);
});
test('opportunities require deal identity and account association',()=>{
  assert.equal(capabilities.validateMappings(capabilities.mappingFor('Opportunities'),'Opportunities'),'');
  assert.match(capabilities.validateMappings([{source:'Name',target:'Opportunity name'}],'Opportunities'),/associate/);
  assert.match(capabilities.validateMappings([{source:'Account',target:'Account website'}],'Opportunities'),/Opportunity name/);
});
test('mapping validation rejects duplicate or irrelevant targets but permits repeated skips',()=>{
  assert.match(capabilities.validateMappings([{source:'A',target:'Email'},{source:'B',target:'Email'}],'Contacts'),/only once/);
  assert.match(capabilities.validateMappings([{source:'A',target:'Industry'}],'Contacts'),/valid/);
  assert.equal(capabilities.validateMappings([{source:'A',target:'Email'},{source:'B',target:'Skip field'},{source:'C',target:'Skip field'}],'Contacts'),'');
});

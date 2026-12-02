const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const M=require('./campaigns-model.js');
const scope={window:{SproutsCampaignReview:require('./campaigns-review-model.js')}};
for(const name of ['campaigns-ai-writer.js','campaigns-p1-composer.js'])vm.runInNewContext(fs.readFileSync(__dirname+'/'+name,'utf8'),scope);
const composer=scope.window.CampaignsP1Composer;
const E=value=>String(value??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const ui={E,icon:name=>`<svg data-icon="${name}"></svg>`,input:(label,value,attrs)=>`<label>${label}<input value="${E(value)}" ${attrs}></label>`,select:(label,value,items,attrs)=>`<label>${label}<select ${attrs}>${items.map(item=>{const [key,text]=Array.isArray(item)?item:[item,item];return `<option value="${key}" ${key===value?'selected':''}>${text}</option>`;}).join('')}</select></label>`,checkbox:(label,on,attrs)=>`<label><input type="checkbox" ${on?'checked':''} ${attrs}>${label}</label>`,btn:()=>'',inlineLinkedIn:true,separateOptions:true,linkedinSeats:[{id:'free',plan:'Free'}]};
const campaign=()=>({settings:{linkedinSeats:['free']}});

test('plain requests and requests with notes use the same LinkedIn action without losing the authored note',()=>{
 const step=M.step('LinkedIn');step.body='An existing authored note';
 assert.equal(composer.setLinkedInAction(step,'Connection note'),true);
 assert.equal(step.options.type,'Connection request');assert.equal(step.options.connectionNote,true);
 assert.equal(composer.setLinkedInAction(step,'Connection request'),true);
 assert.equal(step.options.type,'Connection request');assert.equal(step.options.connectionNote,false);
 assert.equal(step.body,'An existing authored note');
});
test('new requests select the plain action; existing notes select the with-note action',()=>{
 const step=M.step('LinkedIn');
 assert.match(composer.renderLinkedInAction(step,ui),/value="Connection request" selected/);
 composer.setLinkedInAction(step,'Connection note');
 assert.match(composer.renderLinkedInAction(step,ui),/value="Connection note" selected/);
 assert.match(composer.renderLinkedInAction(step,ui),/Send connection request with note/);
});
test('the inline note editor contains writing tools and limits, without a nested action or checkbox',()=>{
 const step=M.step('LinkedIn');composer.setLinkedInAction(step,'Connection note');
 const html=composer.render(campaign(),step,ui);
 assert.match(html,/aria-label="Connection note"/);assert.match(html,/Write your own/);assert.match(html,/Write with AI/);assert.match(html,/200 characters/);
 assert.doesNotMatch(html,/data-linkedin-action|Add a connection note|type="checkbox"|Step options/);
});
test('plain requests have no note editor or AI writing tabs while delivery options remain available',()=>{
 const step=M.step('LinkedIn');
 const html=composer.render(campaign(),step,ui);
 assert.doesNotMatch(html,/<textarea|data-ai-writer|Add a connection note/);
 assert.match(composer.renderStepOptions(campaign(),step,ui),/Skip if already connected/);
});
test('other LinkedIn actions retain their types and invalid choices leave the step intact',()=>{
 const step=M.step('LinkedIn');
 for(const type of ['Message','InMail','View profile','Like recent post','Comment on recent post','Endorse skills','Follow profile']){
  assert.equal(composer.setLinkedInAction(step,type),true);assert.equal(step.options.type,type);
 }
 const before=JSON.stringify(step);assert.equal(composer.setLinkedInAction(step,'Unknown action'),false);assert.equal(JSON.stringify(step),before);
});
test('read-only action controls stay disabled',()=>{
 assert.match(composer.renderLinkedInAction(M.step('LinkedIn'),{...ui,disabled:true}),/data-linkedin-action disabled/);
});

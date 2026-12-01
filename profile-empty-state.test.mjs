import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('./profile-view.js',import.meta.url),'utf8');
const settings=readFileSync(new URL('./settings-system.js',import.meta.url),'utf8');

function load(search,saved=null){
  let modal,updated;
  const storage=new Map(saved?[['sprouts-user-profile-new-preview-v1-default',JSON.stringify(saved)]]:[]);
  const location=new URL('http://127.0.0.1:5203/discover-prototype-v2.html'+search);
  const context={
    window:{SproutsSettings:{updateProfile(value){updated=value;},icon(name){return `<svg data-icon="${name}"></svg>`;}}},
    location,history:{state:null,replaceState(_state,_title,url){location.href=String(url);}},URL,URLSearchParams,Intl,Date,
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    document:{querySelector(){return null;},getElementById(){return null;}},
    S04UI:{modal(options){modal=options;},field:(key,label,value)=>`<input name="${key}" aria-label="${label}" value="${value}">`,select:(key,label,value)=>`<button id="${key}">${label}: ${value}</button>`},
    esc:value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
  };
  vm.createContext(context);vm.runInContext(source,context);
  return {profile:context.window.SproutsProfile,modal:()=>modal,updated:()=>updated,location};
}

const first=load('?skipAuth=1&profileState=new');
assert.equal(first.profile.get().firstName,'');
assert.equal(first.profile.get().timezone,'');
assert.equal(first.profile.get().avatar,'');
assert.equal(first.profile.get().email,'dharam@sprouts.ai');
assert.equal(first.profile.get().complete,false);
assert.equal(first.updated().name,'');
assert.match(first.profile.avatarMarkup(),/<svg class="ic"/);
assert.doesNotMatch(first.profile.avatarMarkup(),/>D<\/span>/);
const settingsCard=first.profile.completionCardMarkup();
const getStartedCard=first.profile.completionCardMarkup('get-started');
assert.equal(getStartedCard.replace('onclick="SproutsProfile.open()"','data-st="edit-profile"'),settingsCard);
assert.match(getStartedCard,/aria-valuenow="33"/);
assert.match(getStartedCard,/st-profile-setup/);
assert.match(getStartedCard,/data-icon="user"/);
first.profile.open();
assert.equal(first.modal().title,'Complete your profile');
assert.match(first.modal().body,/Upload photo/);
assert.match(first.modal().body,/Select time zone/);
assert.match(first.modal().body,/<details class="s04-profile-more"/);
assert.match(first.modal().body,/type="file" accept="image\/jpeg,image\/png,image\/webp"/);
assert.doesNotMatch(first.modal().body,/profilePhotoStatus|Photo cropped to 1:1/);
assert.equal(first.profile.previewState(),'empty');
assert.equal(first.profile.showPreview('filled'),true);
assert.equal(first.profile.get().complete,true);
assert.equal(first.profile.completionCardMarkup(), '');
assert.equal(first.profile.previewState(),'filled');
first.profile.open();
assert.match(first.modal().body,/aria-label="Change photo"/);
assert.match(first.modal().body,/aria-label="Remove photo"/);
assert.doesNotMatch(first.modal().body,/>Change photo<|>Remove<|profilePhotoStatus/);
assert.equal(first.profile.showPreview('empty'),true);
assert.equal(first.profile.get().complete,false);
assert.equal(first.location.search.includes('profileState=new'),true);

const filled=load('?skipAuth=1');
assert.equal(filled.profile.get().complete,true);
assert.equal(filled.profile.get().name,'Dharam Chauhan');
assert.equal(filled.profile.get().avatar,'assets/avatars/arun-nair.png');
filled.profile.open();
assert.equal(filled.modal().title,'My Profile');
assert.equal(filled.profile.previewState(),'filled');
assert.equal(filled.profile.showPreview('empty'),true);
assert.equal(filled.profile.previewState(),'empty');
assert.equal(filled.location.search.includes('profileState=new'),true);

const tampered=load('?profileState=new',{firstName:'A',timezone:'Asia/Kolkata',avatar:'javascript:alert(1)'});
assert.equal(tampered.profile.get().avatar,'');
assert.equal(tampered.profile.get().complete,false);
assert.equal(tampered.profile.get().firstName,'');
assert.match(settings,/SproutsProfile\.completionCardMarkup\(\)/);
assert.match(settings,/phone\.textContent='Not added'/);
assert.match(settings,/member\.avatar=p\.avatar\|\|''/);

console.log('PASS: first-time profile defaults, optional photo upload UI, required time-zone state, filled view isolation, avatar sanitization and Settings sync.');

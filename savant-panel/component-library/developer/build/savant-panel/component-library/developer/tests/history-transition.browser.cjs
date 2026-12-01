const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.SAVANT_LIBRARY_URL||'http://127.0.0.1:5236/savant-panel/component-library/';
 await page.goto(base+'#history/list');await page.waitForFunction(()=>document.querySelector('#runtime-status').textContent.startsWith('Interactive'));
 let frame=page.frames().find(f=>f.url().includes('preview.html'));
 assert(!(await frame.locator('#topbar-history-search').isVisible()));assert.equal(await frame.locator('[data-rename-chat]').count(),0);
 assert(await frame.locator('[data-load]').first().evaluate(n=>n.getBoundingClientRect().height<=34));
 await frame.locator('[data-history-search-toggle]').click();await frame.locator('#topbar-history-search').fill('Bay Area');assert(await frame.locator('[data-load]').count()>0);
 await frame.locator('#topbar-history-search').fill('no-such-chat-92781');assert.equal(await frame.locator('[data-load]').count(),0);
 await frame.locator('#topbar-history-search').press('Escape');await frame.locator('#topbar-history-search').waitFor({state:'hidden'});assert(!(await frame.locator('#topbar-history-search').isVisible()));assert(await frame.locator('#topbar-popup').isVisible());
 await frame.locator('[data-history-search-toggle]').press('ArrowDown');assert(await frame.locator('[data-load]').first().evaluate(n=>n===document.activeElement));
 await frame.locator('[data-load]').first().press('Escape');await frame.locator('#topbar-popup').waitFor({state:'hidden'});
 await frame.evaluate(()=>{for(let i=0;i<20;i++)SavantChat.create({title:'Research session '+i,updatedAt:Date.now()-(i+1)*3600000});});
 await frame.locator('#topbar-history').click();const scroll=await frame.locator('#topbar-history-rows').evaluate(n=>({height:n.clientHeight,total:n.scrollHeight,overflow:getComputedStyle(n).overflowY}));assert(scroll.height<=321&&scroll.total>scroll.height&&scroll.overflow==='auto');
 await page.waitForTimeout(200);await frame.locator('[data-load]').first().focus();await page.screenshot({path:'/tmp/savant-history-compact.png'});
 await frame.locator('[data-load]').first().press('Escape');await frame.locator('#topbar-view').click();assert.equal(await frame.locator('[data-action="dock"]').count(),0);await frame.locator('#topbar-view').press('Escape');
 await page.goto(base+'developer/build/savant-panel/component-library/developer/example/index.html');await page.waitForFunction(()=>document.querySelector('#connection').textContent.startsWith('Connected'));
 frame=page.frames().find(f=>f.url().includes('live-panel.html'));
 for(const action of ['start','type','resume','end']){
  const samples=await frame.evaluate(async action=>{
   const c=document.querySelector('#input-composer'),shell=document.querySelector('#input-composer-shell'),add=document.querySelector('#input-add');const data=[],start=performance.now();
   const record=()=>{const r=c.getBoundingClientRect(),s=shell.getBoundingClientRect(),a=add.getBoundingClientRect();data.push({height:r.height,bottom:r.bottom,top:r.top,shell:s.height,x:a.left,y:a.top});};record();
   if(action==='start')SavantInlineVoice.start();else document.querySelector('[data-session-action="'+action+'"]').click();
   await new Promise(resolve=>{function tick(){record();if(performance.now()-start<420)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});return data;
  },action);
  for(const key of ['height','bottom','top','x','y'])assert(Math.max(...samples.map(s=>s[key]))-Math.min(...samples.map(s=>s[key]))<=1,action+' jumps '+key);
  if(['type','resume'].includes(action)){const values=[...new Set(samples.map(s=>Math.round(s.shell)))];assert(values.length>4,action+' row should animate through intermediate heights');assert(Math.abs(samples[0].shell-samples.at(-1).shell)>=24);}
 }
 // Multiline drafts must survive the same transition without moving the bottom edge.
 await frame.locator('#input-message').fill('Research the account.\n\nKeep this detailed draft intact.\nInclude the people and sources.');
 const multiline=await frame.evaluate(async()=>{const input=document.querySelector('#input-message'),composer=document.querySelector('#input-composer');const text=input.value;SavantInlineVoice.start();await new Promise(r=>setTimeout(r,280));document.querySelector('[data-session-action="type"]').click();await new Promise(r=>setTimeout(r,300));return {text:input.value,expected:text,bottom:composer.getBoundingClientRect().bottom,viewport:innerHeight};});assert.equal(multiline.text,multiline.expected);assert(Math.abs(multiline.viewport-multiline.bottom-12)<=1);
 await frame.locator('[data-session-action="end"]').filter({visible:true}).click();
 await frame.waitForFunction(()=>!SavantInlineVoice.inspect().active);await page.emulateMedia({reducedMotion:'reduce'});await frame.evaluate(()=>SavantInlineVoice.start());await frame.locator('[data-session-action="type"]').click();assert.equal(await frame.locator('.si-session-typebar').evaluate(n=>getComputedStyle(n).transitionDuration),'0s');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,checks:['compact single-line sessions','search reveal/filter/clear','keyboard navigation and Escape','no rename or placement controls','overflow-only scrolling','fixed composer geometry','smooth supplementary row','multiline draft preservation','reduced motion'],pageErrors:errors}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});

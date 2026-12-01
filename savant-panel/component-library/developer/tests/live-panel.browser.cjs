/* Run with PLAYWRIGHT_MODULE and CHROME_PATH if they are not on the normal PATH. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await page.goto(process.env.SAVANT_EXAMPLE_URL||'http://127.0.0.1:5236/savant-panel/component-library/developer/build/savant-panel/component-library/developer/example/index.html');
 await page.waitForFunction(()=>document.querySelector('#connection').textContent.startsWith('Connected'));
 const frame=page.frames().find(f=>f.url().includes('live-panel'));
 await frame.waitForFunction(()=>!!window.SavantChat&&!!window.SavantComposer);
 async function send(text){await frame.locator('#input-message').fill(text);await frame.locator('#input-message').press('Enter');}
 async function idle(){await frame.waitForFunction(()=>document.querySelector('#topbar-frame').dataset.workState==='ready'&&!window.SavantActivity.isStreaming(),{},{timeout:15000});}
 await send('Find people for my team');await frame.waitForFunction(()=>SavantChat.getCurrent().messages.some(m=>m.role==='assistant'));await idle();
 assert.match(await frame.evaluate(()=>SavantChat.getCurrent().messages.at(-1).text),/Your request reached/);
 const bounds=await frame.evaluate(()=>({width:document.querySelector('#topbar-frame').getBoundingClientRect().width,viewport:innerWidth,bottom:innerHeight-document.querySelector('#input-composer').getBoundingClientRect().bottom}));
 assert.ok(Math.abs(bounds.width-bounds.viewport)<2,'panel fills iframe');assert.ok(bounds.bottom>=10&&bounds.bottom<=15,'composer has approved bottom padding');
 await frame.locator('[data-input-mode="Plan first"]').click();await send('Plan this search first');
 await frame.locator('[data-studio-action="edit-plan"]').waitFor();await frame.locator('[data-studio-action="edit-plan"]').click();
 await frame.locator('[data-plan-step]').first().fill('Confirm the revised audience.');
 await frame.locator('[data-plan-grip]').first().focus();await frame.locator('[data-plan-grip]').first().press('ArrowDown');
 await frame.locator('[data-studio-action="save-plan"]').click();
 const ordered=await frame.evaluate(()=>SavantChat.getCurrent().messages.at(-1).widget.steps);
 assert.equal(ordered[1],'Confirm the revised audience.');
 await frame.locator('[data-studio-action="start-plan"]').click();await frame.waitForFunction(()=>SavantChat.getCurrent().messages.at(-1).text?.includes('provider received'));await idle();
 assert.match(await frame.evaluate(()=>SavantChat.getCurrent().messages.at(-1).text),/1\. Find matching records.*2\. Confirm the revised audience/);
 await frame.locator('[data-input-mode="Plan first"]').click();
 await page.locator('#failure').click();await send('Trigger an error');await frame.locator('[data-studio-action="retry"]').waitFor();
 assert.equal(await frame.locator('[data-studio-action="retry"]').count(),1,'one error receipt');
 await frame.locator('[data-studio-action="retry"]').click();await frame.waitForFunction(()=>SavantChat.getCurrent().messages.at(-1).text?.includes('Your request'));await idle();
 await page.locator('#slow').click();await send('Start slow work');await frame.waitForFunction(()=>SavantActivity.isStreaming());
 await page.locator('#stop').click();await idle();const stopped=await frame.evaluate(()=>SavantChat.getCurrent().messages.at(-1).text);
 await page.waitForTimeout(800);assert.equal(await frame.evaluate(()=>SavantChat.getCurrent().messages.at(-1).text),stopped,'late chunks ignored');
 await page.screenshot({path:process.env.SAVANT_SCREENSHOT||'/tmp/savant-live-verified.png'});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:8,checks:['provider stream','iframe sizing','composer spacing','plan edit/reorder','plan approval','error/retry','stop/late chunks','no browser errors']}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

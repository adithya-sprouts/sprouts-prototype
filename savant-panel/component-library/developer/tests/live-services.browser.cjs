/* Run after building and serving the handoff. Install Playwright in your test
 * project, or point PLAYWRIGHT_PATH at its package. Set CHROME_PATH only when
 * using an existing Chrome installation instead of Playwright's browser. */
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const url = process.env.SAVANT_EXAMPLE_URL;
if (!url) throw Error('Set SAVANT_EXAMPLE_URL to the served example/index.html.');

(async () => {
  const browser = await chromium.launch({headless: true, ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {})});
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  const errors = [], checks = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(url);
    await page.locator('#connection').filter({hasText: 'Connected'}).waitFor();
    const frame = page.frames().find(item => item.url().includes('live-panel.html'));
    assert(frame, 'Live panel mounted');
    const button = name => frame.getByRole('button', {name, exact: true}).filter({visible: true});
    const pause = () => page.waitForTimeout(300);
    assert.equal(await frame.locator('[data-input-mode="Dictation"]').isDisabled(), true);
    await button('Voice mode').click(); await pause();
    await button('Mute voice').click(); await pause();
    assert(await button('Unmute voice').count());
    await button('Unmute voice').click(); await pause();
    await button('Type a message').click(); await pause();
    assert(await button('Return to voice').count());
    await button('Return to voice').click(); await pause();
    await button('End voice').click(); await pause();
    assert.equal(await frame.evaluate(() => SavantInlineVoice.inspect().active), false);
    checks.push('Voice start, mute, unmute, Type, return and End');

    await button('Voice mode').click(); await pause();
    await frame.locator('#input-files').setInputFiles({name:'voice-brief.txt',mimeType:'text/plain',buffer:Buffer.from('Voice attachment context')});
    await page.evaluate(() => exampleProvider.emitVoice({type:'transcript',utteranceId:'browser-voice-turn',text:'Use the attached brief.',final:true}));
    await page.waitForFunction(() => document.querySelector('#events').textContent.includes('voice context · files 1'));
    assert.equal(await frame.evaluate(() => SavantInlineVoice.inspect().active), true);
    assert.equal(await frame.evaluate(() => SavantChat.getCurrent().messages.at(-1).files[0].name), 'voice-brief.txt');
    await page.evaluate(() => exampleProvider.emitVoice({type:'complete'})); await pause();
    await button('End voice').click(); await pause();
    checks.push('Final voice turn uploads its attachment and sends context without ending voice');

    await button('Chat options').click();
    await frame.getByText('Memory', {exact: true}).click();
    await button('Add memory').click();
    await frame.locator('dialog [name="title"]').fill('QA memory');
    await frame.locator('dialog [name="text"]').fill('Use clear, specific language.');
    await button('Save memory').click();
    await frame.getByText('QA memory', {exact: true}).click();
    await button('Pause use').click(); await pause();
    await button('Resume use').click(); await pause();
    assert(await button('Pause use').count());
    await button('Close').click();
    checks.push('Memory load, save, detail, pause and resume');

    await frame.locator('#input-files').setInputFiles({name:'context.txt',mimeType:'text/plain',buffer:Buffer.from('Useful context')});
    await frame.locator('#input-message').fill('Review the attached context');
    assert.equal(await frame.locator('[data-input-mode="Dictation"]').isDisabled(), true);
    await button('Send message').click();
    await page.waitForFunction(() => document.querySelector('#events').textContent.includes('files 1'));
    await page.waitForFunction(() => document.querySelector('#events').textContent.startsWith('complete'));
    assert.equal(await frame.locator('[data-input-mode="Dictation"]').isDisabled(), true);
    checks.push('File bytes uploaded and attachment descriptor submitted');
    checks.push('Unsupported dictation stays disabled through typing and busy-state refresh');

    await page.locator('#slow').click();
    await frame.locator('#input-message').fill('A slower request');
    await button('Send message').click();
    await page.waitForTimeout(900);
    const oldId = await frame.evaluate(() => SavantChat.getCurrent().id);
    await page.locator('#prospects').click(); await pause();
    const fresh = await frame.evaluate(() => ({id:SavantChat.getCurrent().id,count:SavantChat.getCurrent().messages.length}));
    assert.notEqual(fresh.id, oldId); assert.equal(fresh.count, 0);
    await page.waitForTimeout(1200);
    assert.equal(await frame.evaluate(() => SavantChat.getCurrent().messages.length), 0);
    await page.locator('#search').click(); await pause();
    assert.equal(await frame.evaluate(() => SavantChat.getCurrent().id), oldId);
    checks.push('Context switch cancels old work, rejects late output and restores the previous chat');
    assert.deepEqual(errors, []);
    if (process.env.SAVANT_SCREENSHOT) await page.screenshot({path:process.env.SAVANT_SCREENSHOT,fullPage:true});
    console.log(JSON.stringify({passed:checks, pageErrors:errors}, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

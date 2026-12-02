/* Standalone local authorization preview. No requests or real provider authentication. */
(function () {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const request = new URLSearchParams(location.search).get('request');
  const storageKey = 'sprouts.linkedin-connect.v1:' + request;
  let connection, method = 'credentials', connecting = false;
  const panels = ['credentialsPanel','cookiesPanel','verificationPanel','connectionProgress','connectionUnavailable'];
  const show = id => panels.forEach(panel => {$('#'+panel).hidden = panel !== id;});
  const error = (form, message) => {form.querySelector('[data-error]').textContent = message;};
  function unavailable(message) {
    $('.li-connect-tabs').hidden = true;
    $('#connectionTitle').textContent = 'Connect LinkedIn';
    $('#connectionUnavailableMessage').textContent = message;
    show('connectionUnavailable');
  }
  try {
    connection = JSON.parse(sessionStorage.getItem(storageKey));
    const age = Date.now() - connection.createdAt;
    const returnTo = new URL(connection.returnTo,location.href);
    if (connection.id !== request || !connection.seatId || !connection.stateKey?.startsWith('sprouts-campaigns-v2:') || !Number.isFinite(age) || age < 0 || age > 30*60*1000 || returnTo.origin !== location.origin) throw Error();
    $('#returnToSprouts').href = returnTo.href;
    $('#connectionTitle').textContent = connection.reconnect ? 'Reconnect LinkedIn' : 'Connect LinkedIn';
  } catch {
    connection = null;
    unavailable('Start from Sprouts to connect your account.');
  }
  function setMethod(next, focus = false) {
    method = next;
    $('.li-connect-tabs').hidden = false;
    for (const name of ['credentials','cookies']) {
      const tab = $('#'+name+'Tab'), selected = name === method;
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    $('#connectionTitle').textContent = connection?.reconnect ? 'Reconnect LinkedIn' : 'Connect LinkedIn';
    show(method+'Panel');
    if (focus) $('#'+method+'Tab').focus();
  }
  for (const name of ['credentials','cookies']) $('#'+name+'Tab').addEventListener('click',()=>setMethod(name));
  $('.li-connect-tabs').addEventListener('keydown',event=>{
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    setMethod(event.key==='Home'?'credentials':event.key==='End'?'cookies':method==='credentials'?'cookies':'credentials',true);
  });
  $('#credentialsForm').addEventListener('submit',event=>{
    event.preventDefault();
    if (!connection || connecting) return;
    const email = $('#linkedinEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {error(event.currentTarget,'Enter a valid email address.');$('#linkedinEmail').focus();return;}
    if ($('#linkedinPassword').value.length < 6) {error(event.currentTarget,'Enter at least 6 characters for the preview.');$('#linkedinPassword').focus();return;}
    error(event.currentTarget,'');
    $('#verificationEmail').textContent = email;
    $('#linkedinPassword').value = '';
    $('.li-connect-tabs').hidden = true;
    $('#connectionTitle').textContent = 'Verify your account';
    show('verificationPanel');
    $('#verificationCode').focus();
  });
  $('#verificationBack').addEventListener('click',()=>{setMethod('credentials');$('#linkedinPassword').focus();});
  $('#verificationForm').addEventListener('submit',event=>{
    event.preventDefault();
    if ($('#verificationCode').value !== '123456') {error(event.currentTarget,'Enter the preview code 123456.');return;}
    complete();
  });
  $('#cookiesForm').addEventListener('submit',event=>{
    event.preventDefault();
    if (!$('#classicCookie').value.trim()) {error(event.currentTarget,'Enter the classic cookie (li_at).');$('#classicCookie').focus();return;}
    complete();
  });
  $('#extensionConnect').addEventListener('click',()=>{
    $('#classicCookie').value = 'demo_li_at_linkedin_session';
    $('#navigatorCookie').value = 'demo_li_a_sales_navigator_session';
    error($('#cookiesForm'),'');
    $('#extensionStatus').hidden = false;
    $('#extensionStatus').textContent = 'Sample session added';
  });
  $('#returnToSprouts').addEventListener('click',()=>{if(connection)try{sessionStorage.removeItem(storageKey);}catch{}});
  function complete() {
    if (!connection || connecting) return;
    connecting = true;
    $('.li-connect-tabs').hidden = true;
    $('#connectionTitle').textContent = 'Connecting LinkedIn';
    show('connectionProgress');
    // Keep passwords, session cookies, email and verification codes out of saved state.
    for (const id of ['linkedinEmail','linkedinPassword','classicCookie','navigatorCookie','verificationCode']) $('#'+id).value = '';
    setTimeout(()=>{
      try {
        if (Date.now()-connection.createdAt > 30*60*1000) throw Error('This connection expired. Start again from Sprouts.');
        const db = JSON.parse(localStorage.getItem(connection.stateKey));
        if (db?.version !== 1 || !Array.isArray(db.campaigns) || !Array.isArray(db.mailboxes)) throw Error('Account settings could not be read. Return to Sprouts and try again.');
        const seat = window.SproutsCampaignSettingsModel.completeLinkedinConnection(db,connection);
        localStorage.setItem(connection.stateKey,JSON.stringify(db));
        sessionStorage.removeItem(storageKey);
        const destination = new URL(connection.returnTo,location.href);
        destination.searchParams.set('campaignAccount',seat.id);
        location.replace(destination.href);
      } catch (err) {
        connecting = false;
        unavailable(err instanceof Error ? err.message : 'Could not save the connection. Try again from Sprouts.');
      }
    },450);
  }
})();

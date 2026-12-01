(() => {
  if(window.accountSurface?.allows('owner')===false){document.querySelector('.header-owner')?.remove();return;}
  const root = document.querySelector('.header-owner');
  if (!root) return;
  const owners = [
    ['Kartikay D.', 'Account owner', null],
    ['Rhea M.', 'Account owner', null],
    ['Aditi S.', 'Account owner', null],
    ['You', 'Account owner', '../assets/avatars/rebecca-hall.png'],
    ['Ananya R.', 'Account Executive', '../assets/avatars/aria-novak.png'],
    ['Marcus L.', 'Account Executive', '../assets/avatars/marco-ferrari.png'],
    ['Priya S.', 'Account Executive', '../assets/avatars/priya-sharma.png'],
    ['Unassigned', 'No account owner', null]
  ];
  let shared;
  try { shared = window.parent.SproutsAccountContext; } catch (_) {}
  let company='Philips';
  const record = shared?.get(company);
  let selected = owners.findIndex(o => o[0] === record?.owner);
  if (selected < 0) selected = owners.length - 1;
  const avatar = owner => `<span class="owner-avatar">${owner[2] ? `<img src="${owner[2]}" alt="">` : icon('team')}</span>`;
  root.className = 'owner-picker';
  root.innerHTML = `<button type="button" class="owner-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="owner-options"></button><div class="owner-popover" hidden><div class="owner-menu-label" id="owner-menu-label">Assign account owner</div><div id="owner-options" role="listbox" aria-labelledby="owner-menu-label">${owners.map((o, i) => `<button type="button" role="option" data-owner="${i}" aria-selected="false" tabindex="-1">${avatar(o)}<span class="owner-option-copy"><strong>${o[0]}</strong><small>${o[1]}</small></span><img class="owner-check" src="../assets/central-icons/filters/check.svg" alt=""></button>`).join('')}</div></div>`;
  const trigger = root.querySelector('.owner-trigger');
  const popover = root.querySelector('.owner-popover');
  const options = [...root.querySelectorAll('[role="option"]')];
  function fallbackImages() { root.querySelectorAll('.owner-avatar img').forEach(img => img.addEventListener('error', () => { img.parentElement.innerHTML = icon('personal'); }, {once: true})); }
  function update() {
    const owner = owners[selected];
    trigger.innerHTML = `${avatar(owner)}<span class="owner-trigger-copy"><span><strong>${owner[0]}</strong></span><small>${owner[1]}</small></span><img class="owner-chevron" src="../assets/central-icons/filters/down.svg" alt="">`;
    trigger.setAttribute('aria-label', `Account owner: ${owner[0]}`);
    options.forEach((option, i) => option.setAttribute('aria-selected', String(i === selected)));
    fallbackImages();
  }
  function close(restoreFocus = false) { popover.hidden = true; trigger.setAttribute('aria-expanded', 'false'); if (restoreFocus) trigger.focus(); }
  function open() { popover.hidden = false; trigger.setAttribute('aria-expanded', 'true'); options[selected].focus(); }
  trigger.addEventListener('click', () => popover.hidden ? open() : close());
  trigger.addEventListener('keydown', e => { if (['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); open(); } });
  options.forEach((option, i) => {
    option.addEventListener('click', () => { if (!shared?.setOwner(company, owners[i][0])) return; selected = i; update(); close(true); document.querySelector('#toast').textContent = `Account owner: ${owners[i][0]}`; });
    option.addEventListener('keydown', e => {
      let next;
      if (e.key === 'ArrowDown') next = (i + 1) % options.length;
      if (e.key === 'ArrowUp') next = (i - 1 + options.length) % options.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = options.length - 1;
      if (next !== undefined) { e.preventDefault(); options[next].focus(); }
    });
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && !popover.hidden) { e.preventDefault(); close(true); } });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) close(); });
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) close(); });
  window.syncIntelligenceOwner=name=>{company=name;close();const record=shared?.get(name);selected=owners.findIndex(o=>o[0]===record?.owner);if(selected<0)selected=owners.length-1;update();};
  update();
  if (!shared) { trigger.disabled = true; trigger.title = 'Open this account from the workspace to assign its owner.'; }
})();

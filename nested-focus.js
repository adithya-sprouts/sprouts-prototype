/* Keep keyboard traversal within the long configuration drawers. */
document.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const dialog=event.target.closest?.('.overview-fields-dialog[open],.account-tab-panel[open],.nested-fields-drawer[open]');
  if(!dialog)return;
  const controls=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length&&!el.hidden);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
});

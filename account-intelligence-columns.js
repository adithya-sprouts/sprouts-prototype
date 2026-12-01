/* Account Intelligence adapter for the existing Global Search / Prospects
 * ColumnStudio. No separate editor, menu stylesheet or table-reorder UI. */
(() => {
  const storageKey='sprouts:intelligence:column-preferences:v1';
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};}catch{}
  const ids=new Map(Object.entries(saved.ids||{}).filter(([,id])=>Number.isSafeInteger(id)&&id>0));
  let sequence=Math.max(0,...ids.values());
  const entity=()=>PAPER_AI.ai4View==='contacts'?'contacts':'accounts';
  const fields=view=>view==='contacts'?PAI_AI4_CONTACT_COLUMNS:PAI_AI4_ACCOUNT_COLUMNS;
  const hidden=view=>view==='contacts'?PAPER_AI.ai4HiddenContacts:PAPER_AI.ai4HiddenAccounts;
  for(const view of ['accounts','contacts']){
    if(Array.isArray(saved[view]))for(const key of saved[view])if(typeof key==='string')hidden(view).add(key);
  }
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify({ids:Object.fromEntries(ids),accounts:[...hidden('accounts')],contacts:[...hidden('contacts')]}));}catch{}
  }
  function record(row,view=entity()){
    const identity=JSON.stringify([view,row.account||'',row.domain||'',row.name]);
    if(!ids.has(identity)){ids.set(identity,++sequence);persist();}
    const accountName=view==='contacts'?row.account:row.name;
    const known=[PHILIPS_ACCOUNT,...ACCTS].find(a=>a.name.toLowerCase()===accountName.toLowerCase());
    return {...(view==='accounts'?known||{}:{}),...row,id:ids.get(identity),sourceId:known?.id,
      ...(view==='contacts'&&known?{acct:known.id}:{}),fit:parseFloat(row.fit)||0};
  }
  function rows(view=entity()){
    const source=view===entity()?paiAI4Visible():view==='contacts'?PAI_AI4_CONTACTS:PAI_AI4_ACCOUNTS;
    return source.map(row=>record(row,view));
  }
  function count(){
    const view=entity(),base=fields(view).filter(([key])=>!hidden(view).has(key)).length;
    return base+2+(window.ColumnStudio?.visible().length||0);
  }
  function syncCount(){const badge=document.querySelector('#paiAI4Columns .badge');if(badge)badge.textContent=count();}
  function appendColumns(){
    const table=document.getElementById('paiAI4Table');
    if(!table||S.module!=='intelligence')return;
    const columns=ColumnStudio.visible(),list=rows(),head=table.querySelector('thead tr');
    if(head)head.insertAdjacentHTML('beforeend',columns.map(ColumnStudio.header).join(''));
    [...table.querySelectorAll('tbody tr')].forEach((tr,index)=>{
      const empty=tr.querySelector('td[colspan]');
      if(empty){empty.colSpan=head?.children.length||1;return;}
      if(list[index])tr.insertAdjacentHTML('beforeend',columns.map(column=>ColumnStudio.cell(column,list[index])).join(''));
    });
    syncCount();persist();
  }
  function customMenu(){
    return ColumnStudio.list().map(column=>`<button class="switchrow" role="switch" aria-checked="${!hidden(entity()).has(column.key)}" onclick="paiAI4ToggleColumn('${column.key}',event)">${ic(column.mode==='ai'?'sparkle':'columns','ic sm')} ${esc(column.name)}<span class="sw ${hidden(entity()).has(column.key)?'':'on'}"></span></button>`).join('');
  }
  ColumnStudio.registerContext('intelligence',{
    entity,fields,hidden,rows,tableId:'paiAI4Table',setEntity:view=>{PAPER_AI.ai4View=view;},
    selection:view=>new Set((window.AccountPortfolioActions?.selected?.(view)||[]).map(row=>record(row,view).id)),
    render:()=>paperAI4RenderTable(),
    avatar:row=>entity()==='contacts'?contactAva(row):paiAI4Logo(row)
  });
  window.AccountIntelColumns={record,rows,count,syncCount,persist,customMenu};
  const renderTable=paperAI4RenderTable;
  paperAI4RenderTable=function(...args){renderTable(...args);appendColumns();};
  // The restored route can render before this late adapter loads its preferences.
  if(document.getElementById('paiAI4Table')&&S.module==='intelligence')paperAI4RenderTable();
})();

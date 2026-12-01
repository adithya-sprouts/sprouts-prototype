(()=>{
 const items=SavantDemoCatalog.items,$=id=>document.getElementById(id),frame=$('demo-panel'),symbols={Work:'↗',Decisions:'?',Evidence:'“',Input:'⌁',Context:'+'};
 let selected=items[0],group='All',ready=false;
 const announce=text=>$('canvas-status').textContent=text;
 function renderList(){
   const query=$('widget-search').value.toLowerCase(),filtered=items.filter(i=>(group==='All'||i.group===group)&&(i.title+' '+i.description+' '+i.aliases.join(' ')).toLowerCase().includes(query));
   $('widget-list').replaceChildren();filtered.forEach(item=>{const button=document.createElement('button');button.className='widget-item';button.setAttribute('aria-current',String(item.id===selected.id));button.innerHTML=`<span class="item-icon" aria-hidden="true">${SavantLucide[item.glyph]||SavantLucide['sparkles']||symbols[item.group]}</span><span>${item.title}</span><small>↗</small>`;button.addEventListener('click',()=>select(item));$('widget-list').append(button);});
   if(!filtered.length)$('widget-list').innerHTML='<p class="empty-results">No matching widgets.</p>';
   $('widget-count').textContent=filtered.length+' widgets';
 }
 function select(item){selected=item;$('mobile-title').textContent=item.title;$('demo-group').textContent=item.group.toUpperCase();$('demo-index').textContent=String(items.indexOf(item)+1).padStart(2,'0')+' / '+items.length;$('demo-symbol').innerHTML=SavantLucide[item.glyph]||SavantLucide['sparkles']||symbols[item.group];$('demo-title').textContent=item.title;$('demo-description').textContent=item.description;$('demo-command').textContent=item.prompt;$('demo-tip').textContent=item.tip;renderList();}
 const nav=document.querySelector('.filters');['All','Input','Work','Decisions','Evidence','Context'].forEach(label=>{const button=document.createElement('button');button.textContent=label;button.setAttribute('aria-pressed',String(group===label));button.addEventListener('click',()=>{group=label;nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));renderList();});nav.append(button);});
 $('widget-search').addEventListener('input',renderList);
 $('run-demo').addEventListener('click',()=>{if(!ready)return;frame.contentWindow.postMessage({type:'savant-demo-run',id:selected.id},location.origin);announce(selected.title+' launched in Savant.');});
 $('mobile-run').addEventListener('click',()=>$('run-demo').click());
 $('reset-demo').addEventListener('click',()=>{frame.contentWindow.postMessage({type:'savant-demo-reset'},location.origin);announce('A new demo chat is ready.');});
 $('copy-command').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(selected.prompt);announce('Command copied.');$('copy-command').textContent='Copied';setTimeout(()=>$('copy-command').textContent='Copy',1200);}catch(_){announce('Select the command text to copy it.');}});
 window.addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==frame.contentWindow)return;if(event.data?.type==='savant-demo-ready'){ready=true;$('mobile-run').disabled=false;$('run-demo').disabled=false;$('reset-demo').disabled=false;$('run-demo').firstElementChild.textContent='Run in Savant';}if(event.data?.type==='savant-demo-selected'){const item=items.find(i=>i.id===event.data.id);if(item)select(item);}});
 document.addEventListener('keydown',event=>{if(event.key==='/'&&!event.target.matches('input,textarea')){event.preventDefault();$('widget-search').focus();}});
 select(selected);
})();

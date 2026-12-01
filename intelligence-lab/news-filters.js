/* One date window for the merged news feed and its native social workspace. */
state.newsDays=90;
function accountNewsDate(value){const dotted=String(value||'').match(/^(\d{2})\.(\d{2})\.(\d{4})$/);return dotted?Date.UTC(+dotted[3],+dotted[2]-1,+dotted[1]):Date.parse(value);}
function accountNewsWithin(date,days=state.newsDays){if(!days)return true;const stamp=accountNewsDate(date),now=Date.now();return Number.isFinite(stamp)&&stamp<=now&&stamp>=now-days*86400000;}
function accountNewsCategory(record){const text=[record.title,record.category,record.label].filter(Boolean).join(' ');if(/funding|fundrais|\bround\b|\bgrant\b|research award|\$33\.7M/i.test(text))return 'Funding';if(/partner|collaborat|alliance|managed AI services deal/i.test(text))return 'Partnerships';return record.category||'Other';}
function accountNewsFilterRows(rows){return rows.filter(r=>accountNewsWithin(r.date)&&(state.newsCategory==='All'||accountNewsCategory(r)===state.newsCategory));}

const accountNewsCategories=['All','Funding','Partnerships','Products','Innovation','Financial','Leadership','Expansion','Other'];
const accountNewsWindows=[[30,'Last 30 days'],[90,'Last 90 days'],[180,'Last 180 days'],[365,'Last year'],[0,'All available']];
function accountNewsFilterControls(){return `<div class="news-filter-controls"><button type="button" class="news-filter-trigger" aria-label="News category" aria-haspopup="menu" aria-expanded="false" data-news-menu="category"><span>${esc(state.newsCategory)}</span>${icon('chevron')}</button><button type="button" class="news-filter-trigger" aria-label="News and social time range" aria-haspopup="menu" aria-expanded="false" data-news-menu="window"><span>${accountNewsWindows.find(([n])=>n===state.newsDays)[1]}</span>${icon('chevron')}</button></div>`;}
function syncAccountNewsWindow(){const frame=document.querySelector('iframe[data-company-section="news"]');const win=frame?.contentWindow;if(win?.paperAISetNewsDuration)win.paperAISetNewsDuration(state.newsDays);}
let newsMenuCleanup;
function openAccountNewsMenu(trigger){
 const host=window.parent;
 if(typeof host.popover!=='function')return;
 if(trigger.getAttribute('aria-expanded')==='true'){newsMenuCleanup?.(true);return;}
 newsMenuCleanup?.();
 const kind=trigger.dataset.newsMenu,values=kind==='category'?accountNewsCategories.map(x=>[x,x]):accountNewsWindows;
 const selected=kind==='category'?state.newsCategory:state.newsDays;
 const rect=trigger.getBoundingClientRect(),frameRect=window.frameElement.getBoundingClientRect();
 const anchor=host.document.createElement('span');anchor.style.cssText=`position:fixed;pointer-events:none;left:${rect.left+frameRect.left}px;top:${rect.top+frameRect.top}px;width:${rect.width}px;height:${rect.height}px`;host.document.body.append(anchor);
 host.popover(anchor,`<div class="pop-head">${kind==='category'?'News category':'News & social activity'}</div><div role="menu" aria-label="${kind==='category'?'News category':'News and social time range'}">${values.map(([value,label],i)=>`<button type="button" class="pop-item ${value===selected?'on':''}" role="menuitemradio" aria-checked="${value===selected}" data-news-option="${i}"><span>${esc(label)}</span><span class="rt">${value===selected?'<svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m5 12 4 4L19 6"/></svg>':''}</span></button>`).join('')}</div>`,240);
 const menu=host.document.querySelector('#popRoot .pop');trigger.setAttribute('aria-expanded','true');
 const cleanup=(focus=false)=>{observer.disconnect();anchor.remove();trigger.setAttribute('aria-expanded','false');host.closePop();newsMenuCleanup=null;if(focus&&trigger.isConnected)trigger.focus({preventScroll:true});};
 const observer=new MutationObserver(()=>{if(!menu.isConnected){observer.disconnect();anchor.remove();trigger.setAttribute('aria-expanded','false');newsMenuCleanup=null;}});observer.observe(host.document.getElementById('popRoot'),{childList:true});newsMenuCleanup=cleanup;
 const options=[...menu.querySelectorAll('[data-news-option]')];
 options.forEach((button,i)=>button.onclick=()=>{const value=values[i][0];if(kind==='category')state.newsCategory=value;else state.newsDays=value;state.limit=12;renderList();if(kind==='window')syncAccountNewsWindow();trigger.querySelector('span').textContent=values[i][1];cleanup(true);});
 menu.addEventListener('keydown',event=>{const i=options.indexOf(host.document.activeElement);if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();cleanup(true);}else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();options[event.key==='Home'?0:event.key==='End'?options.length-1:(i+(event.key==='ArrowDown'?1:-1)+options.length)%options.length].focus({preventScroll:true});}else if(event.key==='Tab')cleanup();},true);
 options[Math.max(0,values.findIndex(([v])=>v===selected))].focus({preventScroll:true});
}
document.addEventListener('click',event=>{const trigger=event.target.closest('[data-news-menu]');if(trigger)openAccountNewsMenu(trigger);else newsMenuCleanup?.();});
document.addEventListener('scroll',()=>newsMenuCleanup?.(),true);
window.addEventListener('pagehide',()=>newsMenuCleanup?.());

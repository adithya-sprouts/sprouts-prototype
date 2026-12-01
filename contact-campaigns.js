/* Contact-level campaign history uses the same journey as Campaigns > People. */
(function(host){
  'use strict';
  const E=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon=name=>ic(name,'ic sm');
  let scope=null,revision=0,recordings=new Map(),loading=new WeakSet();
  const urls=new Set();
  function release(){
    revision++;
    scope?.querySelectorAll('audio').forEach(player=>player.pause());
    urls.forEach(url=>URL.revokeObjectURL(url));urls.clear();scope=null;
  }
  function render(person){
    release();recordings=new Map();loading=new WeakSet();
    const campaigns=host.SproutsCampaigns.contactCampaignJourneys(person);
    for(const campaign of campaigns)for(const recording of campaign.recordings)recordings.set(campaign.id+':'+recording.key,recording.plan);
    const cards=campaigns.map(campaign=>`<details class="pc-campaign" data-contact-campaign="${E(campaign.id)}"><summary><span class="pc-campaign-icon">${icon('send')}</span><span class="pc-campaign-copy"><strong>${E(campaign.name)}</strong><small>${campaign.total} ${campaign.total===1?'step':'steps'} · ${campaign.completed} of ${campaign.total} completed</small></span><span class="pc-campaign-status" data-status="${E(campaign.status.toLowerCase())}">${E(campaign.status)}</span>${icon('chevD')}</summary><div class="pc-campaign-body"><div class="pc-campaign-context"><span>Contact status <strong>${E(campaign.state)}</strong></span><span>${campaign.lastAt?`Last activity <time datetime="${E(campaign.lastAt)}">${E(host.SproutsCampaignPeople.absolute(campaign.lastAt))}</time>`:'No activity yet'}</span></div>${campaign.journey}</div></details>`).join('');
    return `<section class="pc-campaigns" aria-label="Campaigns for ${E(person.name)}">${cards?`<div class="pc-campaign-list">${cards}</div>`:`<div class="pc-campaigns-empty">${icon('send')}<h4>No campaigns yet</h4><p>${E(person.name)} isn’t enrolled in any campaigns.</p></div>`}</section>`;
  }
  async function hydrate(campaign){
    const version=revision;
    for(const player of campaign.querySelectorAll('audio[data-people-audio]:not([src])')){
      const plan=recordings.get(campaign.dataset.contactCampaign+':'+player.dataset.peopleAudio);
      if(!plan||loading.has(player))continue;loading.add(player);
      try{
        const blob=await host.SproutsCampaignPeople.captureAudio(plan);
        if(version!==revision||!player.isConnected)return;
        const url=URL.createObjectURL(blob);urls.add(url);player.src=url;
      }catch{
        if(version!==revision||!player.isConnected)return;
        const note=document.createElement('p');note.className='cp-people-quiet';note.textContent='Recording unavailable.';player.replaceWith(note);
      }
    }
  }
  document.addEventListener('toggle',event=>{
    const detail=event.target;if(detail.tagName!=='DETAILS'||!detail.closest('.pc-campaigns'))return;
    if(!detail.open)detail.querySelectorAll('audio').forEach(player=>player.pause());
    else if(detail.matches('.pc-campaign'))hydrate(detail);
  },true);
  document.addEventListener('play',event=>{
    if(event.target.tagName!=='AUDIO'||!event.target.closest('.pc-campaigns'))return;
    scope?.querySelectorAll('audio').forEach(player=>{if(player!==event.target)player.pause();});
  },true);
  const observer=new MutationObserver(()=>{
    if(scope&&!scope.isConnected)release();
    scope=document.querySelector('.pc-campaigns');
  });
  observer.observe(document.getElementById('overlays'),{childList:true,subtree:true});
  host.SproutsContactCampaigns={render};
})(window);

/* Scoped Competition workspace. Existing account navigation owns routing. */
(() => {
 const base=new URL('competition/integrated/',document.currentScript.src);
 const chosen='new';
 let snapshot=null,scriptPromise=null,activeDispose=null;
 const script=name=>new Promise((resolve,reject)=>{const node=document.createElement('script');node.src=new URL(name,base);node.onload=resolve;node.onerror=()=>{node.remove();reject(new Error(name));};document.head.append(node);});
 const scripts=()=>scriptPromise||=(async()=>{await script('ds/gs/icons.js');await script('new/records.js');await script('new/curation.js');})().catch(e=>{scriptPromise=null;throw e;});
 window.mountPhilipsCompetition=routeRoot=>{
   activeDispose?.();
   const workspace=document.createElement('section');workspace.className='competition-integrated';workspace.setAttribute('aria-label','Competition');
   const view=document.createElement('div');view.setAttribute('aria-busy','true');view.innerHTML='<p class="intelligence-loading" role="status">Loading competition…</p>';workspace.append(view);routeRoot.replaceChildren(workspace);
   let disposed=false,mounted=null,sequence=0;const styles=[];
   function theme(){workspace.dataset.competitionTheme=document.documentElement.dataset.theme==='dark'?'dark':'light';}
   theme();const observer=new MutationObserver(theme);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
   const css=name=>new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(name,base);link.dataset.competitionStyle=name;link.onload=()=>resolve(link);link.onerror=()=>reject(new Error(name));styles.push(link);document.head.append(link);});
   const ready=Promise.all([scripts(),...['ds/tokens.css','ds/typography.css','ds/fonts.css','ds/gs/tokens.css','ds/gs/controls.css','ds/gs/overlays.css','ds/gs/filters.css','integration.css'].map(css)]);
   let variantLink=null;
   function save(){if(mounted){snapshot=window.CompetitionVariants[mounted].snapshot();window.CompetitionVariants[mounted].cleanup();mounted=null;}}
   async function show(version){
     const ticket=++sequence;
     try{
       await ready;if(disposed||ticket!==sequence)return;
       const next=await css(version+'/curation.css');
       if(disposed||ticket!==sequence){next.remove();return;}
       save();variantLink?.remove();variantLink=next;
       view.className='';view.replaceChildren();window.CompetitionVariants[version].mount(view,snapshot);mounted=version;view.setAttribute('aria-busy','false');
     }catch(error){if(disposed||ticket!==sequence)return;view.setAttribute('aria-busy','false');view.replaceChildren();const p=document.createElement('p');p.textContent='Competition could not be loaded.';const retry=document.createElement('button');retry.textContent='Try again';retry.className='outline';retry.onclick=()=>location.reload();view.append(p,retry);console.error('Competition integration:',error);}
   }
   const dispose=()=>{if(disposed)return;disposed=true;sequence++;save();observer.disconnect();styles.forEach(n=>n.remove());if(activeDispose===dispose)activeDispose=null;};
   activeDispose=dispose;show(chosen);return dispose;
 };
})();

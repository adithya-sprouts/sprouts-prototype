/* What's new uses the already-running app's renderer and records. A shadow
   boundary replaces the old iframe's CSS isolation, not a second app/runtime. */
(() => {
  if (window.top !== window.self) return;
  let presentation;
  function cssText(sheet) {
    try {
      return [...sheet.cssRules].map(rule => rule.styleSheet ? cssText(rule.styleSheet) : rule.cssText).join('\n')
        .replace(/url\((['"]?)([^)'"\s]+)\1\)/g, (all, quote, url) => url.startsWith('#') ? all : `url("${new URL(url, sheet.href || document.baseURI).href}")`)
        .replace(/:root\b|\bhtml(?=[\s.#[:>,{])/g, '.direct-briefing-theme');
    } catch (error) {
      // Cross-origin font CSS is already loaded by both documents.
      if (error.name !== 'SecurityError') throw error;
      return '';
    }
  }
  window.SproutsDirectBriefing = {
    mount(host, navigate) {
      const doc = host.ownerDocument, shell = doc.defaultView;
      const shadow = host.attachShadow({mode:'open'});
      presentation ||= [...document.styleSheets].filter(sheet => !sheet.disabled).map(cssText).join('\n');
      const shared = ['direct-briefing-workspace-style','global-search-components-style'].map(id => cssText(doc.getElementById(id).sheet)).join('\n');
      const style = doc.createElement('style');
      style.textContent = presentation + '\n' + shared + `
        :host{display:block;min-width:0;padding-top:20px}
        .direct-briefing-theme{display:block;height:auto!important;min-height:0!important;overflow:visible!important;background:var(--canvas)!important}
        #app,.pai-page,.pai-body,.pai-body-inner{display:block!important;width:100%!important;min-width:0!important;max-width:none!important;height:auto!important;min-height:0!important;overflow:visible!important;padding:0!important;margin:0!important;background:var(--canvas)!important}
        .pai-body-inner{padding-bottom:24px!important}
        .direct-briefing-menu{position:absolute;z-index:20;width:188px;max-width:100%;padding:6px;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-pop)}
      `;
      const theme = doc.createElement('div');
      theme.className = 'direct-briefing-theme account-workspace gs-ui';
      theme.dataset.workspace = 'briefing';
      theme.innerHTML = '<div id="app"><main class="pai-page pai2-page"><section class="pai-body"><div class="pai-body-inner"></div></section></main></div>';
      const content = theme.querySelector('.pai-body-inner');
      shadow.append(style, theme);
      let menu, menuTrigger, overlayTrigger, overlayWrap, disposed = false;
      const overlays = document.getElementById('overlays');
      const frame = shell.frameElement;
      let priorInert = false;
      const syncTheme = () => {theme.dataset.theme = doc.documentElement.dataset.theme || 'light'; if(overlayWrap)overlayWrap.dataset.theme=theme.dataset.theme;};
      syncTheme();
      const themeObserver = new MutationObserver(syncTheme);
      themeObserver.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme']});
      function bind(root) {
        root.querySelectorAll('[src],[href]').forEach(node => ['src','href'].forEach(attr => {
          const value=node.getAttribute(attr);if(value&&!value.startsWith('#'))node.setAttribute(attr,new URL(value,document.baseURI).href);
        }));
        root.querySelectorAll('[onclick]').forEach(button => {
          const action=button.getAttribute('onclick');button.removeAttribute('onclick');
          button.addEventListener('click',event=>{
            if(disposed||!host.isConnected)return;
            if(action==='paiWhatsWindowMenu(event)')return openWindow(event);
            const filter=action.match(/^paiSetWhatsChangeFilter\('([a-z]+)'\)$/);
            if(filter){PAPER_AI.whatsChangeFilter=filter[1];paiApplyWhatsFilters(content);bind(content);content.querySelector(`[data-change-filter="${PAPER_AI.whatsChangeFilter}"]`)?.focus({preventScroll:true});return;}
            const days=action.match(/^paiSetWhatsWindow\((1|7|30|90)\)$/);
            if(days){PAPER_AI.whatsWindowDays=Number(days[1]);closeMenu();render();content.querySelector('.pai-whats-window')?.focus({preventScroll:true});return;}
            const change=action.match(/^paiOpenWhatsNewChange\(([0-3])\)$/),engagement=action.match(/^paiOpenWhatsNewEngagement\(([12])\)$/);
            const callback=action==="paiOpenWhatsNewReply()"?paiOpenWhatsNewReply:change?()=>paiOpenWhatsNewChange(Number(change[1])):engagement?()=>paiOpenWhatsNewEngagement(Number(engagement[1])):null;
            if(callback){closeMenu();overlayTrigger=button;prepareOverlay();callback();syncOverlay();}
          });
        });
      }
      function render(){content.innerHTML=paperAIWhatsNew();bind(content);}
      function closeMenu(restore=false){menu?.remove();menu=null;menuTrigger?.setAttribute('aria-expanded','false');if(restore)menuTrigger?.focus({preventScroll:true});}
      function openWindow(event){
        if(menu){closeMenu(true);return;}
        menuTrigger=event.currentTarget;
        // Reuse the exact source menu markup; only its positioning owner changes.
        paiWhatsWindowMenu(event,(trigger,markup)=>{
          menu=doc.createElement('div');menu.className='pop direct-briefing-menu';menu.innerHTML=markup;theme.append(menu);bind(menu);
          const rect=trigger.getBoundingClientRect(),base=host.getBoundingClientRect();
          host.style.position='relative';menu.style.top=`${rect.bottom-base.top+6}px`;menu.style.right=`${Math.max(0,base.right-rect.right)}px`;
          trigger.setAttribute('aria-expanded','true');menu.querySelector('[aria-checked="true"]')?.focus({preventScroll:true});
        });
      }
      function prepareOverlay(){
        if(overlayWrap)return;
        overlayWrap=document.createElement('div');overlayWrap.className='direct-briefing-theme account-workspace gs-ui';overlayWrap.dataset.theme=theme.dataset.theme;
        const style=document.createElement('style');style.textContent=`@scope (.direct-briefing-theme) {${shared}}`;
        overlays.before(overlayWrap);overlayWrap.append(style,overlays);
        priorInert=frame.inert;frame.inert=true;
      }
      function releaseOverlay(){
        if(!overlayWrap)return;
        overlayWrap.before(overlays);overlayWrap.remove();overlayWrap=null;frame.inert=priorInert;
        if(!disposed&&overlayTrigger?.isConnected)overlayTrigger.focus({preventScroll:true});
      }
      function syncOverlay(){
        if(!overlayWrap)return;
        const dialog=overlays.querySelector('[role="dialog"]');
        if(!dialog){releaseOverlay();return;}
        if(!dialog.contains(document.activeElement))dialog.querySelector('button,input,[tabindex="0"]')?.focus({preventScroll:true});
      }
      const overlayObserver=new MutationObserver(syncOverlay);overlayObserver.observe(overlays,{childList:true,subtree:true});
      function overlayClick(event){
        if(!overlayWrap)return;
        const button=event.target.closest('[onclick]'),action=button?.getAttribute('onclick')||'';
        const route=action.match(/^closePaperAIOverlay\(\);paperAISetTab\('([a-z]+)'\)$/);
        if(route){event.preventDefault();event.stopImmediatePropagation();closePaperAIOverlay();releaseOverlay();navigate(route[1]);}
      }
      function overlayKey(event){
        if(!overlayWrap)return;
        if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closePaperAIOverlay();return;}
        if(event.key!=='Tab')return;
        const items=[...overlays.querySelectorAll('button,a[href],input,select,textarea,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
        const first=items[0],last=items.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }
      const outside=event=>{if(menu&&!event.composedPath().includes(menu)&&!event.composedPath().includes(menuTrigger))closeMenu();};
      function menuKey(event){
        if(!menu)return;
        if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeMenu(true);}
        else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
          event.preventDefault();const items=[...menu.querySelectorAll('button')],index=items.indexOf(shadow.activeElement);
          items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
        }else if(event.key==='Tab')closeMenu();
      }
      overlays.addEventListener('click',overlayClick,true);document.addEventListener('keydown',overlayKey,true);
      doc.addEventListener('pointerdown',outside,true);shadow.addEventListener('keydown',menuKey);
      render();
      return ()=>{disposed=true;closeMenu();if(overlayWrap)closePaperAIOverlay();releaseOverlay();themeObserver.disconnect();overlayObserver.disconnect();overlays.removeEventListener('click',overlayClick,true);document.removeEventListener('keydown',overlayKey,true);doc.removeEventListener('pointerdown',outside,true);};
    }
  };
})();

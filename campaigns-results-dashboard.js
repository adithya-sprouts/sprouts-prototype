/* Individual campaign Results. Layout preferences belong to this workspace, not the campaign data. */
(() => {
  'use strict';

  const sizes = {small:'Small', medium:'Medium', large:'Large'};
  const compact = ['small','medium','large'];
  const spacious = ['medium','large'];
  const catalog = {
    summary:{label:'Activity summary', description:'Sends, deliveries, replies, meetings and bounces', icon:'grid', size:'large', sizes:compact, source:'Recorded activity'},
    outcomes:{label:'Recorded outcomes', description:'Compare outreach outcomes on a shared scale', icon:'trend', size:'large', sizes:compact, source:'Recorded activity'},
    snapshot:{label:'Campaign snapshot', description:'Enrollment, reply rate, meetings and response time', icon:'pulse', size:'large', sizes:compact, source:'Historical diagnostics'},
    funnel:{label:'Conversion funnel', description:'Follow contacts from enrollment to a booked meeting', icon:'filter', size:'medium', sizes:compact, source:'Historical diagnostics'},
    channels:{label:'Channel performance', description:'Compare volume, opens and replies by channel', icon:'mail', size:'medium', sizes:spacious, source:'Historical diagnostics'},
    dropoff:{label:'Step drop-off', description:'See reach and reply rate across your sequence', icon:'trendDown', size:'large', sizes:spacious, source:'Historical diagnostics'},
    delivery:{label:'Delivery rates', description:'Track delivery, replies and bounce rates', icon:'target', size:'medium', sizes:compact, source:'Recorded activity', optional:true}
  };

  function defaults(available) {
    return available.filter(id => !catalog[id].optional).map(id => ({id,size:catalog[id].size}));
  }

  function normalize(layout, available) {
    if (!Array.isArray(layout)) return defaults(available);
    const seen = new Set();
    return layout.flatMap(entry => {
      const id = entry?.id;
      if (!available.includes(id) || seen.has(id)) return [];
      seen.add(id);
      return [{id,size:catalog[id].sizes.includes(entry.size) ? entry.size : catalog[id].size}];
    });
  }

  function button(icon, action, label, glyph, kind='ghost', attrs='') {
    return `<button type="button" class="btn ${kind} sm" data-results-action="${action}" ${attrs}>${icon(glyph)}${label}</button>`;
  }

  function render({widgets, empty, layout, E, icon}) {
    const visible = normalize(layout,Object.keys(widgets));
    const template = Object.entries(widgets).map(([id,body]) => {
      const entry = catalog[id];
      const choices = entry.sizes.map(size => `<button type="button" role="radio" aria-checked="false" data-results-action="size" data-size-value="${size}">${sizes[size]}</button>`).join('');
      const summary = id === 'summary';
      const title = `crd-title-${id}`;
      const header = summary
        ? `<header><h3 class="sr-only" id="${title}">${E(entry.label)}</h3><p class="cp-chart-description cpo-provenance">All recorded activity</p></header>`
        : `<header class="crd-widget-header">
          <span class="cpo-icon-well is-accent">${icon(entry.icon)}</span>
          <div><p class="crd-provenance">${E(entry.source)}</p><h3 id="${title}">${E(entry.label)}</h3></div>
        </header>`;
      return `<template data-results-template="${id}"><article class="crd-widget ${summary?'crd-metrics-widget':'cp-result-card'}" data-results-widget="${id}" aria-labelledby="${title}">
        ${header}
        <div class="crd-widget-body">${body}</div>
        <div class="crd-widget-tools" hidden>
          <div class="seg" role="radiogroup" aria-label="Size for ${E(entry.label)}">${choices}</div>
          <div class="crd-widget-actions">
            ${iconButton(icon,'earlier','Move '+entry.label+' earlier','chevU')}
            ${iconButton(icon,'later','Move '+entry.label+' later','chevD')}
            ${iconButton(icon,'remove','Remove '+entry.label,'minusCircle')}
          </div>
        </div>
      </article></template>`;
    }).join('');
    const gallery = Object.keys(widgets).map(id => {
      const {label, description, icon:glyph, source} = catalog[id];
      return `<li class="crd-gallery-item" data-results-option="${id}">
        <span class="cpo-icon-well is-accent">${icon(glyph)}</span>
        <div class="crd-gallery-copy"><strong>${E(label)}</strong><small>${E(description)}</small><small class="crd-provenance">${E(source)}</small></div>
        ${button(icon,'add','Add','plus','ghost',`data-widget-id="${id}" aria-label="Add ${E(label)}"`)}
        <span class="crd-added" hidden>${icon('check')} Added</span>
      </li>`;
    }).join('');
    return `<section class="cp-results cp-dashboard-page cpr-results crd-results" aria-labelledby="crd-title">
      <header class="cpo-overview-heading"><h2 id="crd-title">Results dashboard</h2>
        <div class="crd-toolbar">
          ${button(icon,'edit','Customize dashboard','settings','ghost','aria-pressed="false"')}
          ${button(icon,'reset','Restore default layout','undo','ghost','hidden')}
          ${button(icon,'gallery','Add widget','plus','ghost','hidden')}
          ${button(icon,'done','Done','check','primary','hidden')}
        </div>
      </header>
      <div class="crd-grid" data-layout="${E(JSON.stringify(visible))}"></div>
      <div class="crd-no-widgets cp-result-card" hidden><span class="cpo-icon-well is-accent">${icon('grid')}</span><strong>Your dashboard is empty</strong>${button(icon,'gallery','Add widget','plus')}</div>
      ${empty}
      <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-results-announcement></div>
      ${template}
      <dialog class="cp-dialog crd-gallery" aria-labelledby="crd-gallery-title">
        <div class="cp-dialog-inner">
          <header class="cp-dialog-head"><span class="cp-dialog-context-icon">${icon('grid')}</span><h2 class="cp-grow" id="crd-gallery-title">Add a widget</h2>${iconButton(icon,'dismiss','Close widget gallery','x')}</header>
          <div class="cp-dialog-body"><ul class="crd-gallery-list">${gallery}</ul></div>
          <footer class="cp-dialog-foot">${button(icon,'dismiss','Done','check')}</footer>
        </div>
      </dialog>
    </section>`;
  }

  function iconButton(icon, action, label, glyph) {
    return `<button type="button" class="cp-icon" data-results-action="${action}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
  }

  function mount(root, onSave) {
    const grid = root.querySelector('.crd-grid');
    const templates = new Map(Array.from(root.querySelectorAll('[data-results-template]'),
      template => [template.dataset.resultsTemplate,template.content]));
    const available = Array.from(templates.keys());
    let layout = normalize(JSON.parse(grid.dataset.layout),available);
    let editing = false;
    let galleryTrigger;
    const gallery = root.querySelector('.crd-gallery');
    const blank = root.querySelector('.crd-no-widgets');
    const announcements = root.querySelector('[data-results-announcement]');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const toolbar = root.querySelector('.crd-toolbar');
    const easing = 'cubic-bezier(.16,1,.3,1)';
    const trackedAnimations = new Set();
    const ghosts = new Set();
    const card = id => grid.querySelector(`[data-results-widget="${id}"]`);
    const actionButton = (action, within=toolbar) => within.querySelector(`[data-results-action="${action}"]`);
    const focus = node => node?.focus({preventScroll:true});

    function announce(message) {
      announcements.textContent = message;
    }

    function animation(node, frames, options) {
      const effect = node.animate(frames,options);
      trackedAnimations.add(effect);
      effect.finished.catch(() => {}).finally(() => trackedAnimations.delete(effect));
      return effect;
    }

    function cloneForExit(node, bounds) {
      const origin = grid.getBoundingClientRect();
      const clone = node.cloneNode(true);
      clone.removeAttribute('data-results-widget');
      clone.classList.add('crd-ghost');
      clone.inert = true;
      clone.setAttribute('aria-hidden','true');
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      Object.assign(clone.style,{
        left:`${bounds.left-origin.left}px`, top:`${bounds.top-origin.top}px`,
        width:`${bounds.width}px`, height:`${bounds.height}px`
      });
      ghosts.add(clone);
      grid.append(clone);
      return clone;
    }

    function updateCards() {
      const visible = new Set(layout.map(entry => entry.id));
      for (const node of grid.querySelectorAll('[data-results-widget]')) {
        if (!visible.has(node.dataset.resultsWidget)) node.remove();
      }
      layout.forEach(({id,size},index) => {
        const node = card(id) || templates.get(id).firstElementChild.cloneNode(true);
        const current = grid.querySelectorAll('[data-results-widget]')[index];
        if (node !== current) grid.insertBefore(node,current||null);
        node.dataset.size = size;
        node.querySelector('.crd-widget-tools').hidden = !editing;
        for (const radio of node.querySelectorAll('[role="radio"]')) {
          const selected = radio.dataset.sizeValue === size;
          radio.setAttribute('aria-checked',selected);
          radio.tabIndex = selected ? 0 : -1;
        }
        actionButton('earlier',node).disabled = index === 0;
        actionButton('later',node).disabled = index === layout.length-1;
      });
      grid.hidden = layout.length === 0 && ghosts.size === 0;
      blank.hidden = layout.length !== 0;
      for (const row of gallery.querySelectorAll('[data-results-option]')) {
        const present = visible.has(row.dataset.resultsOption);
        actionButton('add',row).hidden = present;
        row.querySelector('.crd-added').hidden = !present;
      }
    }

    function animateUpdate(change, {exitId,resizeId} = {}) {
      if (prefersReduced.matches || typeof Element.prototype.animate !== 'function') {
        change();
        return;
      }
      const before = new Map(Array.from(grid.querySelectorAll('[data-results-widget]'),
        el => [el.dataset.resultsWidget,el.getBoundingClientRect()]));
      for (const running of trackedAnimations) running.cancel();
      ghosts.forEach(ghost => ghost.remove());
      ghosts.clear();
      const exitNode = exitId && card(exitId);
      const exiting = exitNode && cloneForExit(exitNode,before.get(exitId));
      const resizeNode = resizeId && card(resizeId);
      const resizing = resizeNode && cloneForExit(resizeNode,before.get(resizeId));
      change();
      if (exiting) {
        animation(exiting,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.975)'}],
          {duration:180,easing:'cubic-bezier(.4,0,.2,1)'}).finished.catch(() => {}).finally(() => {
            exiting.remove();
            ghosts.delete(exiting);
            grid.hidden = layout.length === 0 && ghosts.size === 0;
          });
      }
      for (const node of grid.querySelectorAll('[data-results-widget]')) {
        const first = before.get(node.dataset.resultsWidget);
        const last = node.getBoundingClientRect();
        if (!first) {
          animation(node,[{opacity:0,transform:'translateY(8px) scale(.985)'},{opacity:1,transform:'none'}],
            {duration:280,easing});
          continue;
        }
        const x = first.left-last.left, y = first.top-last.top;
        if (Math.abs(x)>1 || Math.abs(y)>1) {
          animation(node,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:340,easing});
        }
        const right = Math.max(0,last.width-first.width);
        const bottom = Math.max(0,last.height-first.height);
        if (right>1 || bottom>1) {
          animation(node,[{clipPath:`inset(0 ${right}px ${bottom}px 0 round 12px)`},{clipPath:'inset(0 round 12px)'}],
            {duration:280,easing});
        }
        if (node.dataset.resultsWidget === resizeId && resizing) {
          const right = Math.max(0,first.width-last.width);
          const bottom = Math.max(0,first.height-last.height);
          animation(resizing,[
            {opacity:1,clipPath:'inset(0 round 12px)'},
            {opacity:0,clipPath:`inset(0 ${right}px ${bottom}px 0 round 12px)`,transform:`translate(${-x}px,${-y}px)`}
          ],{duration:260,easing}).finished.catch(() => {}).finally(() => {
            resizing.remove();
            ghosts.delete(resizing);
          });
        }
      }
    }

    function apply(next, message, motion) {
      animateUpdate(() => {
        layout = next;
        updateCards();
      },motion);
      const persisted = onSave(layout);
      announce(persisted === false ? message+' Layout could not be saved.' : message);
    }

    function setEdit(value) {
      editing = value;
      root.toggleAttribute('data-editing',editing);
      for (const action of ['reset','gallery','done']) actionButton(action).hidden = !editing;
      const edit = actionButton('edit');
      edit.hidden = editing;
      edit.setAttribute('aria-pressed',editing);
      animateUpdate(updateCards);
      focus(editing ? actionButton('gallery') : edit);
    }

    gallery.addEventListener('close',() => focus(galleryTrigger?.isConnected && galleryTrigger.getClientRects().length ? galleryTrigger : actionButton('edit')));
    root.addEventListener('click',event => {
      const trigger = event.target.closest('[data-results-action]');
      if (!trigger || trigger.disabled) return;
      const action = trigger.dataset.resultsAction;
      const id = trigger.closest('[data-results-widget]')?.dataset.resultsWidget || trigger.dataset.widgetId;
      const index = layout.findIndex(entry => entry.id === id);
      const label = catalog[id]?.label;
      switch (action) {
        case 'edit': setEdit(true); break;
        case 'done': setEdit(false); break;
        case 'gallery':
          galleryTrigger = trigger;
          gallery.showModal();
          focus(gallery.querySelector('[data-results-action="add"]:not([hidden])') || actionButton('dismiss',gallery));
          break;
        case 'dismiss': gallery.close(); break;
        case 'add':
          if (index !== -1 || !available.includes(id)) break;
          apply([...layout,{id,size:catalog[id].size}],label+' added.');
          gallery.close();
          break;
        case 'remove': {
          const remaining = layout.filter(entry => entry.id !== id);
          apply(remaining,label+' removed.',{exitId:id});
          const neighbor = remaining[Math.min(index,remaining.length-1)];
          focus(neighbor ? actionButton('remove',card(neighbor.id)) : actionButton('gallery'));
          break;
        }
        case 'reset':
          apply(defaults(available),'Default layout restored.');
          break;
        case 'size': {
          const size = trigger.dataset.sizeValue;
          if (layout[index].size !== size) apply(layout.map(entry => entry.id === id ? {id,size} : entry),label+' resized to '+sizes[size]+'.',{resizeId:id});
          break;
        }
        case 'earlier':
        case 'later': {
          const next = layout.slice();
          const target = index+(action==='earlier'?-1:1);
          [next[index],next[target]] = [next[target],next[index]];
          apply(next,`${label} moved to position ${target+1} of ${next.length}.`);
          const nextButton = actionButton(action,card(id));
          focus(nextButton.disabled ? actionButton(action==='earlier'?'later':'earlier',card(id)) : nextButton);
          break;
        }
      }
    });
    root.addEventListener('keydown',event => {
      const radio = event.target.closest('[role="radio"]');
      if (!radio) return;
      const direction = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1}[event.key];
      if (!direction) return;
      event.preventDefault();
      const group = Array.from(radio.parentElement.querySelectorAll('[role="radio"]'));
      const target = group[(group.indexOf(radio)+direction+group.length)%group.length];
      target.click();
      focus(target);
    });

    updateCards();
  }

  window.SproutsResultsDashboard = {render,mount};
})();

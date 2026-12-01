/* Product-specific buyer personas: compact list and in-place product filter. */
(() => {
  const E = esc, I = ic;
  const count = product => product.personas.length;
  const total = () => PZ_PRODUCTS.reduce((sum, product) => sum + count(product), 0);
  const selected = () => Number.isInteger(PZ2.personaListProduct) && PZ2.personaListProduct < PZ_PRODUCTS.length
    ? PZ2.personaListProduct : -1;
  const heading = index => index < 0 ? 'All buyer personas' : `${PZ_PRODUCTS[index].name} personas`;
  const friction = role => ({
    'Economic buyer': 'Growth is increasing cost and operating risk faster than visibility.',
    Champion: 'The team sees the opportunity but still needs a clear, defensible case for change.',
    'User buyer': 'Manual exceptions and fragmented workflows keep creating avoidable work.',
    'Technical buyer': 'Integration and maintenance work competes with the product roadmap.'
  })[role] || 'The current process creates unnecessary work and slows the decision.';

  function personaRow(product, productIndex, persona, personaIndex) {
    const titles = String(persona.titles || '').split(',').map(title => title.trim()).filter(Boolean);
    const portrait = (productIndex * 2 + personaIndex) % 4 + 1;
    const id = `pl-detail-${productIndex}-${personaIndex}`;
    const key = `${productIndex}:${personaIndex}`;
    const open = PZ2.personaListOpen === key;
    const roleClass = persona.buyingRole.toLowerCase().replaceAll(' ', '-');
    return `<article class="pl-persona ${open ? 'is-open' : ''}" data-persona-product="${productIndex}" ${selected() >= 0 && selected() !== productIndex ? 'hidden' : ''}>
      <div class="pl-persona-top">
        <div class="pl-persona-summary">
          <span class="pze-buyer-avatar p${portrait}" aria-hidden="true"></span>
          <span class="pl-persona-identity"><strong>${E(persona.role)}</strong><span class="or-role-chip pl-role-chip ${roleClass}">${E(persona.buyingRole)}</span></span>
          <span class="pl-product-tag">${I('tag', 'ic xs')}${E(product.name)}</span>
          <span class="pl-persona-titles">${titles.slice(0, 2).map(title => `<span>${E(title)}</span>`).join('')}${titles.length > 2 ? `<span class="pl-more">+${titles.length - 2} more</span>` : ''}</span>
        </div>
        <button class="pl-persona-edit" type="button" aria-label="Edit ${E(persona.role)} for ${E(product.name)}" onclick="openPzeProductPersonaEditor(${productIndex},${personaIndex})">${I('edit', 'ic sm')}</button>
        <button class="pl-persona-disclosure" type="button" aria-expanded="${open}" aria-controls="${id}" aria-label="${open ? 'Hide' : 'Show'} details for ${E(persona.role)} at ${E(product.name)}" onclick="PersonaList.toggle(this)">${I('chevD', 'ic sm')}</button>
      </div>
      <div class="pl-detail-wrap" id="${id}" aria-hidden="${!open}"><div class="pl-detail-inner">
        <div class="pl-detail-content">
          <div class="pl-detail-titles"><span class="pl-detail-titles-icon">${I('users', 'ic sm')}</span><div><span class="pl-detail-label">Job titles</span><div class="pl-full-titles">${titles.map(title => `<span>${E(title)}</span>`).join('')}</div></div></div>
          <div class="pl-detail-insights">
            <section class="pl-insight goal"><span class="pl-insight-icon">${I('target', 'ic sm')}</span><div><span class="pl-detail-label">Goal</span><p>${E(persona.need)}</p></div></section>
            <section class="pl-insight friction"><span class="pl-insight-icon">${I('pulse', 'ic sm')}</span><div><span class="pl-detail-label">Friction</span><p>${E(friction(persona.buyingRole))}</p></div></section>
            <section class="pl-insight need"><span class="pl-insight-icon">${I('check', 'ic sm')}</span><div><span class="pl-detail-label">Needs</span><p>Clear evidence that ${E(product.name)} fits this role’s operating context.</p></div></section>
          </div>
        </div>
      </div></div>
    </article>`;
  }

  renderPzePersonas = function () {
    if (!PZ_PRODUCTS.length) return `${pzeSectionHead('Buyer personas', 'Add a product to define who buys it.')}<div class="pze-card pze-kb-empty"><p>No products yet.</p><button class="btn primary sm" onclick="pzeSetSection('products');ProductCatalog.edit(-1)">${I('plus', 'ic sm')} Add product</button></div>`;
    const active = selected();
    const all = PZ_PRODUCTS.flatMap((product, productIndex) => product.personas.map((persona, personaIndex) => personaRow(product, productIndex, persona, personaIndex)));
    return `${pzeSectionHead('Buyer personas', 'The people behind each product, with buying context when you need it.')}
      <div class="pl-layout">
        <nav class="pl-products" aria-label="Filter buyer personas by product">
          <header><strong>Products</strong><span>${PZ_PRODUCTS.length} in your model</span></header>
          <div role="radiogroup" aria-label="Product filter">
            <button type="button" class="pl-product ${active === -1 ? 'on' : ''}" role="radio" aria-checked="${active === -1}" tabindex="${active === -1 ? 0 : -1}" onclick="PersonaList.filter(-1)"><span class="pl-product-icon">${I('users', 'ic sm')}</span><span class="pl-product-name">All products</span><span class="pl-product-count">${total()}</span></button>
            ${PZ_PRODUCTS.map((product, index) => `<button type="button" class="pl-product ${active === index ? 'on' : ''}" role="radio" aria-checked="${active === index}" tabindex="${active === index ? 0 : -1}" onclick="PersonaList.filter(${index})"><span class="pl-product-icon">${I('tag', 'ic sm')}</span><span class="pl-product-name">${E(product.name)}</span><span class="pl-product-count">${count(product)}</span></button>`).join('')}
          </div>
        </nav>
        <section class="pl-main" aria-labelledby="pl-list-title">
          <header class="pl-list-head"><div><h4 id="pl-list-title">${E(heading(active))}</h4><span id="pl-list-count" role="status" aria-live="polite">${active < 0 ? total() : count(PZ_PRODUCTS[active])} ${active < 0 ? 'personas across all products' : 'personas'}</span></div><button id="pl-add-persona" class="btn primary sm" type="button" onclick="PersonaList.add(event)">${I('plus', 'ic sm')} Add persona</button></header>
          <div class="pl-list" id="pl-list">${all.join('')}<div class="pl-empty" id="pl-empty" ${active < 0 || count(PZ_PRODUCTS[active]) ? 'hidden' : ''}>No personas for this product yet. Add one to define its buyers.</div></div>
        </section>
      </div>`;
  };

  function filter(index) {
    if (index < -1 || index >= PZ_PRODUCTS.length) return;
    PZ2.personaListProduct = index;
    document.querySelectorAll('.pl-product').forEach((button, at) => {
      const on = at === index + 1;
      button.classList.toggle('on', on);
      button.setAttribute('aria-checked', String(on));
      button.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.pl-persona').forEach(row => { row.hidden = index >= 0 && Number(row.dataset.personaProduct) !== index; });
    document.getElementById('pl-list-title').textContent = heading(index);
    const quantity = index < 0 ? total() : count(PZ_PRODUCTS[index]);
    document.getElementById('pl-list-count').textContent = `${quantity} ${index < 0 ? 'personas across all products' : quantity === 1 ? 'persona' : 'personas'}`;
    document.getElementById('pl-empty').hidden = quantity > 0;
  }
  function toggle(button) {
    const row = button.closest('.pl-persona');
    const open = !row.classList.contains('is-open');
    document.querySelectorAll('.pl-persona.is-open').forEach(item => {
      if (item === row) return;
      item.classList.remove('is-open');
      const control = item.querySelector('.pl-persona-disclosure');
      control.setAttribute('aria-expanded', 'false');
      control.setAttribute('aria-label', control.getAttribute('aria-label').replace(/^Hide/, 'Show'));
      item.querySelector('.pl-detail-wrap').setAttribute('aria-hidden', 'true');
    });
    row.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/^(Show|Hide)/, open ? 'Hide' : 'Show'));
    row.querySelector('.pl-detail-wrap').setAttribute('aria-hidden', String(!open));
    PZ2.personaListOpen = open ? `${row.dataset.personaProduct}:${[...row.parentElement.children].filter(item => item.dataset.personaProduct === row.dataset.personaProduct).indexOf(row)}` : null;
  }
  function add(event) {
    const index = selected();
    if (index >= 0) return openPzeProductPersonaEditor(index, -1);
    popover(event.currentTarget, `<div class="pop-head">Add persona to product</div>${PZ_PRODUCTS.map((product, at) => `<button type="button" class="pop-item" onclick="closePop();openPzeProductPersonaEditor(${at},-1)">${I('tag', 'ic sm')} ${E(product.name)}</button>`).join('')}`, 230);
  }
  document.addEventListener('keydown', event => {
    const current = event.target.closest?.('.pl-product[role="radio"]');
    if (!current || !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const options = [...current.parentElement.querySelectorAll('.pl-product')];
    const at = options.indexOf(current);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (at + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
    event.preventDefault();
    options[next].click();
    options[next].focus();
  });
  window.PersonaList = { filter, toggle, add };
  pzeOpenProductPersonas = function (index) { PZ2.personaListProduct = index; pzeSetSection('personas'); };
})();

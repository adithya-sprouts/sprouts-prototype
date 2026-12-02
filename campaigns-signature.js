/* Signature editor composed from the Campaign Settings fields and Prospects toolbar. */
(() => {
  'use strict';

  const tags = new Set('A B BLOCKQUOTE BR DIV EM FONT I IMG LI OL P S SPAN STRIKE STRONG TABLE TBODY TD TH THEAD TR U UL'.split(' '));
  const discard = new Set('SCRIPT STYLE TEMPLATE NOSCRIPT IFRAME OBJECT EMBED SVG MATH VIDEO AUDIO INPUT BUTTON SELECT TEXTAREA'.split(' '));
  const fontNames = ['Arial', 'Georgia', 'Tahoma', 'Times New Roman', 'Verdana', 'Courier New'];
  const fontSizes = [['x-small',10],['small',13],['medium',16],['large',18],['x-large',24],['xx-large',32],['xxx-large',48]];
  const sizeByName = new Map([...fontSizes, ['-webkit-xxx-large',48], ['xx-small',9]]);
  // Lucide formatting glyphs from lucide-icons/lucide.
  const glyphs = {
    'type': '<path d="M12 4v16" /><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2" /><path d="M9 20h6" />',
    'case-sensitive': '<path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16" /><path d="M22 9v7" /><path d="M3.304 13h6.392" /><circle cx="18.5" cy="12.5" r="3.5" />',
    'baseline': '<path d="M4 20h16" /><path d="m6 16 6-12 6 12" /><path d="M8 12h8" />',
    'text-align-start': '<path d="M21 5H3" /><path d="M15 12H3" /><path d="M17 19H3" />',
    'text-align-center': '<path d="M21 5H3" /><path d="M17 12H7" /><path d="M19 19H5" />',
    'text-align-end': '<path d="M21 5H3" /><path d="M21 12H9" /><path d="M21 19H7" />',
    'text-align-justify': '<path d="M3 5h18" /><path d="M3 12h18" /><path d="M3 19h18" />',
    'bold': '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />',
    'italic': '<line x1="19" x2="10" y1="4" y2="4" /><line x1="14" x2="5" y1="20" y2="20" /><line x1="15" x2="9" y1="4" y2="20" />',
    'underline': '<path d="M6 4v6a6 6 0 0 0 12 0V4" /><line x1="4" x2="20" y1="20" y2="20" />',
    'strikethrough': '<path d="M16 4H9a3 3 0 0 0-2.83 4" /><path d="M14 12a4 4 0 0 1 0 8H6" /><line x1="4" x2="20" y1="12" y2="12" />',
    'list': '<path d="M3 5h.01" /><path d="M3 12h.01" /><path d="M3 19h.01" /><path d="M8 5h13" /><path d="M8 12h13" /><path d="M8 19h13" />',
    'list-ordered': '<path d="M11 5h10" /><path d="M11 12h10" /><path d="M11 19h10" /><path d="M4 4h1v5" /><path d="M4 9h2" /><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />',
    'list-indent-decrease': '<path d="M21 5H11" /><path d="M21 12H11" /><path d="M21 19H11" /><path d="m7 8-4 4 4 4" />',
    'list-indent-increase': '<path d="M21 5H11" /><path d="M21 12H11" /><path d="M21 19H11" /><path d="m3 8 4 4-4 4" />',
    'link-2': '<path d="M9 17H7A5 5 0 0 1 7 7h2" /><path d="M15 7h2a5 5 0 1 1 0 10h-2" /><line x1="8" x2="16" y1="12" y2="12" />',
    'image-plus': '<path d="M16 5h6" /><path d="M19 2v6" /><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /><circle cx="9" cy="9" r="2" />',
    'chevron-down': '<path d="m6 9 6 6 6-6" />',
    'check': '<path d="M20 6 9 17l-5-5" />',
    'sliders-horizontal': '<path d="M3 8h4m4 0h10M3 16h10m4 0h4M7 5v6m10 2v6" />',
  };
  const glyph = name => `<svg class="ic cp-format-icon" data-lucide="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
  const alignment = [
    ['justifyLeft', 'Left', 'text-align-start'],
    ['justifyCenter', 'Center', 'text-align-center'],
    ['justifyRight', 'Right', 'text-align-end'],
    ['justifyFull', 'Justify', 'text-align-justify']
  ];
  const palette = [
    ['Ink','#171b25'], ['Slate','#48566a'], ['Grey','#738095'], ['Silver','#b8c1ce'], ['Mist','#e4e8ef'], ['White','#ffffff'],
    ['Red','#b4233b'], ['Orange','#a84617'], ['Amber','#806000'], ['Green','#187046'], ['Teal','#13746f'], ['Cyan','#096e91'],
    ['Blue','#3d63dd'], ['Indigo','#5146bb'], ['Violet','#7551b5'], ['Pink','#a23f76'], ['Rose','#db6171'], ['Sky','#54a2ed']
  ];
  function formatChoice(key, option, trigger = false) {
    const value = option?.value || '';
    if (key === 'fontName') {
      const font = fontNames.find(name => name === value);
      const sample = font ? `<span class="cp-font-sample" style="font-family:'${font}'">${font}</span>` : '<span>Font</span>';
      return trigger ? glyph('type') + sample : sample;
    }
    if (key === 'fontSize') {
      const size = fontSizes[Number(value) - 1]?.[1];
      if (trigger) return glyph('case-sensitive') + `<span>${size || 'Size'}</span>`;
      return size ? `<span class="cp-size-sample" style="--cp-sample-size:${Math.min(23, size + 2)}px">${glyph('type')}</span><span>${size} px</span>` : '<span>Font size</span>';
    }
    if (key === 'align') {
      const [, label, name] = alignment.find(([key]) => key === value) || alignment[0];
      return trigger ? glyph(name) : glyph(name) + `<span>${value ? label : 'Default alignment'}</span>`;
    }
    return '';
  }
  function hexColour(value) {
    if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
    const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(value);
    return rgb ? '#' + rgb.slice(1).map(n => Number(n).toString(16).padStart(2,'0')).join('') : '';
  }
  const maxMarkup = 600 * 1024;
  const maxImage = 300 * 1024;
  const colorValue = /^(?:#[0-9a-f]{3,8}|[a-z]{1,24}|rgba?\([\d.,%\s/]+\))$/i;
  const lengthValue = /^\d{1,3}(?:\.\d{1,2})?(?:px|pt|em|rem|%)$/i;
  const imageData = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+=*$/i;

  function safeUrl(value, image = false) {
    if (!value) return '';
    if (image && imageData.test(value) && value.length <= maxMarkup) return value;
    try {
      const u = new URL(value);
      if (u.username || u.password) return '';
      if (image) return u.protocol === 'https:' ? u.href : '';
      return ['https:', 'http:', 'mailto:', 'tel:'].includes(u.protocol) ? u.href : '';
    } catch (_) {
      return '';
    }
  }

  function applyStyles(source, output) {
    const font = source.style.fontFamily.replace(/["']/g, '') || source.getAttribute('face') || '';
    const cssSize = source.style.fontSize;
    const pixelSize = sizeByName.get(cssSize) ?? fontSizes[Number(source.getAttribute('size')) - 1]?.[1];
    const size = pixelSize ? pixelSize + 'px' : cssSize;
    const color = source.style.color || source.getAttribute('color') || '';
    const align = source.style.textAlign || source.getAttribute('align') || '';
    if (/^[a-z0-9 ,_-]{1,100}$/i.test(font)) output.style.fontFamily = font;
    if (lengthValue.test(size)) output.style.fontSize = size;
    if (colorValue.test(color)) output.style.color = color;
    if (/^(left|center|right|justify|start|end)$/i.test(align)) output.style.textAlign = align;
    if (/^(normal|bold|[1-9]00)$/.test(source.style.fontWeight)) output.style.fontWeight = source.style.fontWeight;
    if (/^(italic|oblique|normal)$/.test(source.style.fontStyle)) output.style.fontStyle = source.style.fontStyle;
    const decoration = source.style.textDecorationLine || source.style.textDecoration;
    if (/^(none|underline|line-through)( (underline|line-through))?$/.test(decoration)) output.style.textDecorationLine = decoration;
    const indentation = source.style.marginInlineStart || source.style.marginLeft;
    if (lengthValue.test(indentation) && Number.parseFloat(indentation) <= 96) output.style.marginLeft = indentation;
  }

  function cleanMarkup(markup) {
    const source = document.createElement('template');
    source.innerHTML = markup;
    const result = document.createElement('template');
    function clean(node, parent, depth = 0) {
      if (depth > 64) return;
      if (node.nodeType === Node.TEXT_NODE) {
        parent.append(document.createTextNode(node.data));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || discard.has(node.tagName)) return;
      const tag = node.tagName;
      if (!tags.has(tag)) {
        for (const child of node.childNodes) clean(child, parent, depth + 1);
        return;
      }
      const el = document.createElement(tag === 'FONT' ? 'span' : tag);
      if (tag === 'IMG') {
        const url = safeUrl(node.getAttribute('src'), true);
        if (!url) return;
        el.setAttribute('src', url);
        el.setAttribute('alt', (node.getAttribute('alt') || '').slice(0, 180));
        el.setAttribute('referrerpolicy', 'no-referrer');
        for (const key of ['width', 'height']) {
          const value = node.getAttribute(key);
          if (/^[1-9]\d{0,2}$/.test(value || '')) el.setAttribute(key, value);
        }
      }
      if (tag === 'A') {
        const url = safeUrl(node.getAttribute('href'));
        if (url) {
          el.setAttribute('href', url);
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noreferrer noopener');
        }
      }
      applyStyles(node, el);
      for (const child of node.childNodes) clean(child, el, depth + 1);
      parent.append(el);
    }
    for (const node of source.content.childNodes) clean(node, result.content);

    function plainText(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.data;
      if (node.nodeName === 'BR') return '\n';
      if (node.nodeName === 'IMG') return node.getAttribute('alt') || '';
      const text = [...node.childNodes].map(plainText).join('');
      if (node.nodeName === 'TR') return text + '\n';
      if (node.nodeName === 'TD' || node.nodeName === 'TH') return text + ' ';
      if (node.nodeName === 'LI') return '• ' + text + '\n';
      return ['DIV', 'P', 'BLOCKQUOTE'].includes(node.nodeName) && !text.endsWith('\n') ? text + '\n' : text;
    }
    const text = plainText(result.content).trimEnd();
    const hasImage = !!result.content.querySelector('img');
    return { html: text.trim() || hasImage ? result.innerHTML : '', text };
  }

  const fromPlain = (value, E) => E(value).replace(/\r\n?|\n/g, '<br>');

  function render(settings, mailboxes, disabled, deps, {message = false, mailbox = false} = {}) {
    const { E, icon, select } = deps;
    const s = settings;
    const label = message ? 'Message' : 'Email signature';
    const campaign = typeof s.signatureHtml === 'string' ? cleanMarkup(s.signatureHtml).html : fromPlain(s.signature, E);
    const dis = disabled ? 'disabled' : '';
    const choice = (label, key, options) =>
      select(label, '', [['', label], ...options], `data-signature-option="${key}" ${dis}`);
    const format = (key, label, mark, toggle = false) =>
      `<button class="btn ghost sm" type="button" data-signature-format="${key}" aria-label="${label}" data-format-hint="${label}" ${toggle ? 'aria-pressed="false"' : ''} ${key==='link'?'aria-haspopup="dialog" aria-expanded="false"':''} ${dis}>${mark}</button>`;
    return `<div class="cp-signature-editor ${message ? 'cp-email-message-editor' : ''}" data-signature-editor ${message ? 'data-message-editor' : ''}>
      <div class="cp-signature-header">
        <span class="cp-voice-icon" aria-hidden="true">${icon('mail')}</span>
        <div class="cp-voice-copy"><strong>${label}</strong>${message?'':`<p>${mailbox ? 'Added to new emails sent from this mailbox.' : 'Used when the sending mailbox has no signature.'}</p>`}</div>
        ${message?`<button type="button" class="btn ghost sm" data-signature-action="back-to-format" hidden>${icon('chevL')} Back to editing</button>
        <details class="cp-signature-view-menu">
          <summary data-detail-key="message-view">View options ${glyph('chevron-down')}</summary>
          <div class="cp-signature-view-actions">
            <button type="button" class="btn ghost sm" data-signature-mode="html">${icon('code')} HTML source</button>
            <button type="button" class="btn ghost sm" data-signature-mode="preview">${icon('eye')} Preview message</button>
          </div>
        </details>`:`
        <div class="seg cp-signature-modes" role="group" aria-label="${message ? 'Message view' : 'Signature view'}">
          <button type="button" class="on" data-signature-mode="format" aria-pressed="true">Edit</button>
          <button type="button" data-signature-mode="html" aria-pressed="false">HTML</button>
          <button type="button" data-signature-mode="preview" aria-pressed="false">Preview</button>
        </div>`}
      </div>
      <div class="cp-signature-format-pane" data-signature-pane="format">
        <div class="pm-format cp-signature-toolbar" role="group" aria-label="${message ? 'Message formatting' : 'Signature formatting'}">
          <div class="cp-signature-primary">
            <div class="cp-signature-group" role="group" aria-label="Text emphasis">
              ${format('bold', 'Bold', glyph('bold'), true)}
              ${format('italic', 'Italic', glyph('italic'), true)}
              ${format('underline', 'Underline', glyph('underline'), true)}
            </div>
            <div class="cp-signature-group" role="group" aria-label="Insert">
              ${format('link', 'Insert link', glyph('link-2'))}
              ${message?'':format('image', 'Upload image', glyph('image-plus'))}
            </div>
            <button type="button" class="btn ghost sm cp-signature-more" data-signature-action="formatting" aria-label="More formatting" aria-expanded="false" data-format-hint="More formatting" ${dis}>${glyph('sliders-horizontal')}<span>More formatting</span></button>
          </div>
          <div class="cp-signature-advanced" data-signature-advanced hidden>
            <div class="cp-signature-group cp-signature-choices">
            ${choice('Font', 'fontName', fontNames)}
            ${choice('Font size', 'fontSize', fontSizes.map(([,size], i) => [String(i + 1), size + ' px']))}
            ${choice('Alignment', 'align', alignment.map(([value, name]) => [value, name]))}
            <button type="button" class="btn ghost sm cp-signature-color" data-signature-color aria-label="Text colour" data-format-hint="Text colour" aria-haspopup="dialog" aria-expanded="false" ${dis}>${glyph('baseline')}${glyph('chevron-down')}</button>
            </div>
            <div class="cp-signature-group" role="group" aria-label="Additional text formatting">
              ${format('strikeThrough', 'Strikethrough', glyph('strikethrough'), true)}
              ${format('insertUnorderedList', 'Bulleted list', glyph('list'), true)}
              ${format('insertOrderedList', 'Numbered list', glyph('list-ordered'), true)}
              ${format('outdent', 'Decrease indent', glyph('list-indent-decrease'))}
              ${format('indent', 'Increase indent', glyph('list-indent-increase'))}
            </div>
          </div>
        </div>
        <div class="cp-signature-link" data-signature-link popover="auto" role="dialog" aria-label="Insert link">
          <div class="cp-signature-link-title">${glyph('link-2')}<strong>Insert link</strong></div>
          <p data-signature-link-text class="cp-sub" hidden></p>
          <label class="cp-field"><span class="sr-only">Link URL</span><input class="cp-input" type="url" data-signature-link-url placeholder="https://example.com" ${dis}></label>
          <p class="cp-error" data-signature-link-error role="alert" hidden></p>
          <div class="cp-actions">
            <button class="btn ghost sm" type="button" data-signature-action="cancel-link" ${dis}>Cancel</button>
            <button class="btn primary sm" type="button" data-signature-action="apply-link" ${dis}>Apply</button>
          </div>
        </div>
        <input type="file" data-signature-file accept="image/png,image/jpeg,image/gif,image/webp" aria-label="${message ? 'Upload message image' : 'Upload signature image'}" hidden ${dis}>
        <div class="cp-signature-content" role="textbox" aria-label="${message ? 'Message' : 'Signature'}" data-placeholder="${message ? 'Write an email message' : 'Add an email signature'}" aria-multiline="true" aria-readonly="${disabled}" contenteditable="${!disabled}" tabindex="0" data-signature-content>${campaign}</div>
      </div>
      <div class="cp-signature-code-pane" data-signature-pane="html" hidden>
        <label class="cp-field"><span class="cp-signature-code-label">${icon('code')} ${message ? 'Message HTML' : 'Signature HTML'}</span><textarea class="cp-input cp-signature-html" data-signature-html aria-label="${message ? 'Message HTML' : 'Signature HTML'}" spellcheck="false" rows="7" ${disabled ? 'readonly' : ''}>${E(campaign)}</textarea></label>
      </div>
      <div class="cp-signature-preview-pane" data-signature-pane="preview" hidden>
        <div class="cp-signature-preview-heading">
          <div class="cp-voice-copy"><strong>Email preview</strong><p data-signature-source role="status"></p></div>
          ${message || mailbox ? '' : select('Preview mailbox','', [['','Campaign default'], ...mailboxes.map(m => [String(m.id),m.email])], 'data-signature-mailbox')}
        </div>
        <div class="cp-signature-preview cp-signature-content" data-signature-preview></div>
      </div>
      <div class="cp-signature-save-state" data-signature-save-state hidden>
        <p class="cp-sub cp-signature-feedback" data-signature-feedback role="status" aria-live="polite"></p>
        <button class="btn ghost sm" type="button" data-signature-action="retry" hidden>Retry save</button>
      </div>
    </div>`;
  }

  function bindToolbarHints(host) {
    const toolbar = host.querySelector('.cp-signature-toolbar');
    if (!HTMLElement.prototype.showPopover) {
      toolbar.querySelectorAll('[data-format-hint]').forEach(button => button.title = button.dataset.formatHint);
      return;
    }
    const tip = document.createElement('span');
    tip.className = 'cp-format-hint';
    tip.setAttribute('popover','manual');
    tip.setAttribute('aria-hidden','true');
    toolbar.append(tip);
    let timer, anchor;
    const hide = () => {
      clearTimeout(timer);
      anchor = null;
      if (tip.matches(':popover-open')) tip.hidePopover();
    };
    const schedule = button => {
      if (!button || button === anchor || button.disabled || button.getAttribute('aria-expanded') === 'true') return;
      hide();
      anchor = button;
      timer = setTimeout(() => {
        if (!button.isConnected || !button.getClientRects().length) return;
        tip.textContent = button.dataset.formatHint;
        tip.showPopover();
        const rect = button.getBoundingClientRect();
        const x = Math.max(8, Math.min(rect.left + (rect.width - tip.offsetWidth) / 2, innerWidth - tip.offsetWidth - 8));
        tip.style.left = x + 'px';
        tip.style.top = (rect.top > tip.offsetHeight + 16 ? rect.top - tip.offsetHeight - 7 : rect.bottom + 7) + 'px';
      }, 280);
    };
    toolbar.addEventListener('pointerover', event => schedule(event.target.closest('[data-format-hint]')));
    toolbar.addEventListener('pointerout', event => { if (!anchor?.contains(event.relatedTarget)) hide(); });
    toolbar.addEventListener('focusin', event => { if (event.target.matches('[data-format-hint]:focus-visible')) schedule(event.target); });
    toolbar.addEventListener('focusout', hide);
    toolbar.addEventListener('click', hide);
    host.addEventListener('wheel', hide, {passive:true});
    toolbar.addEventListener('keydown', event => {
      if (event.key === 'Escape' && tip.matches(':popover-open')) {
        event.stopPropagation();
        hide();
      }
    });
  }

  function openColourPalette(trigger, current, apply) {
    const tiles = palette.map(([name, value]) => `<button type="button" class="cp-colour-swatch" data-colour="${value}" style="--cp-swatch:${value}" aria-label="${name}" aria-pressed="${current === value}" title="${name}">${current === value ? glyph('check') : ''}</button>`).join('');
    popover(trigger, `<div class="cp-signature-palette" role="dialog" aria-label="Text colour">
      <strong>Text colour</strong>
      <div class="cp-colour-grid" role="group" aria-label="Preset colours">${tiles}</div>
      <form class="cp-colour-custom">
        <label>Custom hex<input class="cp-input" type="text" aria-label="Custom hex" value="${current}" placeholder="#171B25" maxlength="7" spellcheck="false"></label>
        <button type="submit" class="btn ghost sm">Apply</button>
        <span class="cp-colour-error" role="status" hidden>Enter a hex colour such as #3D63DD.</span>
      </form>
    </div>`, Math.min(258, innerWidth - 24));
    const menu = document.querySelector('#popRoot .cp-signature-palette');
    if (!menu || popAnchor !== trigger) return;
    menu.closest('.pop').classList.add('pai-component-menu');
    trigger.setAttribute('aria-expanded','true');
    const swatches = [...menu.querySelectorAll('[data-colour]')];
    const custom = menu.querySelector('input');
    const focusSwatch = swatch => {
      for (const button of swatches) button.tabIndex = button === swatch ? 0 : -1;
      swatch.focus({preventScroll:true});
    };
    const choose = value => {
      closePop();
      apply(value);
    };
    menu.addEventListener('click', event => {
      const swatch = event.target.closest('[data-colour]');
      if (swatch) choose(swatch.dataset.colour);
    });
    menu.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const value = custom.value.trim();
      const hex = /^#?[0-9a-f]{6}$/i.test(value) ? hexColour(value.startsWith('#') ? value : '#' + value) : '';
      menu.querySelector('.cp-colour-error').hidden = !!hex;
      custom.setAttribute('aria-invalid', String(!hex));
      if (hex) choose(hex);
      else custom.focus();
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closePop();
        trigger.focus({preventScroll:true});
        return;
      }
      const at = swatches.indexOf(event.target);
      const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6}[event.key];
      if (at < 0 || delta == null) return;
      event.preventDefault();
      focusSwatch(swatches[(at + delta + swatches.length) % swatches.length]);
    });
    focusSwatch(swatches.find(button => button.getAttribute('aria-pressed') === 'true') || swatches[0]);
  }

  function mount(root, campaign, onSave, mailboxes = [], {message = false, mailbox: mailboxEditor = false} = {}) {
    const host = root.querySelector(message ? '[data-message-editor]' : '[data-signature-editor]:not([data-message-editor])');
    if (!host || !campaign || host.dataset.signatureBound) return;
    host.dataset.signatureBound = 'true';
    const settings = campaign.settings;
    const noun = message ? 'message' : 'signature';
    const editor = host.querySelector('[data-signature-content]');
    const html = host.querySelector('[data-signature-html]');
    const feedback = host.querySelector('[data-signature-feedback]');
    const saveState = host.querySelector('[data-signature-save-state]');
    const retry = host.querySelector('[data-signature-action="retry"]');
    const preview = host.querySelector('[data-signature-preview]');
    const mailboxInput = host.querySelector('[data-signature-mailbox]');
    const link = host.querySelector('[data-signature-link]');
    const linkUrl = host.querySelector('[data-signature-link-url]');
    const linkTrigger = host.querySelector('[data-signature-format="link"]');
    const linkText = host.querySelector('[data-signature-link-text]');
    const linkError = host.querySelector('[data-signature-link-error]');
    const imageInput = host.querySelector('[data-signature-file]');
    const viewMenu = host.querySelector('.cp-signature-view-menu');
    const backToEditing = host.querySelector('[data-signature-action="back-to-format"]');
    const advanced = host.querySelector('[data-signature-advanced]');
    const buttons = [...host.querySelectorAll('[data-signature-format][aria-pressed]')];
    const colourButton = host.querySelector('[data-signature-color]');
    let colour = '';
    bindToolbarHints(host);
    let saved = cleanMarkup(editor.innerHTML);
    let range = null;
    let linkRange = null;
    let imageRange = null;
    let mode = 'format';

    function status(message = '', canRetry = false) {
      saveState.hidden = !message;
      retry.hidden = !canRetry;
      feedback.textContent = message;
    }
    function renderPreview() {
      const mailbox = mailboxes.find(m => String(m.id) === mailboxInput?.value);
      const override = typeof mailbox?.signature === 'string';
      const plain = settings.plain || override;
      const text = override ? mailbox.signature : saved.text;
      const marker = host.querySelector('[data-signature-source]');
      marker.textContent = message ? 'Email body preview' : override || mailboxEditor ? 'Using the mailbox signature' : 'Using the campaign signature';
      if (settings.plain) marker.textContent += ' · Plain-text delivery';
      preview.classList.toggle('is-plain', plain);
      if (plain) preview.textContent = text || (message ? 'No message set.' : 'No signature set.');
      else preview.innerHTML = saved.html || '<span class="cp-sub">'+(message ? 'No message set.' : 'No signature set.')+'</span>';
    }
    function persist(markup, fromHtml = false) {
      if (!editor.isContentEditable) return false;
      if (markup.length > maxMarkup) {
        status('The '+noun+' is too large. Remove an image or shorten the HTML.');
        return false;
      }
      const next = cleanMarkup(markup);
      if (next.html.length > maxMarkup) {
        status('The '+noun+' is too large. Remove an image or shorten the HTML.');
        return false;
      }
      if (next.html !== saved.html || next.text !== saved.text) {
        if (onSave(next.text, next.html) === false) {
          status((message ? 'Message' : 'Signature')+' changes could not be saved. Try again.', true);
          return false;
        }
        saved = next;
      }
      status(fromHtml && markup.trim() && !next.html ? 'Add email-safe content to the '+noun+'.' : '');
      return true;
    }
    function rememberSelection(event) {
      const selection = window.getSelection();
      if (!selection.rangeCount || !editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)) return;
      range = selection.getRangeAt(0).cloneRange();
      if (event?.type === 'focusout') return;
      for (const button of buttons) button.setAttribute('aria-pressed', String(document.queryCommandState(button.dataset.signatureFormat)));
      colour = hexColour(document.queryCommandValue('foreColor'));
      colourButton.style.setProperty('--cp-active-colour', colour || 'currentColor');
      for (const field of host.querySelectorAll('select[data-signature-option]')) {
        const command = field.dataset.signatureOption;
        const value = command === 'align'
          ? alignment.find(([key]) => document.queryCommandState(key))?.[0]
          : String(document.queryCommandValue(command)).replace(/["']/g,'');
        if ([...field.options].some(option => option.value === value)) field.value = value;
        else field.selectedIndex = 0;
        field.dispatchEvent(new Event('signature-choice-refresh'));
      }
    }
    function focusSelection() {
      editor.focus();
      const target = range && editor.contains(range.commonAncestorContainer) ? range : document.createRange();
      if (target !== range) {
        target.selectNodeContents(editor);
        target.collapse(false);
      }
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(target);
      return selection;
    }
    function execute(command, value) {
      if (!editor.isContentEditable) return;
      focusSelection();
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(command, false, value);
      persist(editor.innerHTML);
      rememberSelection();
    }
    function openLink() {
      rememberSelection();
      linkRange = range?.cloneRange();
      const start = linkRange?.startContainer;
      const existing = (start?.nodeType===Node.TEXT_NODE ? start.parentElement : start)?.closest?.('a[href]');
      if (existing && linkRange.collapsed) linkRange.selectNodeContents(existing);
      const text = linkRange?.toString().trim() || '';
      linkText.textContent = text;
      linkText.hidden = !text;
      linkUrl.value = existing?.getAttribute('href') || '';
      linkError.hidden = true;
      linkUrl.removeAttribute('aria-invalid');
      link.showPopover();
      const selectedRect = linkRange?.getBoundingClientRect();
      const anchor = selectedRect?.height ? selectedRect : linkTrigger.getBoundingClientRect();
      const {width,height} = link.getBoundingClientRect();
      const left = Math.max(10, Math.min(anchor.left, innerWidth-width-10));
      const edge = anchor.top-height-8 >= 10 ? anchor.top-height-8 : anchor.bottom+8;
      link.style.left = left+'px';
      link.style.top = Math.max(10, Math.min(edge, innerHeight-height-10))+'px';
      linkUrl.focus({preventScroll:true});
      if (linkUrl.value) linkUrl.select();
    }
    function closeLink(restore = false) {
      if (link.matches(':popover-open')) link.hidePopover();
      if (restore) {
        if (linkRange) range = linkRange;
        focusSelection();
      }
      linkRange = null;
      linkUrl.value = '';
    }
    function openImage() {
      rememberSelection();
      imageRange = range?.cloneRange();
      imageInput.click();
    }
    function setMode(next) {
      if (mode === next) return;
      if (!html.readOnly && !(mode === 'html' ? persist(html.value, true) : mode !== 'format' || persist(editor.innerHTML))) return;
      closeLink();
      mode = next;
      range = null;
      if (viewMenu) viewMenu.open = false;
      if (backToEditing) backToEditing.hidden = mode === 'format';
      for (const pane of host.querySelectorAll('[data-signature-pane]')) pane.hidden = pane.dataset.signaturePane !== mode;
      for (const button of host.querySelectorAll('[data-signature-mode]')) {
        const active = button.dataset.signatureMode === mode;
        button.classList.toggle('on', active);
        button.setAttribute('aria-pressed', String(active));
      }
      if (mode === 'format') editor.innerHTML = saved.html;
      if (mode === 'html') html.value = saved.html;
      if (mode === 'preview') renderPreview();
    }

    editor.addEventListener('input', () => { persist(editor.innerHTML); rememberSelection(); });
    for (const event of ['pointerup', 'keyup', 'focusout']) editor.addEventListener(event, rememberSelection);
    editor.addEventListener('paste', event => {
      event.preventDefault();
      const markup = event.clipboardData.getData('text/html');
      const text = event.clipboardData.getData('text/plain');
      if ((markup || text).length > maxMarkup) {
        status('The pasted content is too large.');
        return;
      }
      rememberSelection();
      if (markup) execute('insertHTML', cleanMarkup(markup).html);
      else if (text) execute('insertText', text);
    });
    editor.addEventListener('drop', event => {
      event.preventDefault();
      status('Use Upload image to add a logo or image.');
    });
    html.addEventListener('input', () => persist(html.value, true));
    editor.addEventListener('focusout', () => {
      if (mode === 'format' && editor.innerHTML.length > maxMarkup) editor.innerHTML = saved.html;
    });
    host.addEventListener('pointerdown', event => {
      if (event.target.closest('[data-signature-format]')) event.preventDefault();
    });
    host.addEventListener('change', event => {
      const field = event.target;
      const key = field.dataset.signatureOption;
      if (key && field.value) {
        if (key === 'align') execute(field.value);
        else execute(key, field.value);
      }
      if (field === mailboxInput) renderPreview();
    });
    host.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const { signatureFormat, signatureMode, signatureAction } = button.dataset;
      if (button === colourButton) {
        openColourPalette(button, colour, value => execute('foreColor', value));
        return;
      }
      if (signatureMode) setMode(signatureMode);
      if (signatureAction === 'back-to-format') {
        setMode('format');
        editor.focus({preventScroll:true});
      }
      if (signatureAction === 'formatting') {
        advanced.hidden = !advanced.hidden;
        button.setAttribute('aria-expanded',String(!advanced.hidden));
      }
      if (signatureFormat === 'link') openLink();
      else if (signatureFormat === 'image') openImage();
      else if (signatureFormat) execute(signatureFormat);
      if (signatureAction === 'retry' && persist(mode === 'html' ? html.value : editor.innerHTML, mode === 'html')) {
        (mode === 'html' ? html : editor).focus();
      }
      if (signatureAction === 'cancel-link') closeLink(true);
      if (signatureAction !== 'apply-link') return;
      const url = safeUrl(linkUrl.value.trim());
      if (!url) {
        linkError.textContent = 'Enter a valid web, email, or phone link.';
        linkError.hidden = false;
        linkUrl.setAttribute('aria-invalid','true');
        linkUrl.focus();
        return;
      }
      if (linkRange) range = linkRange;
      const selection = focusSelection();
      if (selection.isCollapsed) {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.textContent = url;
        execute('insertHTML', anchor.outerHTML);
      } else execute('createLink', url);
      closeLink();
    });
    link.addEventListener('toggle', () =>
      linkTrigger.setAttribute('aria-expanded', String(link.matches(':popover-open')))
    );
    linkUrl.addEventListener('input', () => {
      linkError.hidden = true;
      linkUrl.removeAttribute('aria-invalid');
    });
    link.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target===linkUrl) {
        event.preventDefault();
        host.querySelector('[data-signature-action="apply-link"]').click();
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeLink(true);
      }
    });
    imageInput.addEventListener('change', async () => {
      const file = imageInput.files[0];
      imageInput.value = '';
      const insertionRange = imageRange || range?.cloneRange();
      insertionRange?.collapse(false);
      imageRange = null;
      if (!file) return;
      if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type) || file.size > maxImage) {
        status('Choose a PNG, JPEG, GIF, or WebP image under 300 KB.');
        return;
      }
      try {
        const src = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.addEventListener('load', () => resolve(reader.result));
          reader.addEventListener('error', () => reject(reader.error));
          reader.readAsDataURL(file);
        });
        const image = document.createElement('img');
        image.src = src;
        await image.decode();
        if (!host.isConnected || mode !== 'format') return;
        const {naturalWidth:width,naturalHeight:height}=image;
        if (!width || !height) throw new Error('Image has no dimensions');
        const scale = Math.min(360/width, 220/height, Math.max(1,72/Math.max(width,height)));
        image.width = Math.max(1,Math.round(width*scale));
        image.height = Math.max(1,Math.round(height*scale));
        image.alt = file.name.replace(/\.[^.]+$/, '').slice(0, 180);
        if (insertionRange && editor.contains(insertionRange.commonAncestorContainer)) range = insertionRange;
        execute('insertHTML', image.outerHTML);
      } catch (_) {
        status('The image could not be read. Choose another image.');
      }
    });
    return {
      insertText(value) {
        setMode('format');
        if (mode === 'format') execute('insertText', value);
      },
      insertLink(value, label) {
        const href = safeUrl(value);
        if (!href || !editor.isContentEditable) return false;
        setMode('format');
        if (mode !== 'format') return false;
        const anchor = document.createElement('a');
        anchor.href = href;
        anchor.textContent = label;
        execute('insertHTML', anchor.outerHTML);
        return true;
      },
      openImage() {
        setMode('format');
        if (mode === 'format' && editor.isContentEditable) openImage();
      },
      update(text, markup) {
        editor.innerHTML = cleanMarkup(markup || fromPlain(text, value => {
          const span = document.createElement('span');
          span.textContent = value;
          return span.innerHTML;
        })).html;
        persist(editor.innerHTML);
      },
      flush() { return persist(mode === 'html' ? html.value : editor.innerHTML, mode === 'html'); }
    };
  }

  function renderMessage(step, disabled, deps) {
    return render({signature: step.body, signatureHtml: step.bodyHtml}, [], disabled, deps, {message: true});
  }

  function mountMessage(root, step, onChange, plain = false) {
    const settings = {signature: step.body, signatureHtml: step.bodyHtml, plain};
    return mount(root, {settings}, (text, markup) => {
      if (onChange(text, markup) === false) return false;
      settings.signature = text;
      settings.signatureHtml = markup;
      return true;
    }, [], {message: true});
  }

  function personalize(markup, transform) {
    const template = document.createElement('template');
    template.innerHTML = cleanMarkup(markup).html;
    const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) node.data = transform(node.data);
    return cleanMarkup(template.innerHTML).html;
  }

  window.SproutsCampaignSignature = {render, mount, renderMessage, mountMessage, cleanMarkup, personalize, formatChoice, formatGlyph:glyph};

})();

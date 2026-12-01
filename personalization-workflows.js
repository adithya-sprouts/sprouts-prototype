/* Focused local-prototype workflows. No remote scoring or enrichment is implied. */
(function () {
  'use strict';
  const normalizeWeight = weight => ['100','Required','Mandatory'].includes(String(weight)) ? 'mandatory-high' : weight || 'Medium';
  const copyRules = rules => rules.map(item => Array.isArray(item)
    ? {key: `${item[0]}::${item[1]}`, rule: item[0], value: item[1], weight: normalizeWeight(item[2])}
    : {...item, weight: normalizeWeight(item.weight)});
  const seededDefinitions = {
    'North America enterprise': [
      ['Location','United States','mandatory-high'],['Location','Canada','75'],
      ['Employee count','201–500','50'],['Employee count','1,001–5,000','75'],['Employee count','5,001–10,000','25'],
      ['Govt / Non govt','Non-government','mandatory-high'],['B2B / B2C','B2B','mandatory-high'],['For profit / Non profit','For profit','mandatory-high'],
      ['Industry','Automotive','25'],['Industry','Accounting services','50'],['Industry','Advertising & marketing','50'],
      ['Industry','Computer hardware','75'],['Industry','HR & staffing','25'],['Industry','Management consulting','50'],
      ['Technology','Salesforce','50']
    ],
    'Payments expansion': [['Industry','Financial technology','High'],['Company keyword','Payments','High']],
    'Finance transformation leaders': [['Function','Finance','High'],['Seniority','Director','High']],
    'Developer evaluators': [['Function','Engineering','High'],['Job title','Platform Engineering','Medium']]
  };
  PZ2.icpSeededDefinitions = seededDefinitions;
  PZ2.icpDefinitionEdits = PZ2.icpDefinitionEdits || {};
  window.pzeEditManagedIcp = function(kind, name, duplicate) {
    const custom = PZ2.icpCustoms[kind].find(item => item[0] === name);
    const rules = PZ2.icpDefinitionEdits[`${kind}:${name}`] || custom?.[3] || seededDefinitions[name] || [];
    PZ2.icpKind = kind;
    PZ2.icpEditingName = duplicate ? null : name;
    PZ2.icpDraftName = duplicate ? `${name} copy` : name;
    PZ2.icpDraftRules = copyRules(rules);
    PZ2.icpDraftFilter = '';
    PZ2.icpView = 'create';
    pzeRefreshWorkspace();
  };
  const openCreate = pzeOpenIcpCreate;
  pzeOpenIcpCreate = function(...args) { PZ2.icpEditingName = null; return openCreate(...args); };
  const recommendedWeightsKey = 'sprouts.personalization.recommended-icp-weights.v1';
  let savedRecommendedWeights = {...PZ2.icpWeights};
  try {
    const stored = JSON.parse(localStorage.getItem(recommendedWeightsKey) || 'null');
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      for (const [rule, weight] of Object.entries(stored)) {
        if (Object.hasOwn(savedRecommendedWeights, rule) && ['Low','Medium','High','Required'].includes(weight)) savedRecommendedWeights[rule] = weight;
      }
    }
  } catch (_) { /* Keep the in-memory recommendation when browser storage is unavailable. */ }
  PZ2.icpWeights = {...savedRecommendedWeights};
  const setIcpView = pzeSetIcpView;
  pzeSetIcpView = function(view) {
    if (view === 'tune' || PZ2.icpView === 'tune') {
      PZ2.icpWeights = {...savedRecommendedWeights};
      PZ2.icpTuneChanges = {};
    }
    return setIcpView(view);
  };
  const setIcpWeight = pzeSetIcpWeight;
  pzeSetIcpWeight = function(rule, weight) {
    PZ2.icpTuneChanges = PZ2.icpTuneChanges || {};
    PZ2.icpTuneChanges[rule] = weight;
    return setIcpWeight(rule, weight);
  };
  window.pzeSaveRecommendedIcpWeights = function() {
    savedRecommendedWeights = {...PZ2.icpWeights};
    let stored = true;
    try { localStorage.setItem(recommendedWeightsKey, JSON.stringify(savedRecommendedWeights)); }
    catch (_) { stored = false; }
    PZ2.icpTuneChanges = {};
    PZ2.icpView = 'overview';
    if (pzeRecommendedIsActive()) pzeStartIcpPropagation(PZ_ICP_DATA[PZ2.icpKind].name);
    pzeRefreshWorkspace();
    toast(stored ? 'Recommended ICP weights saved.' : 'Weights saved for this session. Browser storage is unavailable.');
  };
  pzeStartTunedIcpCopy = function() {
    const data = PZ_ICP_DATA[PZ2.icpKind], groups = PZ_ICP_TUNE[PZ2.icpKind];
    const definitions = new Map(groups.Recommended.map(item => [item[0], item]));
    Object.values(groups).flat().forEach(item => {
      if (Object.hasOwn(PZ2.icpTuneChanges || {}, item[0])) definitions.set(item[0], item);
    });
    PZ2.icpEditingName = null;
    PZ2.icpDraftName = `${data.label} copy`;
    PZ2.icpDraftRules = [...definitions.values()].map(([rule, value]) => ({key:`${rule}::${value}`,rule,value,weight:PZ2.icpWeights[rule] || 'Medium'}));
    PZ2.icpDraftFilter = '';
    PZ2.icpView = 'create';
    pzeRefreshWorkspace();
  };
  const renderCreate = renderPzeIcpCreate;
  renderPzeIcpCreate = function(data, tabs) {
    let html = renderCreate(data, tabs);
    if (PZ2.icpKind === 'persona') html = html.replace('define the accounts that matter most.', 'define the contacts that matter most.');
    if (PZ2.icpEditingName) html = html.replace(`Create ${data.label}`, `Edit ${data.label}`).replace('Save &amp; activate', 'Save changes');
    return html.replace('Match estimate:', 'Prototype estimate:');
  };
  pzeCreateIcp = function() {
    const kind = PZ2.icpKind, original = PZ2.icpEditingName;
    const name = (document.getElementById('pzeIcpDraftName')?.value ?? PZ2.icpDraftName).trim();
    if (!name || !PZ2.icpDraftRules.length) { toast('Add an ICP name and at least one criterion.'); return; }
    const all = [...PZ_ICP_DATA[kind].custom, ...PZ2.icpCustoms[kind]];
    if (all.some(item => item[0] !== original && item[0].toLowerCase() === name.toLowerCase())) {
      toast('An ICP with this name already exists. Choose another name.'); return;
    }
    const rules = PZ2.icpDraftRules.map(item => [item.rule,item.value,item.weight]);
    PZ2.icpStatuses = PZ2.icpStatuses || {};
    if (original) {
      const record = all.find(item => item[0] === original);
      const index = all.indexOf(record);
      const status = pzeIcpManagedStatus(kind, original, index);
      if (record) { record[0] = name; record[1] = `Custom · ${rules.length} criteria`; record[2] = 'Modified just now'; record[3] = rules; }
      delete PZ2.icpDefinitionEdits[`${kind}:${original}`];
      delete PZ2.icpStatuses[`${kind}:${original}`];
      PZ2.icpStatuses[`${kind}:${name}`] = status;
    } else {
      PZ2.icpCustoms[kind].unshift([name,`Custom · ${rules.length} criteria`,'Just created',rules]);
      PZ2.icpStatuses[`${kind}:${name}`] = 'Active';
    }
    PZ2.icpDefinitionEdits[`${kind}:${name}`] = rules;
    PZ2.icpEditingName = null;
    PZ2.icpView = 'overview';
    if (PZ2.icpStatuses[`${kind}:${name}`] === 'Active') pzeStartIcpPropagation(name);
    pzeRefreshWorkspace();
    toast(original ? 'ICP changes saved.' : 'Custom ICP created and activated.');
  };
  window.pzeGoToProspects = function() { S.pView = 'accounts'; goModule('prospects'); };
  window.pzePreviewWritingStyle = function() {
    const style = PZ_VOICES.find(item => item.id === PZ2.selectedVoice) || PZ_VOICES[0];
    document.getElementById('overlays').innerHTML = `<div class="modal pze-editor-modal"><div class="scrim" onclick="closeModal()" style="position:fixed"></div><section class="card" role="dialog" aria-modal="true" aria-label="Writing style preview"><header class="mo-head"><h3>${esc(style.name)}</h3><p class="mo-lead">${esc(style.sub)}</p></header><div class="mo-body"><div class="pze-voice-sample"><span>Writing principles</span><p>${esc(style.summary)}</p></div><div class="pze-voice-sample"><span>Example</span><p>${esc(style.sample)}</p></div></div><footer class="mo-foot"><span class="sp"></span><button class="btn primary sm" onclick="closeModal()">Done</button></footer></section></div>`;
  };
  const openLibrary = openPzeIntentLibrary;
  openPzeIntentLibrary = function() {
    openLibrary();
    const library = document.querySelector('#overlays .pze-topic-library');
    library?.insertAdjacentHTML('beforebegin', `<label class="psearch pze-library-search">${ic('search','ic sm')}<input aria-label="Search topic library" placeholder="Search topic library" oninput="pzeSearchTopicLibrary(this.value)"></label><p class="pze-library-empty" role="status" hidden>No matching topics. Try another phrase or add a custom topic above.</p>`);
    document.getElementById('overlays').dataset.topicExpanded = 'false';
    requestAnimationFrame(() => document.querySelector('[aria-label="Search topic library"]')?.focus());
  };
  window.pzeSearchTopicLibrary = function(value) {
    const query = value.trim().toLowerCase(), expanded = document.getElementById('overlays').dataset.topicExpanded === 'true';
    let visible = 0;
    document.querySelectorAll('#overlays .pze-topic-option').forEach((option, index) => {
      const show = query ? option.textContent.toLowerCase().includes(query) : expanded || index < 6;
      option.classList.toggle('is-hidden', !show);
      if (show) visible++;
    });
    const more = document.querySelector('#overlays .pze-topic-more');
    if (more) more.hidden = !!query || expanded;
    const empty = document.querySelector('#overlays .pze-library-empty');
    if (empty) empty.hidden = visible !== 0;
  };
  pzeShowMoreIntentTopics = function(button) {
    document.getElementById('overlays').dataset.topicExpanded = 'true';
    pzeSearchTopicLibrary(document.querySelector('[aria-label="Search topic library"]')?.value || '');
    button.hidden = true;
  };
  const toggleTopic = pzeToggleIntentTopic;
  pzeToggleIntentTopic = function(name,button) {
    if (!PZ2.intentDraft.includes(name) && PZ2.intentDraft.length >= 50) { toast('All 50 intent topic slots are in use.'); return; }
    toggleTopic(name,button);
  };
  const addSuggested = pzeAddSuggestedIntentTopic;
  pzeAddSuggestedIntentTopic = function(name) {
    if (PZ_INTENT_TOPICS.length >= 50) { toast('All 50 intent topic slots are in use.'); return; }
    addSuggested(name);
  };
  const setWeight = pzeSetEngagementWeight;
  pzeSetEngagementWeight = function(id,value) {
    const active = PZ_ENGAGEMENT_MODEL.filter(item => item.active);
    if (active.length === 1 && active[0].id === id) { active[0].weight = 100; pzeRefreshWorkspace(); return; }
    setWeight(id,value);
  };
  const renderEngagement = renderPzeEngagement;
  renderPzeEngagement = function() {
    return renderEngagement().replace('Manage in Prospects', 'View in Prospects').replace('last run today at 6:04am', 'prototype model');
  };
})();

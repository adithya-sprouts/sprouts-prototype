/** Server-owned saved memory. The cache only supports rendering; it never authorizes a write. */
export function createLiveMemory({request, getChatId, getCapabilities, now = () => Date.now()}) {
  const clone = value => structuredClone(value);
  const empty = () => ({items: [], policy: {enabled: false, months: 6}, personalEnabled: false, role: 'user', revision: null});
  let cache = empty(), loaded = false, failure = '', generation = 0, pending = false;
  function cutoff(months) {
    const date = new Date(now()), day = date.getUTCDate();
    date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() - months);
    date.setUTCDate(Math.min(day, new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()));
    return date.getTime();
  }
  function status(item, policy = cache.policy) {
    if (item.paused) return 'Paused';
    if (item.scope === 'personal' && !cache.personalEnabled) return 'Personal memory paused';
    if (item.scope === 'organisation' && policy.enabled && Date.parse(item.updatedAt) < cutoff(policy.months)) return 'Excluded by age';
    return 'In use';
  }
  function validate(value) {
    if (!value || !Array.isArray(value.items) || !['user','admin'].includes(value.role) || !['string','number'].includes(typeof value.revision) || typeof value.personalEnabled !== 'boolean' || typeof value.policy?.enabled !== 'boolean' || ![3,6,12,24].includes(value.policy.months)) throw Error('Memory returned an incomplete response. Try refreshing.');
    const ids = new Set();
    for (const item of value.items) {
      if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) || typeof item.title !== 'string' || typeof item.text !== 'string' || !['personal','organisation'].includes(item.scope) || !Number.isFinite(Date.parse(item.updatedAt)) || typeof item.paused !== 'boolean') throw Error('Memory returned an invalid item. Try refreshing.');
      ids.add(item.id);
    }
    return clone(value);
  }
  async function perform(name, data = {}, mutation = false) {
    if (!getCapabilities()?.memory) throw Error('Saved memory is not connected for this workspace.');
    if (pending) throw Error('Wait for the current memory update to finish.');
    if (mutation && !loaded) throw Error('Refresh memory before making changes.');
    const owner = generation, chatId = getChatId(); pending = true; failure = '';
    try {
      const value = await request('action', chatId, {name: 'memory.' + name, data: {...data, revision: cache.revision}, background: true});
      if (owner !== generation || getChatId() !== chatId) throw new DOMException('Memory request was cancelled.', 'AbortError');
      cache = validate(value); loaded = true; return clone(cache);
    } catch (error) {
      if (owner === generation && error.name !== 'AbortError') failure = error.message || 'Memory could not be loaded. Try again.';
      throw error;
    } finally { if (owner === generation) pending = false; }
  }
  return {
    read: () => clone(cache), loadError: () => failure, status,
    available: () => getCapabilities()?.memory === true, isLoaded: () => loaded,
    refresh: () => perform('list'),
    reset() { generation++; cache = empty(); loaded = false; failure = ''; pending = false; },
    save(input) {
      const {id, title, text, scope, updatedAt, source, sourceFile} = input;
      if (!title?.trim() || !text?.trim() || title.length > 80 || text.length > 12000) return Promise.reject(Error('Enter a title and memory within the character limits.'));
      return perform('save', {item: {id, title: title.trim(), text: text.trim(), scope, updatedAt, source, sourceFile}}, true);
    },
    change: (id, action) => perform('change', {id, action}, true),
    setPersonal: enabled => perform('personal', {enabled: !!enabled}, true),
    setPolicy: policy => perform('policy', {policy: clone(policy)}, true),
    affected: policy => cache.items.filter(item => item.scope === 'organisation' && !item.paused && policy.enabled && Date.parse(item.updatedAt) < cutoff(policy.months)).length,
    snapshot: () => ({capturedAt: new Date(now()).toISOString(), unavailable: !loaded || !!failure, revision: cache.revision, items: !loaded || failure ? [] : cache.items.filter(item => status(item) === 'In use').map(clone)})
  };
}

export function installLiveMemory(host = window) {
  host.SavantLiveMemory = createLiveMemory({
    request: (...args) => host.SavantLiveBridge.request(...args),
    getChatId: () => host.SavantChat?.getCurrent()?.id,
    getCapabilities: () => host.SavantLiveBridge.capabilities
  });
  return host.SavantLiveMemory;
}

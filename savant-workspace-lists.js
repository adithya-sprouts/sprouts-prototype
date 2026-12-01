/* Confirmed contact-list saves use the existing native Segments store.
   No navigation or hidden chat state is involved in a save. */
(() => {
  'use strict';
  const saves=new Map();
  function save(detail={}) {
    const snapshot=detail.snapshot;
    if(!window.SproutsSegments?.ready||typeof window.SproutsSegments.saveList!=='function')return {error:'Lists are still loading. Try saving again in a moment.'};
    if(!snapshot||snapshot.entity!=='contacts'||!Array.isArray(snapshot.recordIds))return {error:'Search for contacts before saving a contact list.'};
    if(!Number.isInteger(snapshot.count)||snapshot.count!==new Set(snapshot.recordIds.map(String)).size)return {error:'The contact scope changed. Refresh the search before saving.'};
    const name=String(detail.name||'').trim();
    const requestId=detail.requestId||detail.messageId;
    if(requestId&&saves.has(requestId))return saves.get(requestId);
    const result=window.SproutsSegments.saveList({name,ids:snapshot.recordIds});
    if(result?.id&&requestId)saves.set(requestId,result);
    return result;
  }
  function open(id){
    const list=window.SproutsSegments?.list().find(item=>item.id===id);
    if(!list)return false;
    // Opening is separate from saving and explicitly follows the user's action.
    window.SproutsSegments.open(id);return true;
  }
  window.SavantWorkspaceLists={save,open};
})();

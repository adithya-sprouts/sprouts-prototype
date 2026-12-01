/* Identifier-only matching. Shared by the prototype UI and Node verification. */
(function(root){
  function parse(text,{allowRagged=false,rowLabel='account'}={}){
    const rows=[],rowNumbers=[];
    let row=[],cell='',quoted=false,closed=false,line=1,rowStart=1;
    text=String(text).replace(/^\uFEFF/,'');
    function endRow(){
      row.push(cell);
      if(row.some(value=>value.trim())){
        rows.push(row);
        rowNumbers.push(rowStart);
      }
      row=[];
      cell='';
      closed=false;
    }
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(quoted){
        if(c==='"'){
          if(text[i+1]==='"'){cell+='"';i++;}
          else{quoted=false;closed=true;}
        }else{
          cell+=c;
          if(c==='\n'||c==='\r'&&text[i+1]!=='\n')line++;
        }
        continue;
      }
      if(c==='"'){
        if(cell||closed)throw Error('Invalid quote in CSV. Export the file as CSV and try again.');
        quoted=true;
      }else if(c===','){
        row.push(cell);
        cell='';
        closed=false;
      }else if(c==='\n'||c==='\r'){
        if(c==='\r'&&text[i+1]==='\n')i++;
        endRow();
        rowStart=++line;
      }else{
        if(closed&&!/\s/.test(c))throw Error('Invalid text after a quoted value.');
        if(!closed)cell+=c;
      }
    }
    if(quoted)throw Error('A quoted value is unfinished. Check the CSV and try again.');
    endRow();
    if(rows.length<2)throw Error('Add a header row and at least one '+rowLabel+'.');
    const headers=rows.shift().map((h,i)=>h.trim()||`Column ${i+1}`);
    if(!allowRagged&&rows.some(r=>r.length!==headers.length))throw Error('Some rows have a different number of columns. Check the CSV and try again.');
    return allowRagged?{headers,rows,rowNumbers:rowNumbers.slice(1)}:{headers,rows};
  }
  function url(value){try{const s=String(value||'').trim();if(!s||/[\s@]/.test(s))return null;const u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u:null;}catch{return null;}}
  function domain(value){const u=url(value);if(!u)return '';const h=u.hostname.toLowerCase().replace(/^www\./,'').replace(/\.$/,'');return /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(h)&&!/(^|\.)linkedin\.com$/.test(h)?h:'';}
  function linkedin(value){const u=url(value);if(!u||!/(^|\.)linkedin\.com$/i.test(u.hostname))return '';const m=u.pathname.match(/^\/company\/([a-z0-9_%\-]+)\/?$/i);return m?'linkedin.com/company/'+m[1].toLowerCase():'';}
  function match(rows,mapping,accounts){
    const d=new Map(),l=new Map();
    for(const a of accounts){for(const [index,key] of [[d,domain(a.domain)],[l,linkedin(a.linkedin||a.linkedinUrl)]]){if(key){if(!index.has(key))index.set(key,[]);index.get(key).push(a);}}}
    const seen=new Set(),ids=[],outcomes=[];
    rows.forEach((row,i)=>{
      const rawD=mapping.domain>=0?row[mapping.domain]:'',rawL=mapping.linkedin>=0?row[mapping.linkedin]:'';
      const dk=domain(rawD),lk=linkedin(rawL),da=d.get(dk)||[],la=l.get(lk)||[];
      let found=da.length&&la.length?da.filter(a=>la.some(b=>b.id===a.id)):da.length?da:la;
      let reason=!dk&&!lk?'Missing or invalid identifier':da.length&&la.length&&!found.length?'Identifiers match different accounts':found.length>1?'Multiple accounts match this identifier':!found.length?'No matching account':'';
      if(found.length===1&&found[0].excluded)reason='Account is excluded';
      const a=!reason&&found[0];const duplicate=a&&seen.has(a.id);
      if(a&&!duplicate){seen.add(a.id);ids.push(a.id);}
      outcomes.push({row:i+2,identifier:rawD||rawL||'—',name:a?.name||'',status:reason?'not-found':duplicate?'duplicate':'matched',reason});
    });
    return {ids,outcomes,matched:outcomes.filter(r=>r.status==='matched').length,duplicates:outcomes.filter(r=>r.status==='duplicate').length,notFound:outcomes.filter(r=>r.status==='not-found').length};
  }
  const api={parse,domain,linkedin,match};if(typeof module==='object'&&module.exports)module.exports=api;else root.DiscoverUploadModel=api;
})(typeof window==='undefined'?globalThis:window);

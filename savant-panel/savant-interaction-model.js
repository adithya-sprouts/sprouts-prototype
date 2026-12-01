/* State helpers shared by the prototype UI and its behavioral tests. */
(function(root){
  const LIMITS={files:5,fileBytes:20*1024*1024,textChars:12000,queue:3};
  const extensions=new Set(['txt','md','csv','json','pdf','doc','docx','xlsx','png','jpg','jpeg','webp']);
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function validateFile(file,files=[]){
    if(files.length>=LIMITS.files)return 'Attach up to 5 files per message.';
    if(!extensions.has(file.name.split('.').pop().toLowerCase()))return 'Use a document, CSV, text file or image.';
    if(file.size>LIMITS.fileBytes)return 'This file exceeds 20 MB. Choose a smaller file.';
    if(!file.size)return 'This file is empty. Choose a file with content.';
    if(files.some(f=>f.name===file.name&&f.size===file.size))return 'This file is already attached.';
    return '';
  }
  function composerState({text='',files=[],busy=false,offline=false,blocked=false,queueLength=0,dictating=false}){
    const content=!!text.trim()||files.some(f=>f.status==='ready');
    const invalid=files.some(f=>f.status==='error'||f.status==='reading');
    return {canSend:content&&!invalid&&!offline&&!blocked&&!dictating&&text.length<=LIMITS.textChars&&(!busy||queueLength<LIMITS.queue),canStop:busy,canQueue:busy&&content,showVoice:!busy&&!content};
  }
  function enqueue(queue,item){if(queue.length>=LIMITS.queue)return {queue,error:'The queue is full. Remove a message or wait for Savant.'};return {queue:[...queue,item],error:''};}
  function safeURL(value){try{const u=new URL(value);return /^https?:$/.test(u.protocol)?u.href:null;}catch{return null;}}
  function fileSize(bytes){return bytes<1024?bytes+' B':bytes<1024*1024?Math.ceil(bytes/1024)+' KB':(bytes/1024/1024).toFixed(1)+' MB';}
  function relativeTime(time){const mins=Math.max(0,Math.floor((Date.now()-time)/60000));return mins<1?'Now':mins<60?mins+'m ago':mins<1440?Math.floor(mins/60)+'h ago':Math.floor(mins/1440)+'d ago';}
  function filterSessions(sessions,query,archived=false){const q=query.trim().toLowerCase();return sessions.filter(s=>!!s.archived===archived&&(s.title+' '+s.id+' '+(s.preview||'')).toLowerCase().includes(q)).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(b.updatedAt||0)-(a.updatedAt||0));}
  function markdown(text){
    const inline=t=>escape(t).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
    let code=false,block=[],html=[],list=false;
    for(const line of String(text).split('\n')){
      if(line.startsWith('```')){if(list){html.push('</ul>');list=false;}if(code){html.push('<pre><code>'+escape(block.join('\n'))+'</code></pre>');block=[];}code=!code;continue;}
      if(code){block.push(line);continue;}
      const bullet=/^[-*] (.*)/.exec(line);if(bullet){if(!list){html.push('<ul>');list=true;}html.push('<li>'+inline(bullet[1])+'</li>');continue;}
      if(list){html.push('</ul>');list=false;}
      const heading=/^#{1,3} (.*)/.exec(line);html.push(heading?'<h4>'+inline(heading[1])+'</h4>':line.trim()?'<p>'+inline(line)+'</p>':'');
    }
    if(list)html.push('</ul>');if(code)html.push('<pre><code>'+escape(block.join('\n'))+'</code></pre>');return html.join('');
  }
  const api={LIMITS,escape,validateFile,composerState,enqueue,safeURL,fileSize,relativeTime,filterSessions,markdown};
  if(typeof module!=='undefined')module.exports=api;root.SavantInteractionModel=api;
})(typeof window==='undefined'?globalThis:window);

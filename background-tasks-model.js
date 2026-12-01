(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.BackgroundTaskModel=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  function create({tasks,nextId,changed=()=>{},notify=()=>{},now=Date.now,delay=ms=>new Promise(r=>setTimeout(r,ms))}){
    const work=new Map();
    const state=t=>t.status||(t.done?'completed':'running');
    async function run(task){
      const job=work.get(task.id);
      if(!job||state(task)==='running'&&task.attempt)return false;
      const retryIds=task.result?.failed?.map(x=>x.id)||[];
      task.status='running';task.done=false;task.prog=0;task.error='';
      task.startedAt=now();task.finishedAt=null;task.attempt=(task.attempt||0)+1;
      changed(task);notify(task,'started');
      const report=n=>{if(state(task)==='running'){task.prog=Math.max(task.prog,Math.min(99,Math.max(0,Number(n)||0)));changed(task);}};
      try{
        // Existing local jobs supply a preparation duration; real work may report its own progress.
        for(let i=1;i<=8&&job.duration>0;i++){await delay(job.duration/8);report(i*11);}
        const result=await job.perform({report,attempt:task.attempt,retryIds});
        if(result&&Array.isArray(result.failed)){
          const previous=task.result;
          task.result={total:previous?.total??result.total,completed:(previous?.completed||0)+(result.completed||0),credits:(previous?.credits||0)+(result.credits||0),failed:result.failed};
        }
        task.prog=100;task.status=task.result?.failed?.length?'partial':'completed';
      }catch(error){
        task.status='failed';task.error='This task couldn’t finish. Try again.';
      }
      task.done=true;task.finishedAt=now();changed(task);notify(task,task.status);
      return true;
    }
    function start(name,perform=()=>{},duration=4500,ids=[],metadata={}){
      const task={...metadata,id:nextId(),name,ids:[...ids],prog:0,done:false,status:'queued',createdAt:now(),attempt:0};
      tasks.unshift(task);work.set(task.id,{perform,duration:Math.max(0,duration)});
      task.settled=run(task);return task;
    }
    function retry(id){const t=tasks.find(t=>t.id===id);if(!t||!['failed','partial'].includes(state(t))||!work.has(id))return false;t.settled=run(t);return true;}
    return {start,retry,state,canRetry:id=>work.has(id)};
  }
  function previewTasks(tasks,limit=3){
    return {items:tasks.slice(0,limit),more:tasks.length>limit};
  }
  return {create,previewTasks};
});

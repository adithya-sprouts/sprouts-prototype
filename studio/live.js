// Local call playback, captions and rep controls share one session timeline.
let sessionTick;
const callOptOutOutcome = 'Do not call again';
const defaultCallOutcomes = ['Interested', 'Follow-up requested', 'Meeting booked', 'Not interested', 'Wrong number', callOptOutOutcome];
let cueAudio;
let voiceAnalyser, voiceSamples;
let toneVoices=[];
let speechVoice=null;
let requestedSpeech='';
let speechGeneration=0;
let recordingPreview=null;
let recoveringAudio=null;
const decodedSpeech=new Map();
let decoder;

function preparePickupCue(){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  if(!cueAudio){
    cueAudio=new Context();
    voiceAnalyser=cueAudio.createAnalyser();
    voiceAnalyser.fftSize=512;
    voiceSamples=new Float32Array(voiceAnalyser.fftSize);
    voiceAnalyser.connect(cueAudio.destination);
    cueAudio.addEventListener('statechange',()=>{
      if(cueAudio.state==='running')refreshLiveSpeech();
      else stopSpeech();
    });
  }
  if(cueAudio.state!=='running')cueAudio.resume().then(refreshLiveSpeech).catch(()=>{});
}
function decodedClip(file){
  if(!decodedSpeech.has(file)){
    const loaded=fetch(file).then(async response=>{
      if(!response.ok)throw new Error('Voice clip unavailable');
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      decoder ||= new Offline(1,1,24000);
      return decoder.decodeAudioData(await response.arrayBuffer());
    }).catch(()=>{
      // A dropped preload must be retried when this line plays or its record is opened.
      decodedSpeech.delete(file);
      return null;
    });
    decodedSpeech.set(file,loaded);
  }
  return decodedSpeech.get(file);
}
function prepareDialogue(person){
  for(const turn of callTurns(person))if(turn.file)decodedClip(turn.file);
}
function stopRingback(){
  const voices=toneVoices;toneVoices=[];
  for(const voice of voices){try{voice.stop();}catch{}}
}
function stopSpeech(){
  speechGeneration++;
  requestedSpeech='';
  if(speechVoice){try{speechVoice.stop();}catch{}speechVoice=null;}
}
function stopLiveSound(){stopSpeech();stopRingback();}
function callTone(kind,ringOffset=0){
  stopRingback();
  if(cueAudio?.state!=='running')return;
  const patterns={
    dialing:[[[697,1209],0,.045,.014],[[770,1336],.082,.045,.014]],
    ringing:[[[440,480],0,1.22-ringOffset,.035]],
    pickup:[[[580],0,.045,.025],[[740],.052,.055,.021]],
    mute:[[[510],0,.052,.018],[[360],.065,.069,.016]],
    unmute:[[[390],0,.052,.016],[[570],.065,.066,.019]],
    end:[[[565],0,.07,.03],[[415],.09,.1,.025]],
    unanswered:[[[480,620],0,.1,.027],[[480,620],.17,.1,.022]]
  };
  const start=cueAudio.currentTime;
  for(const [frequencies,offset,duration,amplitude] of patterns[kind]||[]){
    if(duration<.04)continue;
    for(const frequency of frequencies){
      const voice=cueAudio.createOscillator(),gain=cueAudio.createGain();
      const from=start+offset,to=from+duration;
      voice.frequency.value=frequency;
      gain.gain.setValueAtTime(0,from);
      gain.gain.linearRampToValueAtTime(amplitude,from+.012);
      gain.gain.setValueAtTime(amplitude,to-.018);
      gain.gain.linearRampToValueAtTime(0,to);
      voice.connect(gain);gain.connect(cueAudio.destination);
      voice.onended=()=>{voice.disconnect();gain.disconnect();toneVoices=toneVoices.filter(item=>item!==voice);};
      toneVoices.push(voice);voice.start(from);voice.stop(to+.005);
    }
  }
}
function liveSeconds(session){
  return Math.max(0,((session.suspendedAt||Date.now())-session.connectedAt)/1000);
}
function syncLiveSpeech(session,person){
  if(!session.dialogueVersion||session.phase!=='connected'||session.suspendedAt||cueAudio?.state!=='running'){
    if(speechVoice||requestedSpeech)stopSpeech();
    return;
  }
  const now=liveSeconds(session);
  // Queue the next onset on the audio clock, ahead of the caption refresh.
  const turn=callTurns(person,false,session.dialogueVersion).find(t=>t.file && t.at<=now+.18 && now<t.at+t.duration);
  if(!turn || (turn.role==='rep' && session.muted)){
    if(speechVoice||requestedSpeech)stopSpeech();
    return;
  }
  const key=session.startedAt+'-'+turn.index;
  if(requestedSpeech===key)return;
  stopSpeech();
  requestedSpeech=key;
  const generation=speechGeneration;
  decodedClip(turn.file).then(buffer=>{
    if(!buffer||speechGeneration!==generation||requestedSpeech!==key||studio.session!==session||session.phase!=='connected'||cueAudio?.state!=='running')return;
    const delta=liveSeconds(session)-turn.at;
    const offset=Math.max(0,delta);
    const duration=Math.min(turn.duration,buffer.duration)-offset;
    if(duration<=0)return;
    const node=cueAudio.createBufferSource();
    node.buffer=buffer;
    node.connect(voiceAnalyser);
    node.onended=()=>{node.disconnect();if(speechVoice===node)speechVoice=null;};
    speechVoice=node;
    node.start(cueAudio.currentTime+Math.max(0,-delta),offset,duration);
  });
}
function refreshLiveSpeech(){
  if(typeof studio==='undefined'||!studio.session||!releaseLiveLock||staleStudio)return;
  const person=people.find(p=>p.id===studio.session.id);
  if(person)syncLiveSpeech(studio.session,person);
}
function suspendLiveSession(){
  stopLiveSound();
  if(!releaseLiveLock||staleStudio||!studio.session||studio.session.phase==='wrap')return;
  studio.session.suspendedAt ||= Date.now();
  persist();
}
function resumeLiveClock(session){
  if(!session.suspendedAt)return;
  const gap=Math.max(0,Date.now()-session.suspendedAt);
  session.startedAt+=gap;
  if(session.connectedAt)session.connectedAt+=gap;
  delete session.suspendedAt;
}

// A restored iframe has a new audio device. Keep its saved playhead still
// until playback opens or the rep can use the existing Resume call action.
function waitForRecoveredAudio(session){
  if(!session.suspendedAt || !session.dialogueVersion || session.phase==='wrap' ||
     (!window.AudioContext && !window.webkitAudioContext) || cueAudio?.state==='running')return false;
  if(recoveringAudio===session)return true;
  preparePickupCue();
  if(cueAudio.state==='running')return false;
  recoveringAudio=session;
  const device=cueAudio;
  const ready=()=>{if(device.state==='running')finish();};
  const finish=()=>{
    clearTimeout(timeout);
    device.removeEventListener('statechange',ready);
    recoveringAudio=null;
    if(studio.session!==session || !releaseLiveLock || staleStudio)return;
    if(device.state!=='running'){
      resumedHere=false;
      releaseLiveLock();
    }
    paint();
  };
  const timeout=setTimeout(finish,250);
  device.addEventListener('statechange',ready);
  return true;
}

function sessionDispositions() {
  const configured = Array.isArray(studio.dispositions) && studio.dispositions.length ? studio.dispositions : defaultCallOutcomes;
  const outcomes = new Map();
  for (const item of [...defaultCallOutcomes, ...configured, 'Callback later']) {
    const label = String(typeof item === 'string' ? item : item?.label || '').trim();
    const key = label.toLowerCase();
    if (!label || outcomes.has(key)) continue;
    const requiresDate = !!item?.requiresDate || ['callback later', 'follow-up requested', 'meeting booked'].includes(key);
    outcomes.set(key,{label,requiresDate});
  }
  return [...outcomes.values()];
}

function sessionDateLabel(outcome) {
  if (outcome?.toLowerCase() === 'meeting booked') return 'Meeting date and time';
  if (outcome?.toLowerCase() === 'callback later') return 'Callback date and time';
  return 'Follow-up date and time';
}
const callTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds) % 60).padStart(2, '0');

function sessionPerson(person, large = false) {
  const initials = person.name.split(/\s+/).filter(Boolean).slice(0,2).map(s => s[0]).join('');
  const src = person.photo && /^(https?:\/\/|data:image\/|\.?\.?\/|[a-z\d][\w./%-]*\.(?:webp|png|jpe?g))/i.test(person.photo) ? person.photo : '';
  return `<span class="cs-portrait${large ? ' cs-large' : ''}"><span aria-hidden="true">${h(initials)}</span>${src ? '<img alt="" src="'+h(src)+'">' : ''}</span>`;
}

const originalVoiceCast={'Kenji Watanabe':'953102','Priya Sharma':'953101','Sofia Duarte':'953103'};
const extendedVoiceCast={'Sam Whitfield':'953104','Daniel Cohen':'953105','Claire Donovan':'953106','Alan Prescott':'953107'};
function sampleVoiceId(person,version=studio.session?.dialogueVersion??2) {
  return originalVoiceCast[person.name] || (version>=2 && extendedVoiceCast[person.name]) ||
    (ctx.sampleCallingAudience && /^95310[1-7]$/.test(person.id)?person.id:'generic');
}
function oldTurns(person){
  const first=person.name.split(' ')[0], named=ctx.sampleCallingAudience && /^95310[1-7]$/.test(person.id);
  return [
    {at:0,role:'contact',text:named?'Hi, this is '+first+'.':'Hello, thanks for calling.'},
    {at:3,role:'rep',text:named?'Hi '+first+', thanks for taking my call. How does your team at '+person.company+' decide which accounts to reach out to?':'Thanks for taking my call. How does your team decide which accounts to reach out to?'},
    {at:7,role:'contact',text:'Our reps still put their lists together by hand. How much work would it take to get started?'}
  ];
}
function callTurns(person,legacy=false,version=studio.session?.dialogueVersion??2) {
  const cast=window.SproutsLiveDialogue;
  const lines=(!legacy && (cast?.[sampleVoiceId(person,version)]||cast?.generic)) || oldTurns(person);
  const timeline=version===1?lines.slice(0,3):lines;
  return timeline.map((line,index)=>({...line,index,cue:index===2,who:line.role==='rep'?'You':person.name}));
}
function liveDialogueEnd(person,session){
  const last=callTurns(person,!session.dialogueVersion,session.dialogueVersion).at(-1);
  return last?last.at+(last.duration||0):0;
}
// Exclude every interval the rep actually spent muted. Local speaker volume does not change the recording.
function speechRanges(turn,session,until){
  const end=Math.min(until,turn.at+turn.duration);
  if(end<=turn.at)return [];
  let from=turn.at;
  const parts=[];
  const add=to=>{if(to>from)parts.push({file:turn.file,at:from,offset:from-turn.at,duration:to-from});};
  if(turn.role==='rep')for(const cut of session.micCuts||[]){
    if(cut.start>=end)break;
    const resumed=cut.end??until;
    if(resumed<=from)continue;
    add(cut.start);
    from=Math.max(from,resumed);
  }
  add(end);
  return parts;
}
const wordTimelines=new WeakMap();
function captionWords(turn){
  if(!turn.phrases?.length)return [{text:turn.text,at:0,end:turn.duration}];
  if(!wordTimelines.has(turn.phrases)){
    const words=turn.phrases.flatMap((phrase,i)=>{
      if(phrase.words?.length)return phrase.words;
      // Older local fixtures have phrase timing only. Reveal their words after the phrase is heard.
      const end=phrase.end??turn.phrases[i+1]?.at??turn.duration;
      return phrase.text.split(/\s+/).filter(Boolean).map(text=>({text,at:phrase.at,end}));
    });
    wordTimelines.set(turn.phrases,words);
  }
  return wordTimelines.get(turn.phrases);
}
function voiceLevel(){
  if(!voiceAnalyser||!speechVoice||cueAudio.state!=='running')return 0;
  voiceAnalyser.getFloatTimeDomainData(voiceSamples);
  let power=0;
  for(const sample of voiceSamples)power+=sample*sample;
  return Math.min(1,Math.sqrt(power/voiceSamples.length)*5.5);
}
function loggedTurn(turn,session,until){
  const parts=speechRanges(turn,session,until);
  if(!parts.length)return null;
  const complete=parts.length===1 && parts[0].offset<.015 && parts[0].duration>=turn.duration-.015;
  if(complete)return turn;
  const words=captionWords(turn);
  const excerpts=[];
  let skipped=false;
  words.forEach(word=>{
    if(!parts.some(part=>word.at>=part.offset-.001 && word.end<=part.offset+part.duration+.001)){skipped=true;return;}
    if(skipped)excerpts.push('…');
    excerpts.push(word.text);
    skipped=false;
  });
  if(excerpts.length && skipped)excerpts.push('…');
  const text=excerpts.length?excerpts.join(' '):'[Partial turn · see recording]';
  return {...turn,at:parts[0].at,text,partial:true};
}
function updateCallTranscript(session,person,until,final=false){
  const old=!session.dialogueVersion;
  const turns=callTurns(person,old,session.dialogueVersion).filter(turn=>turn.at<=until).flatMap(turn=>{
    if(old||!turn.file)return turn.role==='rep'&&session.repTurnMuted?[]:[{...turn,cueReady:turn.cue}];
    if(final)return loggedTurn(turn,session,until)||[];
    if(turn.role==='rep' && session.muted && !speechRanges(turn,session,until).length)return [];
    const spoken=captionWords(turn).filter(word=>{
      const start=turn.at+word.at, end=turn.at+word.end;
      return end<=until && (turn.role!=='rep'||!(session.micCuts||[]).some(cut=>cut.start<end && (cut.end??Infinity)>start));
    });
    return [{...turn,spoken,text:spoken.map(p=>p.text).join(' '),complete:until>=turn.at+turn.duration&&spoken.length===captionWords(turn).length,cueReady:turn.cue && until>=turn.at+turn.duration}];
  });
  session.transcript=turns.map(t=>callTime(t.at)+' '+t.who+': '+t.text).join('\n');
  return turns;
}
function liveRecording(person,session){
  if(!session.transcript)return {};
  if(!session.dialogueVersion){
    const count=session.transcript.split('\n').length, suffix=session.repTurnMuted&&count>1?'remote':Math.min(count,3);
    const id=ctx.sampleCallingAudience&&/^95310[1-7]$/.test(person.id)?person.id:'generic';
    return {recording:'audio/live-'+id+'-'+suffix+'.wav'};
  }
  const until=session.capturedUntil??session.duration??0;
  const segments=callTurns(person,false,session.dialogueVersion).flatMap(turn=>turn.file?speechRanges(turn,session,until):[]);
  return segments.length?{recordingPlan:segments}:{};
}
function releaseRecordAudio(){
  if(!recordingPreview)return;
  if(recordingPreview.url)URL.revokeObjectURL(recordingPreview.url);
  recordingPreview=null;
}
async function attachRecordAudio(scope,record){
  const player=scope.querySelector('audio[data-live-capture]');
  if(!player||!record?.recordingPlan)return;
  releaseRecordAudio();
  const preview={};recordingPreview=preview;
  const parts=record.recordingPlan;
  try{
    const clips=await Promise.all(parts.map(part=>decodedClip(part.file)));
    if(clips.some(clip=>!clip))throw new Error('Missing recording clip');
    if(!player.isConnected||recordingPreview!==preview)return;
    const rate=24000;
    const duration=Math.max(...parts.map(p=>p.at+p.duration));
    const frames=Math.ceil(duration*rate);
    if(!frames||frames>rate*180)throw new Error('Invalid capture duration');
    const wav=new ArrayBuffer(44+frames*2), view=new DataView(wav);
    const label=(at,str)=>{for(let i=0;i<str.length;i++)view.setUint8(at+i,str.charCodeAt(i));};
    label(0,'RIFF');view.setUint32(4,36+frames*2,true);label(8,'WAVE');label(12,'fmt ');
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
    label(36,'data');view.setUint32(40,frames*2,true);
    parts.forEach((part,i)=>{
      const source=clips[i].getChannelData(0), start=Math.round(part.at*rate), offset=Math.round(part.offset*rate);
      const length=Math.min(Math.round(part.duration*rate),frames-start,source.length-offset);
      for(let n=0;n<length;n++)view.setInt16(44+(start+n)*2,Math.round(Math.max(-1,Math.min(1,source[n+offset]))*32767),true);
    });
    preview.url=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));
    player.src=preview.url;
  }catch{
    if(player.isConnected){const unavailable=document.createElement('p');unavailable.textContent='Recording unavailable.';player.replaceWith(unavailable);}
  }
}

function captionWord(word,animated){
  return '<span data-caption-word="'+Number(word.end)+'"'+(animated?' class="cs-word-arrival"':'')+'>'+h(word.text)+'</span>';
}
function csTurnMarkup(turns, animated = false, linkCue = false, person = null) {
  // Use the workspace identity that the rep sees in the navigation.
  const account=window.parent.document.querySelector('.nv-user');
  const avatar=account?.querySelector('.nv-avatar img');
  const repProfile={name:account?.title || 'Dharam C.',photo:avatar?.currentSrc || avatar?.src || '../assets/avatars/arun-nair.png'};
  return turns.map(turn=>{
    const text=turn.spoken?turn.spoken.map(word=>captionWord(word,animated)).join(' '):h(turn.text);
    const rep=turn.who==='You';
    const speaker=rep?sessionPerson(repProfile):person?sessionPerson(person):h(turn.who.slice(0,1));
    return `<div class="cs-turn" data-turn="${Math.floor(turn.at)}" data-turn-index="${turn.index??''}" data-author="${rep?'rep':'contact'}" ${turn.cue?'data-whisper-source':''} ${animated?'data-new':''}>
      <span class="cs-speaker ${rep?'is-rep':''}" aria-hidden="true">${speaker}</span>
      <div><div class="cs-turn-meta"><strong>${h(turn.who)}</strong><time>${callTime(turn.at)}</time>${linkCue?'<span class="cs-speaking" aria-hidden="true"><i></i><i></i><i></i>Speaking</span>':''}</div><p>${text}</p>
      </div>
    </div>`;
  }).join('');
}

function csCallReason(person){
  if(!person.why?.trim())return '';
  return `<details class="cs-context-note cs-context-disclosure"><summary>Reason to call${ic('chevron-down',12)}</summary><p>${h(person.why.trim())}</p></details>`;
}

function whisperPhrases(text){
  const clauses=text.trim().match(/[^.!?,;]+[.!?,;]*/g)?.map(s=>s.trim()).filter(Boolean)||[text];
  if(clauses.length>1)return [...clauses.slice(0,2),clauses.slice(2).join(' ')].filter(Boolean);
  const words=text.trim().split(/\s+/);
  if(words.length<5)return [text];
  const middle=Math.ceil(words.length/2);
  return [words.slice(0,middle).join(' '),words.slice(middle).join(' ')];
}
function whisperPrivacy(context){
  const id='cs-privacy-'+context;
  return `<span class="cs-privacy"><button type="button" data-cs="privacy" aria-expanded="false" aria-describedby="${id}">${ic('lock',12)}Private to you</button><span role="tooltip" id="${id}" hidden>The contact can’t see or hear Whisper suggestions.</span></span>`;
}
function showWhisperPrivacy(button,show){
  if(!button)return;
  button.setAttribute('aria-expanded',String(show));
  const help=button.parentElement.querySelector('[role=tooltip]');
  if(help)help.hidden=!show;
}
function csWhisper(session,person,entering=false,sidebar=false){
  if(session.whisperDismissed)return '<button type="button" class="cs-text" data-cs="restore">'+whisperMark(16)+'Show private cue</button>';
  const source=ctx.whisperSources?.[person.id];
  const cue=callTurns(person,!session.dialogueVersion).find(turn=>turn.cue);
  const question=cue?.text.match(/[^.!?]*\?[^?]*$/)?.[0].trim() || cue?.text || '';
  const answer=source?.answer || 'It depends on your current workflow. Which CRM holds those lists today?';
  const phrases=whisperPhrases(answer);
  return `<section class="cs-whisper" ${entering?'data-cue-pending':''} tabindex="-1" aria-label="Private Whisper suggestion">
    ${sidebar?'':'<svg class="cs-cue-outline" aria-hidden="true" focusable="false"><rect width="100%" height="100%" rx="9" pathLength="100"/></svg>'}
    <header class="cs-whisper-head"><h3 id="cs-whisper-title">${sidebar?ic('sparkles',14):whisperMark(26)}<span class="cs-whisper-name">${sidebar?'Suggested reply':'Whisper'}</span></h3>${sidebar?'':whisperPrivacy('active')}
      <button class="cs-icon" type="button" aria-label="Dismiss private cue" data-cs="dismiss">${ic('x',15)}</button></header>
    <div class="cs-whisper-body"><p class="cs-buyer-question"><span class="fg-sr">Buyer’s question. </span>${h(question)}</p>
      <blockquote class="cs-answer"><span class="fg-sr">Suggested reply. </span>${phrases.map((phrase,i)=>'<span class="cs-reply-group" style="--part:'+i+'">'+h(phrase)+'</span>').join(' ')}</blockquote></div>
    ${source?`<details class="cs-source"><summary aria-label="${h(source.title)}">${ic('files',12)}Playbook${ic('chevron-down',12)}</summary><div class="cs-source-content"><strong>${h(source.title)}</strong><blockquote>${h(source.excerpt)}</blockquote></div></details>`:''}
    </section>`;
}
// One playhead follows the rendered captions. New phrases can extend its
// destination during a glide. A reader can pause it with wheel, touch or keys.
function followSpokenPhrases(log){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const feed=log.parentElement;
  let frame=0, lastFrame=0, readingUntil=0, readingHistory=false;
  const updateEdges=()=>{
    feed.toggleAttribute('data-history-above',log.scrollTop>2);
    feed.toggleAttribute('data-history-below',log.scrollHeight-log.clientHeight-log.scrollTop>2);
  };
  log.addEventListener('scroll',()=>{
    updateEdges();
    const atEnd=log.scrollHeight-log.clientHeight-log.scrollTop<=6;
    if(atEnd){readingHistory=false;readingUntil=0;}
    else if(performance.now()<readingUntil)readingHistory=true;
  },{passive:true});
  let cue=null, cueUntil=0;
  const pause=()=>{
    cue=null;
    readingUntil=performance.now()+3500;
    cancelAnimationFrame(frame);frame=0;
  };
  log.addEventListener('wheel',pause,{passive:true});
  log.addEventListener('touchmove',pause,{passive:true});
  log.addEventListener('pointerdown',pause);
  log.addEventListener('pointermove',event=>{if(event.buttons)pause();});
  log.addEventListener('keydown',e=>{
    if(!['ArrowUp','PageUp','Home','ArrowDown','PageDown','End'].includes(e.key))return;
    pause();
    if(e.target===log && (e.key==='Home' || e.key==='End')){
      e.preventDefault();
      readingHistory=e.key==='Home';
      readingUntil=0;
      log.scrollTop=readingHistory?0:log.scrollHeight;
      updateEdges();
    }
  });
  function reading(now){
    const selection=window.getSelection();
    return readingHistory || now<readingUntil || log.querySelector('details[open]') ||
      (log.contains(document.activeElement) && document.activeElement!==log) ||
      (selection && !selection.isCollapsed && log.contains(selection.anchorNode));
  }
  function glide(now){
    frame=0;
    if(!log.isConnected || reading(now))return;
    const tail=Math.max(0,log.scrollHeight-log.clientHeight);
    const target=cue && now<cueUntil
      ? Math.min(tail,Math.max(0,log.scrollTop+cue.getBoundingClientRect().top-log.getBoundingClientRect().top-36))
      : tail;
    const distance=target-log.scrollTop;
    if(Math.abs(distance)<=1.5 || reduced.matches){log.scrollTop=target;return;}
    const dt=Math.min(42,Math.max(1,now-lastFrame));
    lastFrame=now;
    log.scrollTop+=Math.sign(distance)*Math.max(1,Math.abs(distance)*(1-Math.exp(-dt/64)));
    frame=requestAnimationFrame(glide);
  }
  return incomingCue=>{
    const now=performance.now();
    if(incomingCue && !reading(now) && !document.activeElement?.closest('textarea,input,.cs-call-tools')){
      cue=incomingCue;cueUntil=now+4200;
    }
    if(cue && now>=cueUntil){cue=null;}
    updateEdges();
    if(frame || !log.clientHeight || reading(now))return;
    if(!cue && log.scrollHeight-log.clientHeight-log.scrollTop<1)return;
    lastFrame=now;frame=requestAnimationFrame(glide);
  };
}

function dialSignalPortrait(person,session){
  // Each curved reed pivots at the centerline. The envelope falls silent between ring tones.
  const heights=[8,15,23,31,34,28,20,13,14,18,16,11,7,4];
  const reeds=heights.map((height,i)=>{
    const x=44+i*7;
    const bend=(height*.21).toFixed(1);
    const shoulder=(height*.45).toFixed(1);
    const edge=(height*.21+3.4).toFixed(1);
    const sensitivity=(.25+height/100).toFixed(2);
    return `<g transform="translate(${x} 0)"><path class="signal-reed" style="--lag:${i*26}ms;--speech-delay:${i*4}ms;--sensitivity:${sensitivity}" d="M0 -${height} C${edge} -${shoulder} ${edge} ${shoulder} 0 ${height} C${bend} ${shoulder} ${bend} -${shoulder} 0 -${height}Z"/></g>`;
  }).join('');
  const offset=Math.max(0,Date.now()-session.startedAt-600)%2600;
  return `<div class="ring-orbit" style="--beat-seek:-${Math.round(offset)}ms">
    <span class="signal-field" aria-hidden="true"><svg viewBox="-150 -44 300 88" focusable="false">
      <defs><linearGradient id="dial-signal-foil" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="var(--signal-glint)"/><stop offset=".42" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--blue)"/></linearGradient></defs>
      <g fill="url(#dial-signal-foil)">${reeds}</g><g transform="scale(-1 1)" fill="url(#dial-signal-foil)">${reeds}</g>
    </svg></span>${sessionPerson(person,true)}<span class="cs-outbound-icon" aria-hidden="true">${ic('phone',13)}${ic('check',13)}</span></div>`;
}
function liveScriptState(person,session,turns,until){
  const sections=callScriptSections(person.brief),previous=session.autoScriptProgress||{};
  const progress=parent.SproutsDialerModel.scriptProgress(sections,turns,until,previous);
  const expanded=session.scriptExpanded||={};
  for(let index=0;index<sections.length;index++)if(!Object.hasOwn(expanded,index))expanded[index]=true;
  if(progress.rank!==previous.rank||progress.active!==previous.active){
    for(const index of progress.completed)if(!previous.completed?.includes(index))expanded[index]=false;
    if(progress.active!==null)expanded[progress.active]=true;
  }
  session.autoScriptProgress=progress;
  return {sections,progress,expanded};
}
function csScriptCheck(){
  return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
}
function csLiveScript(person,session,turns){
  const {sections,progress,expanded}=liveScriptState(person,session,turns,session.speechSeconds||0);
  const count=progress.total?(progress.active===null?'Script covered':progress.position+' of '+progress.total):'Optional';
  return `<section class="cs-live-script" aria-labelledby="cs-live-script-title"><header><h3 id="cs-live-script-title">${ic('square-pen',14)}Your call script</h3><span data-cs-script-count>${count}</span></header>
    <p class="cs-script-following">${sections.length?'Following the conversation':'No script prepared for this call.'}</p>${!sections.length?parent.ProspectMessageLibrary.messageButton(person,0,'data-cs="generate-script"','Generate Script'):''}
    <div class="cs-script-steps">${sections.map((section,index)=>{const active=index===progress.active,done=progress.completed.includes(index);return `<details data-cs-script-step="${index}" data-script-state="${active?'current':done?'complete':'upcoming'}" ${active?'aria-current="step"':''} ${expanded[index]?'open':''}>
      <summary><span class="cs-script-marker" aria-hidden="true">${done?csScriptCheck():String(index+1).padStart(2,'0')}</span><span>${h(section.title)}</span><small data-cs-script-state>${active?'Current':done?'Done':/voicemail/i.test(section.title)?'If needed':''}</small>${ic('chevron-down',14)}</summary><p>${h(section.body)}</p></details>`;}).join('')}</div>
    <span class="fg-sr" role="status" data-cs-script-announcement></span></section>`;
}
function bindLiveScript(root,person,session){
  const guide=root.querySelector('.cs-live-script');if(!guide)return ()=>{};
  const reference=guide.closest('.cs-whisper-reference');let readingUntil=0;
  for(const event of ['wheel','touchmove','pointerdown'])reference.addEventListener(event,()=>{readingUntil=performance.now()+3500;},{passive:true});
  for(const details of guide.querySelectorAll('[data-cs-script-step]'))details.addEventListener('toggle',()=>{
    const key=details.dataset.csScriptStep;
    if(session.scriptExpanded[key]===details.open)return;
    session.scriptExpanded[key]=details.open;persist();
  });
  return (turns,until)=>{
    for(const details of guide.querySelectorAll('[data-cs-script-step]'))session.scriptExpanded[details.dataset.csScriptStep]=details.open;
    const previous=session.autoScriptProgress;
    const {sections,progress,expanded}=liveScriptState(person,session,turns,until);
    if(previous?.rank===progress.rank&&previous?.active===progress.active)return;
    for(const details of guide.querySelectorAll('[data-cs-script-step]')){
      const index=Number(details.dataset.csScriptStep),active=index===progress.active,done=progress.completed.includes(index);
      details.dataset.scriptState=active?'current':done?'complete':'upcoming';
      if(active)details.setAttribute('aria-current','step');else details.removeAttribute('aria-current');
      details.open=!!expanded[index];
      details.querySelector('[data-cs-script-state]').textContent=active?'Current':done?'Done':/voicemail/i.test(sections[index].title)?'If needed':'';
      details.querySelector('.cs-script-marker').innerHTML=done?csScriptCheck():String(index+1).padStart(2,'0');
    }
    guide.querySelector('[data-cs-script-count]').textContent=progress.active===null?'Script covered':progress.position+' of '+progress.total;
    guide.querySelector('[data-cs-script-announcement]').textContent=progress.active===null?'Script covered.':sections[progress.active].title+'. Current script section.';
    const active=guide.querySelector('[aria-current=step]');
    const selection=window.getSelection(),readingSelection=selection&&!selection.isCollapsed&&reference.contains(selection.anchorNode);
    if(active&&!reference.contains(document.activeElement)&&!readingSelection&&performance.now()>readingUntil){
      const bounds=reference.getBoundingClientRect(),rect=active.getBoundingClientRect();
      if(rect.bottom>bounds.bottom-10||rect.top<bounds.top+8)reference.scrollBy({top:rect.top-bounds.top-8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    }
  };
}

function recipientMeta(person){
  const local=parent.SproutsDialerModel.recipientTime(person);
  return `<div class="cs-recipient-meta"><span>${ic('mail',12)}${h(person.email||'Email unavailable')}</span><span>${ic('map-pin',12)}${h(local.location||'Location unavailable')}<span class="cs-meta-dot" aria-hidden="true">·</span>${ic('clock',12)}<time data-recipient-time title="${h(local.timezone)}">${h(local.time)}</time></span></div>`;
}
function animateCallPickup(room,portrait,previousHeight){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const header=room.querySelector('.cs-dial-stage');
  const easing=getComputedStyle(root).getPropertyValue('--settle').trim()||'cubic-bezier(.2,.8,.2,1)';
  carryPortrait(portrait,room.querySelector('.ring-orbit>.cs-portrait'));
  header.animate([{height:previousHeight+'px'},{height:header.getBoundingClientRect().height+'px'}],{duration:340,easing});
  room.querySelector('.cs-call-grid').animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,delay:100,easing,fill:'backwards'});
}
function callRoom(person,session,status,turns){
  const connected=session.phase==='connected';
  return `<section class="cs-room ${connected?'cs-connected':'cs-ringing'}" data-call-room data-dial-state="${status}">
    <header class="cs-dial-stage">
      ${dialSignalPortrait(person,session)}
      <div class="cs-room-contact"><h1>${h(person.name)}</h1><p>${SproutsDialerIdentity.roleCompany(person.role,person.company)}</p>${recipientMeta(person)}</div>
      <div class="cs-room-line"><span class="cs-ring-label" role="status"><span data-dial-label>${status}</span><span class="cs-ellipsis" aria-hidden="true"><i></i><i></i><i></i></span></span>
        <span class="cs-destination">${h(person.phone)}</span></div>
    </header>
    ${!connected?csHandoff(session.handoff):''}
    <div class="cs-call-grid" data-tool="" ${connected?'':'hidden'}>
      <aside class="cs-whisper-side" aria-label="Whisper assistant">
        <header><h2>${whisperMark(25)}Whisper</h2>${whisperPrivacy('sidebar')}</header>
        <p class="cs-whisper-intro">Private guidance for your side of the conversation.</p>
        <div class="cs-whisper-priority"><div class="cs-whisper-standby" data-cs-listening ${turns.some(t=>t.cueReady)?'hidden':''}><section class="cs-whisper"><header class="cs-whisper-head"><h3>${ic('sparkles',14)}Suggested reply</h3></header><p>Listening for questions and objections.</p></section></div>
        <div data-cs-cue aria-live="polite">${turns.some(t=>t.cueReady)?csWhisper(session,person,false,true):''}</div></div>
        <div class="cs-whisper-reference">${csLiveScript(person,session,turns)}
        <details open><summary>${ic('list',14)}Talking points${ic('chevron-down',12)}</summary><ul data-live-points>${talkingPoints(person).map(point=>`<li>${h(point)}</li>`).join('')}</ul></details>
        <details open><summary>${ic('handshake',14)}Objections & answers${ic('chevron-down',12)}</summary><div data-live-objections>${(person.objections||[]).map(o=>`<section><small>If they mention ${h(o.trigger.split(',')[0])}</small><p>${h(o.answer)}</p></section>`).join('')||'<p>Whisper will surface relevant answers as the conversation continues.</p>'}</div></details></div>
      </aside><div class="cs-call-main">
      <section class="cs-conversation" aria-label="Live transcript">
        <div class="cs-transcript-title"><h3>Live transcript</h3><span data-cs-meter>${csSpeechMeter(turns.at(-1),connected&&session.speechSeconds<.3)}</span>
          <div class="cs-tool-switch" role="group" aria-label="Conversation tools">
            <button type="button" class="button" data-room-tool="notes" aria-controls="cs-note-drawer" aria-expanded="false">${ic('square-pen',14)}Notes</button>
          </div></div>
        <div class="cs-dialogue-feed"><div data-cs-turns role="log" tabindex="0" aria-label="Conversation turns" aria-live="off">${csTurnMarkup(turns,false,true,person)}</div></div><span class="fg-sr" role="status" data-completed-turn></span>
        <aside class="cs-call-tools" aria-label="Call notes" hidden><div id="cs-note-drawer" hidden>${csNotes()}</div></aside>
      </section>
    </div></div></section>`;
}

function bindConversationTools(root){
  const grid=root.querySelector('.cs-call-grid');
  if(!grid)return;
  const tray=grid.querySelector('.cs-call-tools');
  const buttons=[...grid.querySelectorAll('[data-room-tool]')];
  function show(key){
    grid.dataset.tool=key;
    tray.hidden=!key;
    for(const button of buttons){
      const open=button.dataset.roomTool===key;
      button.setAttribute('aria-expanded',String(open));
      grid.querySelector('#'+button.getAttribute('aria-controls')).hidden=!open;
    }
  }
  for(const button of buttons){
    button.onclick=()=>{
      const key=grid.dataset.tool===button.dataset.roomTool?'':button.dataset.roomTool;
      show(key);
      if(key==='notes')tray.querySelector('textarea').focus({preventScroll:true});
    };
  }
  grid.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!grid.dataset.tool)return;
    const trigger=buttons.find(button=>button.dataset.roomTool===grid.dataset.tool);
    show('');trigger.focus();event.preventDefault();
  });
}
function csSpeechMeter(turn,animate){
  return `<div class="cs-speech-meter" aria-hidden="true" data-speaking="${animate}" data-voice="${turn?.who==='You'?'rep':'contact'}">
    ${[5,9,14,11,7,4].map((height,i)=>`<i style="--height:${height}px;--delay:${i%3*65}ms"></i>`).join('')}</div>`;
}

function talkingPoints(person) {
  const authored=Array.isArray(person.talkingPoints)
    ? person.talkingPoints.filter(point=>typeof point==='string' && point.trim()).map(point=>point.trim()) : [];
  return authored.length ? [...new Set(authored)] : [
    'Ask how '+(person.company || 'the team')+' chooses which accounts to contact.',
    'Confirm who should join a follow-up conversation.'
  ];
}

function callScriptSections(script) {
  if(parent.SproutsDialerModel?.scriptSections)return parent.SproutsDialerModel.scriptSections(script);
  if(typeof script==='string'&&/^#{1,6}\s+/.test(script.trim())){
    const text=script.trim(),headings=[...text.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*$/gm)];
    return headings.map((match,i)=>({title:match[1],body:text.slice(match.index+match[0].length,headings[i+1]?.index??text.length).trim()})).filter(section=>section.body);
  }
  const named=/^(Opening|Reason for calling|Discovery question|If there[’']s interest|Voicemail)$/i;
  const native=[
    [/^Hi [^\n]+, this is Dharam from Sprouts\. Is now a good time for a quick question\?$/i,'Opening'],
    [/^How does your team at [^\n]+ decide which accounts to reach out to\? What takes the most time today\?$/i,'Discovery'],
    [/^If there[’']s interest, suggest a 15-minute follow-up about the priority they shared\.$/i,'Next step']
  ];
  if(typeof script!=='string')return [];
  return script.trim().split(/\n\s*\n/).filter(Boolean).map((paragraph,index)=>{
    const lines=paragraph.split(/\r?\n/);
    const first=lines[0].trim();
    const markdown=first.match(/^#{1,6}\s+(.+?)\s*$/);
    const hasTitle=lines.length>1 && (named.test(first) || markdown);
    const title=hasTitle ? (markdown?markdown[1]:first) : native.find(([pattern])=>pattern.test(paragraph.trim()))?.[1];
    return {title:title || 'Section '+(index+1),body:hasTitle?lines.slice(1).join('\n').trim():paragraph.trim()};
  });
}

function callScriptCue(sections,index){
  const section=sections[index];
  if(!section)return '<p class="fg-empty">This campaign has no saved call script.</p>';
  return `<div class="fg-cue" data-fg-cue>
    <header><h4>${h(section.title)}</h4>${sections.length>1?`<span class="fg-position">${index+1} of ${sections.length}</span>`:''}</header>
    ${sections.length>1?'<div aria-hidden="true" class="fg-track"><i style="--fraction:'+((index+1)/sections.length)+'"></i></div>':''}
    <p class="fg-script-copy" tabindex="0" aria-label="${h(section.title)} script">${h(section.body)}</p></div>`;
}

function csBrief(person) {
  const session=studio.session;
  const sections=callScriptSections(person.brief);
  const points=talkingPoints(person);
  const index=Math.max(0,Math.min(Number(session.scriptSection)||0,sections.length-1));
  const showPoints=session.guideTab==='points' || !sections.length&&session.guideTab!=='script';
  const covered=new Set(session.coveredPoints || []);
  const coveredCount=points.filter(point=>covered.has(point)).length;
  const panelTab=(key,label,active)=>`<button type="button" role="tab" id="fg-tab-${key}" data-fg-tab="${key}" aria-controls="fg-panel-${key}" aria-selected="${active}" tabindex="${active?0:-1}">${label}</button>`;
  return `<section class="fg-brief" aria-labelledby="fg-title">
    <header class="fg-head"><h3 id="fg-title"><span class="fg-glyph">${ic('files',16)}</span>Call brief</h3>
      <div class="fg-tabs" role="tablist" aria-label="Call brief views">${panelTab('script','Call script',!showPoints)}${panelTab('points','Talking points',showPoints)}</div></header>
    <div id="fg-panel-script" role="tabpanel" aria-labelledby="fg-tab-script" ${showPoints?'hidden':''}>
      <div data-fg-reader>${callScriptCue(sections,index)}</div><span class="fg-sr" aria-live="polite" data-fg-announcement></span>
      ${sections.length>1?`<nav class="fg-paging" aria-label="Script sections">
        <button type="button" class="button" data-fg-move="-1" aria-label="Previous script section" ${index===0?'disabled':''}>${ic('chevron-left',14)}Previous</button>
        <button type="button" class="button" data-fg-move="1" aria-label="Next script section" ${index===sections.length-1?'disabled':''}>Next section${ic('chevron-right',14)}</button></nav>`:''}
    </div>
    <div id="fg-panel-points" role="tabpanel" aria-labelledby="fg-tab-points" ${showPoints?'':'hidden'}>
      <div class="fg-points-heading"><h4>Topics to cover</h4><span class="fg-position" data-fg-total>${coveredCount} of ${points.length} covered</span></div>
      <div class="fg-track fg-coverage" aria-hidden="true"><i data-fg-progress style="--fraction:${coveredCount/(points.length||1)}"></i></div>
      <div class="fg-point-list">${points.map((point,i)=>`<label class="fg-point"><input type="checkbox" data-fg-point="${i}" ${covered.has(point)?'checked':''}><span class="fg-check" aria-hidden="true">${ic('check',12)}</span><span>${h(point)}</span></label>`).join('')}</div>
    </div>${csCallReason(person)}
  </section>`;
}

function csNotes() {
  return `<section class="fg-notes">
    <header class="fg-head"><h3 id="fg-notes-title"><label for="cs-notes"><span class="fg-glyph fg-note-glyph">${ic('square-pen',16)}</span>Your notes</label></h3>
      <span class="fg-save" role="status" aria-live="polite" data-fg-saved>${studio.session?.notes?ic('check',13)+'Draft saved':''}</span></header>
    <textarea id="cs-notes" rows="3" placeholder="Capture a decision, question or next step…"></textarea>
  </section>`;
}

function bindCallGuide(root,person,session){
  const guide=root.querySelector('.fg-brief');
  if(!guide)return;
  const tabs=[...guide.querySelectorAll('[data-fg-tab]')];
  const sections=callScriptSections(person.brief);
  const points=talkingPoints(person);
  function selectTab(button){
    session.guideTab=button.dataset.fgTab;
    for(const tab of tabs){
      const active=tab===button;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      guide.querySelector('#'+tab.getAttribute('aria-controls')).hidden=!active;
    }
    button.focus({preventScroll:true});
    persist();
  }
  guide.onclick=event=>{
    const tab=event.target.closest('[data-fg-tab]');
    if(tab){selectTab(tab);return;}
    const step=event.target.closest('[data-fg-move]');
    if(!step||step.disabled)return;
    const current=Math.min(Math.max(Number(session.scriptSection)||0,0),sections.length-1);
    const index=Math.max(0,Math.min(current+Number(step.dataset.fgMove),sections.length-1));
    session.scriptSection=index;
    const reader=guide.querySelector('[data-fg-reader]');
    reader.innerHTML=callScriptCue(sections,index);
    reader.firstElementChild.setAttribute('data-turned','');
    guide.querySelector('[data-fg-announcement]').textContent=sections[index].title+', '+(index+1)+' of '+sections.length;
    const previous=guide.querySelector('[data-fg-move="-1"]'),next=guide.querySelector('[data-fg-move="1"]');
    previous.disabled=index===0;
    next.disabled=index===sections.length-1;
    if(step.disabled)(index===0?next:previous).focus({preventScroll:true});
    persist();
  };
  guide.onkeydown=event=>{
    const tab=event.target.closest('[data-fg-tab]');
    if(!tab||!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
    event.preventDefault();
    const index=event.key==='Home'?0:event.key==='End'?tabs.length-1:(tabs.indexOf(tab)+(event.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
    selectTab(tabs[index]);
  };
  guide.onchange=event=>{
    const input=event.target.closest('[data-fg-point]');
    if(!input)return;
    const covered=new Set(session.coveredPoints || []);
    const point=points[Number(input.dataset.fgPoint)];
    if(input.checked)covered.add(point);else covered.delete(point);
    session.coveredPoints=[...covered];
    const count=points.filter(text=>covered.has(text)).length;
    guide.querySelector('[data-fg-total]').textContent=count+' of '+points.length+' covered';
    guide.querySelector('[data-fg-progress]').style.setProperty('--fraction',count/(points.length||1));
    persist();
  };
}

function csControls(session, person, status) {
  const ringing=session.phase==='ringing';
  return `
    <div class="cs-bar-identity">
      ${sessionPerson(person)}
      <div class="cs-bar-person"><strong>${h(person.name)}</strong>
        <span class="cs-connection ${ringing?'':'cs-on'}"><i></i><b data-cs-line>${h(status)}</b>${ringing?` <span>${h(person.phone)}</span>`:` <time data-cs-clock>${callTime(session.duration||0)}</time>`}</span>
      </div>
    </div>
    <div class="cs-actions">
      <button class="button cs-mute" type="button" data-cs="mute" ${ringing?'hidden':''} aria-pressed="${!!session.muted}">${ic(session.muted?'mic-off':'mic',16)} ${session.muted?'Unmute':'Mute'}</button>
      <button type="button" data-cs="${ringing?'cancel':'end'}" class="button cs-end">${ic('phone',17)}<span>${ringing?'Cancel call':'End call'}</span></button></div>`;
}

function wrapTranscript(session) {
  return (session.transcript||'').split('\n').filter(Boolean).map(line=>{
    const match=line.match(/^(\d+):(\d{2})\s+([^:]+):\s*(.+)$/);
    return match
      ? {at:Number(match[1])*60+Number(match[2]),who:match[3],text:match[4]}
      : {at:0,who:'',text:line};
  });
}
function csRecap(session){
  const turns=wrapTranscript(session);
  const last=turns.filter(turn=>!turn.text.startsWith('[Partial turn')).at(-1);
  return `<div class="cw-aux">
    <details class="cw-recap" ${session.wrapRecapOpen?'open':''}><summary>${ic('activity',16)}<strong>Conversation recap</strong><small>${turns.length} ${turns.length===1?'turn':'turns'}</small>${ic('chevron-down',14)}</summary>
      <div class="cw-disclosed">${last?`<blockquote><p>“${h(last.text)}”</p><footer>${last.who?h(last.who)+' · ':''}<time>${callTime(last.at)}</time></footer></blockquote>
        <details class="cw-transcript"><summary>${ic('list',14)}Read transcript${ic('chevron-down',14)}</summary><div>${csTurnMarkup(turns)}</div></details>`:turns.length?'<p>The call ended during the first turn. The captured audio is available in the call record.</p>':'<p>No transcript was captured for this call.</p>'}</div>
    </details>
    <details class="cw-notes" ${session.wrapNotesOpen?'open':''}><summary>${ic('square-pen',16)}<strong>Call notes</strong><small data-cw-notes-status>${session.notes?.trim()?'Added':''}</small>${ic('chevron-down',14)}</summary>
      <div class="cw-disclosed"><textarea aria-label="Call notes" id="cs-notes" rows="2" placeholder="Add a detail worth remembering…"></textarea></div>
    </details>
  </div>`;
}
function csHandoff(previous){
  if(!previous)return '';
  if(typeof previous==='string')return `<div class="cs-handoff" role="status">${ic('history',15)}${h(previous)}</div>`;
  const record=studio.records.find(row=>row.key===previous.key) ||
    studio.records.find(row=>row.batch===studio.batch?.id && row.outcome===previous.outcome && people.some(p=>p.id===row.id&&p.name===previous.name));
  const person=record&&people.find(p=>p.id===record.id);
  return `<aside class="cs-handoff" role="status" aria-label="Previous call">
    <span class="cw-handoff-person">${person?sessionPerson(person):ic('history',16)}<span><small>Previous call</small><strong>${h(previous.name)}</strong></span></span>
    <span class="cw-handoff-outcome">${SproutsCallHistory.outcome(previous.outcome)}<small>Saved</small></span>
  </aside>`;
}
function csWrap(person, session) {
  const outcomes=sessionDispositions();
  const needsDate=outcomes.find(outcome=>outcome.label===session.outcome)?.requiresDate;
  const optedOut=session.outcome===callOptOutOutcome;
  const mainOutcomes=SproutsCallHistory.primaryOutcomes;
  const otherOutcomes=outcomes.filter(({label})=>!mainOutcomes.some(outcome=>outcome.label===label) && label!==callOptOutOutcome);
  const otherSelected=otherOutcomes.some(({label})=>label===session.outcome);
  const next=due().find(candidate=>candidate.id!==person.id);
  const option=(label,icon='',tone='')=>{
    const index=outcomes.findIndex(outcome=>outcome.label===label);
    const glyph=tone?`<span class="ag-colored-glyph" data-tone="${tone}" aria-hidden="true">${ic(icon,20)}</span>`:icon?ic(icon,14):'';
    const check=tone?`<i class="cs-choice-dot" aria-hidden="true">${ic('check',11)}</i>`:'';
    return `<label ${tone?'class="cw-card"':''}><input aria-label="${h(label)}" type="radio" name="outcome" value="${index}" ${session.outcome===label?'checked':''} required><span>${glyph}<b>${h(label)}</b>${check}</span></label>`;
  };
  const name=next?.name?.trim().split(/\s+/)[0];
  return `<section class="cs-wrap">
    <header class="cw-contact">${sessionPerson(person)}
      <div class="cw-identity"><strong>${h(person.name)}</strong><p>${SproutsDialerIdentity.roleCompany(person.role,person.company)}</p></div>
      <div class="cw-ended">${ic('phone',14)}Call ended<span aria-hidden="true">·</span><time>${callTime(session.duration||0)}</time></div>
    </header>
    <form data-cs-form>
      <div class="cs-wrap-content"><div class="cw-form">
        <fieldset class="cs-options"><legend><h1>How did the call go?</h1></legend>
          <div class="cs-main-options">${mainOutcomes.map(({label,icon,tone})=>option(label,icon,tone)).join('')}</div>
          <div class="cw-more-options">
            <details class="cs-other" ${otherSelected?'open':''}><summary>Other outcomes <span data-cs-extra-choice>${otherSelected?'· '+h(session.outcome):''}</span>${ic('chevron-down',14)}</summary>
              <div class="cs-secondary-options">${otherOutcomes.map(({label})=>option(label)).join('')}</div>
              <details class="cs-custom"><summary>Workspace outcomes</summary><label for="custom-outcome">New outcome name</label><div class="cs-add-line"><input id="custom-outcome" maxlength="50" placeholder="e.g. Partner referral"><button type="button" class="button" data-cs="add-outcome">Add</button></div><label class="cs-needs-date"><input type="checkbox" id="custom-needs-date"> Require a next-step date</label></details>
            </details>
            <div class="cs-dnc-option">${option(callOptOutOutcome,'flag')}</div>
          </div>
        </fieldset>
        <div class="cs-optout" aria-live="polite" ${optedOut?'':'hidden'}>${ic('flag',15)}Saving adds this contact and number to the workspace Do Not Call list for both dialing modes.</div>
        <div class="cw-fields">
          <div class="cs-date" ${needsDate?'':'hidden'}>${window.SproutsLaunchSchedule.field()}<p class="cw-date-error" id="followup-date-error" role="alert" hidden></p></div>
          <div class="cs-next-action" ${optedOut?'hidden':''}><label for="cs-next-action">Follow-up action <small>Optional</small></label>
            <input id="cs-next-action" value="${h(session.nextAction||'')}" placeholder="What will you do next?"></div>
        </div>
      </div>${csRecap(session)}</div>
      <footer class="cs-bar cw-save-bar">
        ${next?`<div class="cw-up-next">${sessionPerson(next)}<div><small>Next in queue</small><strong>${h(next.name)}</strong></div></div>`:'<div class="cw-up-next">'+ic('check',16)+'Last call in this queue</div>'}
        <div class="cs-actions">${next?'<button class="button cw-pause" type="submit" value="pause">Save &amp; pause</button>':''}<button class="button primary" type="submit" value="next">${next?'Save &amp; call '+h(name||'next contact'):'Save &amp; finish'}${ic(next?'arrow-right':'check',16)}</button></div>
      </footer>
    </form>
  </section>`;
}

function paintSession(root, person) {
  clearInterval(sessionTick);
  const session = studio.session;
  if(waitForRecoveredAudio(session))return;
  resumeLiveClock(session);
  const now = Date.now();
  if(session.phase==='ringing' && session.dialogueVersion==null)session.dialogueVersion=1;
  session.startedAt ||= now;
  session.notes ||= '';
  const noAnswer=person.noAnswer??(String(person.id)==='953101');
  const isCurrent = () => studio.session === session && root.isConnected && root.querySelector('[data-cs-surface]');
  const elapsed=()=>Math.floor(liveSeconds(session));
  const legacyMic=()=>{
    if(!session.dialogueVersion && session.repTurnMuted==null && elapsed()>=3)session.repTurnMuted=!!(session.muted && session.mutedAt<=session.connectedAt+3000);
  };
  if(session.phase==='ringing'||session.phase==='connected'){
    prepareDialogue(person);
  }
  const ringState=()=>{
    const ms=Date.now()-session.startedAt;
    if(ms<600)return 'Dialing';
    if(!noAnswer && ms>=2750)return 'Connecting';
    return 'Ringing';
  };
  let dialStatus=ringState();
  let turns=[];
  if(session.phase==='connected'){
    session.connectedAt ||= now;
    session.duration=elapsed();
    session.speechSeconds=liveSeconds(session);
    legacyMic();
    turns=updateCallTranscript(session,person,session.speechSeconds);
  }
  const copy=session.phase==='wrap'?csWrap(person,session):
    callRoom(person,session,session.phase==='connected'?'Connected':dialStatus,turns);
  root.innerHTML = '<div class="cs-surface" data-cs-surface data-phase="'+session.phase+'">'+copy+'</div>';
  root.addEventListener('error',event=>{
    if(event.target.matches?.('.cs-portrait img'))event.target.remove();
  },true);
  root.querySelectorAll('.cs-portrait img').forEach(img=>{
    if(img.complete && !img.naturalWidth) img.remove();
  });
  const notes=root.querySelector('#cs-notes');
  if(notes) {
    notes.value=session.notes;
    const status=root.querySelector('[data-fg-saved]');
    notes.oninput=()=>{
      session.notes=notes.value;
      const saved=persist();
      if(status && status.dataset.saved!==String(saved)){
        status.dataset.saved=String(saved);
        status.innerHTML=saved?ic('check',13)+'Draft saved':'Draft could not be saved';
      }
    };
  }
  bindCallGuide(root,person,session);
  let followScript=bindLiveScript(root,person,session),generatingScript=false;
  bindConversationTools(root);
  const surface=root.querySelector('[data-cs-surface]');
  let dock=document.querySelector('.cs-livebar');
  if(session.phase!=='wrap'){
    if(!dock) {
      dock=document.createElement('footer');
      dock.className='cs-bar cs-livebar';
      dock.setAttribute('aria-label','Call controls');
      root.closest('.workspace').append(dock);
    }
    dock.innerHTML=csControls(session,person,session.phase==='ringing'?dialStatus:session.muted?'Mic muted':'Connected');
    const portrait=dock.querySelector('.cs-portrait img');
    if(portrait){portrait.onerror=()=>portrait.remove();if(portrait.complete && !portrait.naturalWidth)portrait.remove();}
    dock.onkeydown=event=>{
      if(event.key==='Escape' && session.phase==='ringing'){event.preventDefault();dock.querySelector('[data-cs=cancel]')?.click();}
    };
  }else dock?.remove();
  let privacyWasOpen=false;
  surface.addEventListener('pointerdown',event=>{
    const privacy=event.target.closest('[data-cs=privacy]');
    if(privacy)privacyWasOpen=privacy.getAttribute('aria-expanded')==='true';
  });
  const log=surface.querySelector('[data-cs-turns]');
  const followSpeech=log?followSpokenPhrases(log):()=>{};
  const endConnectedCall=()=>{
    clearInterval(sessionTick);stopLiveSound();callTone('end');
    session.duration=elapsed();session.capturedUntil=liveSeconds(session);session.speechSeconds=session.capturedUntil;
    legacyMic();updateCallTranscript(session,person,session.capturedUntil,true);
    const portrait=visiblePortrait('.ring-orbit>.cs-portrait','.cs-livebar .cs-portrait');
    session.phase='wrap';persist();paint();focusStage();
    carryPortrait(portrait,view.querySelector('.cw-contact>.cs-portrait'));
    view.querySelector('[name="outcome"]')?.focus({preventScroll:true});
  };
  const handleAction=event=>{
    const button=event.target.closest('[data-cs]');
    if(!button || !isCurrent()) return;
    switch(button.dataset.cs) {
      case 'generate-script': {
        if(generatingScript||session.phase!=='connected'||person.brief)return;
        generatingScript=true;button.disabled=true;button.textContent='Generating…';
        setTimeout(()=>{
          if(!isCurrent()||session.phase!=='connected')return;
          const brief=api.generateCallBrief(ctx.id,ctx.step,person.id);generatingScript=false;
          if(!brief){button.disabled=false;button.innerHTML=ic('sparkles',14)+'Generate Script';notify('The script could not be generated. Try again.');return;}
          refreshCallingEligibility();
          delete session.autoScriptProgress;session.scriptExpanded={};
          const spoken=updateCallTranscript(session,person,liveSeconds(session));
          root.querySelector('.cs-live-script').outerHTML=csLiveScript(person,session,spoken);
          followScript=bindLiveScript(root,person,session);
          root.querySelector('[data-live-points]').innerHTML=talkingPoints(person).map(point=>'<li>'+h(point)+'</li>').join('');
          root.querySelector('[data-live-objections]').innerHTML=(person.objections||[]).map(o=>'<section><small>If they mention '+h(o.trigger.split(',')[0])+'</small><p>'+h(o.answer)+'</p></section>').join('');
          const drawer=root.querySelector('#cs-brief-drawer');if(drawer){drawer.innerHTML=csBrief(person);bindCallGuide(root,person,session);}
          persist();notify('Script generated. Whisper is following the conversation.');
        },450);return;
      }
      case 'privacy': showWhisperPrivacy(button,event.detail ? !privacyWasOpen : button.getAttribute('aria-expanded')!=='true');break;
      case 'add-outcome': {
        const field=root.querySelector('#custom-outcome'), label=field.value.trim();
        if(!label||sessionDispositions().some(o=>o.label.toLowerCase()===label.toLowerCase())){field.setCustomValidity(label?'This outcome already exists.':'Enter an outcome name.');field.reportValidity();field.setCustomValidity('');return;}
        studio.dispositions.push({label,requiresDate:root.querySelector('#custom-needs-date').checked});
        saveWorkspaceDispositions();session.outcome=label;persist();paint();view.querySelector('[name="outcome"]:checked')?.focus();break;
      }
      case 'cancel': clearInterval(sessionTick);stopLiveSound();callTone('end');cancelCall();break;
      case 'end': endConnectedCall();break;
      case 'mute':
        legacyMic();
        session.micCuts ||= [];
        if(session.muted){
          const cut=session.micCuts.at(-1);
          if(cut && cut.end==null)cut.end=liveSeconds(session);
        }else{
          session.mutedAt=Date.now();
          session.micCuts.push({start:liveSeconds(session),end:null});
        }
        session.muted=!session.muted;syncLiveSpeech(session,person);callTone(session.muted?'mute':'unmute');persist();
        button.setAttribute('aria-pressed',String(session.muted));
        button.innerHTML=ic(session.muted?'mic-off':'mic',16)+' '+(session.muted?'Unmute':'Mute');
        dock.querySelector('[data-cs-line]').textContent=session.muted?'Mic muted':'Connected';break;
      case 'dismiss': case 'restore': {
        session.whisperDismissed=button.dataset.cs==='dismiss';persist();
        const slot=root.querySelector('[data-cs-cue]');
        slot.innerHTML=csWhisper(session,person,!session.whisperDismissed,true);
        if(session.whisperDismissed)slot.querySelector('[data-cs=restore]').focus({preventScroll:true});
        else{
          slot.querySelector('.cs-whisper').focus({preventScroll:true});
        }
        break;
      }
    }
  };
  surface.onclick=handleAction;
  surface.addEventListener('focusin',event=>{
    if(event.target.matches('[data-cs=privacy]'))showWhisperPrivacy(event.target,true);
  });
  surface.addEventListener('focusout',event=>{
    if(event.target.matches('[data-cs=privacy]'))showWhisperPrivacy(event.target,false);
  });
  surface.onkeydown=event=>{
    if(event.key==='Escape' && event.target.matches('[data-cs=privacy]')){event.preventDefault();showWhisperPrivacy(event.target,false);}
  };
  if(dock?.isConnected)dock.onclick=handleAction;
  const form=root.querySelector('[data-cs-form]');
  if(form) {
    const followup=mountFollowupPicker(form,session);
    for(const [selector,field] of [['.cw-recap','wrapRecapOpen'],['.cw-notes','wrapNotesOpen']]){
      const details=form.querySelector(selector);
      details.ontoggle=()=>{if(isCurrent()&&session[field]!==details.open){session[field]=details.open;persist();}};
    }
    form.querySelector('#cs-notes').addEventListener('input',event=>{form.querySelector('[data-cw-notes-status]').textContent=event.target.value.trim()?'Added':'';});
    form.querySelector('#cs-next-action').oninput=e=>{session.nextAction=e.target.value;persist();};
    form.onchange=event=>{
      if(event.target.name==='outcome') {
        const outcome=sessionDispositions()[Number(event.target.value)];
        session.outcome=outcome.label;
        form.querySelector('[data-cs-extra-choice]').textContent=event.target.closest('.cs-secondary-options')?'· '+outcome.label:'';
        const optedOut=outcome.label===callOptOutOutcome;
        form.querySelector('.cs-optout').hidden=!optedOut;
        form.querySelector('.cs-next-action').hidden=optedOut;
        const needed=outcome.requiresDate;
        followup.show(needed,session.outcome);
      }
      persist();
    };
    form.onsubmit=event=>{
      event.preventDefault();if(!isCurrent() || !session.outcome) return;
      if(!followup.valid())return;
      if(!form.reportValidity()) return;
      completeCall(session.outcome,session.notes,followup.value(),event.submitter?.value==='next');
    };
  }
  persist();
  if(session.phase==='wrap') return;
  const demoEnd=session.dialogueVersion>=2?liveDialogueEnd(person,session):0;
  let playedRing=-1, busyPlayed=false;
  if(session.phase==='ringing' && Date.now()-session.startedAt<300)callTone('dialing');
  if(session.phase==='connected')syncLiveSpeech(session,person);
  let savedSecond=-1, announcedTurn=-1;
  const roomSurface=surface.querySelector('[data-call-room]');
  sessionTick=setInterval(()=>{
    if(!isCurrent()) { clearInterval(sessionTick);stopLiveSound();return; }
    if(session.phase==='ringing') {
      const age=Date.now()-session.startedAt;
      const nextStatus=ringState();
      if(nextStatus!==dialStatus){
        dialStatus=nextStatus;
        surface.querySelector('.cs-ringing').dataset.dialState=nextStatus;
        surface.querySelector('[data-dial-label]').textContent=nextStatus;
        dock.querySelector('[data-cs-line]').textContent=nextStatus;
        if(nextStatus==='Connecting')callTone('pickup');
      }
      const beat=Math.floor((age-600)/2600);
      if(noAnswer && age>=4320 && !busyPlayed){busyPlayed=true;callTone('unanswered');}
      else if(!busyPlayed && dialStatus==='Ringing' && playedRing!==beat){
        playedRing=beat;
        callTone('ringing',(age-600-beat*2600)/1000);
      }
      if(age<(noAnswer?4700:3300))return;
      stopRingback();
      if(noAnswer){clearInterval(sessionTick);session.duration=0;session.transcript='';completeCall('Call not answered','','',true);return;}
      const room=surface.querySelector('[data-call-room]');
      const portrait=visiblePortrait('.cs-dial-stage .ring-orbit>.cs-portrait');
      const previousHeight=room.querySelector('.cs-dial-stage').getBoundingClientRect().height;
      session.phase='connected';session.connectedAt=Date.now();session.speechSeconds=0;
      surface.dataset.phase='connected';
      room.classList.replace('cs-ringing','cs-connected');
      room.dataset.dialState='Connected';
      room.querySelector('[data-dial-label]').textContent='Connected';
      room.querySelector('.cs-handoff')?.remove();
      room.querySelector('.cs-call-grid').hidden=false;
      animateCallPickup(room,portrait,previousHeight);
      const line=dock.querySelector('.cs-connection');
      line.classList.add('cs-on');
      line.innerHTML='<i></i><b data-cs-line>Connected</b><time data-cs-clock>0:00</time>';
      const hangup=dock.querySelector('.cs-end');
      hangup.dataset.cs='end';hangup.querySelector('span:last-child').textContent='End call';
      dock.querySelector('.cs-mute').hidden=false;
      persist();syncLiveSpeech(session,person);
      return;
    }
    session.duration=elapsed();
    dock.querySelector('[data-cs-clock]').textContent=callTime(session.duration);
    const recipientClock=root.querySelector('[data-recipient-time]');if(recipientClock)recipientClock.textContent=parent.SproutsDialerModel.recipientTime(person).time;
    const next=liveSeconds(session);
    legacyMic();
    syncLiveSpeech(session,person);
    const turns=updateCallTranscript(session,person,next);
    followScript(turns,next);
    const revealCue=turns.some(turn=>turn.cueReady) && !root.querySelector('[data-cs-cue] > *');
    for(const turn of turns){
      const row=root.querySelector('[data-turn-index="'+turn.index+'"]');
      if(!row){
        root.querySelector('[data-cs-turns]').insertAdjacentHTML('beforeend',csTurnMarkup([turn],true,true,person));
      }else{
        const caption=row.querySelector('p');
        const displayed=caption.childElementCount;
        if(turn.spoken?.length>displayed){
          const additions=turn.spoken.slice(displayed).map(word=>captionWord(word,true));
          caption.insertAdjacentHTML('beforeend',(displayed?' ':'')+additions.join(' '));
        }
      }
    }
    const currentVoice=turns.find(t=>next>=t.at && next<t.at+(t.duration||1.7) && !(t.role==='rep'&&session.muted));
    const finished=turns.filter(turn=>turn.at+turn.duration<=next && turn.text).at(-1);
    if(finished && finished.index>announcedTurn){
      root.querySelector('[data-completed-turn]').textContent=finished.who+'. '+finished.text;
      announcedTurn=finished.index;
    }
    const meter=root.querySelector('.cs-speech-meter');
    const level=voiceLevel();
    roomSurface.style.setProperty('--voice-level',level.toFixed(3));
    meter.dataset.speaking=String(!!currentVoice);
    if(currentVoice)meter.dataset.voice=currentVoice.role;
    for(const row of root.querySelectorAll('[data-turn-index]')){
      const speaking=Number(row.dataset.turnIndex)===currentVoice?.index;
      if(row.hasAttribute('data-speaking')!==speaking)row.toggleAttribute('data-speaking',speaking);
    }
    if(revealCue){
      const slot=root.querySelector('[data-cs-cue]');
      const standby=root.querySelector('[data-cs-listening]');
      const movePrivacyFocus=standby.contains(document.activeElement);
      const privacyOpen=movePrivacyFocus && document.activeElement.getAttribute('aria-expanded')==='true';
      standby.hidden=true;
      slot.innerHTML=csWhisper(session,person,true,true);
      if(movePrivacyFocus){
        const privacy=slot.querySelector('[data-cs=privacy]');
        privacy?.focus({preventScroll:true});
        showWhisperPrivacy(privacy,privacyOpen);
      }
    }
    if(session.duration!==savedSecond){savedSecond=session.duration;persist();}
    followSpeech();
    session.speechSeconds=next;
    // Allow the goodbye to settle before the rep logs the outcome.
    if(demoEnd>0 && next>=demoEnd+1.8)endConnectedCall();
  },50);
}

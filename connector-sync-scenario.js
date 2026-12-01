/* Shared Sync Scenario state for CRM and sales engagement connectors. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.SproutsSyncScenario=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const months=['3 months','6 months','12 months'];
  const directions=['inbound','outbound'];
  const hasLeadObject=names=>names.includes('Leads');
  const personCreateOn=s=>!!s.outbound&&['Contacts','Leads'].some(name=>s.entities?.[name]?.outbound?.enabled&&s.entities[name].outbound.create);
  const needsPersonChoice=(s,names)=>hasLeadObject(names)&&personCreateOn(s);
  const outboundOn=(s,name)=>!!s.outbound&&!!s.entities?.[name]?.outbound?.enabled;
  const contactAccountWarning=s=>outboundOn(s,'Contacts')&&!outboundOn(s,'Accounts')?'Contacts whose account is not in your CRM will not sync. Consider creating new people as Leads.':'';
  const effectiveHistoricalRange=(s,previousRange='None')=>{
    if(!s.inbound||!s.historic)return 'None';
    if(!s.historicRangeChanged&&s.months==='3 months'&&/^Last (30 days|1 month)$/.test(previousRange))return previousRange;
    return 'Last '+s.months;
  };
  function normalize(s,names){
    s.months=months.includes(s.months)?s.months:'3 months';
    s.newPersonRecordType=['Contacts','Leads'].includes(s.newPersonRecordType)?s.newPersonRecordType:null;
    s.entities ||= {};
    for(const name of names){
      const entity=s.entities[name] ||= {enabled:false};
      for(const side of directions){
        const policy=entity[side] ||= {enabled:!!entity.enabled,create:true,update:true,conditions:[]};
        policy.create=policy.create!==false;
        policy.update=policy.update!==false;
        policy.conditions=Array.isArray(policy.conditions)?policy.conditions:[];
        if(!policy.create&&!policy.update){policy.enabled=false;policy.autoDisabled=true;}
        else policy.autoDisabled=false;
      }
      entity.enabled=entity.inbound.enabled||entity.outbound.enabled;
    }
    if(!hasLeadObject(names)||!personCreateOn(s))s.newPersonRecordType=null;
    else if(s.newPersonRecordType&&(!s.entities[s.newPersonRecordType]?.outbound?.enabled||!s.entities[s.newPersonRecordType].outbound.create))s.newPersonRecordType=null;
    return s;
  }
  function choosePersonType(s,type,names){
    if(!hasLeadObject(names)||!['Contacts','Leads'].includes(type))return s;
    const selected=s.entities?.[type]?.outbound;
    if(!selected)return s;
    selected.enabled=true;selected.create=true;selected.autoDisabled=false;
    const other=s.entities[type==='Contacts'?'Leads':'Contacts']?.outbound;
    if(other){other.create=false;if(!other.update){other.enabled=false;other.autoDisabled=true;}}
    s.newPersonRecordType=type;
    return normalize(s,names);
  }
  function transition(s,key,name,side,names){
    if(directions.includes(key)||key==='historic'){s[key]=!s[key];if(key==='historic')s.historicRangeChanged=true;}
    else if(key==='activity')s.activityTypes[name]=!s.activityTypes[name];
    else if(key==='entity'){
      const sides=side?[side]:directions;
      for(const selectedSide of sides){
        const policy=s.entities?.[name]?.[selectedSide];if(!policy)continue;
        const next=!policy.enabled;
        policy.enabled=next;
        if(next&&!policy.create&&!policy.update)policy.create=true;
        policy.autoDisabled=false;
      }
    }else if(key==='create'||key==='update'){
      const policy=s.entities?.[name]?.[side];if(!policy)return s;
      policy[key]=!policy[key];
      if(!policy.create&&!policy.update){policy.enabled=false;policy.autoDisabled=true;}
      else if(policy[key]){policy.enabled=true;policy.autoDisabled=false;}
      if(side==='outbound'&&key==='create'&&['Contacts','Leads'].includes(name))s.newPersonRecordType=null;
    }
    return normalize(s,names);
  }
  function validate(s,names){
    const directionError=!s.inbound&&!s.outbound?'Pick at least one direction.':'';
    const objectError=!directionError&&!names.some(name=>directions.some(side=>s[side]&&s.entities?.[name]?.[side]?.enabled))?'Enable at least one record type.':'';
    const selected=s.entities?.[s.newPersonRecordType]?.outbound;
    const personError=!directionError&&needsPersonChoice(s,names)&&(!s.newPersonRecordType||!selected?.enabled||!selected.create)?'Choose whether new people are created as Contacts or Leads.':'';
    const errors=[directionError,objectError,personError].filter(Boolean);
    return {valid:errors.length===0,errors,directionError,objectError,personError};
  }
  return {months,normalize,transition,validate,choosePersonType,needsPersonChoice,contactAccountWarning,effectiveHistoricalRange,hasLeadObject};
});

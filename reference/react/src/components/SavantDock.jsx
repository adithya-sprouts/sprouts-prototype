import React,{useMemo} from "react";
import {ArrowRight,Check,TriangleAlert} from "lucide-react";
import {SavantOrb} from "./SavantOrb";
import "./savant-dock.css";

const PRIORITY={approval:7,error:6,complete:5,working:4,suggestion:3,attention:2,idle:1};

function workspaceCue(context){
  const count=context?.selected||0;
  const meta=context?.selectionMeta||{};
  const entity=(context?.tab||"records").toLowerCase();
  if(entity==="contacts"&&count>=4&&meta.missingEmail>0){
    return {state:"suggestion",label:`${meta.missingEmail} can be enriched`,actionLabel:"Ask Savant"};
  }
  if(count>=12){
    return {state:"suggestion",label:`I can research these ${count}`,actionLabel:"Ask Savant"};
  }
  if(!count&&(context?.filters||0)>=3){
    return {state:"suggestion",label:"Save this as a segment?",actionLabel:"Ask Savant"};
  }
  if(count>=3)return {state:"attention",label:"",actionLabel:""};
  return {state:"idle",label:"",actionLabel:""};
}

export function resolveSavantDockState(lifecycle,context,{showCompletion=false}={}){
  const task=lifecycle||{state:"idle"};
  const normalized=task.state==="complete"&&!showCompletion?{state:"idle"}:task;
  const cue=workspaceCue(context);
  return PRIORITY[normalized.state]>=PRIORITY[cue.state]?normalized:cue;
}

export default function SavantDock({lifecycle,context,showCompletion=false,theme="light",placement="edge-top",presentation="legacy",onOpen}){
  const status=useMemo(()=>resolveSavantDockState(lifecycle,context,{showCompletion}),[lifecycle,context,showCompletion]);
  const hasCopy=Boolean(status.label)&&status.state!=="idle"&&status.state!=="attention";
  const isTop=presentation==="orb-first"||presentation==="mini-status";
  const showIdentity=isTop&&presentation==="mini-status"&&!hasCopy;
  const orbState=status.state==="working"?"thinking":status.state==="complete"?"success":"idle";
  const actionLabel=status.actionLabel||(status.state==="approval"?"Review":status.state==="error"?"Review":"View");
  const Icon=status.state==="complete"?Check:status.state==="error"||status.state==="approval"?TriangleAlert:ArrowRight;
  return <aside className={`savant-dock savant-dock--${placement}${isTop?" savant-dock--top":""} savant-dock--${presentation} is-${status.state}${hasCopy?" has-copy":""}${showIdentity?" has-identity":""}`} data-state={status.state} data-presentation={presentation} aria-label="Savant ambient dock">
    <button type="button" className="savant-dock__presence" aria-label={hasCopy?`Open Savant: ${status.label}`:"Open Savant"} aria-expanded="false" onClick={onOpen}>
      <span className="savant-dock__orb"><SavantOrb state={orbState} theme={theme} size={28} label="Savant"/></span>
      {showIdentity&&<span className="savant-dock__identity">Savant</span>}
      {hasCopy&&<span className="savant-dock__copy"><strong>{status.label}</strong>{status.detail&&<small>{status.detail}</small>}</span>}
    </button>
    {hasCopy&&status.state!=="working"&&<button type="button" className="savant-dock__action" onClick={onOpen}>{actionLabel}<Icon size={12} aria-hidden="true"/></button>}
    <span className="savant-dock__live" aria-live="polite" aria-atomic="true">{hasCopy?status.label:""}</span>
  </aside>;
}

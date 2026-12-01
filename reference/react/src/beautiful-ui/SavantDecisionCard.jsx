import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {Button,Checkbox,Input,RadioGroup,RadioGroupItem} from "../shadcn/ui";

const AUTO_ADVANCE_MS=320;
const QUESTION_EXIT_MS=120;
const QUESTION_ENTER_MS=170;

function normaliseAnswers(questions,answers,customAnswers){
  return Object.fromEntries(questions.map(question=>{
    const custom=customAnswers[question.id]?.trim();
    const answer=answers[question.id];
    if(question.type==="check")return [question.id,custom?[...(Array.isArray(answer)?answer:[]),custom]:(Array.isArray(answer)?answer:[])];
    return [question.id,custom||answer||""];
  }));
}

export default function SavantDecisionCard({
  questions=[],
  currentStep,
  onCurrentStepChange,
  initialAnswers={},
  actionType="clarification",
  onAnswerChange,
  onComplete,
  onCancel,
  finalActionLabel="Send"
}){
  const [internalStep,setInternalStep]=useState(0);
  const [displayStep,setDisplayStep]=useState(currentStep??0);
  const [answers,setAnswers]=useState(initialAnswers);
  const [customAnswers,setCustomAnswers]=useState({});
  const [direction,setDirection]=useState("forward");
  const [phase,setPhase]=useState("idle");
  const [height,setHeight]=useState(null);
  const contentRef=useRef(null);
  const transitionTimer=useRef(null);
  const settleTimer=useRef(null);
  const advanceTimer=useRef(null);
  const step=currentStep??internalStep;
  const question=questions[displayStep];
  const consequential=actionType==="consequential";

  const updateStep=next=>{
    if(currentStep===undefined)setInternalStep(next);
    onCurrentStepChange?.(next);
  };

  const emitAnswers=(nextAnswers=answers,nextCustom=customAnswers)=>{
    const normalised=normaliseAnswers(questions,nextAnswers,nextCustom);
    onAnswerChange?.(normalised);
    return normalised;
  };

  const isValid=current=>{
    if(!current)return false;
    if(customAnswers[current.id]?.trim())return true;
    const value=answers[current.id];
    if(current.required===false&&(!value||(Array.isArray(value)&&value.length===0)))return true;
    if(current.type==="check")return Array.isArray(value)&&value.length>0;
    return Boolean(value);
  };

  const moveTo=next=>{
    if(next<0||next>=questions.length||next===displayStep)return;
    window.clearTimeout(transitionTimer.current);
    window.clearTimeout(settleTimer.current);
    setDirection(next>displayStep?"forward":"backward");
    setPhase("out");
    transitionTimer.current=window.setTimeout(()=>{
      updateStep(next);
      setDisplayStep(next);
      setPhase("in");
      settleTimer.current=window.setTimeout(()=>setPhase("idle"),QUESTION_ENTER_MS);
    },QUESTION_EXIT_MS);
  };

  const complete=(nextAnswers=answers,nextCustom=customAnswers)=>onComplete?.(emitAnswers(nextAnswers,nextCustom));
  const continueFlow=()=>{
    if(!isValid(question))return;
    if(displayStep<questions.length-1)moveTo(displayStep+1);
    else complete();
  };

  const scheduleAdvance=(nextAnswers,nextCustom)=>{
    if(consequential)return;
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current=window.setTimeout(()=>{
      if(displayStep<questions.length-1)moveTo(displayStep+1);
      else complete(nextAnswers,nextCustom);
    },AUTO_ADVANCE_MS);
  };

  const selectRadio=value=>{
    const nextAnswers={...answers,[question.id]:value};
    const nextCustom={...customAnswers,[question.id]:""};
    setAnswers(nextAnswers);
    setCustomAnswers(nextCustom);
    emitAnswers(nextAnswers,nextCustom);
    scheduleAdvance(nextAnswers,nextCustom);
  };

  const toggleCheck=(value,checked)=>{
    const previous=Array.isArray(answers[question.id])?answers[question.id]:[];
    const nextValue=checked?[...new Set([...previous,value])]:previous.filter(item=>item!==value);
    const nextAnswers={...answers,[question.id]:nextValue};
    setAnswers(nextAnswers);
    emitAnswers(nextAnswers,customAnswers);
  };

  const setCustom=value=>{
    window.clearTimeout(advanceTimer.current);
    const nextCustom={...customAnswers,[question.id]:value};
    const nextAnswers={...answers,[question.id]:question.type==="check"?(answers[question.id]||[]):""};
    setCustomAnswers(nextCustom);
    setAnswers(nextAnswers);
    emitAnswers(nextAnswers,nextCustom);
  };

  const skip=()=>{
    if(question.required!==false)return;
    if(displayStep<questions.length-1)moveTo(displayStep+1);
    else complete();
  };

  useEffect(()=>{
    if(step!==displayStep)moveTo(step);
  },[step]);

  useLayoutEffect(()=>{
    const content=contentRef.current;
    if(content)setHeight(content.scrollHeight);
  },[displayStep,answers,customAnswers,question?.q,question?.description]);

  useEffect(()=>{
    const content=contentRef.current;
    if(!content||typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(()=>setHeight(content.scrollHeight));
    observer.observe(content);
    return()=>observer.disconnect();
  },[displayStep]);

  useEffect(()=>()=>{
    window.clearTimeout(transitionTimer.current);
    window.clearTimeout(settleTimer.current);
    window.clearTimeout(advanceTimer.current);
  },[]);

  if(!question)return null;
  const answer=answers[question.id];
  const custom=customAnswers[question.id]||"";
  const valid=isValid(question);
  const isLast=displayStep===questions.length-1;
  const showExplicitAction=consequential||question.type==="check"||question.autoAdvance===false;

  return <section className="sh-decision-card" data-action-type={actionType} aria-label={question.q}>
    <div className="sh-decision-viewport" style={height===null?undefined:{height:`${height}px`}} data-ready={height!==null||undefined}>
      <div ref={contentRef} className="sh-decision-question" data-phase={phase} data-direction={direction}>
        <header><h3>{question.q}</h3>{question.description&&<p>{question.description}</p>}</header>
        {question.type==="radio"&&<RadioGroup className="sh-decision-options" value={custom.trim()?"":answer||""} onValueChange={selectRadio}>{question.options.map(option=><label className="sh-decision-option" key={option.value}><RadioGroupItem value={option.value} aria-label={option.label}/><span>{option.label}</span>{option.meta&&<small>{option.meta}</small>}</label>)}</RadioGroup>}
        {question.type==="check"&&<div className="sh-decision-options" role="group" aria-label={question.q}>{question.options.map(option=>{const checked=Array.isArray(answer)&&answer.includes(option.value);return <label className="sh-decision-option" key={option.value}><Checkbox checked={checked} onCheckedChange={next=>toggleCheck(option.value,next===true)} aria-label={option.label}/><span>{option.label}</span>{option.meta&&<small>{option.meta}</small>}</label>})}</div>}
        {question.allowCustom&&<Input className="sh-decision-custom" value={custom} onChange={event=>setCustom(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"&&!event.nativeEvent.isComposing&&custom.trim()){event.preventDefault();continueFlow()}}} placeholder="Something else…" aria-label={`Custom answer for ${question.q}`}/>}
        <footer><div className="sh-decision-progress">{questions.length>1&&<><Button type="button" variant="ghost" size="icon" aria-label="Previous question" disabled={displayStep===0||phase!=="idle"} onClick={()=>moveTo(displayStep-1)}><ChevronLeft size={14}/></Button><span>{displayStep+1} / {questions.length}</span><Button type="button" variant="ghost" size="icon" aria-label="Next question" disabled={!valid||displayStep===questions.length-1||phase!=="idle"} onClick={()=>moveTo(displayStep+1)}><ChevronRight size={14}/></Button></>}</div><div className="sh-decision-actions">{question.required===false&&<Button type="button" variant="ghost" size="sm" onClick={skip}>Skip</Button>}{onCancel&&<Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>}{showExplicitAction&&<Button type="button" size="sm" disabled={!valid} onClick={continueFlow}>{isLast?finalActionLabel:"Continue"}</Button>}</div></footer>
      </div>
    </div>
  </section>;
}

import { useEffect,useRef,useState } from 'react'
import type { KeyboardEvent } from 'react'
import { fresh,isPassageComplete,metrics,releaseHeld,stroke,type Run } from '../../../../packages/typing/engine'
import { lessons } from '../../../../packages/typing/lessons'
import {isPracticeMode,PassageStream,type Exercise} from '../../../../packages/typing/training'
import {benchmarkSpeed} from '../../../../packages/typing/adaptive'
import { caps,forChar } from '../../../../packages/keyboard/layout'
import { playKey,warmAudio } from '../../../../packages/sound/keys'
import type { Profile,State,Submission } from '../../../../packages/shared/types'
type Phase='ready'|'running'|'paused'|'saving'|'error'|'done'
const supported=new Set(caps.map(k=>k.code))
const backspace=caps.find(k=>k.code==='Backspace')!
type Feedback='correct'|'wrong'|'neutral'
type PracticeFlow={initial:()=>Exercise;next:(state:State)=>Exercise}
const minimumVisualContactMs=72
function newClock(){return {base:0,since:0,wall:0,id:crypto.randomUUID()}}
function inputTime(stamp:number|undefined){
  const now=performance.now()
  if(!stamp||!Number.isFinite(stamp))return now
  const relative=stamp>1e12?stamp-performance.timeOrigin:stamp
  return relative>=0&&relative<=now?relative:now
}
export function usePractice(profile:Profile,update:(s:State)=>void,flow?:PracticeFlow){
  const [lesson,setLesson]=useState<Exercise>(()=>flow?.initial()??lessons[0])
  const mode=lesson.options?.mode
  const limit=(lesson.options?.seconds??0)*1000
  const stream=useRef<PassageStream|null>(null)
  const endless=mode!=='custom'&&!!(limit||lesson.options?.continuous)
  const engine=useRef<Run>(null!)
  const clock=useRef<ReturnType<typeof newClock>>(null!)
  const field=useRef<HTMLDivElement>(null)
  engine.current??=fresh(lesson.text,isPracticeMode(mode))
  clock.current??=newClock()
  const [phase,setPhase]=useState<Phase>('ready'),phaseRef=useRef<Phase>('ready')
  const [revision,refresh]=useState(0),[saveError,setSaveError]=useState('')
  const [capsOn,setCapsOn]=useState(false)
  const [celebration,setCelebration]=useState<{id:string;wpm?:number}|null>(null)
  // A short tap can begin and end between paints. Keep its visual impulse separate from scoring.
  const contacts=useRef(new Map<string,{down:number;timer?:number}>())
  const visualKeys=useRef(new Map<string,Feedback>())
  const change=(p:Phase)=>{phaseRef.current=p;setPhase(p)}
  const render=()=>refresh(v=>v+1)
  const time=(at=performance.now())=>Math.min(limit||Infinity,clock.current.base+(phaseRef.current==='running'?Math.max(0,at-clock.current.since):0))
  function clearContacts(){
    for(const contact of contacts.current.values())window.clearTimeout(contact.timer)
    contacts.current.clear();visualKeys.current.clear()
  }
  function contactDown(code:string,sig:Feedback){
    window.clearTimeout(contacts.current.get(code)?.timer)
    contacts.current.delete(code);contacts.current.set(code,{down:performance.now()})
    visualKeys.current.delete(code);visualKeys.current.set(code,sig)
  }
  function contactUp(code:string){
    const contact=contacts.current.get(code)
    if(!contact)return 0
    const age=performance.now()-contact.down
    const release=()=>{contacts.current.delete(code);visualKeys.current.delete(code);render()}
    if(age>=minimumVisualContactMs)release()
    else contact.timer=window.setTimeout(release,minimumVisualContactMs-age)
    return Math.max(0,32-age)
  }
  function pause(){
    if(phaseRef.current==='ready'){releaseHeld(engine.current,time());clearContacts();render();return}
    if(phaseRef.current!=='running')return
    if(limit&&time()>=limit){void finish();return}
    clock.current.base=time();releaseHeld(engine.current,clock.current.base);clearContacts();change('paused');render()
  }
  function focus(){
    if(profile.settings.sound)warmAudio(profile.settings.switchSound)
    field.current?.focus({preventScroll:true})
  }
  function resume(){if(phaseRef.current==='paused'){clock.current.since=performance.now();change('running')}focus()}
  async function finish(){
    if(!engine.current.attempts||['saving','done'].includes(phaseRef.current))return
    const elapsed=time()
    for(const code of engine.current.held){
      const delay=contactUp(code)
      if(profile.settings.sound)playKey(code,true,profile.settings.volume,profile.settings.switchSound,delay)
    }
    releaseHeld(engine.current,elapsed);clock.current.base=elapsed;change('saving')
    const payload:Submission={id:clock.current.id,profileId:profile.id,lesson:lesson.id,exercise:lesson.options,started:clock.current.wall,duration:elapsed,events:engine.current.events}
    const complete=isPassageComplete(engine.current)
    const perfect=complete&&engine.current.correct===engine.current.attempts&&!engine.current.backspaces
    const score=metrics(engine.current,elapsed)
    const wpm=score.elapsed>=1000?benchmarkSpeed(score):undefined
    try{
      const state=await window.studio.save(payload)
      update(state)
      if(mode==='adaptive'&&complete&&flow){
        openExercise(flow.next(state))
        if(perfect)setCelebration({id:payload.id,wpm})
      }else change('done')
    }catch(e){setSaveError(String(e));change('error')}
  }
  function input(type:'down'|'up',code:string,key:string,repeat=false,stamp?:number){
    if(!['ready','running'].includes(phaseRef.current)||!supported.has(code)||repeat)return
    const s=engine.current,eventTime=inputTime(stamp)
    if(phaseRef.current==='ready' && type==='down' && key.length===1){
      clock.current.since=eventTime;clock.current.wall=Date.now();change('running')
    }
    if(s.events.length+s.held.size>=99900||limit&&time(eventTime)>=limit){void finish();return}
    if(endless&&s.buffer.length+24>s.text.length)s.text=stream.current!.ensure(s.buffer.length+128)
    const at=Math.max(s.events.at(-1)?.at??0,time(eventTime))
    if(!stroke(s,{type,code,key,at},repeat))return
    if(type==='down')contactDown(code,s.feedback.get(code)??'neutral')
    else contactUp(code)
    if(profile.settings.sound)playKey(code,type==='up',profile.settings.volume,profile.settings.switchSound)
    render();if(!endless&&isPassageComplete(s))void finish()
  }
  function physical(e:KeyboardEvent<HTMLDivElement>,type:'up'|'down'){
    if(e.target!==field.current||e.nativeEvent.isComposing)return
    if(e.code==='Escape'&&type==='down'){e.preventDefault();pause();return}
    if(e.code==='Tab'){input(type,e.code,e.key,e.repeat,e.timeStamp);return}
    if(e.code==='F4'&&e.altKey)return
    if(type==='down'&&(e.ctrlKey||e.metaKey||e.altKey)&&e.key.length===1){e.preventDefault();return}
    if(!supported.has(e.code))return
    e.preventDefault();setCapsOn(e.getModifierState('CapsLock'));input(type,e.code,e.key,e.repeat,e.timeStamp)
  }
  function reset(selection:Exercise|string=lesson){
    if(phaseRef.current==='saving')return
    const next=typeof selection==='string'?lessons.find(l=>l.id===selection):selection
    if(!next)return
    setCelebration(null)
    openExercise(next)
  }
  function openExercise(next:Exercise){
    clearContacts()
    setLesson(next)
    stream.current=new PassageStream(next)
    engine.current=fresh(next.text,isPracticeMode(next.options?.mode))
    clock.current=newClock()
    change('ready')
    setCapsOn(false)
    setSaveError('')
    render()
  }
  const current=useRef({pause,finish})
  current.current={pause,finish}
  useEffect(()=>{
    if(phase!=='running')return
    const id=window.setInterval(render,160)
    const timeout=limit?window.setTimeout(()=>void current.current.finish(),Math.ceil(limit-time())):undefined
    return()=>{clearInterval(id);clearTimeout(timeout)}
  },[phase,limit])
  useEffect(()=>()=>clearContacts(),[])
  useEffect(()=>{
    if(!celebration)return
    const timer=window.setTimeout(()=>setCelebration(null),2220)
    return()=>window.clearTimeout(timer)
  },[celebration])
  useEffect(()=>{if(profile.settings.sound)void warmAudio(profile.settings.switchSound,false)},[profile.settings.sound,profile.settings.switchSound])
  useEffect(()=>{const blur=()=>current.current.pause(),hidden=()=>{if(document.hidden)blur()};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',hidden);return()=>{window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hidden)}},[])
  void revision
  const run=engine.current
  const nextKey=run.correctingWord?backspace:forChar(run.text[run.buffer.length])
  const score=metrics(run,time())
  if(mode==='benchmark')score.net=benchmarkSpeed(score)
  return {lesson,sessionId:clock.current.id,text:run.text,limit,engine:run,nextKey,visualKeys:visualKeys.current as ReadonlyMap<string,Feedback>,score,phase,field,saveError,capsOn,setCapsOn,pause,focus,resume,finish,input,physical,reset,celebration}
}
export type Practice=ReturnType<typeof usePractice>

export type Stroke = {type:'down'|'up';code:string;key:string;at:number}
export type FirstAttempt = {correct:boolean;at:number}
export type Run = {
  text:string; buffer:string[]; held:Set<string>; feedback:Map<string,'correct'|'wrong'>; events:Stroke[];
  attempts:number; correct:number; backspaces:number; corrected:number; downs:number; uncorrected:number; closedWords:number;
  first:number|null; lastInput:number|null; activeMs:number; samples:{t:number;wpm:number}[];
  errors:Record<string,number>;keyAttempts:Record<string,number>; lastVerdict:'correct'|'wrong'|null; correctingWord:boolean
  firstAttempts?:FirstAttempt[]
}
export function fresh(text:string,observeFirstAttempts=false):Run {
  return {text,buffer:[],held:new Set(),feedback:new Map(),events:[],attempts:0,correct:0,backspaces:0,corrected:0,downs:0,uncorrected:0,closedWords:0,first:null,lastInput:null,activeMs:0,samples:[],errors:{},keyAttempts:{},lastVerdict:null,correctingWord:false,firstAttempts:observeFirstAttempts?[]:undefined}
}
export function isPassageComplete(s:Run) {
  return s.buffer.length===s.text.length && s.uncorrected===0
}
export function metrics(s:Run,now:number) {
  const elapsed=s.first===null?0:Math.max(0,now-s.first)
  const minutes=elapsed/60000
  const uncorrected=s.uncorrected
  const gross=minutes?s.attempts/5/minutes:0
  return {elapsed,activeMs:s.activeMs,gross,net:Math.max(0,gross-(minutes?uncorrected/minutes:0)),accuracy:s.attempts?100*s.correct/s.attempts:0,
    finalAccuracy:s.buffer.length?100*(1-uncorrected/s.buffer.length):0,attempts:s.attempts,correct:s.correct,incorrect:s.attempts-s.correct,
    backspaces:s.backspaces,corrected:s.corrected,uncorrected,totalKeys:s.downs,keyAttempts:s.keyAttempts,
    words:s.closedWords+Number(isPassageComplete(s) && /\S/.test(s.buffer.at(-1)??'')),progress:s.buffer.length}
}
export function stroke(s:Run,e:Stroke,repeat=false) {
  if(repeat)return false
  if(e.type==='up'){if(!s.held.delete(e.code))return false;s.feedback.delete(e.code);s.events.push(e);return true}
  if(s.held.has(e.code)||isPassageComplete(s))return false
  s.held.add(e.code);s.events.push(e);s.downs++
  if(e.key!=='Backspace' && e.key.length!==1)return true
  // A locked word has already been scored. Further printable presses give feedback until it is repaired.
  if(s.correctingWord && e.key!=='Backspace'){
    s.lastVerdict='wrong';s.feedback.set(e.code,'wrong')
    return true
  }
  if(!s.attempts && e.key==='Backspace')return true
  if(s.first===null)s.first=e.at
  if(s.lastInput!==null)s.activeMs+=Math.max(0,Math.min(5000,e.at-s.lastInput))
  s.lastInput=e.at
  if(e.key==='Backspace'){
    s.backspaces++
    const removed=s.buffer.pop()
    if(removed!==undefined){
      if(removed!==s.text[s.buffer.length]){s.corrected++;s.uncorrected--}
      if(/\s/.test(removed)&&/\S/.test(s.buffer.at(-1)??''))s.closedWords--
    }
    if(s.uncorrected===0)s.correctingWord=false
    s.lastVerdict=null
  } else {
    const position=s.buffer.length,wanted=s.text[position],ok=wanted===e.key
    if(s.firstAttempts && !s.firstAttempts[position])s.firstAttempts[position]={correct:ok,at:e.at}
    s.keyAttempts[wanted]=(s.keyAttempts[wanted]||0)+1
    s.attempts++;s.correct+=Number(ok);s.lastVerdict=ok?'correct':'wrong';s.feedback.set(e.code,s.lastVerdict)
    if(!ok)s.errors[wanted]=(s.errors[wanted]||0)+1
    // A misplaced space or a letter typed on a separator cannot consume the next position.
    if(ok || (wanted!==' ' && e.key!==' ')){
      if(e.key===' ' && /\S/.test(s.buffer.at(-1)??''))s.closedWords++
      s.buffer.push(e.key)
      if(!ok)s.uncorrected++
    }
    const next=s.text[s.buffer.length]
    s.correctingWord=s.uncorrected>0 && (next===undefined || next===' ' || e.key===' ')
  }
  const relative=e.at-s.first
  const last=s.samples.at(-1)
  if(relative>=1000 && (!last||relative-last.t>=1000))s.samples.push({t:relative,wpm:metrics(s,e.at).net})
  return true
}
export function releaseHeld(s:Run,at:number){for(const code of [...s.held])stroke(s,{type:'up',key:'',code,at})}
export function replay(text:string,events:Stroke[],observeFirstAttempts=false) {const s=fresh(text,observeFirstAttempts);for(const e of events)stroke(s,e);return s}
export type Score=ReturnType<typeof metrics>

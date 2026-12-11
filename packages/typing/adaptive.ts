import type {Session} from '../shared/types'
import type {Run} from './engine'
import type {ExerciseOptions} from './training'
import {countTarget,generatedPassageId,shortPassages,storyPassages} from './practiceContent'

export const masteryAttempts = 20
export const masteryCorrect = 19
export const masteryParagraphs = 3
export const dailyPracticeMs = 120_000
const reviewDelayMs = 24*60*60*1000
const maxRecent = 48

type PairTiming = {count:number;ms:number}
export type PracticeReport = {
  passage:string
  target?:string
  firstCorrect:number
  firstTotal:number
  keys:Record<string,string>
  pairs:Record<string,PairTiming>
}

export function observePractice(run:Run,passage:string,target:string|undefined,timed:boolean):PracticeReport {
  const report:PracticeReport={passage,target,firstCorrect:0,firstTotal:0,keys:{},pairs:{}}
  const attempts=run.firstAttempts??[]
  for(const [i,attempt] of attempts.entries()){
    if(!attempt)continue
    report.firstTotal++
    report.firstCorrect+=Number(attempt.correct)
    if(timed)continue
    const key=run.text[i].toLowerCase()
    report.keys[key]=(report.keys[key]??'')+(attempt.correct?'1':'0')
    const prior=attempts[i-1]
    const pair=run.text.slice(i-1,i+1).toLowerCase()
    if(!attempt.correct||!prior?.correct||!/^[a-z]{2}$/.test(pair))continue
    const delay=attempt.at-prior.at
    if(delay<20||delay>1200)continue
    const timing=report.pairs[pair]??={count:0,ms:0}
    timing.count++
    timing.ms+=Math.round(delay)
  }
  return report
}

function recentAdaptive(sessions:readonly Session[]){
  return sessions.filter(s=>s.exercise?.mode==='adaptive'&&s.exercise.practice).slice(0,maxRecent)
}

export function keyProgress(sessions:readonly Session[],key:string){
  let attempts=0,correct=0
  const passages=new Set<string>()
  for(const s of recentAdaptive(sessions)){
    const report=s.exercise!.practice!
    const outcomes=report.keys[key]
    if(!outcomes)continue
    const sample=outcomes.slice(Math.max(0,outcomes.length-(masteryAttempts-attempts)))
    attempts+=sample.length
    correct+=sample.split('1').length-1
    if(s.complete)passages.add(report.passage)
    if(attempts===masteryAttempts&&passages.size>=masteryParagraphs)break
  }
  return {attempts,correct,passages:passages.size,mastered:attempts===masteryAttempts&&correct>=masteryCorrect&&passages.size>=masteryParagraphs}
}

function findFocus(sessions:readonly Session[],now:number){
  const recent=recentAdaptive(sessions)
  const active=recent[0]?.exercise!.practice!.target
  if(active&&!keyProgress(recent,active).mastered)return active

  const keys=new Set(recent.flatMap(s=>Object.keys(s.exercise!.practice!.keys)))
  const confirmed=[...keys].map(key=>({key,...keyProgress(recent,key)}))
    .filter(k=>k.attempts>=4&&k.attempts-k.correct>=2)
    .sort((a,b)=>(b.attempts-b.correct)/(b.attempts+3)-(a.attempts-a.correct)/(a.attempts+3))
  if(confirmed.length)return confirmed[0].key

  // Use older drills to choose a starting key before first-pass samples exist.
  if(!recent.length){
    const totals=new Map<string,{attempts:number;misses:number}>()
    for(const s of sessions.slice(0,20))for(const [char,n] of Object.entries(s.score.keyAttempts??{})){
      const key=char.toLowerCase(),entry=totals.get(key)??{attempts:0,misses:0}
      entry.attempts+=n
      entry.misses+=s.errors[char]??0
      totals.set(key,entry)
    }
    const prior=[...totals].filter(([key,t])=>key.length===1&&t.attempts>=5&&t.misses>=2)
      .sort(([,a],[,b])=>b.misses/(b.attempts+3)-a.misses/(a.attempts+3))
    if(prior.length)return prior[0][0]
  }

  const latestFocus=new Map<string,number>()
  for(const s of recent){
    const target=s.exercise!.practice!.target
    if(target&&!latestFocus.has(target))latestFocus.set(target,s.ended)
  }
  return [...latestFocus].reverse().find(([key,ended])=>now-ended>=reviewDelayMs&&keyProgress(recent,key).mastered)?.[0]
}

export function suggestedPair(sessions:readonly Session[]){
  const totals=new Map<string,PairTiming>()
  for(const s of sessions.filter(s=>s.exercise?.practice).slice(0,maxRecent)){
    for(const [pair,time] of Object.entries(s.exercise!.practice!.pairs)){
      const merged=totals.get(pair)??{count:0,ms:0}
      merged.count+=time.count
      merged.ms+=time.ms
      totals.set(pair,merged)
    }
  }
  const measured=[...totals].filter(([,v])=>v.count>=3)
    .map(([pair,v])=>({pair,ms:v.ms/v.count})).sort((a,b)=>b.ms-a.ms)
  const typical=measured[Math.floor(measured.length/2)]?.ms??0
  const slow=measured[0]
  return measured.length>=3&&slow.ms>=Math.max(100,typical*1.2)?{...slow,measured:true}:{pair:'th',ms:0,measured:false}
}

function nextIndex(seen:ReadonlySet<string>,prefix:'field'|'benchmark'){
  let index=0
  for(const id of seen){
    if(id.startsWith(prefix+'-'))index=Math.max(index,Number(id.split('-')[1])+1)
  }
  return index
}

export function nextPractice(
  sessions:readonly Session[],seen:ReadonlySet<string>,overrides:ExerciseOptions['overrides'],
  mode:'adaptive'|'pairs'|'benchmark'='adaptive',now=Date.now()
):ExerciseOptions {
  const options:ExerciseOptions={mode,format:'paragraphs',level:'steady',seed:0,seconds:0,overrides}
  if(mode==='benchmark')return {...options,seconds:60,passage:'benchmark-'+nextIndex(seen,'benchmark')}
  if(mode==='pairs'){
    const target=suggestedPair(sessions).pair
    return {...options,target,passage:generatedPassageId(nextIndex(seen,'field'),target)}
  }
  const target=findFocus(sessions,now)
  const story=storyPassages.map(chapters=>chapters.find(p=>!seen.has(p.id))).find(p=>p!==undefined)
  const reading=shortPassages.filter(p=>!seen.has(p.id))
  let passage:string|undefined
  if(target){
    const suitable=[...(story?[story]:[]),...reading].find(p=>countTarget(p.text,target)>=4)
    passage=suitable?.id
  }else{
    const recentCount=[...seen].filter(id=>!id.startsWith('benchmark-')).length
    const genre=recentCount%6
    if(genre===2)passage=reading.find(p=>p.category==='Research')?.id
    if(genre===4)passage=reading.find(p=>p.category==='Classic')?.id
    if(genre===5)passage=reading.find(p=>p.category==='Everyday writing')?.id
    passage??=story?.id??reading[0]?.id
  }
  return {...options,target,passage:passage??generatedPassageId(nextIndex(seen,'field'),target)}
}

export function todayPractice(sessions:readonly Session[], now=Date.now()){
  const date=new Date(now)
  const start=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime()
  const today=sessions.filter(s=>s.ended>=start&&(s.exercise?.mode==='adaptive'||s.exercise?.mode==='pairs'))
  const activeMs=today.reduce((sum,s)=>sum+s.score.activeMs,0)
  const previous=sessions.filter(s=>s.ended<start)
  const improved=today.map(s=>s.exercise?.practice?.target).find(key=>
    key?.length===1&&keyProgress(sessions,key).mastered&&!keyProgress(previous,key).mastered)
  return {activeMs,improved}
}

export function weeklyBenchmarks(sessions:readonly Session[],now=Date.now()){
  const date=new Date(now)
  const monday=new Date(date.getFullYear(),date.getMonth(),date.getDate()-(date.getDay()+6)%7).getTime()
  const completed=sessions.filter(s=>s.complete&&s.exercise?.mode==='benchmark'&&s.exercise.practice)
  return {current:completed.find(s=>s.ended>=monday),latest:completed[0],previous:completed[1]}
}

export const firstPassAccuracy=(report:PracticeReport)=>report.firstTotal?100*report.firstCorrect/report.firstTotal:0
export const benchmarkSpeed=(score:{progress:number;uncorrected:number;elapsed:number})=>
  score.elapsed?12_000*(score.progress-score.uncorrected)/score.elapsed:0
export const displayKey=(key:string)=>key===' '?'Space':key.toUpperCase()

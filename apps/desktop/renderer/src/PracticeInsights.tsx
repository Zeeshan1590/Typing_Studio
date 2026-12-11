import {useState} from 'react'
import {Activity,Keyboard} from 'lucide-react'
import type {Session} from '../../../../packages/shared/types'
import {forChar,rows} from '../../../../packages/keyboard/layout'
export function keyAccuracy(sessions:Session[]){
 const buckets=new Map<string,{attempts:number;errors:number}>()
 for(const session of sessions){
   for(const [char,n] of Object.entries(session.score.keyAttempts??{})){
     const code=forChar(char)?.code;if(!code)continue
     const bucket=buckets.get(code)??{attempts:0,errors:0};bucket.attempts+=n;bucket.errors+=session.errors[char]??0;buckets.set(code,bucket)
   }
 }
 return buckets
}
export function PracticeInsights({sessions}:{sessions:Session[]}){
 const [selected,select]=useState('KeyF'),[selectedDay,pick]=useState(27)
 const stats=keyAccuracy(sessions),k=stats.get(selected),today=new Date(),days=Array.from({length:28},(_,i)=>{
   const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-27+i)
   return {date:d,total:0,count:0}
 })
 const index=new Map(days.map(day=>[day.date.toDateString(),day]))
 for(const session of sessions){const day=index.get(new Date(session.ended).toDateString());if(day){day.total+=session.score.activeMs;day.count++}}
 const day=days[selectedDay]
 return <div className="insight-grid"><section className="card section-card"><div className="card-heading"><div><Keyboard size={17}/><h2>Key accuracy</h2></div></div><div className="mini-keys">{rows.slice(2,5).map((row,i)=><div key={i}>{row.filter(key=>key.value).map(key=>{const b=stats.get(key.code),rate=b?1-b.errors/b.attempts:null;return <button key={key.code} aria-pressed={selected===key.code} onClick={()=>select(key.code)} className={rate===null?'':rate>=.95?'accurate':rate>=.8?'fair':'improve'}>{key.label}</button>})}</div>)}</div><p className="insight-caption">{k?Math.round(100*(1-k.errors/k.attempts))+'% accuracy · '+k.attempts+' attempts on '+selected.replace('Key',''):'No measured attempts on '+selected.replace('Key','')+'.'}</p></section>
 <section className="card section-card"><div className="card-heading"><div><Activity size={17}/><h2>Practice activity</h2></div><small>Past 28 days</small></div><div className="activity-days">{days.map((d,i)=><button key={i} aria-label={d.date.toDateString()} title={d.date.toDateString()} aria-pressed={i===selectedDay} data-level={!d.count?0:d.total<60000?1:d.total<300000?2:3} onClick={()=>pick(i)}>{d.date.getDate()}</button>)}</div><p className="insight-caption">{day.date.toLocaleDateString(undefined,{month:'short',day:'numeric'})} · {Math.floor(day.total/60000)}m {Math.floor(day.total/1000)%60}s active · {day.count} sessions</p></section></div>
}

import {fingerNames,type Finger} from '../../../../packages/keyboard/layout'
import type {Session} from '../../../../packages/shared/types'
import {levels,modes} from '../../../../packages/typing/training'

export function SessionBreakdown({session}:{session:Session}){
  const {exercise,errors,score}=session
  if(!exercise)return null
  const missed=Object.entries(errors).sort((a,b)=>b[1]-a[1])
  const fingers=Object.entries(exercise.fingerErrors).sort((a,b)=>b[1]-a[1])
  const samples=[...session.samples]
  if(score.elapsed>0&&samples.at(-1)?.t!==score.elapsed)samples.push({t:score.elapsed,wpm:score.net})
  const peak=samples.reduce((highest,s)=>Math.max(highest,s.wpm),0)
  const max=Math.max(1,peak)
  const points=samples.map(s=>[8+284*s.t/Math.max(1,score.elapsed),72-60*s.wpm/max].join(',')).join(' ')
  return <div className="session-breakdown"><p>{modes[exercise.mode]} · {exercise.mode==='custom'?'Custom passage':levels[exercise.level]}</p>
    <h3>Errors by target key</h3><p>{missed.length?missed.map(([k,n])=>(k===' '?'Space':k)+' × '+n).join(' · '):'No mistyped keys.'}</p>
    <h3>Errors by assigned finger</h3><p>{fingers.length?fingers.map(([f,n])=>fingerNames[f as Finger]+' × '+n).join(' · '):'No finger errors.'}</p>
    <h3>Speed over time</h3>{samples.length>0?<><figure className="speed-plot"><svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Net words per minute over this session"><path d="M8 12H292 M8 42H292 M8 72H292" fill="none" stroke="var(--line)"/><polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke"/>{samples.length===1&&<circle cx="292" cy={72-60*samples[0].wpm/max} r="3" fill="var(--accent)"/>}</svg><figcaption>0 s <span>{Math.round(score.elapsed/100)/10} s · peak {Math.round(peak)} WPM</span></figcaption></figure>
    <details><summary>Speed samples</summary><ul className="sample-list">{samples.map(s=><li key={s.t}>{(s.t/1000).toFixed(1)} s · {Math.round(s.wpm)} WPM</li>)}</ul></details></>:<p>Type for longer to record a speed sample.</p>}
  </div>
}

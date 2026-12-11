import {useMemo,useState,type PointerEvent} from 'react'
import {ArrowLeft,ArrowRight,BookOpen,Check,CircleCheck,Flag,Pause,Play,SlidersHorizontal,Target,Timer,Volume2,VolumeX} from 'lucide-react'
import {dailyPracticeMs,displayKey,firstPassAccuracy,keyProgress,masteryAttempts,suggestedPair,todayPractice,weeklyBenchmarks} from '../../../../packages/typing/adaptive'
import type {Profile,Session,Settings} from '../../../../packages/shared/types'
import {defaultCursorAnimation,defaultSwitchSound,simulatorDefaults} from '../../../../packages/shared/preferences'
import type {PracticeMode} from '../../../../packages/typing/training'
import type {Practice} from './usePractice'
import {KeyboardSimulator} from './KeyboardSimulator'
import {TypingPassage} from './TypingPassage'
import {DrillList,Overlay,prettyTime,SoundOptions} from './Workspace'
import './adaptive.css'

type Props = {
  p:Practice
  profile:Profile
  sessions:Session[]
  configure:(settings:Settings)=>void
  start:(mode:PracticeMode)=>void
  drill:(id:string)=>void
  library:()=>void
  detail:(id:string)=>void
}
const trophy='./assets/practice-trophy.webp'
const stillTrophy='./assets/practice-trophy-still.webp'
const percentage=(n:number)=>n.toFixed(1).replace(/\.0$/,'')+'%'

export function AdaptiveWorkspace({p,profile,sessions,configure,start,drill,library,detail}:Props){
  const [dialog,setDialog]=useState<'drills'|'sound'|null>(null)
  const {settings}=profile
  const options=p.lesson.options!
  const passage=p.lesson.passage!
  const adaptive=options.mode==='adaptive'
  const benchmark=options.mode==='benchmark'
  const target=options.target
  const done=p.phase==='done'
  const saving=p.phase==='saving'
  const current=sessions.find(s=>s.id===p.sessionId)
  const progress=useMemo(()=>target&&adaptive?keyProgress(sessions,target):undefined,[adaptive,sessions,target])
  const pair=useMemo(()=>suggestedPair(sessions),[sessions])
  const day=new Date().toDateString()
  const daily=useMemo(()=>todayPractice(sessions),[sessions,day])
  const weekly=useMemo(()=>weeklyBenchmarks(sessions),[sessions,day])
  const active=Math.min(dailyPracticeMs,daily.activeMs+(!done&&!benchmark?p.score.activeMs:0))
  const hasHands=(settings.hands??simulatorDefaults.hands)&&settings.camera!=='keys'
  const muted=!settings.sound||settings.switchSound==='silent'
  const correcting=p.engine.correctingWord
  const seconds=benchmark?Math.max(0,Math.ceil((p.limit-p.score.elapsed)/1000)):0
  const attempts=p.engine.firstAttempts??[]
  const total=attempts.length
  const accuracy=total?100*attempts.filter(attempt=>attempt?.correct).length/total:undefined
  const heading=adaptive?'Adaptive practice':benchmark?'Weekly benchmark':'Key pair practice'
  const holdFocus=(event:PointerEvent)=>{if(document.activeElement===p.field.current)event.preventDefault()}
  const focusText=p.phase==='error'?'Your result is ready to save.':saving?'Saving paragraph…':p.phase==='paused'?'Practice paused':correcting?'Press Backspace to fix the word.':p.phase==='ready'?'Start typing to begin':'Esc to pause'

  return <div className="adaptive-workspace">
    <header className="adaptive-heading">
      <div><h1>{heading}</h1>{benchmark&&<p>Your first character starts the timer.</p>}</div>
      {adaptive
        ?<button className="secondary" onClick={()=>{p.pause();setDialog('drills')}} disabled={saving}><BookOpen size={16}/>Drill library</button>
        :<button className="secondary" onClick={()=>start('adaptive')} disabled={saving}><ArrowLeft size={16}/>Adaptive practice</button>}
    </header>
    <div className="adaptive-grid">
      <div className="adaptive-main">
        <section className="adaptive-passage card" data-passage-id={passage.id} aria-labelledby="active-passage-title">
          <header className="adaptive-passage-head">
            <div className="adaptive-source">
              {!benchmark&&<p>{passage.category}{passage.chapter&&<span> · Part {passage.chapter}</span>}</p>}
              <h2 id="active-passage-title">{benchmark?'60-second passage':options.mode==='pairs'?'Practice '+target:passage.title}</h2>
            </div>
            <dl className="adaptive-metrics">
              <div><dt>WPM</dt><dd>{p.score.elapsed>=1000?Math.round(p.score.net):'—'}</dd></div>
              <div><dt>First-pass accuracy</dt><dd>{accuracy===undefined?'—':percentage(accuracy)}</dd></div>
              {benchmark&&<div><dt>Time left</dt><dd>{prettyTime(seconds*1000)}</dd></div>}
            </dl>
          </header>
          {done
            ?<div className="adaptive-result" role="status">
              <CircleCheck size={26}/><div><h3>{benchmark&&current?.complete?'Benchmark complete':adaptive?'Practice saved':current?.complete?'Key pair practiced':'Practice saved'}</h3>
              {benchmark&&current?.complete&&weekly.previous&&<p>Previous benchmark {Math.round(weekly.previous.score.net)} WPM · {percentage(firstPassAccuracy(weekly.previous.exercise!.practice!))} first-pass accuracy</p>}</div>
            </div>
            :<div className={'type-input adaptive-input'+(p.phase==='paused'?' paused':'')} role="textbox" aria-readonly="true" aria-label="Typing passage" aria-describedby="adaptive-hint" tabIndex={0} ref={p.field}
                onKeyDown={e=>p.physical(e,'down')} onKeyUp={e=>p.physical(e,'up')} onBlur={p.pause} onPointerDown={()=>{if(p.phase==='paused')p.resume();else p.focus()}}>
              <TypingPassage key={p.sessionId} text={p.text} buffer={p.engine.buffer} correcting={correcting} animation={settings.cursorAnimation??defaultCursorAnimation}/>
            </div>}
          <div className="adaptive-bottom">
            <div className="adaptive-hint" id="adaptive-hint" role="status" data-correcting={correcting}>{done?(passage.credit??'Saved to your profile'):focusText}</div>
            <div className="adaptive-actions">
              {p.phase==='paused'&&<button className="primary" onClick={p.resume}><Play size={14}/>Resume</button>}
              {p.phase==='running'&&<button className="text-button" onPointerDown={holdFocus} onClick={p.pause}><Pause size={14}/>Pause</button>}
              {p.phase==='error'&&<button className="primary" onClick={()=>void p.finish()}>Retry save</button>}
              {!!p.score.attempts&&!saving&&!done&&p.phase!=='error'&&<button className="text-button" onPointerDown={holdFocus} onClick={()=>void p.finish()}><Flag size={14}/>Finish</button>}
              {done&&<><button className="text-button" onClick={()=>detail(p.sessionId)}>View report</button>
                <button className="primary" onClick={()=>start('adaptive')}>Continue practice<ArrowRight size={14}/></button></>}
            </div>
          </div>
          {!done&&passage.credit&&<p className="adaptive-credit">{passage.credit}</p>}
          {p.phase==='error'&&<p className="training-error adaptive-save-error" role="alert">{p.saveError}</p>}
          {adaptive&&!done&&<div className="adaptive-passage-progress" aria-hidden="true"><i style={{inlineSize:p.score.progress/p.text.length*100+'%'}}/></div>}
        </section>
        <KeyboardSimulator p={p} settings={settings} configure={configure}/>
        <div className="adaptive-keyboard-options">
          <label className="adaptive-hands" onPointerDown={holdFocus}>
            <input type="checkbox" checked={hasHands} onChange={e=>configure({...settings,hands:e.target.checked,camera:e.target.checked&&settings.camera==='keys'?'top':settings.camera})}/>
            Show hands
          </label>
          <div className="adaptive-audio">
            <button type="button" className="text-button" onPointerDown={holdFocus} aria-label={muted?'Unmute key sounds':'Mute key sounds'} onClick={()=>configure({...settings,sound:muted,switchSound:settings.switchSound==='silent'?defaultSwitchSound:settings.switchSound})}>
              {muted?<VolumeX size={16}/>:<Volume2 size={16}/>}<span>{muted?'Sound muted':'Sound on'}</span>
            </button>
            <button className="mini-icon" aria-label="Sound controls" onClick={()=>{p.pause();setDialog('sound')}}><SlidersHorizontal size={15}/></button>
          </div>
        </div>
      </div>

      <aside className="adaptive-side">
        <section className="card daily-card" aria-labelledby="daily-title">
          <div className="daily-heading"><Target size={17}/><h2 id="daily-title">Today's practice</h2></div>
          <div className="daily-count"><strong>{prettyTime(active)}</strong><span> / 02:00</span>{active===dailyPracticeMs&&<Check aria-label="Goal reached" size={17}/>}</div>
          <progress value={active} max={dailyPracticeMs} aria-label="Daily active practice time"/>
          {daily.improved&&<p className="daily-improved"><Check size={14}/>{displayKey(daily.improved)} improved today</p>}
          <div className="adaptive-focus">
            <h3>{progress?'Key focus':options.mode==='pairs'?'Key pair':'Key accuracy'}</h3>
            {progress&&target
              ?<><kbd>{displayKey(target)}</kbd><p>{progress.correct} of {progress.attempts||masteryAttempts} correct on the first try</p></>
              :options.mode==='pairs'&&target
                ?<><kbd>{target}</kbd><p>Type these letters together in different words.</p></>
                :<p>{benchmark?'Your result tracks speed and first-pass accuracy.':'The next passage adapts as you type.'}</p>}
          </div>
        </section>
        <nav className="adaptive-training-links" aria-label="More practice">
          <button className="card practice-link" disabled={saving||benchmark&&!done} onClick={()=>weekly.current?detail(weekly.current.id):start('benchmark')}>
            <Timer size={18}/><span><strong>Weekly benchmark</strong><small>{weekly.current?'View this week’s result':weekly.latest?Math.round(weekly.latest.score.net)+' WPM last time · 60 sec':'60-second speed and accuracy check'}</small></span><ArrowRight size={15}/>
          </button>
          <button className="card practice-link" disabled={saving||options.mode==='pairs'&&!done} onClick={()=>start('pairs')}>
            <Target size={18}/><span><strong>Practice key pairs</strong><small>{pair.measured?'Slow transition · '+pair.pair:'Start with '+pair.pair}</small></span><ArrowRight size={15}/>
          </button>
        </nav>
      </aside>
      {adaptive&&p.celebration&&<div key={p.celebration.id} className="perfect-paragraph" role="status">
        <picture><source media="(prefers-reduced-motion: reduce)" srcSet={stillTrophy}/>
          <img src={trophy+'?run='+p.celebration.id} width={192} height={192} alt=""/>
        </picture>
        <strong>Perfect paragraph</strong>
        <span>100% first-pass accuracy{p.celebration.wpm!==undefined?' · '+Math.round(p.celebration.wpm)+' WPM':''}</span>
      </div>}
    </div>
    {dialog==='drills'&&<Overlay title="Drill library" close={()=>setDialog(null)}><DrillList library={()=>{setDialog(null);library()}} pick={id=>{setDialog(null);drill(id)}}/></Overlay>}
    {dialog==='sound'&&<Overlay title="Key sounds" close={()=>setDialog(null)}><SoundOptions settings={settings} configure={configure}/></Overlay>}
  </div>
}

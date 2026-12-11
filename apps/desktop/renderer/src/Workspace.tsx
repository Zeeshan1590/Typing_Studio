import {useState} from 'react'
import {Activity,AudioLines,BookOpen,Check,ChevronDown,CircleCheck,Clock3,Crosshair,Flag,Headphones,Keyboard as KeyboardIcon,Layers3,ListMusic,MousePointer2,Pause,Play,RotateCcw,Settings2,Target,Timer,Volume2,VolumeX,X,Zap} from 'lucide-react'
import {fingerNames} from '../../../../packages/keyboard/layout'
import {assignedFinger} from '../../../../packages/keyboard/assignments'
import {createExercise,exerciseMap,durationLabel} from '../../../../packages/typing/training'
import {lessons} from '../../../../packages/typing/lessons'
import {isPassageComplete} from '../../../../packages/typing/engine'
import type {Profile,Settings} from '../../../../packages/shared/types'
import type {Practice} from './usePractice'
import {Wave} from './Visuals'
import {Overlay} from './Overlay'
export {Overlay} from './Overlay'
import {KeyboardSimulator} from './KeyboardSimulator'
import {TypingPassage} from './TypingPassage'
import {defaultCursorAnimation,defaultSwitchSound,sounds} from '../../../../packages/shared/preferences'
import {previewSound} from '../../../../packages/sound/keys'
export const prettyTime=(ms:number)=>{const s=Math.floor(ms/1000);return Math.floor(s/60).toString().padStart(2,'0')+':'+(s%60).toString().padStart(2,'0')}
export function Workspace({p,profile,configure,detail,library,adaptive}:{p:Practice;profile:Profile;configure:(s:Settings)=>void;detail:()=>void;library:()=>void;adaptive?:()=>void}){
 const [dialog,setDialog]=useState<'library'|'restart'|'sound'|null>(null),[pending,choose]=useState<string|undefined>()
 const [generationError,setGenerationError]=useState('')
 const tap=()=>{if(p.phase==='paused')p.resume();else p.focus()}
 const pick=(id:string)=>{if(p.engine.attempts&&p.phase!=='done'){choose(id);setDialog('restart')}else{p.reset(id);setDialog(null);requestAnimationFrame(p.focus)}}
 const open=(d:typeof dialog)=>{p.pause();setDialog(d)}
 const next=p.nextKey,score=p.score,done=p.phase==='done',correcting=p.engine.correctingWord
 const mapping=p.lesson.options?exerciseMap(p.lesson.options):profile.settings.fingerOverrides
 const nextFinger=next?assignedFinger(next,mapping):undefined
 const timedOut=p.limit>0&&score.elapsed>=p.limit
 const finished=timedOut||(!p.lesson.options?.continuous&&isPassageComplete(p.engine))
 const remaining=Math.max(0,p.limit-score.elapsed)
 function nextRun(){
   const options=p.lesson.options
   try{
     if(options&&options.mode!=='custom'){
       p.reset(createExercise({...options,seed:crypto.getRandomValues(new Uint32Array(1))[0],overrides:profile.settings.fingerOverrides}))
     }else p.reset()
   }catch(error){setGenerationError((error as Error).message);return}
   setGenerationError('')
   requestAnimationFrame(p.focus)
 }
 const muted=!profile.settings.sound||profile.settings.switchSound==='silent'
 return <>
 <div className="page-intro"><div><h1>Practice lab</h1><p>Type the passage below. Follow the highlighted keys as you go.</p></div><div className="action-pair">{adaptive&&<button className="text-button" onClick={adaptive} disabled={p.phase==='saving'}>Adaptive practice</button>}<button className="secondary" onClick={()=>open('library')} disabled={p.phase==='saving'}><BookOpen size={16}/>Drill library</button></div></div>
 {generationError&&done&&<p className="training-error" role="alert">{generationError}</p>}
 <div className="practice-grid"><div className="main-stack">
 <section className="card typing-card"><div className="card-heading"><div><MousePointer2 size={16}/><h2>{p.lesson.name}</h2></div><div className={'status '+(p.phase==='running'?'running':'')}><i className="dot"/>{({ready:'Ready',running:'Live',paused:'Paused',saving:'Saving',done:'Saved',error:'Save failed'})[p.phase]}</div></div>
 <div className="stats-strip">
 {[[Zap,'Net speed',score.elapsed>=1000?Math.round(score.net):'—','WPM'],[Target,'Accuracy',score.attempts?Number(score.accuracy.toFixed(1)):'—','%'],[Timer,p.limit?'Time left':'Time',prettyTime(p.limit?Math.ceil(remaining/1000)*1000:score.elapsed),'']].map(([Icon,label,value,unit])=>{const I=Icon as typeof Zap;return <div key={String(label)}><span><I size={13}/>{String(label)}</span><strong>{String(value)}<small>{String(unit)}</small></strong></div>})}</div>
 {done?<div className="result" role="status"><CircleCheck/><div><h3>{finished?(timedOut?(p.lesson.options?.mode==='test'?'Test complete':'Practice complete'):'Drill complete'):'Session saved'}</h3><p>{score.correct} correct · {score.incorrect} mistyped · {score.corrected} corrected</p></div>{p.lesson.options&&<button className="text-button" onClick={detail}>View report</button>}</div>:
 <div className={'type-input '+(p.phase==='paused'?'paused':'')} role="textbox" aria-readonly="true" aria-label="Typing passage" aria-describedby="typing-hint" tabIndex={0} ref={p.field} onKeyDown={e=>p.physical(e,'down')} onKeyUp={e=>p.physical(e,'up')} onBlur={()=>{p.pause();if(p.phase==='ready')p.engine.held.clear()}} onPointerDown={()=>{if(p.phase==='paused')p.resume();else if(profile.settings.sound)p.focus()}}>
 <TypingPassage key={p.sessionId} text={p.text} buffer={p.engine.buffer} correcting={correcting} animation={profile.settings.cursorAnimation??defaultCursorAnimation}/></div>}
 <div className="exercise-progress">{p.lesson.options?.continuous?<small>Continuous practice</small>:<div><i style={{width:(p.limit?score.elapsed/p.limit:p.lesson.options?.continuous?0:score.progress/p.text.length)*100+'%'}}/></div>}<span>{p.limit||p.lesson.options?.continuous?score.progress+' characters':score.progress+' / '+p.text.length}</span></div>
 <div className="actions"><div className="action-pair">{done?<button className="primary" onClick={nextRun}><RotateCcw/>{p.lesson.options&&p.lesson.options.mode!=='custom'?'New exercise':'Practice again'}</button>:p.phase==='running'?<button className="secondary" onPointerDown={e=>e.preventDefault()} onClick={p.pause}><Pause/>Pause</button>:p.phase==='error'?<button className="primary" onClick={()=>void p.finish()}>Retry save</button>:<button className="primary" disabled={p.phase==='saving'} onClick={tap}><Play size={15} fill="currentColor"/>{p.phase==='paused'?'Resume':'Start typing'}</button>}
 {!!score.attempts&&!done&&p.phase!=='saving'&&<button className="text-button" onClick={()=>void p.finish()}><Flag/>Finish</button>}</div>
 <span id="typing-hint" role="status" className={'hint'+(correcting&&p.phase==='running'?' correction-hint':'')}>{done?'Saved on this device':p.phase==='paused'?'Timer paused':correcting?'Use Backspace to correct the highlighted word.':p.phase==='running'?'Esc to pause':'First key starts the timer'}</span></div>{p.saveError&&p.phase==='error'&&<p role="alert">{p.saveError}</p>}</section>
 <KeyboardSimulator key={p.lesson.id} p={p} settings={profile.settings} configure={configure}/></div>
 <aside className="side-stack">
 <section className="lesson-banner"><div className="banner-grid"/><Wave/><div className="banner-content"><div className="eyebrow"><span className="signal-bars"><i/><i/><i/></span> GUIDED PRACTICE</div><h2>{p.lesson.name}</h2><div className="lesson-meta"><span><Layers3/>{p.lesson.type}</span><i/><span><ListMusic/>{p.limit?durationLabel(p.limit/1000):p.lesson.options?.continuous?'Continuous':p.lesson.text.split(/\s+/).length+' words'}</span><i/><span><KeyboardIcon/>English</span></div></div></section>
<section className="card guide-card"><div className="card-heading"><div><Crosshair size={17}/><h2>Next keystroke</h2></div><button className={'switch '+(profile.settings.guide?'on':'')} role="switch" aria-label="Finger guidance" aria-checked={profile.settings.guide} onClick={()=>configure({...profile.settings,guide:!profile.settings.guide})}><i/></button></div>
 <div className="guide-caption"><span className="guide-key">{!done&&profile.settings.guide&&next?(correcting?'⌫':next.code==='Space'?'␣':p.text[score.progress].toUpperCase()):'—'}</span><div><small>{done?'Finished':profile.settings.guide?(correcting?'Backspace':'Next keystroke'):'Guidance off'}</small><strong>{done?(finished?'Complete':'Saved'):profile.settings.guide&&nextFinger?fingerNames[nextFinger]+(nextFinger.endsWith('T')?'':' finger'):'Free practice'}</strong></div></div></section>
 <section className="card sound-card"><div className="card-heading"><div><Headphones size={17}/><h2>Sound studio</h2></div><button className="mini-icon" aria-label="Sound controls" onClick={()=>open('sound')}><Settings2 size={16}/></button></div><div className="sound-body"><span className="audio-tile"><AudioLines size={24}/></span><div><strong>{sounds[profile.settings.switchSound??defaultSwitchSound]}</strong><small>Switch profile</small></div></div><button className="sound-control" onClick={()=>configure({...profile.settings,sound:muted,switchSound:profile.settings.switchSound==='silent'?defaultSwitchSound:profile.settings.switchSound})}>{muted?<VolumeX size={15}/>:<Volume2 size={15}/>} {muted?'Muted':'Sound on'}<span className={'meter '+(muted?'mute':'')}>{[5,10,7,14,10,16,7,12,6,9,5,12].map((n,i)=><i key={i} style={{height:n}}/>)}</span></button></section>
 <section className="card session-card"><div className="card-heading"><div><Activity size={17}/><h2>Session details</h2></div></div><dl><div><dt>Correct inputs</dt><dd>{score.correct}</dd></div><div><dt>Mistyped inputs</dt><dd>{score.incorrect}</dd></div><div><dt>Backspaces</dt><dd>{score.backspaces}</dd></div></dl></section></aside></div>
 {dialog==='library'&&<Overlay title="Drill library" close={()=>setDialog(null)}><DrillList library={library} pick={pick} active={p.lesson.id}/></Overlay>}
 {dialog==='restart'&&<Overlay title="Start another drill?" close={()=>setDialog(null)}><p>Your current session is paused. Finish it to save your results, or discard it to open the selected drill.</p><div className="actions"><button className="secondary" onClick={()=>setDialog(null)}>Keep session</button><button className="primary" onClick={()=>{p.reset(pending);setDialog(null);requestAnimationFrame(p.focus)}}>Discard and switch</button></div></Overlay>}
 {dialog==='sound'&&<Overlay title="Sound studio" close={()=>setDialog(null)}><SoundOptions settings={profile.settings} configure={configure}/></Overlay>}
 </>
}
export function DrillList({library,pick,active}:{library:()=>void;pick:(id:string)=>void;active?:string}){
 return <div className="drill-list"><button onClick={library}><span className="library-icon"><Layers3 size={20}/></span><span><strong>Training library</strong><small>Hand training, timed tests, and your own text</small></span></button>
 {lessons.map(l=><button key={l.id} onClick={()=>pick(l.id)}><span className="library-icon"><BookOpen size={20}/></span><span><strong>{l.name}</strong><small>{l.description}</small></span>{l.id===active?<Check/>:<ChevronDown className="chevron"/>}</button>)}</div>
}
export function SoundOptions({settings,configure}:{settings:Settings;configure:(s:Settings)=>void}){
 const [vol,localVol]=useState(settings.volume)
 return <div className="sound-options"><label className="setting-line"><span><strong>Keyboard sound</strong><small>Distinct sounds for each key</small></span><input type="checkbox" checked={settings.sound} onChange={e=>configure({...settings,sound:e.target.checked})}/></label><label className="setting-line"><span>Switch profile</span><select aria-label="Switch profile" value={settings.switchSound??defaultSwitchSound} onChange={e=>{const selected=e.target.value as keyof typeof sounds;configure({...settings,switchSound:selected});if(settings.sound)void previewSound(selected,settings.volume)}}>{Object.entries(sounds).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label><label className="volume-label">Effects volume <b>{Math.round(vol*100)}%</b><input aria-label="Effects volume" type="range" min="0" max="100" value={Math.round(vol*100)} onChange={e=>localVol(Number(e.target.value)/100)} onPointerUp={()=>configure({...settings,volume:vol})} onKeyUp={()=>configure({...settings,volume:vol})} onBlur={()=>{if(vol!==settings.volume)configure({...settings,volume:vol})}}/></label></div>
}

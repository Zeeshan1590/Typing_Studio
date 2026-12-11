import {useEffect,useRef,useState} from 'react'
import {BookOpen,ChartNoAxesColumnIncreasing,Check,ChevronDown,ChevronRight,Clock3,HardDrive,History,Keyboard,LayoutDashboard,Menu,Palette,Pencil,Plus,Settings2,ShieldCheck,Target,Trash2,UserRound,UsersRound,Volume2,X,Zap} from 'lucide-react'
import {lessons} from '../../../../packages/typing/lessons'
import type {Profile,Session,Settings,State} from '../../../../packages/shared/types'
import {usePractice} from './usePractice'
import {Overlay,prettyTime,SoundOptions,Workspace} from './Workspace'
import {AdaptiveWorkspace} from './AdaptiveWorkspace'
import {Brand} from './Visuals'
import {cursorAnimations,defaultCursorAnimation,themes,type Theme} from '../../../../packages/shared/preferences'
import {TrainingLibrary} from './TrainingLibrary'
import {SessionBreakdown} from './SessionBreakdown'
import {createExercise,isPracticeMode,modes,type Exercise,type Mode,type PracticeMode} from '../../../../packages/typing/training'
import {firstPassAccuracy,nextPractice} from '../../../../packages/typing/adaptive'
import {PracticeInsights} from './PracticeInsights'
const pages=[['Practice lab',Keyboard],['Dashboard',LayoutDashboard],['Session history',History],['Profiles',UsersRound],['Settings',Settings2],['Training library',BookOpen]] as const
type Page=typeof pages[number][0]
const lessonName=(s:Session)=>s.exercise?.name??lessons.find(l=>l.id===s.lesson)?.name??s.lesson
const num=(v:number)=>Math.round(v*10)/10
const date=(t:number)=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const themeOrder=Object.keys(themes) as Theme[]
function ThemePicker({value,onChange}:{value:Theme;onChange:(theme:Theme)=>void}){
 const next=themeOrder[(themeOrder.indexOf(value)+1)%themeOrder.length]
 return <div className="theme-picker">
   <label className="theme-choice">
     <Palette size={15} aria-hidden="true"/>
     <select aria-label="Choose theme" title="Choose a studio theme" value={value} onChange={e=>onChange(e.target.value as Theme)}>
       {themeOrder.map(id=><option key={id} value={id}>{themes[id]}</option>)}
     </select>
     <ChevronDown size={12} aria-hidden="true"/>
   </label>
   <button type="button" className="theme-next" aria-label="Switch theme" title={'Next theme · '+themes[next]} onClick={()=>onChange(next)}><ChevronRight size={14}/></button>
 </div>
}
function Results({sessions,detail}:{sessions:Session[];detail:(s:Session)=>void}){
 if(!sessions.length)return <div className="empty"><span><History/></span><h3>Your first session starts here</h3><p>Finish a drill in the practice lab to see your results.</p></div>
 return <div className="table-scroll"><table><thead><tr><th>Drill</th><th>Finished</th><th>Net WPM</th><th>Accuracy</th><th></th></tr></thead><tbody>{sessions.map(s=><tr key={s.id}><td>{lessonName(s)}</td><td>{date(s.ended)}</td><td>{num(s.score.net)}</td><td>{num(s.score.accuracy)}%</td><td><button className="mini-icon" aria-label={'View result for '+lessonName(s)} onClick={()=>detail(s)}><ChevronRight size={17}/></button></td></tr>)}</tbody></table></div>
}
function Stats({sessions,history,detail}:{sessions:Session[];history:boolean;detail:(s:Session)=>void}){
 const [range,setRange]=useState('all'),[modeFilter,setModeFilter]=useState('all')
 const data=sessions.filter(s=>(range==='all'||s.ended>=Date.now()-Number(range)*86400000)&&(modeFilter==='all'||s.exercise?.mode===modeFilter))
 const sum=(fn:(s:Session)=>number)=>data.reduce((n,s)=>n+fn(s),0),attempts=sum(s=>s.score.attempts)
 const historyDays=[...data].slice(0,14).reverse()
 return <><div className="page-intro"><div><h1>{history?'Session history':'Dashboard'}</h1><p>{history?'Select a session to inspect its speed, accuracy, and corrections.':'Your progress from practice on this device.'}</p></div><div className="stats-filters"><select aria-label="Training mode filter" value={modeFilter} onChange={e=>setModeFilter(e.target.value)}><option value="all">All training modes</option>{(Object.keys(modes) as Mode[]).map(id=><option key={id} value={id}>{modes[id]}</option>)}</select><select aria-label="Date range" value={range} onChange={e=>setRange(e.target.value)}><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></div></div>
 {!history&&<><div className="metric-grid">{[[Zap,'Average net WPM',data.length?num(sum(s=>s.score.net)/data.length):'—'],[Target,'Input accuracy',attempts?num(100*sum(s=>s.score.correct)/attempts)+'%':'—'],[Clock3,'Active practice',prettyTime(sum(s=>s.score.activeMs))],[BookOpen,'Saved sessions',data.length]].map(([Icon,label,value])=>{const I=Icon as typeof Zap;return <div className="card metric" key={String(label)}><I size={18}/><span>{String(label)}</span><strong>{String(value)}</strong></div>})}</div>
 <section className="card section-card"><div className="card-heading"><div><ChartNoAxesColumnIncreasing size={17}/><h2>Speed by session</h2></div><small>Net WPM · last 14</small></div>{historyDays.length?<div className="bars">{historyDays.map(s=><button key={s.id} title={date(s.ended)+' · '+num(s.score.net)+' WPM'} aria-label={num(s.score.net)+' WPM, open result'} onClick={()=>detail(s)}><i style={{height:Math.max(2,90*s.score.net/Math.max(1,...historyDays.map(x=>x.score.net)))+'px'}}/><small>{num(s.score.net)}</small></button>)}</div>:<p className="empty-text">Your speed chart appears after your first saved session.</p>}</section></>}
 {!history&&<PracticeInsights sessions={data}/>}
 <section className="card section-card"><div className="card-heading"><div><History size={17}/><h2>{history?'Saved sessions':'Recent sessions'}</h2></div><small>{data.length} total</small></div><Results sessions={history?data:data.slice(0,5)} detail={detail}/></section></>
}
function Studio({state,update}:{state:State;update:(state:State)=>void}){
 const profile=state.profiles.find(p=>p.id===state.active)!
 const [page,setPage]=useState<Page>('Practice lab'),[rail,setRail]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [info,setInfo]=useState<Session|null>(null),[profileDialog,setPD]=useState<'new'|'name'|'remove'|null>(null),[name,setName]=useState('')
 const [action,setAction]=useState<null|(()=>void)>(null)
 const seen=useRef(new Set(state.seenPassages))
 function freshPractice(saved:State,mode:PracticeMode='adaptive'){
   for(const id of saved.seenPassages??[])seen.current.add(id)
   const exercise=createExercise(nextPractice(saved.sessions,seen.current,profile.settings.fingerOverrides,mode))
   seen.current.add(exercise.passage!.id)
   return exercise
 }
 const p=usePractice(profile,update,{initial:()=>freshPractice(state),next:freshPractice})
 const passage=p.lesson.passage?.id
 useEffect(()=>{
   if(passage)void window.studio.rememberPassage({profileId:profile.id,passage}).catch(e=>setError(String(e)))
 },[profile.id,passage])
 useEffect(()=>{document.documentElement.dataset.theme=profile.settings.theme},[profile.settings.theme])
 useEffect(()=>{if(page==='Practice lab'&&p.phase==='ready')p.field.current?.focus({preventScroll:true})},[page,p.lesson.id])
 useEffect(()=>{
   const guard=(e:BeforeUnloadEvent)=>{if(p.engine.attempts&&p.phase!=='done'){e.preventDefault();e.returnValue=''}}
   window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)
 },[p.engine,p.phase])
 async function mutate(task:Promise<State>){setBusy(true);try{update(await task);setError('')}catch(e){setError(String(e))}finally{setBusy(false)}}
 const configure=(s:Settings)=>{void mutate(window.studio.configure(s))}
 function guard(fn:()=>void){if(p.phase==='saving')return;if(p.engine.attempts&&p.phase!=='done'){p.pause();setAction(()=>fn)}else fn()}
 function navigate(next:Page){if(next!==page){p.pause();setPage(next)}setRail(false)}
 function start(exercise:Exercise|string){
   p.reset(exercise)
   if(page!=='Practice lab')setPage('Practice lab')
   requestAnimationFrame(()=>p.field.current?.focus({preventScroll:true}))
 }
 const startPractice=(mode:PracticeMode)=>guard(()=>start(freshPractice(state,mode)))
 const report=(id:string)=>setInfo(state.sessions.find(s=>s.id===id)??null)
 function accountDialog(d:typeof profileDialog){setPD(d);setName(d==='name'?profile.name:'')}
 const initials=(s:string)=>s.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()
 const nav=(i:number)=>{const [label,Icon]=pages[i];return <button key={label} className={'nav-link '+(page===label?'selected':'')} onClick={()=>navigate(label)} aria-current={page===label?'page':undefined} title={label}><Icon size={18}/><span>{label}</span>{page===label&&<i/>}</button>}
 return <div className="app-shell">
 {rail&&<button aria-label="Close navigation" className="mobile-shade" onClick={()=>setRail(false)}/>}
 <aside className={'sidebar '+(rail?'open':'')}><div className="brand"><Brand/><span>Typing <b>Studio</b></span></div>
 <div className="nav-area"><div className="nav-label">WORKSPACE</div>{[0,5,1,2].map(nav)}<div className="nav-label second">PERSONAL</div>{[3,4].map(nav)}</div>
 <div className="rail-bottom"><div className="local-mark"><ShieldCheck size={16}/><span>Offline workspace</span></div><button className="profile-link" onClick={()=>navigate('Profiles')}><span className="avatar">{initials(profile.name)}</span><span><strong>{profile.name}</strong><small>Local profile</small></span><ChevronRight size={15}/></button></div></aside>
 <main><header className="topbar"><div><button className="mobile-toggle icon" aria-label="Open navigation" onClick={()=>setRail(true)}><Menu size={18}/></button><span className="crumb">Workspace</span><ChevronRight size={13}/><strong>{page}</strong></div><div><span className="offline"><i className="dot green"/>Local mode</span><i className="divider"/><ThemePicker value={profile.settings.theme} onChange={theme=>configure({...profile.settings,theme})}/></div></header>
 <div className="page-content">{error&&<div className="error-box" role="alert">{error}<button onClick={()=>setError('')} aria-label="Dismiss error"><X size={15}/></button></div>}
 {page==='Practice lab'?(isPracticeMode(p.lesson.options?.mode)
   ?<AdaptiveWorkspace p={p} profile={profile} sessions={state.sessions} configure={configure} start={startPractice} drill={id=>guard(()=>start(id))} library={()=>navigate('Training library')} detail={report}/>
   :<Workspace p={p} profile={profile} configure={configure} library={()=>navigate('Training library')} detail={()=>report(p.sessionId)} adaptive={()=>startPractice('adaptive')}/>)
   :page==='Training library'?<TrainingLibrary profile={profile} sessions={state.sessions} start={exercise=>guard(()=>start(exercise))}/>:page==='Session history'||page==='Dashboard'?<Stats key={page} sessions={state.sessions} history={page==='Session history'} detail={setInfo}/>:page==='Profiles'?<>
 <div className="page-intro"><div><h1>Profiles</h1><p>Separate practice histories for everyone on this device.</p></div><button className="primary" onClick={()=>guard(()=>accountDialog('new'))}><Plus/>New profile</button></div>
 <div className="profile-grid">{state.profiles.map(user=><section className="card profile-card" key={user.id}><span className="large-avatar">{initials(user.name)}</span><h2>{user.name}</h2><p><HardDrive size={14}/> Local guest profile</p>{user.id===profile.id?<span className="current"><Check size={15}/>Active profile</span>:<button className="secondary" disabled={busy} onClick={()=>guard(()=>void mutate(window.studio.select(user.id)))}>Switch profile</button>}</section>)}</div><section className="card section-card"><div className="card-heading"><div><UserRound size={17}/><h2>Manage {profile.name}</h2></div></div><div className="form-actions"><button className="secondary" onClick={()=>accountDialog('name')}><Pencil/>Rename</button><button className="danger" onClick={()=>guard(()=>accountDialog('remove'))}><Trash2/>Delete profile</button></div></section></>:<>
 <div className="page-intro"><div><h1>Settings</h1><p>Adjust the studio for your local profile.</p></div></div>
 <div className="settings-grid"><section className="card section-card"><div className="card-heading"><div><Settings2 size={17}/><h2>Workspace</h2></div></div><div className="settings-body"><label className="setting-line"><span><strong>Appearance</strong><small>Application theme</small></span><select value={profile.settings.theme} onChange={e=>configure({...profile.settings,theme:e.target.value as Settings['theme']})}>{Object.entries(themes).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label><label className="setting-line"><span><strong>Word cursor</strong><small>Animation between words</small></span><select aria-label="Word cursor" value={profile.settings.cursorAnimation??defaultCursorAnimation} onChange={e=>configure({...profile.settings,cursorAnimation:e.target.value as keyof typeof cursorAnimations})}>{Object.entries(cursorAnimations).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label className="setting-line"><span><strong>Finger guidance</strong><small>Highlight the next key and its finger</small></span><input type="checkbox" checked={profile.settings.guide} onChange={e=>configure({...profile.settings,guide:e.target.checked})}/></label></div></section>
 <section className="card section-card"><div className="card-heading"><div><Volume2 size={17}/><h2>Sound</h2></div></div><div className="settings-body"><SoundOptions settings={profile.settings} configure={configure}/></div></section></div></>}
 </div></main>
 {info&&<Overlay title={lessonName(info)} close={()=>setInfo(null)}><p>{date(info.ended)} · {info.complete?'Completed drill':'Finished early'}</p><dl className="result-grid">{Object.entries({'Gross WPM':num(info.score.gross),'Net WPM':num(info.score.net),'Input accuracy':num(info.score.accuracy)+'%',...(info.exercise?.practice?{'First-pass accuracy':num(firstPassAccuracy(info.exercise.practice))+'%'}:{}),'Final text accuracy':num(info.score.finalAccuracy)+'%','Elapsed time':prettyTime(info.score.elapsed),'Physical / virtual presses':info.score.totalKeys,'Correct inputs':info.score.correct,'Mistyped inputs':info.score.incorrect,'Corrected errors':info.score.corrected,'Uncorrected errors':info.score.uncorrected,'Backspaces':info.score.backspaces,'Words completed':info.score.words}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><SessionBreakdown session={info}/></Overlay>}
 {profileDialog&&<Overlay title={profileDialog==='new'?'New local profile':profileDialog==='name'?'Rename profile':'Delete '+profile.name+'?'} close={()=>setPD(null)}>{profileDialog==='remove'?<><p>This permanently deletes this profile and its saved sessions from the device.</p><div className="form-actions"><button className="secondary" onClick={()=>setPD(null)}>Cancel</button><button className="danger" onClick={()=>{setPD(null);void mutate(window.studio.removeProfile())}}>Delete permanently</button></div></>:<form onSubmit={e=>{e.preventDefault();if(!name.trim())return;void mutate(profileDialog==='new'?window.studio.create(name):window.studio.rename(name));setPD(null)}}><label>Display name<input autoFocus value={name} maxLength={32} required onChange={e=>setName(e.target.value)}/></label><button className="primary" disabled={!name.trim()}>Save profile</button></form>}</Overlay>}
 {action&&<Overlay title="Leave this session?" close={()=>setAction(null)}><p>Your current drill has unsaved input. Return to practice to finish and save it, or discard it to continue.</p><div className="form-actions"><button className="secondary" onClick={()=>{setAction(null);navigate('Practice lab')}}>Return to practice</button><button className="primary" onClick={()=>{p.reset();action();setAction(null)}}>Discard and continue</button></div></Overlay>}
 </div>
}
export function App(){
 const [state,update]=useState<State|null>(null),[error,fail]=useState('')
 function load(){fail('');if(!window.studio){fail('Open Typing Studio using the Windows application.');return}window.studio.load().then(update).catch(e=>fail(String(e)))}
 useEffect(load,[])
 if(!state)return <div className="startup"><Brand/><h1>Typing Studio</h1><p>{error||'Opening your workspace…'}</p>{error&&<button onClick={load}>Try again</button>}</div>
 return <Studio key={state.active} state={state} update={update}/>
}

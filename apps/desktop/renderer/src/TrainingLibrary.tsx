import {useMemo,useRef,useState} from 'react'
import {AlignLeft,ArrowRight,BookOpen,ChevronRight,Clock3,Crosshair,FileText,Hand,Keyboard,RefreshCw,Timer,Upload} from 'lucide-react'
import {rows} from '../../../../packages/keyboard/layout'
import {availableFormats,createExercise,durationLabel,formats,levels,maxPassage,drillModes as modes,testDurations,weakCharacters,type Exercise,type Format,type Level} from '../../../../packages/typing/training'
import type {Profile,Session} from '../../../../packages/shared/types'
import './training.css'

const icons={left:Hand,right:Hand,both:Keyboard,practice:BookOpen,test:Timer,focus:Crosshair,custom:FileText}
type Mode=keyof typeof modes
const descriptions:Record<Mode,string>={
  left:'Build reach and accuracy with the left hand. The left thumb handles spaces.',
  right:'Train the right-hand finger paths. The right thumb handles spaces.',
  both:'Build coordination across the rows, then move into connected text.',
  practice:'Set your own pace with words, sentences, or a full passage.',
  test:'Measure speed and accuracy against the clock. The first character starts the test.',
  focus:'Choose the physical keys you want to practice. Add Space for separated groups.',
  custom:'Type a passage of your own, or import a local plain-text file.'
}
function newSeed(){return crypto.getRandomValues(new Uint32Array(1))[0]}
export function TrainingLibrary({profile,sessions,start}:{profile:Profile;sessions:Session[];start:(exercise:Exercise)=>void}){
  const [mode,setMode]=useState<Mode>('left'),[format,setFormat]=useState<Format>('home'),[level,setLevel]=useState<Level>('starter')
  const [timer,setTimer]=useState('0'),[customSeconds,setSeconds]=useState('45'),[seed,shuffle]=useState(newSeed)
  const [keys,setKeys]=useState('fj'),[text,setText]=useState(''),[fileError,setFileError]=useState(''),[loading,setLoading]=useState(false)
  const file=useRef<HTMLInputElement>(null),readId=useRef(0)
  const weak=useMemo(()=>weakCharacters(sessions),[sessions]),seconds=timer==='continuous'?0:Number(timer==='custom'?customSeconds:timer)
  const preview=useMemo(()=>{
    if(timer==='custom'&&(!Number.isInteger(seconds)||seconds<5||seconds>3600))return {error:'Enter a duration from 5 to 3,600 whole seconds.'}
    if(format==='weak'&&!weak)return {error:'Finish a session with a mistyped key to practice it here.'}
    if(mode==='custom'&&!text.trim())return {error:'Enter or import a passage to begin.'}
    try{return {exercise:createExercise({mode,format,level,seconds,seed,continuous:timer==='continuous',keys:format==='weak'?weak:keys,text,overrides:profile.settings.fingerOverrides})}}
    catch(error){return {error:(error as Error).message}}
  },[mode,format,level,timer,seconds,seed,weak,keys,text,profile.settings.fingerOverrides])
  function select(next:Mode){
    if(next===mode)return
    setMode(next);setFormat(availableFormats[next][0]);setTimer(next==='test'?'60':next==='practice'?'continuous':'0');setFileError('')
    readId.current++;setLoading(false)
  }
  async function importText(selected?:File){
    if(!selected)return
    const id=++readId.current;setFileError('');setLoading(true)
    try{
      if(!/\.txt$/i.test(selected.name))throw Error('Select a .txt file.')
      if(selected.size>128*1024)throw Error('Choose a plain-text file under 128 KB.')
      const content=await selected.text()
      if(id===readId.current)setText(content)
    }catch(e){if(id===readId.current)setFileError((e as Error).message)}
    finally{if(id===readId.current)setLoading(false);if(file.current)file.current.value=''}
  }
  const exercise=preview.exercise,Icon=icons[mode]
  return <><div className="page-intro"><div><h1>Training library</h1><p>Choose a skill, set up an exercise, and practice on your keyboard.</p></div></div>
    <div className="training-layout">
      <nav className="training-modes card" aria-label="Training modes">{(Object.keys(modes) as Mode[]).map(id=>{
        const Glyph=icons[id]
        return <button key={id} className={id===mode?'chosen':''} aria-pressed={id===mode} onClick={()=>select(id)}><Glyph size={18} className={id==='left'?'left-hand-icon':''}/><span>{modes[id]}</span><ChevronRight size={14}/></button>
      })}</nav>
      <section className="training-work card"><header className="training-heading"><span className="training-symbol"><Icon size={27}/></span><div><h2>{modes[mode]}</h2><p>{descriptions[mode]}</p></div></header>
        <div className="training-form">
          <div className="training-fields">{availableFormats[mode].length>1&&<label>Exercise<select aria-label="Exercise" value={format} onChange={e=>setFormat(e.target.value as Format)}>{availableFormats[mode].map(f=><option key={f} value={f}>{formats[f]}</option>)}</select></label>}
          {mode!=='custom'&&<label>Difficulty<select aria-label="Difficulty" value={level} onChange={e=>setLevel(e.target.value as Level)}>{Object.entries(levels).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>}
          <label>Duration<select aria-label="Duration" value={timer} onChange={e=>setTimer(e.target.value)}>{mode!=='test'&&<option value="0">One passage</option>}{mode!=='test'&&mode!=='custom'&&<option value="continuous">Continuous · fresh text</option>}{testDurations.map(s=><option key={s} value={s}>{durationLabel(s)}</option>)}<option value="custom">Custom duration</option></select></label>
          {timer==='custom'&&<label>Seconds<input aria-label="Custom seconds" type="number" min="5" max="3600" step="1" value={customSeconds} onChange={e=>setSeconds(e.target.value)}/></label>}</div>
          {mode==='focus'&&<fieldset className="focus-keyboard"><legend>Training keys</legend>{rows.slice(1).map((row,i)=><div key={i}>{row.filter(k=>k.value).map(k=><button key={k.code} aria-label={'Train '+k.label} aria-pressed={keys.includes(k.value!)} onClick={()=>setKeys(previous=>previous.includes(k.value!)?previous.replace(k.value!,''):previous+k.value)}>{k.label}</button>)}</div>)}</fieldset>}
          {format==='weak'&&weak&&<p className="training-note">From your saved mistakes <strong>{[...weak].join(' · ')}</strong></p>}
          {mode==='custom'&&<div className="custom-source"><div><label htmlFor="training-text">Your text</label><button className="text-button" onClick={()=>file.current?.click()}><Upload size={14}/>Import .txt</button></div>
            <input hidden type="file" accept=".txt,text/plain" ref={file} aria-label="Import text file" onChange={e=>void importText(e.target.files?.[0])}/>
            <textarea id="training-text" spellCheck={false} value={text} placeholder="Paste your passage here…" onChange={e=>{readId.current++;setLoading(false);setFileError('');setText(e.target.value)}}/>
            <small>{text.length.toLocaleString()} characters · up to {maxPassage.toLocaleString()} after formatting</small>
          </div>}
          <div className="training-preview"><div className="training-preview-head"><span><AlignLeft size={15}/>Passage preview</span>{mode!=='custom'&&<button className="text-button" onClick={()=>shuffle(newSeed())}><RefreshCw size={13}/>Shuffle</button>}</div>
            <p className={exercise?'sample-text':'training-empty'}>{exercise?exercise.text.slice(0,190)+(exercise.text.length>190?'…':''):preview.error}</p>
          </div>
          {fileError&&<p className="training-error" role="alert">{fileError}</p>}
          <div className="training-footer"><span><Clock3 size={14}/>{seconds>0&&Number.isFinite(seconds)?durationLabel(seconds):timer==='continuous'?'Continuous':'One passage'}</span><button className="primary" disabled={!exercise||loading} onClick={()=>exercise&&start(exercise)}>{mode==='test'?'Open typing test':'Open exercise'}<ArrowRight size={16}/></button></div>
        </div>
      </section>
    </div></>
}

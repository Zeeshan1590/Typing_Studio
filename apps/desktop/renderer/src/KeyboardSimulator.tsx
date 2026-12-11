import {Component,lazy,memo,Suspense,useCallback,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {Hand,Keyboard,SlidersHorizontal} from 'lucide-react'
import {fingerNames,outputOf} from '../../../../packages/keyboard/layout'
import {keys,digitTargets,home,palmShift,project,viewParams,aspect,type DigitTarget,type Point} from '../../../../packages/simulator/layout'
import {cameras,simulatorDefaults,type CameraView,type Theme} from '../../../../packages/shared/preferences'
import type {Settings} from '../../../../packages/shared/types'
import type {Practice} from './usePractice'
import {Overlay} from './Overlay'
import {FingerMappingEditor} from './FingerMappingEditor'
import {assignedFinger,shiftForKey} from '../../../../packages/keyboard/assignments'
import {exerciseMap,sideFor} from '../../../../packages/typing/training'
const Scene=memo(lazy(()=>import('./SimulatorScene')))
class SceneBoundary extends Component<{failed:()=>void;children:ReactNode},{broken:boolean}>{
 state={broken:false};static getDerivedStateFromError(){return {broken:true}}componentDidCatch(){this.props.failed()}render(){return this.state.broken?null:this.props.children}
}
const palettes:Record<Theme,string[]>={
 dark:['#242337','#414254','#a18acb','#83c7b7','#e77e8e','#d6b8fb','#8de3d4'],
 light:['#adaebe','#e3e3ef','#b29add','#8acdb5','#e28493','#ad87ce','#76bdb8'],
 lagoon:['#142e35','#344f56','#6dbfab','#a1c38e','#e88784','#84e5c8','#a1c8ff'],
 ember:['#362a2d','#56464a','#d79965','#9bc6a2','#e78393','#f3bb92','#e49dac'],
 orchid:['#30283d','#534a62','#c28ee8','#80cfc6','#e7979d','#f0a9e0','#94def4']
}
function shapePoint(p:Point,v:ReturnType<typeof viewParams>){const q=project(p,v);return [q.x*1000,q.y*(1000/aspect)]}
const FlatHands=memo(function FlatHands({targets,v,speed}:{targets:DigitTarget[];v:ReturnType<typeof viewParams>;speed:number}){
 const displayed=useRef(targets),[pose,setPose]=useState(targets)
 useLayoutEffect(()=>{
   let frame=0,stamp=performance.now()
   function draw(now:number){
     const alpha=1-Math.exp(-Math.min(80,Math.max(0,now-stamp))*.034*speed)
     stamp=now
     let moving=false
     displayed.current=targets.map((target,index)=>{
       const old=displayed.current[index].point,goal=target.point
       const distance=Math.hypot(goal.x-old.x,goal.y-old.y,goal.z-old.z)
       if(distance<.005)return target
       moving=true
       return {...target,point:{x:old.x+(goal.x-old.x)*alpha,y:old.y+(goal.y-old.y)*alpha,z:old.z+(goal.z-old.z)*alpha}}
     })
     setPose(displayed.current);if(moving)frame=requestAnimationFrame(draw)
   }
   draw(stamp)
   return ()=>cancelAnimationFrame(frame)
 },[targets,speed])
 return <svg className="flat-hands" viewBox={'0 0 1000 '+(1000/aspect)} aria-label="Overlaid hand guidance">{(['L','R'] as const).map(side=>{
   const shift=palmShift(pose,side),middle=home(side==='L'?'LM':'RM'),sign=side==='L'?1:-1
   const fingers=pose.filter(t=>t.finger[0]===side)
   const point=(x:number,z:number,y=.55)=>shapePoint({x,y,z},v).join(' ')
   const palmX=middle.x+shift.x,palmZ=middle.z+shift.z
   const palm='M '+point(palmX-sign*.82,palmZ+5.4)+' Q '+point(palmX-sign*1.63,palmZ+3.75)+' '+point(palmX-sign*1.52,palmZ+2.2)+' Q '+point(palmX-sign*1.65,palmZ+.99)+' '+point(palmX-sign*.56,palmZ+.92)+' Q '+point(palmX+sign*.78,palmZ+.35)+' '+point(palmX+sign*1.32,palmZ+1.32)+' Q '+point(palmX+sign*2.6,palmZ+2.35)+' '+point(palmX+sign*1.7,palmZ+3.45)+' Q '+point(palmX+sign*1.08,palmZ+4.45)+' '+point(palmX+sign*1.12,palmZ+5.4)+' Z'
   return <g key={side} className={'flat-hand hand-'+side}><path d={palm}/>{fingers.map(t=>{
     const h=home(t.finger),thumb=t.finger[1]==='T',startX=thumb?palmX+sign*.93:h.x+shift.x,startZ=palmZ+(thumb?3.12:1.73)
     const x=t.point.x+(t.state==='rest'?shift.x*.88:0),z=t.point.z+(t.state==='rest'?shift.z*.88:0)
     const path='M '+point(startX,startZ)+' Q '+point((x+startX)*.5,z+.50,.95)+' '+point(x,z,t.point.y)
     return <g key={t.finger} data-finger={t.finger} data-target={t.code}><path className="flat-outline" d={path}/><path className={'flat-digit '+t.state} d={path}/></g>
   })}</g>
 })}</svg>
})
let webGLAvailable:boolean|undefined
function canRender(){
 if(webGLAvailable!==undefined)return webGLAvailable
 try{const gl=typeof WebGL2RenderingContext==='undefined'?null:document.createElement('canvas').getContext('webgl2')
   webGLAvailable=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext()
 }catch{webGLAvailable=false}
 return webGLAvailable
}
export function KeyboardSimulator({p,settings,configure}:{p:Practice;settings:Settings;configure:(s:Settings)=>void}){
 const prefs={...simulatorDefaults,...settings},[latched,latch]=useState(false),[options,setOptions]=useState(false)
 const [fallback,setFallback]=useState(false),[loaded,setLoaded]=useState(false)
 const failed=useCallback(()=>{setFallback(true);setLoaded(false)},[]),ready=useCallback(()=>setLoaded(true),[])
 const heldSig=[...p.visualKeys.keys()].join(' '),wrongSig=[...p.visualKeys].filter(([,v])=>v==='wrong').map(([k])=>k).join(' ')
 const map=useMemo(()=>p.lesson.options?exerciseMap(p.lesson.options):settings.fingerOverrides,[p.lesson.options,settings.fingerOverrides])
 const side=p.lesson.options&&sideFor(p.lesson.options.mode)
 const char=p.text[p.score.progress],next=p.nextKey
 const needsShift=next&&outputOf(next,false,p.capsOn)!==char&&outputOf(next,true,p.capsOn)===char
 const promptSig=settings.guide&&p.phase!=='done'&&next?[next.code,...(needsShift?[shiftForKey(next,map)]:[])].join(' '):''
 const held=useMemo(()=>heldSig.split(' ').filter(Boolean),[heldSig]),prompt=useMemo(()=>promptSig.split(' ').filter(Boolean),[promptSig]),wrong=useMemo(()=>wrongSig.split(' ').filter(Boolean),[wrongSig])
 const targets=useMemo(()=>digitTargets(held,prompt,map,side),[held,prompt,map,side])
 const v=useMemo(()=>viewParams(prefs.camera,prefs.zoom),[prefs.camera,prefs.zoom])
 const colors=useMemo(()=>{const [deck,cap,accent,held,error,left,right]=palettes[settings.theme];return {deck,cap,accent,held,error,left,right,zones:settings.theme==='orchid'}},[settings.theme])
 const three=prefs.dimension==='3d'&&!fallback&&canRender(),showHands=prefs.hands&&prefs.camera!=='keys',in3d=three&&loaded
 function press(k:typeof keys[number],down:boolean){
   if(!['ready','running','paused'].includes(p.phase))return
   if(down){if(p.phase==='paused')p.resume();else p.focus()}
   if(down&&k.code.startsWith('Shift'))latch(v=>!v)
   if(down&&k.code==='CapsLock')p.setCapsOn(!p.capsOn)
   const val=outputOf(k,latched||p.engine.held.has('ShiftLeft')||p.engine.held.has('ShiftRight'),p.capsOn)
   p.input(down?'down':'up',k.code,val);if(down&&latched&&k.value)latch(false)
 }
 return <section className="card keyboard-card simulator"><div className="card-heading"><div><Keyboard size={17}/><h2>Keyboard simulator</h2></div><div className="sim-tools"><span className="layout-tag">{in3d?'3D':'2D'} · US QWERTY</span><button className="mini-icon" aria-label="Simulator controls" onClick={()=>{p.pause();setOptions(true)}}><SlidersHorizontal/></button></div></div>
 <div className={'sim-stage '+(in3d?'is-3d':'is-flat')} role="group" aria-label="Interactive US keyboard" data-renderer={in3d?'3d':'2d'} data-side={side} data-camera={prefs.camera} data-hands={showHands?'visible':'hidden'}>
   {three&&<div className="gl-surface"><SceneBoundary failed={failed}><Suspense fallback={null}><Scene targets={targets} held={held} wrong={wrong} prompt={prompt} overrides={map} region={p.lesson.region} hands={showHands} motion={prefs.motion} zoom={prefs.zoom} camera={prefs.camera} colors={colors} ready={ready} failed={failed}/></Suspense></SceneBoundary></div>}
   <div className="key-labels">{keys.map(k=>{
     const active=held.includes(k.code),target=prompt.includes(k.code),bad=wrong.includes(k.code)
     const s=project({x:k.x,y:active?.16:.26,z:k.z},v)
     return <button key={k.code} type="button" tabIndex={-1} data-code={k.code} data-finger={assignedFinger(k,map)} aria-label={'Virtual '+k.code} title={k.label+' · '+fingerNames[assignedFinger(k,map)]} className={'sim-cap '+(p.lesson.region?.includes(k.code)?'in-region ':'')+(active?'held ':'')+(bad?'miss ':'')+(target?'target ':'')+(k.label.length>1?'long ':'')+(k.code.startsWith('Shift')&&latched?'latched':'')} style={{left:s.x*100+'%',top:s.y*100+'%',width:k.w/v.width*100+'%',height:k.h*Math.cos(v.angle)/v.width*aspect*100+'%'}} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);press(k,true)}} onPointerUp={()=>press(k,false)} onPointerCancel={()=>p.input('up',k.code,'')} onClick={e=>{if(e.detail===0){press(k,true);press(k,false)}}}>{k.code==='Space'?'space':k.label}</button>
   })}</div>
   {!in3d&&showHands&&<FlatHands targets={targets} v={v} speed={prefs.motion}/>}
 </div>
 <div className="sim-footer"><span><Hand size={15}/>{settings.guide&&next&&p.phase!=='done'?fingerNames[assignedFinger(next,map)]+' · '+next.label:'Free practice'}</span><div className="legend"><span><i className="dot lavender"/>Next key</span><span><i className="dot green"/>Pressed</span><span><i className="dot coral"/>Error</span></div></div>
 {fallback&&prefs.dimension==='3d'&&<p className="sim-notice">Using the lightweight keyboard on this graphics device.</p>}
 {options&&<Overlay title="Simulator controls" close={()=>setOptions(false)}><div className="sim-options">
 <label>Rendering<select aria-label="Rendering" value={prefs.dimension} onChange={e=>{if(e.target.value===prefs.dimension&&!fallback)return;setFallback(false);setLoaded(false);configure({...settings,dimension:e.target.value as '2d'|'3d'})}}><option value="3d">3D studio</option><option value="2d">Lightweight 2D</option></select></label>
 <label>Camera<select aria-label="Camera" value={prefs.camera} onChange={e=>configure({...settings,camera:e.target.value as CameraView})}>{Object.entries(cameras).map(([id,n])=><option value={id} key={id}>{n}</option>)}</select></label>
 <label>Show hands<input type="checkbox" checked={prefs.hands} disabled={prefs.camera==='keys'} onChange={e=>configure({...settings,hands:e.target.checked})}/></label>
 <label>Zoom<select aria-label="Zoom" value={prefs.zoom} onChange={e=>configure({...settings,zoom:+e.target.value})}>{[.8,.9,1,1.15,1.3].map(x=><option key={x} value={x}>{Math.round(x*100)}%</option>)}</select></label>
 <label>Animation speed<select aria-label="Animation speed" value={prefs.motion} onChange={e=>configure({...settings,motion:+e.target.value})}>{[.5,1,1.5,2].map(x=><option key={x} value={x}>{x}×</option>)}</select></label><FingerMappingEditor settings={settings} configure={configure} nextExercise={!!p.lesson.options}/></div></Overlay>}
 </section>
}

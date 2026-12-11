import {rows,type Cap,type Finger} from '../keyboard/layout'
import {assignedFinger,type FingerOverrides} from '../keyboard/assignments'
import type {CameraView} from '../shared/preferences'
export type Point={x:number;y:number;z:number}
export type KeySite=Cap & {x:number;z:number;w:number;h:number}
export const keys:KeySite[]=rows.flatMap((row,i)=>{
  const unit=15/row.reduce((sum,k)=>sum+k.width,0);let left=0
  return row.map(k=>{const width=k.width*unit,x=left+width/2;left+=width
    return {...k,x,z:i===0?.38:i+.34,w:width-.07,h:i===0?.61:.89}})
})
export const sites=new Map(keys.map(k=>[k.code,k]))
const homes:Record<Finger,string>={LP:'KeyA',LR:'KeyS',LM:'KeyD',LI:'KeyF',LT:'Space',RT:'Space',RI:'KeyJ',RM:'KeyK',RR:'KeyL',RP:'Semicolon'}
export const fingers=Object.keys(homes) as Finger[]
// Tip bones are inside the skin. These distances are measured from the authored
// GLB fingertip bones to the underside of the finger pads, in keyboard units.
const pads:Record<string,number>={P:.37,R:.46,M:.49,I:.44,T:.50}
const capTop=.255,travel=.10
export function home(f:Finger):Point{
  const k=sites.get(homes[f])!;return {x:k.x+(f==='LT'?-1.13:f==='RT'?1.13:0),y:capTop+pads[f[1]]+.14,z:k.z+.07}
}
export type DigitTarget={finger:Finger;point:Point;code:string;state:'rest'|'guide'|'held'}
export function digitTargets(held:readonly string[],prompts:readonly string[],overrides?:FingerOverrides,side?:'L'|'R'):DigitTarget[]{
  const assigned=new Map<Finger,{code:string;state:'guide'|'held'}>()
  for(const [codes,state] of [[prompts,'guide'],[held,'held']] as const)for(const code of codes){
    const site=sites.get(code)
    if(site){const finger=assignedFinger(site,overrides);if(!side||finger[0]===side)assigned.set(finger,{code,state})}
  }
  return fingers.map(finger=>{
    const active=assigned.get(finger),point=home(finger)
    if(!active)return {finger,point,state:'rest',code:homes[finger]}
    const k=sites.get(active.code)!
    // Touch the near end of a long modifier with the little finger. Its center
    // would unnecessarily pull the other four fingers away from the home row.
    const halfContact=Math.max(0,(k.w-1)/2)
    const x=Math.min(k.x+halfContact,Math.max(k.x-halfContact,point.x))
    return {...active,finger,point:{x,y:capTop+pads[finger[1]]+(active.state==='held'?-travel:.13),z:k.z+.01}}
  })
}
export function palmShift(targets:DigitTarget[],side:'L'|'R'){
  const hand=targets.filter(t=>t.finger[0]===side),pressed=hand.filter(t=>t.state==='held')
  const leads=pressed.length?pressed:hand.filter(t=>t.state==='guide')
  let x=0,z=0
  for(const t of leads){const h=home(t.finger);x+=(t.point.x-h.x);z+=(t.point.z-h.z)}
  const share=(n:number)=>{
    const d=n/Math.max(1,leads.length)
    return Math.sign(d)*(Math.abs(d)*.12+Math.max(0,Math.abs(d)-.80)*.85)
  }
  return {x:share(x),z:share(z)}
}
export const aspect=2.12
export function viewParams(view:CameraView,zoom:number){
  return {width:(view==='close'?14.1:16.7)/zoom,angle:view==='angled'?.54:view==='close'?.30:0,cx:7.5,cz:view==='close'?4.05:view==='keys'?2.75:3.42}
}
export function project(p:Point,v:ReturnType<typeof viewParams>){
  return {x:.5+(p.x-v.cx)/v.width,y:.5+((p.z-v.cz)*Math.cos(v.angle)-p.y*Math.sin(v.angle))/(v.width/aspect)}
}

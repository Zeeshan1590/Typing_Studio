import {useState} from 'react'
import {ChevronDown,RotateCcw} from 'lucide-react'
import {caps,rows,fingerNames,type Cap,type Finger} from '../../../../packages/keyboard/layout'
import {type FingerOverrides} from '../../../../packages/keyboard/assignments'
import type {Settings} from '../../../../packages/shared/types'
import './finger-mapping.css'

const groups=['Function keys','Number row','Top row','Home row','Bottom row','Modifiers and space']
const labels:Partial<Record<string,string>>={
  Space:'Space',Backspace:'Backspace',CapsLock:'Caps Lock',MetaLeft:'Left Windows',MetaRight:'Right Windows',
  ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',
  AltLeft:'Left Alt',AltRight:'Right Alt',Escape:'Escape',ContextMenu:'Menu',Tab:'Tab',Enter:'Enter',Delete:'Delete'
}
const keyLabel=(k:Cap)=>labels[k.code]??k.label
const digits=Object.keys(fingerNames) as Finger[]
const standard='standard'

/** Each edit updates this profile through the same settings transaction used for the camera. */
export function FingerMappingEditor({settings,configure,nextExercise=false}:{settings:Settings;configure:(s:Settings)=>void;nextExercise?:boolean}){
  const [code,selectCode]=useState('Space')
  const key=caps.find(cap=>cap.code===code)!
  const overrides=settings.fingerOverrides??{},count=Object.keys(overrides).length
  function setFinger(value:string){
    const next:FingerOverrides={...overrides}
    if(value===standard)delete next[code]
    else next[code]=value as Finger
    configure({...settings,fingerOverrides:next})
  }
  return <details className="finger-mapping">
    <summary><span>Finger assignments</span><small>{count?count+' custom':'Standard'}</small><ChevronDown size={14}/></summary>
    <div className="finger-mapping-body">
      {nextExercise&&<small>Your changes apply when you open a new training exercise.</small>}
      <label><span>Physical key</span><select value={code} onChange={e=>selectCode(e.target.value)}>
        {rows.map((row,i)=><optgroup key={groups[i]} label={groups[i]}>{row.map(cap=><option value={cap.code} key={cap.code}>{keyLabel(cap)}</option>)}</optgroup>)}
      </select></label>
      <label><span>Assigned finger</span><select value={overrides[code]??standard} onChange={e=>setFinger(e.target.value)}>
        <option value={standard}>Standard · {fingerNames[key.finger]}</option>
        {digits.filter(d=>d!==key.finger).map(d=><option key={d} value={d}>{fingerNames[d]}</option>)}
      </select></label>
      {count>0&&<button type="button" className="text-button" onClick={()=>configure({...settings,fingerOverrides:{}})}><RotateCcw size={13}/>Restore all standard assignments</button>}
    </div>
  </details>
}

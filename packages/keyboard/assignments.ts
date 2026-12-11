import {caps,fingerNames,type Cap,type Finger} from './layout'

export type FingerOverrides=Partial<Record<string,Finger>>
const keysByCode=new Map(caps.map(key=>[key.code,key]))

export function assignedFinger(key:Pick<Cap,'code'|'finger'>,overrides?:FingerOverrides):Finger{
  return overrides?.[key.code]??key.finger
}

/** Prefer the opposite hand's Shift, even when the Shift keys themselves are reassigned. */
export function shiftForKey(key:Cap,overrides?:FingerOverrides):'ShiftLeft'|'ShiftRight'{
  const finger=assignedFinger(key,overrides)
  const options=finger[0]==='L'?['ShiftRight','ShiftLeft'] as const:['ShiftLeft','ShiftRight'] as const
  const shiftFinger=(code:typeof options[number])=>assignedFinger(keysByCode.get(code)!,overrides)
  return options.find(code=>shiftFinger(code)[0]!==finger[0])??options.find(code=>shiftFinger(code)!==finger)??options[0]
}

/** Only known physical codes and finger identifiers may enter a stored profile. */
export function validateFingerOverrides(value:unknown):FingerOverrides{
  if(!value||Object.prototype.toString.call(value)!=='[object Object]')throw Error('Invalid finger assignments.')
  const result:FingerOverrides={}
  for(const [code,finger] of Object.entries(value)){
    const key=keysByCode.get(code)
    if(!key||typeof finger!=='string'||!Object.hasOwn(fingerNames,finger))throw Error('Invalid finger assignment for '+code+'.')
    if(finger!==key.finger)result[code]=finger as Finger
  }
  return result
}

import {expect,it} from 'vitest'
import {StudioStore} from '../packages/database/store'
import {caps,fingerNames,type Finger} from '../packages/keyboard/layout'
import {assignedFinger,shiftForKey,validateFingerOverrides,type FingerOverrides} from '../packages/keyboard/assignments'

it('resolves the standard finger for every key, accepts all ten replacements and stores only changes',()=>{
  for(const key of caps){
    expect(assignedFinger(key)).toBe(key.finger)
    for(const finger of Object.keys(fingerNames) as Finger[]){
      const overrides=validateFingerOverrides({[key.code]:finger})
      expect(assignedFinger(key,overrides)).toBe(finger)
      if(finger===key.finger)expect(overrides).toEqual({})
    }
  }
})
it('recommends the opposite Shift after changing a letter or either Shift',()=>{
  const b=caps.find(k=>k.code==='KeyB')!
  expect(shiftForKey(b)).toBe('ShiftRight')
  expect(shiftForKey(b,{KeyB:'RI'})).toBe('ShiftLeft')
  expect(shiftForKey(b,{KeyB:'RI',ShiftLeft:'RP',ShiftRight:'LP'})).toBe('ShiftRight')
})
it('stores mappings per profile and allows old settings payloads and single-key or complete resets',async()=>{
  const store=new StudioStore(':memory:')
  try{
    const old={theme:'light' as const,sound:false,guide:true,volume:.55}
    const profile=(await store.load()).active
    store.db.prepare('UPDATE local_profiles SET settings=?').run(JSON.stringify(old))
    expect((await store.load()).profiles[0].settings).toMatchObject({...old,fingerOverrides:{}})
    await store.configure({...old,switchSound:'blue',camera:'angled',fingerOverrides:{Space:'LT',KeyB:'RI'}})
    expect((await store.configure({...old,volume:.3})).profiles[0].settings).toMatchObject({switchSound:'blue',camera:'angled',fingerOverrides:{Space:'LT',KeyB:'RI'}})
    const other=await store.create('Second')
    expect(other.profiles.find(p=>p.id===other.active)?.settings.fingerOverrides).toEqual({})
    await store.select(profile)
    const resetOne=await store.configure({...old,fingerOverrides:{Space:'RT',KeyB:'RI'}})
    expect(resetOne.profiles.find(p=>p.id===profile)?.settings.fingerOverrides).toEqual({KeyB:'RI'})
    const resetAll=await store.configure({...old,fingerOverrides:{}})
    expect(resetAll.profiles.find(p=>p.id===profile)?.settings.fingerOverrides).toEqual({})
  }finally{store.close()}
})
it('rejects malformed maps and keeps the last valid settings',async()=>{
  const store=new StudioStore(':memory:')
  try{
    const s=(await store.load()).profiles[0].settings
    await store.configure({...s,fingerOverrides:{Space:'LT'}})
    for(const invalid of [{MissingKey:'RI'},{Space:'invalid'},{Space:null},null,[],42,new Map(),Object.fromEntries([['__proto__','LI']])]){
      await expect(store.configure({...s,fingerOverrides:invalid as FingerOverrides})).rejects.toThrow(/finger assignment/i)
    }
    expect((await store.load()).profiles[0].settings.fingerOverrides).toEqual({Space:'LT'})
  }finally{store.close()}
})

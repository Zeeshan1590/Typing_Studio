import {readFileSync} from 'node:fs'
import {describe,it,expect} from 'vitest'
import {BufferAttribute,SkinnedMesh,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {digitTargets,keys,project,viewParams,home} from '../packages/simulator/layout'
import {makeHand} from '../packages/simulator/handRig'
import {StudioStore} from '../packages/database/store'
import {keyAccuracy} from '../apps/desktop/renderer/src/PracticeInsights'
import {themes} from '../packages/shared/preferences'
import {audibleSwitches} from '../packages/sound/waveform'
import {fresh,metrics,stroke} from '../packages/typing/engine'
describe('rigged keyboard',()=>{
 it('directs simultaneous fingers independently and gives a held key priority over guidance',()=>{
   const t=digitTargets(['KeyQ','KeyJ','ShiftRight'],['KeyA'])
   expect(t.filter(f=>f.state==='held').map(f=>f.code).sort()).toEqual(['KeyJ','KeyQ','ShiftRight'])
   expect(digitTargets([],[]).every(t=>t.state==='rest'&&t.point.x===home(t.finger).x)).toBe(true)
 })
 it('honors custom finger assignments while keeping the press within a wide key',()=>{
   const space=keys.find(k=>k.code==='Space')!
   const t=digitTargets(['Space'],[],{Space:'LP'})
   const little=t.find(x=>x.finger==='LP')!
   expect(little.state).toBe('held')
   expect(Math.abs(little.point.x-space.x)).toBeLessThan(space.w/2)
   expect(t.find(x=>x.finger==='RT')?.state).toBe('rest')
 })
 for(const side of ['L','R'] as const)it('places the '+side+' skinned fingertips over every assigned physical key',async()=>{
   const buf=readFileSync('apps/desktop/renderer/public/models/'+(side==='L'?'left':'right')+'.glb')
   const gltf=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
   const rig=makeHand(gltf.scene,side),skin=gltf.scene.getObjectByProperty('type','SkinnedMesh') as SkinnedMesh
   const names:Record<string,string>={T:'thumb',I:'index-finger',M:'middle-finger',R:'ring-finger',P:'pinky-finger'}
   const candidates:Record<string,number[]>={}
   for(const name of Object.values(names)){
     candidates[name]=[]
     const {skinIndex,skinWeight}=skin.geometry.attributes
     for(let i=0;i<skinIndex.count;i++){
       let distalWeight=0
       for(let j=0;j<4;j++){
         const b=skin.skeleton.bones[skinIndex.getComponent(i,j)].name
         if(b===name+'-tip'||b===name+'-phalanx-distal')distalWeight+=skinWeight.getComponent(i,j)
       }
       if(distalWeight>.40)candidates[name].push(i)
     }
   }
   for(const key of keys.filter(k=>k.finger[0]===side)){
     const t=digitTargets([key.code],[]);rig.frame(t,.016,1,true);rig.group.updateMatrixWorld(true)
     const label=names[key.finger[1]]
     const end=rig.group.getObjectByName(label+'-tip')!.getWorldPosition(new Vector3())
     const dest=t.find(f=>f.finger===key.finger)!.point
     expect(end.distanceTo(new Vector3(dest.x,dest.y,dest.z)),key.code).toBeLessThan(.002)
     const sample=new Vector3();let contact=Infinity
     for(const vertex of candidates[label]){
       skin.localToWorld(skin.getVertexPosition(vertex,sample))
       if(Math.abs(sample.x-dest.x)<.48&&Math.abs(sample.z-dest.z)<.48)contact=Math.min(contact,sample.y)
     }
     expect(Math.abs(contact-.155),key.code+' finger pad against depressed key').toBeLessThan(.065)
   }
   const resting=digitTargets([],[])
   rig.frame(resting,.016,1,true)
   const colors=skin.geometry.getAttribute('color') as BufferAttribute
   const baseline=Array.from(colors.array)
   rig.frame(digitTargets([],[side==='L'?'KeyF':'KeyJ']),.016,1,true)
   const changed=(i:number)=>[0,1,2].some(n=>Math.abs(colors.getComponent(i,n)-baseline[i*3+n])>.001)
   expect(candidates['index-finger'].some(changed)).toBe(true)
   expect(candidates['pinky-finger'].some(changed)).toBe(false)
   const marker=colors.version;rig.frame(digitTargets([],[side==='L'?'KeyF':'KeyJ']),.016,1)
   expect(colors.version).toBe(marker)
   const releaseTip=rig.group.getObjectByName('index-finger-tip')!
   const target=home(side==='L'?'LI':'RI'),restPosition=new Vector3(target.x,target.y,target.z)
   rig.frame(digitTargets([side==='L'?'Digit5':'Digit6',side==='L'?'ShiftLeft':'ShiftRight'],[]),.016,1,true)
   rig.group.updateMatrixWorld(true)
   const heldDistance=releaseTip.getWorldPosition(new Vector3()).distanceTo(restPosition)
   expect(rig.frame(resting,1/60,1)).toBe(true);rig.group.updateMatrixWorld(true)
   const firstDistance=releaseTip.getWorldPosition(new Vector3()).distanceTo(restPosition)
   expect(firstDistance).toBeGreaterThan(.1);expect(firstDistance).toBeLessThan(heldDistance)
   for(let i=0;i<40;i++)rig.frame(resting,1/60,1)
   rig.group.updateMatrixWorld(true);expect(releaseTip.getWorldPosition(new Vector3()).distanceTo(restPosition)).toBeLessThan(.002)
   rig.dispose()
 })
 it('projects all keys inside the default overhead and angled viewports',()=>{
   for(const camera of ['top','angled','keys'] as const)for(const k of keys){const p=project({...k,y:.26},viewParams(camera,1));expect(p.x).toBeGreaterThan(0);expect(p.y).toBeGreaterThan(0);expect(p.x).toBeLessThan(1);expect(p.y).toBeLessThan(1)}
 })
 it('hydrates Release 1 preferences and persists every new profile choice',async()=>{
   const s=new StudioStore(':memory:');try{const old={theme:'light' as const,sound:true,volume:.37,guide:false}
   s.db.prepare('UPDATE local_profiles SET settings=?').run(JSON.stringify(old))
   const profile=(await s.load()).profiles[0];expect(profile.settings).toMatchObject({...old,camera:'top',dimension:'3d',hands:true})
   for(const theme of Object.keys(themes) as (keyof typeof themes)[]){
     const state=await s.configure({...profile.settings,theme,dimension:'2d',camera:'angled',zoom:1.15,motion:1.5,switchSound:'blue'})
     expect(state.profiles[0].settings).toMatchObject({theme,dimension:'2d',camera:'angled',zoom:1.15,switchSound:'blue'})
   }
   await expect(s.configure({...profile.settings,zoom:9})).rejects.toThrow()
   }finally{s.close()}
 })
 it('stores accuracy against the intended key including corrected mistakes',()=>{
   const r=fresh('fi');for(const [i,[key,code]] of [['F','KeyF'],['Backspace','Backspace'],['f','KeyF'],['i','KeyI']].entries()){stroke(r,{type:'down',key,code,at:i*100});stroke(r,{type:'up',key,code,at:i*100+5})}
   const s={id:'1',profileId:'p',lesson:'unit',started:0,ended:310,complete:true,score:metrics(r,310),errors:r.errors,samples:[]}
   expect(keyAccuracy([s]).get('KeyF')).toEqual({attempts:2,errors:1})
   expect(keyAccuracy([s]).get('KeyI')).toEqual({attempts:1,errors:0})
 })
 it('ships distinct press and release audio for each audible switch and special key',()=>{
   const files=new Set<string>()
   for(const profile of audibleSwitches)for(const group of ['letter','large','space','enter','backspace'])for(const dir of ['up','down'])for(let i=0;i<3;i++){
     const b=readFileSync('apps/desktop/renderer/public/audio/'+[profile,group,dir,i].join('-')+'.wav');expect(b.toString('ascii',0,4)).toBe('RIFF');files.add(b.toString('base64'))
   }
   expect(files.size).toBe(270)
 })
})

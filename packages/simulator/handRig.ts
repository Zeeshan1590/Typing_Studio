import {BufferAttribute,Color,Group,MathUtils,MeshBasicMaterial,MeshStandardMaterial,Quaternion,Vector3,Matrix4,SkinnedMesh} from 'three'
import type {DigitTarget} from './layout'
import {home,palmShift} from './layout'
import type {Finger} from '../keyboard/layout'
const names={T:'thumb',I:'index-finger',M:'middle-finger',R:'ring-finger',P:'pinky-finger'} as const
type Digit=keyof typeof names
const vec=(p:{x:number;y:number;z:number})=>new Vector3(p.x,p.y,p.z)
export function makeHand(scene:Group,side:'L'|'R'){
  let skin!:SkinnedMesh
  scene.traverse(o=>{if((o as SkinnedMesh).isSkinnedMesh)skin=o as SkinnedMesh})
  if(!skin)throw Error('Missing skinned hand')
  const bones=new Map(skin.skeleton.bones.map(b=>[b.name,b]))
  const bone=(name:string)=>{const b=bones.get(name);if(!b)throw Error('Missing hand joint '+name);return b}
  const rest=new Map(skin.skeleton.bones.map(b=>[b,{p:b.position.clone(),q:b.quaternion.clone()}]))
  const pos=(name:string)=>rest.get(bone(name))!.p
  const wrist=pos('wrist'),middle=pos('middle-finger-phalanx-proximal')
  const right=pos('index-finger-phalanx-proximal').clone().sub(pos('pinky-finger-phalanx-proximal')).normalize().multiplyScalar(side==='L'?1:-1)
  const back=wrist.clone().sub(middle).normalize()
  const up=back.clone().cross(right).normalize();back.copy(right).cross(up).normalize()
  const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,back)).invert()
  const scale=3.04/pos('index-finger-phalanx-proximal').distanceTo(pos('pinky-finger-phalanx-proximal'))
  const offset=(b:Vector3)=>b.clone().sub(wrist).applyQuaternion(rotation).multiplyScalar(scale)
  const homeMiddle=home((side+'M') as Finger)
  const anchor=new Vector3(homeMiddle.x,1.48,homeMiddle.z+1.95).sub(offset(middle))
  const group=new Group();group.add(scene);group.scale.setScalar(scale);group.quaternion.copy(rotation)
  const originalMaterial=skin.material
  const material=new MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.55,metalness:.04,transparent:true,opacity:.67,depthWrite:false})
  skin.material=material;skin.frustumCulled=false;skin.renderOrder=3
  // Without a depth prepass internal/back-facing folds from different fingers
  // can blend on top of the nearest knuckle and form angular seams.
  const depthMaterial=new MeshBasicMaterial({transparent:true,colorWrite:false,depthWrite:true})
  const depthMesh=skin.clone(false)
  depthMesh.material=depthMaterial;depthMesh.renderOrder=2;skin.parent!.add(depthMesh)
  const invert=rotation.clone().invert(),cursor=new Map<string,Vector3>()
  const blendShift=new Vector3(),origin=new Vector3(),desiredShift=new Vector3()
  const anchorOffset=wrist.clone().applyQuaternion(rotation).multiplyScalar(scale)
  const chains=Object.fromEntries(Object.entries(names).map(([digit,name])=>{
    const suffixes=digit==='T'?['metacarpal','phalanx-proximal','phalanx-distal','tip']:['phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']
    const joints=suffixes.map(suffix=>bone(name+'-'+suffix)),binds=joints.map(b=>rest.get(b)!.p)
    const segments=binds.slice(1).map((b,i)=>b.clone().sub(binds[i]))
    return [digit,{joints,rootOffset:offset(binds[0]),lengths:segments.map(s=>s.length()*scale),directions:segments.map(s=>s.normalize())}]
  }))
  // Identify the owner from the model's actual weights, not a world-space
  // fingertip radius: one finger stays tinted even when two digits touch.
  const digits=Object.keys(names) as Digit[]
  const owners=skin.skeleton.bones.map(b=>digits.find(d=>b.name.startsWith(names[d]+'-')))
  const {position,skinIndex,skinWeight}=skin.geometry.attributes
  const paint=new BufferAttribute(new Float32Array(position.count*3),3)
  skin.geometry.setAttribute('color',paint)
  const nailAxes=Object.fromEntries(digits.map(digit=>{
    const start=pos(names[digit]+'-phalanx-distal'),delta=pos(names[digit]+'-tip').clone().sub(start)
    const length=delta.length(),axis=delta.normalize()
    const dorsal=up.clone().addScaledVector(axis,-up.dot(axis)).normalize()
    return [digit,{start,axis,dorsal,length}]
  }))
  const vertexMasks=Array.from({length:position.count},(_,i)=>{
    const weights:Partial<Record<Digit,number>>={}
    for(let j=0;j<4;j++){
      const index=skinIndex.getComponent(i,j),digit=owners[index]
      if(!digit)continue
      const name=skin.skeleton.bones[index].name
      const gain=name.endsWith('-metacarpal')?.08:name.endsWith('-proximal')?.32:name.endsWith('-intermediate')?.70:1
      weights[digit]=(weights[digit]??0)+skinWeight.getComponent(i,j)*gain
    }
    const digit=digits.reduce((best,d)=>(weights[d]??0)>(weights[best]??0)?d:best,'T' as Digit)
    const weight=weights[digit]??0
    if(weight<.10)return {digit,weight:0,nail:0}
    const {start,axis,dorsal,length}=nailAxes[digit]
    const relative=new Vector3().fromBufferAttribute(position,i).sub(start)
    const along=relative.dot(axis),t=along/length
    const radial=relative.addScaledVector(axis,-along).normalize()
    const nail=MathUtils.smoothstep(t,-.35,.22)*(1-MathUtils.smoothstep(t,.86,1.3))*MathUtils.smoothstep(radial.dot(dorsal),.54,.88)
    return {digit,weight,nail}
  })
  const baseColor=new Color('#b99bea'),guideColor=new Color('#9565ed'),pressColor=new Color('#40bd9f'),nailColor=new Color('#f4e7f0')
  let painted='',palette=''
  const color=new Color()
  function paintFingers(hand:DigitTarget[]){
    const signature=hand.map(t=>t.state[0]).join('')
    if(painted===signature)return
    painted=signature
    const states=Object.fromEntries(hand.map(t=>[t.finger[1],t.state]))
    for(let i=0;i<vertexMasks.length;i++){
      const {digit,weight,nail}=vertexMasks[i],state=states[digit]
      color.copy(baseColor)
      if(state==='guide')color.lerp(guideColor,weight*.72)
      if(state==='held')color.lerp(pressColor,weight*.82)
      color.lerp(nailColor,nail*.40)
      paint.setXYZ(i,color.r,color.g,color.b)
    }
    paint.needsUpdate=true
  }
  // The WebXR GLBs have independent joints in armature space. Orient each bone from its
  // bind direction to the solved segment, preserving the model's authored skin weights.
  function frame(targets:DigitTarget[],dt:number,motion:number,instant=false){
    const alpha=instant?1:1-Math.exp(-dt*26*motion)
    const hand=targets.filter(t=>t.finger[0]===side)
    paintFingers(hand)
    const shift=palmShift(hand,side);desiredShift.set(shift.x,0,shift.z)
    // Slide the wrist only as far as needed for long reaches. Resolve the
    // physical keys last, so an upcoming hint never outranks a held modifier.
    const active=hand.filter(t=>t.state!=='rest').sort((a,b)=>Number(a.state==='held')-Number(b.state==='held'))
    for(let pass=0;pass<3;pass++)for(const t of active){
      const chain=chains[t.finger[1]],base=chain.rootOffset.clone().add(anchor).add(desiredShift)
      const dx=t.point.x-base.x,dz=t.point.z-base.z,dy=t.point.y-base.y
      const length=chain.lengths.reduce((a,b)=>a+b,0)*.988
      const maxReach=Math.sqrt(Math.max(.01,length*length-dy*dy)),dist=Math.hypot(dx,dz)
      if(dist>maxReach){const correction=1-maxReach/dist;desiredShift.x+=dx*correction;desiredShift.z+=dz*correction}
    }
    blendShift.lerp(desiredShift,alpha);origin.copy(anchor).add(blendShift)
    group.position.copy(origin).sub(anchorOffset)
    let moving=blendShift.distanceToSquared(desiredShift)>.00002
    for(const t of hand){
      const digit=t.finger[1] as Digit,name=names[digit]
      const {joints,lengths,rootOffset,directions}=chains[digit]
      const root=rootOffset.clone().add(origin)
      const desired=vec(t.point)
      if(t.state==='rest')desired.addScaledVector(blendShift,.89)
      const tip=cursor.get(name)??desired.clone();tip.lerp(desired,alpha);cursor.set(name,tip)
      moving||=tip.distanceToSquared(desired)>.000025
      const forward=tip.clone().sub(root);forward.y=0;forward.normalize()
      const tangent=forward.multiplyScalar(.56);tangent.y=-Math.sqrt(1-.56*.56)
      const distal=tip.clone().addScaledVector(tangent,-lengths[2])
      const upperReach=lengths[0]+lengths[1]-.001
      if(root.distanceToSquared(distal)>upperReach*upperReach){
        // The final phalanx naturally unfolds as the finger stretches outward.
        const straight=tip.clone().sub(root).normalize(),direction=new Vector3()
        let lo=0,hi=1
        for(let i=0;i<8;i++){const mid=(lo+hi)/2
          direction.copy(tangent).lerp(straight,mid).normalize();distal.copy(tip).addScaledVector(direction,-lengths[2])
          if(root.distanceToSquared(distal)>upperReach*upperReach)lo=mid;else hi=mid
        }
        distal.copy(tip).addScaledVector(direction.copy(tangent).lerp(straight,hi).normalize(),-lengths[2])
      }
      const ray=distal.clone().sub(root),distance=Math.max(.001,ray.length());ray.divideScalar(distance)
      const l1=lengths[0],l2=lengths[1],reach=Math.min(l1+l2-.001,Math.max(Math.abs(l1-l2)+.001,distance))
      const along=(l1*l1-l2*l2+reach*reach)/(2*reach)
      const arch=new Vector3(0,1,0);arch.addScaledVector(ray,-arch.dot(ray)).normalize()
      const middleJoint=root.clone().addScaledVector(ray,along*distance/reach).addScaledVector(arch,Math.sqrt(Math.max(0,l1*l1-along*along)))
      const local=[root,middleJoint,distal,tip].map(v=>v.clone().sub(origin).multiplyScalar(1/scale).applyQuaternion(invert).add(wrist))
      const q=new Quaternion()
      for(let i=0;i<joints.length;i++){
        if(i<3)q.setFromUnitVectors(directions[i],local[i+1].clone().sub(local[i]).normalize())
        joints[i].position.copy(local[i]);joints[i].quaternion.copy(q).multiply(rest.get(joints[i])!.q)
      }
    }
    return moving
  }
  return {group,frame,tint:(color:string,guide?:string,held?:string)=>{
    const key=[color,guide,held].join('|');if(key===palette)return;palette=key
    baseColor.set(color);if(guide)guideColor.set(guide);if(held)pressColor.set(held);painted=''
  },dispose:()=>{
    depthMesh.removeFromParent();depthMaterial.dispose();material.dispose()
    for(const m of Array.isArray(originalMaterial)?originalMaterial:[originalMaterial])m.dispose()
    skin.geometry.dispose();skin.skeleton.dispose()
  }}
}

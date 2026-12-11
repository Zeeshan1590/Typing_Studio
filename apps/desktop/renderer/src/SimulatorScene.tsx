import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Color,OrthographicCamera} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {keys,aspect,viewParams,type DigitTarget} from '../../../../packages/simulator/layout'
import {makeHand} from '../../../../packages/simulator/handRig'
import type {CameraView} from '../../../../packages/shared/preferences'
import {assignedFinger,type FingerOverrides} from '../../../../packages/keyboard/assignments'
import {createKeyboardMeshes} from './keyMeshes'
export type SceneProps={
  overrides?:FingerOverrides;region?:string[];targets:DigitTarget[];held:string[];prompt:string[];wrong:string[];hands:boolean;camera:CameraView;zoom:number;motion:number;
  colors:{deck:string;cap:string;accent:string;held:string;error:string;left:string;right:string;zones:boolean};
  ready:()=>void;failed:()=>void
}
const zones=['#71576a','#52657f','#477775','#70578a','#676442']
function Board(p:SceneProps){
  const {camera,invalidate,gl,size,setDpr}=useThree(),[rigs,assign]=useState<ReturnType<typeof makeHand>[]>([])
  const initialized=useRef(false),frames=useRef(0),slow=useRef(0),lastFrame=useRef(0)
  const reducedQuality=useRef(false)
  const model=useMemo(createKeyboardMeshes,[])
  useEffect(()=>()=>model.dispose(),[model])
  useEffect(()=>{let active=true;const built:ReturnType<typeof makeHand>[]=[]
    Promise.all(['left','right'].map(async (side,i)=>{
      const asset=await new GLTFLoader().loadAsync('./models/'+side+'.glb')
      const rig=makeHand(asset.scene,i?'R':'L')
      if(!active){rig.dispose();return}built[i]=rig
    })).then(()=>{if(active){assign(built);invalidate()}}).catch(error=>{if(active){console.warn('Hand model could not load:',String(error));p.failed()}})
    const lost=(event:Event)=>{event.preventDefault();p.failed()}
    gl.domElement.addEventListener('webglcontextlost',lost)
    return()=>{active=false;gl.domElement.removeEventListener('webglcontextlost',lost);built.forEach(h=>h.dispose())}
  },[gl,invalidate,p.failed])
  useLayoutEffect(()=>{
    const v=viewParams(p.camera,p.zoom),c=camera as OrthographicCamera
    c.left=-v.width/2;c.right=v.width/2;c.top=v.width/aspect/2;c.bottom=-c.top;c.near=.01;c.far=100;c.zoom=1
    c.position.set(v.cx,20*Math.cos(v.angle),v.cz+20*Math.sin(v.angle))
    c.up.set(0,Math.sin(v.angle),-Math.cos(v.angle));c.lookAt(v.cx,0,v.cz);c.updateProjectionMatrix();invalidate()
  },[camera,p.camera,p.zoom,invalidate,size.width,size.height])
  useLayoutEffect(()=>{
    model.plate.material.color.set(p.colors.deck)
    for(const k of keys){
      const base=new Color(p.colors.cap)
      if(p.colors.zones&&k.value)base.lerp(new Color(zones['PRMIT'.indexOf(assignedFinger(k,p.overrides)[1])]),.72)
      if(p.region?.includes(k.code))base.lerp(new Color(p.colors.accent),.24)
      if(p.held.includes(k.code))base.set(p.wrong.includes(k.code)?p.colors.error:p.colors.held)
      else if(p.prompt.includes(k.code))base.set(p.colors.accent)
      model.update(k.code,base,p.held.includes(k.code))
    }
    rigs.forEach((r,i)=>{r.tint(i?p.colors.right:p.colors.left,p.colors.accent,p.colors.held);r.group.visible=p.hands});invalidate()
  },[model,p.colors,p.region,p.overrides,p.held,p.prompt,p.wrong,p.hands,rigs,invalidate])
  useFrame((_state,delta)=>{
    const dt=Math.min(.06,delta),now=performance.now()
    let moving=model.animate(dt,p.motion)
    if(p.hands)for(const r of rigs)if(r.frame(p.targets,dt,p.motion,!initialized.current))moving=true
    if(rigs.length===2&&!initialized.current){initialized.current=true;p.ready()}
    if(moving){if(lastFrame.current&&now-lastFrame.current>75&&now-lastFrame.current<600)slow.current++;frames.current++
      if(frames.current>=75){
        if(slow.current/frames.current>.7){if(reducedQuality.current)p.failed();else{reducedQuality.current=true;setDpr(.85)}}
        slow.current=0;frames.current=0
      }
      lastFrame.current=now;invalidate()
    }else lastFrame.current=0
  })
  return <><hemisphereLight args={['#fff9ff','#817b93',1.78]}/><directionalLight position={[-4,10,-3]} intensity={2.25}/><directionalLight position={[14,5,3]} intensity={.8}/><primitive object={model.group}/>{rigs.map((r,i)=><primitive object={r.group} key={i}/>)}</>
}
export default function SimulatorScene(p:SceneProps){
  return <Canvas orthographic frameloop="demand" dpr={[1,1.35]} gl={{antialias:true,alpha:true,powerPreference:'low-power'}}><Board {...p}/></Canvas>
}

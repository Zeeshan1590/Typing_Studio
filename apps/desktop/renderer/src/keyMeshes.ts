import {Color,DynamicDrawUsage,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial} from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {keys} from '../../../../packages/simulator/layout'

// Identical keycap sizes share one draw call. Each instance still has its own
// physical code, colour and travel, including during overlapping key presses.
export function createKeyboardMeshes(){
  const group=new Group(),surface=new MeshStandardMaterial({roughness:.7})
  const plate=new Mesh(new RoundedBoxGeometry(15.55,.25,6.35,2,.16),new MeshStandardMaterial({roughness:.68}))
  plate.position.set(7.5,-.12,2.86);group.add(plate)
  const buckets=new Map<string,typeof keys>()
  for(const key of keys){const size=key.w.toFixed(3)+':'+key.h.toFixed(3);if(!buckets.has(size))buckets.set(size,[]);buckets.get(size)!.push(key)}
  const matrix=new Matrix4(),batches:InstancedMesh<RoundedBoxGeometry,MeshStandardMaterial>[]=[]
  const slots=new Map<string,{mesh:InstancedMesh;id:number;y:number;sink:boolean}>()
  for(const same of buckets.values()){
    const first=same[0],geometry=new RoundedBoxGeometry(first.w,.24,first.h,2,.085)
    const mesh=new InstancedMesh(geometry,surface,same.length)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    same.forEach((k,id)=>{
      slots.set(k.code,{mesh,id,y:.135,sink:false})
      mesh.setMatrixAt(id,matrix.makeTranslation(k.x,.135,k.z));mesh.setColorAt(id,new Color('white'))
    })
    mesh.computeBoundingSphere();batches.push(mesh);group.add(mesh)
  }
  return {group,plate,
    update(code:string,c:Color,held:boolean){
      const slot=slots.get(code)!
      slot.sink=held;slot.mesh.setColorAt(slot.id,c);slot.mesh.instanceColor!.needsUpdate=true
    },
    animate(dt:number,speed:number){
      let moving=false
      for(const k of keys){
        const s=slots.get(k.code)!,goal=s.sink?.035:.135
        if(s.y===goal)continue
        s.y+=(goal-s.y)*(1-Math.exp(-dt*50*speed))
        if(Math.abs(goal-s.y)<.001)s.y=goal;else moving=true
        s.mesh.setMatrixAt(s.id,matrix.makeTranslation(k.x,s.y,k.z));s.mesh.instanceMatrix.needsUpdate=true
      }
      return moving
    },
    dispose(){plate.geometry.dispose();plate.material.dispose();batches.forEach(m=>{m.geometry.dispose();m.dispose()});surface.dispose()}
  }
}

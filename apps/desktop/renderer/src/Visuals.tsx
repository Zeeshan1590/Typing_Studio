import {memo,useId} from 'react'
import type { Finger } from '../../../../packages/keyboard/layout'
export const Wave=memo(function Wave(){
  const uid=useId().replace(/:/g,'')
  const floor=(x:number,v:number)=>100+v*19-49*Math.exp(-((x-0.66-v*0.025)**2)/0.026)*Math.sin(x*12.8-v*2.1)-22*Math.sin(x*10+v*2)*Math.exp(-((x-0.55)**2)/0.2)
  const point=(i:number,v:number)=>{const x=i/110;return (x*640).toFixed(1)+','+floor(x,v).toFixed(1)}
  return <svg className="wave" viewBox="0 0 640 175" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={uid}><stop stopColor="#7960ce" stopOpacity="0"/><stop offset=".25" stopColor="#8e77e9"/><stop offset=".53" stopColor="#cc9dff"/><stop offset=".75" stopColor="#ad87ff"/><stop offset="1" stopColor="#7062b4" stopOpacity=".12"/></linearGradient></defs>
    {Array.from({length:44},(_,j)=>{const v=j/43*2-1;return <polyline key={j} points={Array.from({length:111},(_,i)=>point(i,v)).join(' ')} fill="none" stroke={'url(#'+uid+')'} strokeWidth={j%7===0?1.2:.7} opacity={.35+(1-Math.abs(v))*.58}/>})}
  </svg>
})
export function Brand(){return <img className="studio-icon" src="./studio.png" alt="" width={36} height={36}/>}

import {useLayoutEffect,useMemo,useRef} from 'react'
import type {CursorAnimation} from '../../../../packages/shared/preferences'

type PassageProps={
  text:string
  buffer:string[]
  animation:CursorAnimation
  correcting:boolean
}

export function TypingPassage({text,buffer,animation,correcting}:PassageProps){
  const progress=buffer.length
  // Split long unbroken drills into display segments so they can wrap on small screens.
  const segments=useMemo(()=>Array.from(text.matchAll(/\S{1,18} ?/g),match=>({
    letters:match[0],offset:match.index!
  })),[text])
  let lo=0,hi=segments.length
  while(lo<hi){
    const mid=(lo+hi)>>>1,segment=segments[mid]
    if(segment.offset+segment.letters.length<=progress)lo=mid+1
    else hi=mid
  }
  const activeSegment=Math.min(lo,segments.length-1)
  const start=Math.max(0,Math.floor(activeSegment/12)*12-2)
  const cursor=useRef<HTMLSpanElement>(null)
  const viewport=useRef<HTMLDivElement>(null)
  const previous=useRef(progress)

  useLayoutEffect(()=>{
    const from=previous.current
    previous.current=progress
    const current=cursor.current
    if(!current||!viewport.current)return
    viewport.current.scrollTop=Math.max(0,current.offsetTop-3)
    const step=progress-from
    if(Math.abs(step)!==1||text[Math.min(from,progress)]!==' ')return
    if(animation==='instant'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return

    const caret=current.querySelector('i')
    if(!caret?.animate)return
    const segment=current.parentElement!
    const neighbor=step>0?segment.previousElementSibling?.lastElementChild:segment.nextElementSibling?.firstElementChild
    const origin=neighbor?.getBoundingClientRect(),destination=current.getBoundingClientRect()
    // On a wrapped line animate the arrival locally, keeping the cursor in view.
    const dx=origin&&Math.abs(origin.top-destination.top)<2?origin.left-destination.left:-4*step
    let frames:Keyframe[]
    switch(animation){
      case 'hop':
        frames=[{transform:'translateX('+dx+'px)'},{transform:'translate('+dx/2+'px, -4px)'},{transform:'none'}]
        break
      case 'pulse':
        frames=[{transform:'scale(.7, .65)',opacity:.55},{transform:'scale(1.6, 1)',opacity:1},{transform:'none'}]
        break
      default:
        frames=[{transform:'translateX('+dx+'px)'},{transform:'none'}]
    }
    const transition=caret.animate(frames,{duration:animation==='glide'?120:165,easing:'ease-out'})
    return ()=>transition.cancel()
  },[progress,text,animation])

  const caret=<i className="passage-caret" aria-hidden="true"/>
  return <div className="text-viewport" ref={viewport}><div className="passage">
    {segments.slice(start,start+30).map(({letters,offset})=><span className="word" key={offset}>
      {[...letters].map((char,j)=>{
        const i=offset+j,active=i===progress
        const style=active?'cursor':i>=progress?'':buffer[i]===char?'good':'bad'
        return <span key={i} ref={active?cursor:undefined} className={style}>{active&&caret}{char}</span>
      })}
      {correcting&&progress===text.length&&offset+letters.length===progress&&<span className="cursor" ref={cursor}>{caret}</span>}
    </span>)}
  </div></div>
}

import {useId,useLayoutEffect,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'

export function Overlay({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null),id=useId()
  useLayoutEffect(()=>{
    const dialog=ref.current
    dialog?.showModal()
    return ()=>dialog?.close()
  },[])
  return <dialog ref={ref} aria-labelledby={id} className="overlay" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section className="dialog-body"><header><h2 id={id}>{title}</h2><button className="icon" onClick={close} aria-label="Close dialog"><X size={18}/></button></header>{children}</section>
  </dialog>
}

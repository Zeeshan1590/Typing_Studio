// @vitest-environment jsdom
import {cleanup,render} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {TypingPassage} from '../apps/desktop/renderer/src/TypingPassage'
import type {CursorAnimation} from '../packages/shared/preferences'

const cancel=vi.fn()
const animate=vi.fn((_frames:Keyframe[])=>({cancel}))
const original=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'animate')
beforeEach(()=>{
  vi.clearAllMocks()
  Object.defineProperty(HTMLElement.prototype,'animate',{configurable:true,value:animate})
  vi.stubGlobal('matchMedia',()=>({matches:false}))
})
afterEach(()=>{
  cleanup()
  if(original)Object.defineProperty(HTMLElement.prototype,'animate',original)
  else Reflect.deleteProperty(HTMLElement.prototype,'animate')
  vi.restoreAllMocks();vi.unstubAllGlobals()
})

function passage(text:string,at:number,animation:CursorAnimation){
  return <TypingPassage text={text} buffer={[...text.slice(0,at)]} correcting={false} animation={animation}/>
}

it.each(['glide','hop','pulse'] as const)('plays %s only at a real word boundary and cancels on the next character',mode=>{
  const text='a'.repeat(20)+' bc'
  const view=render(passage(text,17,mode))
  for(let at=18;at<=20;at++)view.rerender(passage(text,at,mode))
  expect(animate).not.toHaveBeenCalled()
  view.rerender(passage(text,21,mode))
  expect(view.container.querySelector('.cursor')?.textContent).toBe('b')
  expect(animate).toHaveBeenCalledOnce()
  const frames=animate.mock.calls[0][0]
  if(mode==='hop')expect(frames[1].transform).toContain('-4px')
  if(mode==='pulse')expect(frames[0].transform).toContain('scale')
  if(mode==='glide')expect(frames).toHaveLength(2)
  view.rerender(passage(text,22,mode))
  expect(cancel).toHaveBeenCalledOnce()
  view.rerender(passage(text,21,mode));view.rerender(passage(text,20,mode))
  expect(animate).toHaveBeenCalledTimes(2)
})

it('uses a short arrival on wrapped lines and skips movement for Instant or reduced motion',()=>{
  vi.spyOn(Element.prototype,'getBoundingClientRect').mockImplementation(function(this:Element){
    return (this.textContent===' '?{left:500,top:0}:{left:0,top:30}) as DOMRect
  })
  const view=render(passage('a bc',1,'glide'))
  view.rerender(passage('a bc',2,'glide'))
  expect(animate.mock.calls[0][0][0].transform).toBe('translateX(-4px)')
  view.rerender(passage('a bc',1,'instant'))
  vi.stubGlobal('matchMedia',(query:string)=>({matches:query==='(prefers-reduced-motion: reduce)'}))
  view.rerender(passage('a bc',2,'hop'))
  expect(animate).toHaveBeenCalledOnce()
})

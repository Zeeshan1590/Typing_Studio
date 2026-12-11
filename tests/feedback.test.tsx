// @vitest-environment jsdom
import {act,cleanup,renderHook} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {usePractice} from '../apps/desktop/renderer/src/usePractice'
import {forChar} from '../packages/keyboard/layout'
import {createExercise} from '../packages/typing/training'
import {playKey} from '../packages/sound/keys'
import type {Profile,State,Submission} from '../packages/shared/types'

vi.mock('../packages/sound/keys',()=>({warmAudio:vi.fn(),playKey:vi.fn()}))
const profile:Profile={id:'local',name:'Guest',settings:{theme:'dark',sound:true,switchSound:'blue',volume:.5,guide:true}}
const state:State={active:profile.id,profiles:[profile],sessions:[]}
const save=vi.fn<(p:Submission)=>Promise<State>>()
function practice(){return renderHook(()=>usePractice(profile,vi.fn())).result}

beforeEach(()=>{
  vi.useFakeTimers({toFake:['Date','performance','setTimeout','clearTimeout','setInterval','clearInterval']})
  vi.clearAllMocks();save.mockResolvedValue(state)
  vi.stubGlobal('studio',{save})
})
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals()})

it('counts active test time across a pause and saves exactly once at the deadline',async()=>{
  const p=practice()
  const exercise=createExercise({mode:'test',format:'words',seed:42,level:'starter',seconds:5})
  act(()=>p.current.reset(exercise))
  act(()=>{vi.advanceTimersByTime(8000);p.current.input('down','KeyA','a');p.current.input('up','KeyA','a');vi.advanceTimersByTime(2000);p.current.pause()})
  act(()=>vi.advanceTimersByTime(14000))
  expect(save).not.toHaveBeenCalled();expect(p.current.score.elapsed).toBe(2000)
  act(()=>p.current.resume())
  await act(async()=>{vi.advanceTimersByTime(3500);p.current.input('down','KeyB','b')})
  expect(p.current.phase).toBe('done');expect(p.current.score.attempts).toBe(1)
  expect(save).toHaveBeenCalledOnce();expect(save.mock.calls[0][0].duration).toBe(5000)
})

it('finishes a timed custom passage as soon as its last character is typed',async()=>{
  const p=practice()
  act(()=>p.current.reset(createExercise({mode:'custom',format:'text',text:'aj',seed:1,level:'starter',seconds:30})))
  await act(async()=>{p.current.input('down','KeyA','a');p.current.input('up','KeyA','a');vi.advanceTimersByTime(100);p.current.input('down','KeyJ','j')})
  expect(p.current.phase).toBe('done');expect(save).toHaveBeenCalledOnce();expect(p.current.score.elapsed).toBe(100)
})

it('keeps a mistyped final word editable until the timer expires',async()=>{
  const p=practice()
  act(()=>p.current.reset(createExercise({mode:'custom',format:'text',text:'a',seed:1,level:'starter',seconds:5})))
  act(()=>{p.current.input('down','KeyX','x');p.current.input('up','KeyX','x')})
  expect(p.current.phase).toBe('running');expect(p.current.nextKey?.code).toBe('Backspace')
  expect(save).not.toHaveBeenCalled()
  await act(async()=>vi.advanceTimersByTime(5000))
  expect(p.current.phase).toBe('done');expect(p.current.score.words).toBe(0)
  expect(save).toHaveBeenCalledOnce();expect(save.mock.calls[0][0].duration).toBe(5000)
})

it('shows short incorrect taps between paints without keeping the physical key down',()=>{
  const p=practice()
  act(()=>{p.current.input('down','KeyG','g');p.current.input('up','KeyG','g')})
  expect(p.current.engine.held.size).toBe(0)
  expect(p.current.visualKeys.get('KeyG')).toBe('wrong')
  expect(p.current.score.incorrect).toBe(1)
  expect(vi.mocked(playKey).mock.calls.map(call=>call.slice(0,2))).toEqual([['KeyG',false],['KeyG',true]])
  act(()=>vi.advanceTimersByTime(100))
  expect(p.current.visualKeys.size).toBe(0)
})

it('keeps a re-pressed key down when an earlier tap would have expired',()=>{
  const p=practice()
  act(()=>{
    p.current.input('down','ShiftLeft','Shift');p.current.input('up','ShiftLeft','Shift')
    vi.advanceTimersByTime(10);p.current.input('down','ShiftLeft','Shift')
    p.current.input('down','KeyF','F');p.current.input('down','KeyF','F',true)
    vi.advanceTimersByTime(100)
  })
  expect([...p.current.visualKeys.keys()]).toEqual(['ShiftLeft','KeyF'])
  expect(p.current.score.attempts).toBe(1)
  act(()=>p.current.input('up','ShiftLeft','Shift'))
  expect([...p.current.visualKeys.keys()]).toEqual(['KeyF'])
  act(()=>p.current.pause());expect(p.current.visualKeys.size).toBe(0)
})

it('animates and sounds the final character while freezing and saving the score once',async()=>{
  const p=practice(),text=p.current.lesson.text
  await act(async()=>{
    for(const c of text.slice(0,-1)){
      const key=forChar(c)!.code
      p.current.input('down',key,c);vi.advanceTimersByTime(9);p.current.input('up',key,c)
    }
    vi.clearAllMocks()
    const c=text.at(-1)!,key=forChar(c)!.code
    p.current.input('down',key,c);p.current.input('up',key,c)
  })
  const final=forChar(text.at(-1)!)!.code
  expect(p.current.phase).toBe('done');expect(p.current.visualKeys.get(final)).toBe('correct')
  expect(p.current.engine.held.size).toBe(0);expect(p.current.score.attempts).toBe(text.length)
  expect(save).toHaveBeenCalledOnce()
  expect(vi.mocked(playKey).mock.calls.map(call=>call.slice(0,2))).toEqual([[final,false],[final,true]])
  const elapsed=p.current.score.elapsed
  act(()=>vi.advanceTimersByTime(200));expect(p.current.visualKeys.size).toBe(0);expect(p.current.score.elapsed).toBe(elapsed)
})

// @vitest-environment jsdom
import React from 'react'
import {expect, it, vi} from 'vitest'
import {render,screen,fireEvent,waitFor,within} from '@testing-library/react'
import {App} from '../apps/desktop/renderer/src/App'
import type {State} from '../packages/shared/types'
it('opens a fresh passage with focus and submits input via the bridge',{timeout:15000},async()=>{
 const state:State={active:'local',profiles:[{id:'local',name:'Guest',settings:{theme:'dark',sound:false,volume:.3,guide:true}}],sessions:[]}
 const save=vi.fn().mockResolvedValue(state)
 const rememberPassage=vi.fn().mockResolvedValue(undefined)
 Object.defineProperty(window,'studio',{value:{load:async()=>state,save,rememberPassage},configurable:true})
 render(<App/>);const input=await screen.findByLabelText('Typing passage')
 expect(document.activeElement).toBe(input)
 expect(rememberPassage).toHaveBeenCalledWith({profileId:'local',passage:'story-0-0'})
 fireEvent.keyDown(input,{code:'KeyA',key:'A'});fireEvent.keyUp(input,{code:'KeyA',key:'A'})
 expect(screen.getByText('100%')).toBeDefined()
 fireEvent.click(within(input.closest('section')!).getByText('Finish'))
 await waitFor(()=>expect(save).toHaveBeenCalledOnce());expect(save.mock.calls[0][0].events[0]).toMatchObject({key:'A',code:'KeyA'})
 expect(await screen.findByText('Practice saved')).toBeDefined()
})

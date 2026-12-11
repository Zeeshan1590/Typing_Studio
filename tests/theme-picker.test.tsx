// @vitest-environment jsdom
import {fireEvent,render,screen,waitFor,within} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {App} from '../apps/desktop/renderer/src/App'
import {themes} from '../packages/shared/preferences'
import type {Settings,State} from '../packages/shared/types'

it('applies named themes from the header and keeps Settings and the next-theme shortcut in sync',{timeout:15000},async()=>{
 const initial:Settings={theme:'dark',sound:false,volume:.35,guide:true,dimension:'2d'}
 const makeState=(settings:Settings):State=>({active:'local',profiles:[{id:'local',name:'Guest',settings}],sessions:[]})
 const configure=vi.fn(async(settings:Settings)=>makeState(settings))
 Object.defineProperty(window,'studio',{configurable:true,value:{load:async()=>makeState(initial),configure,rememberPassage:async()=>{}}})
 render(<App/>)
 const picker=await screen.findByLabelText<HTMLSelectElement>('Choose theme')
 const header=within(picker.closest('header')!)
 expect(Array.from(picker.options,option=>option.text)).toEqual(Object.values(themes))
 fireEvent.click(header.getByRole('button',{name:'Switch theme'}))
 await waitFor(()=>expect(document.documentElement.dataset.theme).toBe('light'))
 fireEvent.change(picker,{target:{value:'ember'}})
 await waitFor(()=>expect(document.documentElement.dataset.theme).toBe('ember'))
 fireEvent.click(within(document.querySelector('.sidebar') as HTMLElement).getByRole('button',{name:'Settings'}))
 const appearance=screen.getByLabelText<HTMLSelectElement>(/Appearance/)
 expect(appearance.value).toBe('ember')
 fireEvent.change(appearance,{target:{value:'orchid'}})
 await waitFor(()=>expect(picker.value).toBe('orchid'))
 fireEvent.click(header.getByRole('button',{name:'Switch theme'}))
 await waitFor(()=>expect(picker.value).toBe('dark'))
 expect(configure).toHaveBeenLastCalledWith(initial)
})

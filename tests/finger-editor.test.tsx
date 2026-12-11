// @vitest-environment jsdom
import {useState} from 'react'
import {expect,it} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {FingerMappingEditor} from '../apps/desktop/renderer/src/FingerMappingEditor'
import type {Settings} from '../packages/shared/types'
import {caps} from '../packages/keyboard/layout'

function Editor(){
  const [settings,save]=useState<Settings>({theme:'dark',volume:.5,sound:true,guide:true})
  return <FingerMappingEditor settings={settings} configure={save}/>
}
it('exposes every physical key and supports restoring one or all assignments',{timeout:15000},()=>{
  render(<Editor/>)
  fireEvent.click(screen.getByText('Finger assignments'))
  const key=screen.getByLabelText('Physical key') as HTMLSelectElement
  const finger=screen.getByLabelText('Assigned finger') as HTMLSelectElement
  expect(key.options.length).toBe(caps.length)
  fireEvent.change(finger,{target:{value:'LT'}})
  fireEvent.change(key,{target:{value:'KeyB'}})
  fireEvent.change(finger,{target:{value:'RI'}})
  expect(screen.getByText('2 custom')).toBeDefined()
  fireEvent.change(key,{target:{value:'Space'}})
  expect(finger.value).toBe('LT')
  fireEvent.change(finger,{target:{value:'standard'}})
  expect(screen.getByText('1 custom')).toBeDefined()
  fireEvent.click(screen.getByRole('button',{name:'Restore all standard assignments'}))
  fireEvent.change(key,{target:{value:'KeyB'}});expect(finger.value).toBe('standard')
})

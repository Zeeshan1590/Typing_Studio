import { describe,expect,it } from 'vitest'
import {fresh,isPassageComplete,stroke,releaseHeld,metrics,replay,type Run} from '../packages/typing/engine'
import {caps,forChar,fingerNames,outputOf,rows} from '../packages/keyboard/layout'
import {lessons} from '../packages/typing/lessons'
function tap(run:Run,key:string){
  const code=key==='Backspace'?key:forChar(key)!.code,at=run.events.length*10
  stroke(run,{type:'down',code,key,at})
  stroke(run,{type:'up',code,key,at:at+1})
}
describe('typing input and scoring',()=>{
 it('holds a misspelled word through repeated spaces and backspacing to the mistake',()=>{
  const run=fresh('cat nap')
  for(const key of 'cxt  n')tap(run,key)
  expect(run.correctingWord).toBe(true)
  expect(metrics(run,1000)).toMatchObject({progress:3,words:0,incorrect:1,totalKeys:6})
  tap(run,'Backspace');tap(run,'t')
  expect(run.buffer.join('')).toBe('cx')
  tap(run,'Backspace')
  expect(run.correctingWord).toBe(false)
  for(const key of 'at ')tap(run,key)
  expect(metrics(run,1000).words).toBe(1)
  tap(run,'Backspace');expect(metrics(run,1000).words).toBe(0)
  for(const key of ' nap')tap(run,key)
  expect(isPassageComplete(run)).toBe(true)
  expect(metrics(run,1000)).toMatchObject({words:2,incorrect:1,corrected:1,uncorrected:0,finalAccuracy:100})
  expect(replay(run.text,run.events)).toEqual(run)
 })
 it('rejects premature spaces and extra letters at separators without skipping a position',()=>{
  const run=fresh('ab c')
  for(const key of 'a bxx')tap(run,key)
  expect(run.buffer.join('')).toBe('ab')
  expect(run.errors).toEqual({b:1,' ':2})
  expect(metrics(run,1000)).toMatchObject({words:0,progress:2,incorrect:3,uncorrected:0})
  for(const key of ' c')tap(run,key)
  expect(isPassageComplete(run)).toBe(true)
 })
 it('requires a correct final word and preserves the original errors after repair',()=>{
  const run=fresh('go Up!')
  for(const key of 'go up?   ')tap(run,key)
  expect(isPassageComplete(run)).toBe(false)
  expect(run.errors).toEqual({U:1,'!':1})
  expect(metrics(run,1000)).toMatchObject({words:1,progress:6,incorrect:2,uncorrected:2})
  for(const key of ['Backspace','Backspace','Backspace',...'Up!'])tap(run,key)
  expect(isPassageComplete(run)).toBe(true)
  expect(metrics(run,1000)).toMatchObject({words:2,corrected:2,incorrect:2,finalAccuracy:100})
  expect(replay(run.text,run.events)).toEqual(run)
 })
 it('separates evaluated inputs from physical presses and tracks corrected errors',()=>{
  const s=fresh('a b.');let t=0
  for(const [code,key] of [['KeyX','x'],['Backspace','Backspace'],['KeyA','a'],['Space',' '],['KeyB','b'],['Period','.']]){
    stroke(s,{type:'down',code,key,at:t});stroke(s,{type:'up',code,key,at:t+1});t+=1000
  }
  expect(metrics(s,60000)).toMatchObject({gross:1,net:1,accuracy:80,finalAccuracy:100,attempts:5,incorrect:1,corrected:1,backspaces:1,words:2,totalKeys:6,activeMs:5000})
  expect(s.errors).toEqual({a:1});expect(replay(s.text,s.events).buffer).toEqual(s.buffer)
 })
 it('counts surviving wrong characters against net speed and clamps it to zero',()=>{
  const s=fresh('a');stroke(s,{type:'down',at:0,key:'b',code:'KeyB'});expect(metrics(s,60000)).toMatchObject({accuracy:0,gross:.2,net:0,uncorrected:1,finalAccuracy:0})
 })
 it('does not duplicate held keys or repeated events',()=>{
  const s=fresh('aa'),e={type:'down' as const,at:1,key:'a',code:'KeyA'}
  stroke(s,e);expect(stroke(s,e)).toBe(false);expect(stroke(s,e,true)).toBe(false);releaseHeld(s,2);stroke(s,{...e,at:3});expect(s.attempts).toBe(2);expect(s.events).toHaveLength(3)
 })
 it('supports simultaneous shift and letters, releases and caps lock',()=>{
  const s=fresh('AF');stroke(s,{type:'down',key:'Shift',code:'ShiftRight',at:0})
  stroke(s,{type:'down',key:'A',code:'KeyA',at:100});expect([...s.held]).toEqual(['ShiftRight','KeyA']);releaseHeld(s,110)
  stroke(s,{type:'down',key:'CapsLock',code:'CapsLock',at:200});stroke(s,{type:'down',key:'F',code:'KeyF',at:300});expect(s.correct).toBe(2);expect(s.attempts).toBe(2)
 })
 it('ignores non-character keys for timing and limits idle contribution',()=>{
  const s=fresh('ab');for(const code of ['F1','ControlLeft','Tab','Enter','Backspace'])stroke(s,{type:'down',code,key:code,at:0})
  expect(s.first).toBeNull();stroke(s,{type:'down',code:'KeyA',key:'a',at:100});stroke(s,{type:'down',code:'KeyB',key:'b',at:20100});expect(metrics(s,20100)).toMatchObject({elapsed:20000,activeMs:5000})
 })
 it('handles backspace at the start and computes zero-valued empty metrics',()=>{const s=fresh('a');stroke(s,{type:'down',code:'Backspace',key:'Backspace',at:1});expect(metrics(s,1)).toMatchObject({gross:0,net:0,accuracy:0,progress:0})})
})
describe('keyboard layout',()=>{
 const letters:Record<string,string>={LP:'qaz',LR:'wsx',LM:'edc',LI:'rfvtgb',RI:'yhnujm',RM:'ik,',RR:'ol.',RP:'p;/[]'}
 for(const [finger,chars] of Object.entries(letters))it('assigns '+chars+' to '+finger,()=>{for(const c of chars)expect(forChar(c)?.finger).toBe(finger)})
 it('maps each supported code, punctuation and the caps/shift combinations',()=>{
  expect(new Set(caps.map(k=>k.code)).size).toBe(caps.length)
  for(const k of caps){expect(fingerNames[k.finger]).toBeTruthy();if(k.value){expect(forChar(k.value)?.code).toBe(k.code);expect(outputOf(k,false,false)).toBe(k.value)}if(k.shifted)expect(outputOf(k,true,false)).toBe(k.shifted)}
  const f=forChar('F')!;expect(outputOf(f,false,true)).toBe('F');expect(outputOf(f,true,true)).toBe('f')
  for(const lesson of lessons)for(const c of lesson.text)expect(forChar(c)).toBeTruthy()
  expect(rows).toHaveLength(6);expect(forChar(' ')?.code).toBe('Space')
 })
})

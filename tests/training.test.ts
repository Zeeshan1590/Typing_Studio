import {describe,expect,it} from 'vitest'
import {randomUUID} from 'node:crypto'
import {availableFormats,cleanPassage,createExercise,drillModes,exerciseMap,levels,PassageStream,testDurations,weakCharacters,type ExerciseOptions,type Level} from '../packages/typing/training'
import {assignedFinger} from '../packages/keyboard/assignments'
import {forChar} from '../packages/keyboard/layout'
import {digitTargets} from '../packages/simulator/layout'
import {StudioStore} from '../packages/database/store'
import type {Stroke} from '../packages/typing/engine'
const base:ExerciseOptions={mode:'practice',format:'words',level:'steady',seconds:0,seed:173}
describe('offline learning system',()=>{
  for(const mode of Object.keys(drillModes) as (keyof typeof drillModes)[])it('generates valid '+mode+' exercises at each difficulty',()=>{
    for(const format of availableFormats[mode])for(const level of Object.keys(levels) as Level[]){
      const options={...base,mode,format,level,seconds:mode==='test'?15:0,keys:'fj',text:'Type this!',overrides:{KeyY:'LI',KeyB:'RI'} as const}
      const exercise=createExercise(options),characters=new Set(exercise.text)
      for(const char of characters){
        const key=forChar(char)!
        expect(key).toBeDefined()
        if(mode==='left'||mode==='right')expect(assignedFinger(key,exerciseMap(options))[0]).toBe(mode==='left'?'L':'R')
        if(format==='keys'||format==='weak')expect(options.keys).toContain(char)
      }
      expect(createExercise(options).text).toBe(exercise.text)
    }
  })
  it('generates fresh continuous chunks, with the same prefix for different lookahead sizes',()=>{
    const exercise=createExercise({...base,continuous:true}),one=new PassageStream(exercise),two=new PassageStream(exercise)
    const text=one.ensure(18000)
    for(let n=50;n<18000;n+=127)two.ensure(n)
    expect(two.ensure(18000)).toBe(text)
    expect(text.indexOf(exercise.text,exercise.text.length)).toBe(-1)
    const focused=new PassageStream(createExercise({...base,mode:'focus',format:'keys',keys:'af',continuous:true}))
    expect(focused.ensure(700)).toMatch(/^[af]+$/)
  })
  it('supports all preset and custom durations and rejects invalid session options',()=>{
    for(const seconds of [...testDurations,5,77,3600])expect(createExercise({...base,mode:'test',seconds}).options?.seconds).toBe(seconds)
    for(const seconds of [0,1,2.5,-5,3601,NaN])expect(()=>createExercise({...base,mode:'test',seconds})).toThrow()
    expect(()=>createExercise({...base,mode:'left',format:'capitals'})).toThrow()
    expect(()=>createExercise({...base,mode:'focus',format:'keys',keys:' '})).toThrow()
  })
  it('keeps full paragraphs distinct during an extended practice session',()=>{
    const exercise=createExercise({...base,format:'paragraphs',continuous:true})
    const stream=new PassageStream(exercise),seen=new Set([stream.text])
    for(let i=0;i<250;i++){
      const length=stream.text.length,paragraph=stream.ensure(length+1).slice(length).trim()
      expect(seen.has(paragraph)).toBe(false);seen.add(paragraph)
    }
  })
  it('normalizes common pasted and imported typography and rejects unsupported characters',()=>{
    expect(cleanPassage('  “Fresh”\ttext…\r\nHere’s more.  ')).toBe('"Fresh" text... Here\'s more.')
    expect(()=>cleanPassage('日')).toThrow(/US keyboard/);expect(()=>cleanPassage('x'.repeat(12001))).toThrow()
  })
  it('keeps the resting hand visible and inactive in a single-hand exercise',()=>{
    const map=exerciseMap({...base,mode:'left'})
    const targets=digitTargets(['Space','KeyJ'],['KeyF'],map,'L')
    expect(targets.find(t=>t.finger==='LT')?.state).toBe('held')
    expect(targets.filter(t=>t.finger.startsWith('R')).every(t=>t.state==='rest')).toBe(true)
  })
  it('derives weak keys from recorded attempts and errors',()=>{
    expect(weakCharacters([])).toBe('')
    expect(weakCharacters([{score:{keyAttempts:{k:2,f:10,j:3}},errors:{k:1,f:1}}])).toBe('kf')
  })
  it('replays generated text across chunks and stores scored reports without retaining custom passages',async()=>{
    const store=new StudioStore(':memory:')
    try{
      const profileId=(await store.load()).active,options={...base,mode:'test' as const,seconds:15}
      const exercise=createExercise(options),text=new PassageStream(exercise).ensure(600).slice(0,600),events:Stroke[]=[]
      for(const [i,c] of [...text].entries()){const code=forChar(c)!.code;events.push({type:'down',code,key:c,at:i*10},{type:'up',code,key:c,at:i*10+1})}
      const submission={id:randomUUID(),lesson:exercise.id,exercise:options,profileId,started:Date.now()-15000,duration:15000,events}
      const saved=(await store.save(submission)).sessions[0]
      expect(saved).toMatchObject({complete:true,score:{correct:600,accuracy:100},exercise:{seconds:15,mode:'test'}})
      await expect(store.save({...submission,duration:15001})).rejects.toThrow()
      const custom=createExercise({...base,mode:'custom',format:'text',text:'Private local words'})
      const state=await store.save({...submission,id:randomUUID(),lesson:custom.id,exercise:custom.options,duration:10,events:[{type:'down',key:'x',code:'KeyX',at:0}]})
      const report=state.sessions.find(s=>s.lesson===custom.id)!
      expect(report.exercise?.fingerErrors).toEqual({RP:1})
      expect(JSON.stringify(report)).not.toContain('Private local words')
    }finally{store.close()}
  })
})

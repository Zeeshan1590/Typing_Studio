import {randomUUID} from 'node:crypto'
import {expect,it} from 'vitest'
import {dailyPracticeMs,keyProgress,nextPractice,observePractice,suggestedPair,todayPractice} from '../packages/typing/adaptive'
import {fresh,metrics,replay} from '../packages/typing/engine'
import {createExercise} from '../packages/typing/training'
import {forChar} from '../packages/keyboard/layout'
import {StudioStore} from '../packages/database/store'
import type {Session} from '../packages/shared/types'

function practiceRow(passage:string,keys:Record<string,string>,target?:string):Session{
  return {
    id:passage,profileId:'guest',lesson:'training-adaptive',started:Date.now()-20_000,ended:Date.now(),
    score:{...metrics(fresh(''),0),activeMs:24_000},complete:true,errors:{},samples:[],
    exercise:{name:passage,mode:'adaptive',format:'paragraphs',level:'steady',seconds:0,fingerErrors:{},
      practice:{passage,keys,target,pairs:{},firstTotal:0,firstCorrect:0}}
  }
}

it('keeps one focus through corrections, graduates across three passages, then moves to the next weak key',()=>{
  const initial=practiceRow('one',{q:'001111',x:'0011111'})
  const seen=new Set(['story-0-0'])
  const selected=createExercise(nextPractice([initial],seen,{}))
  expect(selected.options!.target).toBe('q')
  expect(selected.text.toLowerCase().match(/q/g)!.length).toBeGreaterThanOrEqual(4)
  const second=practiceRow('two',{q:'1111111'},'q')
  const third=practiceRow('three',{q:'1111111'},'q')
  expect(nextPractice([third,second,initial],seen,{}).target).toBe('q')
  const fourth=practiceRow('four',{q:'111111'},'q')
  const sessions=[fourth,third,second,initial]
  expect(keyProgress(sessions,'q')).toMatchObject({attempts:20,correct:20,passages:3,mastered:true})
  expect(nextPractice(sessions,seen,{}).target).toBe('x')
  expect(todayPractice(sessions)).toEqual({activeMs:dailyPracticeMs-24_000,improved:'q'})
  const review=nextPractice(sessions.slice(0,3),seen,{},'adaptive',fourth.ended+86_400_000)
  expect(review.target).toBe('q')
})

it('rotates serial stories and distinct published text, with a fresh benchmark on each issue',()=>{
  const seen=new Set<string>()
  const texts=new Set<string>()
  const firstThree:string[]=[]
  for(let i=0;i<90;i++){
    const exercise=createExercise(nextPractice([],seen,{}))
    expect(texts.has(exercise.text)).toBe(false)
    expect([...exercise.text].every(c=>forChar(c))).toBe(true)
    seen.add(exercise.passage!.id)
    texts.add(exercise.text)
    if(i<3)firstThree.push(exercise.passage!.id)
  }
  expect(firstThree).toEqual(['story-0-0','story-0-1','reading-0-0'])
  const first=createExercise(nextPractice([],seen,{},'benchmark'))
  seen.add(first.passage!.id)
  const next=createExercise(nextPractice([],seen,{},'benchmark'))
  expect(next.options?.seconds).toBe(60)
  expect(next.text).not.toBe(first.text)
  expect(next.text.length).toBeGreaterThan(2400)
  expect(Math.abs(next.text.length-first.text.length)).toBeLessThan(400)
})

it('collects first-attempt evidence after a repair and recommends consistently slow adjacent keys',()=>{
  const events=['x','Backspace','t','h'].flatMap((key,i)=>{
    const code=forChar(key)?.code??'Backspace'
    return [{type:'down' as const,code,key,at:i*200},{type:'up' as const,code,key,at:i*200+15}]
  })
  const report=observePractice(replay('th',events,true),'fixture',undefined,false)
  expect(report).toMatchObject({firstCorrect:1,firstTotal:2,keys:{t:'0',h:'1'},pairs:{}})
  const row=practiceRow('timing',{})
  row.exercise!.practice!.pairs={io:{count:4,ms:1200},th:{count:4,ms:500},in:{count:4,ms:440}}
  expect(suggestedPair([row])).toEqual({pair:'io',ms:300,measured:true})
  expect(createExercise(nextPractice([row],new Set(),{},'pairs')).text.match(/io/g)?.length).toBeGreaterThanOrEqual(4)
})

it('remembers displayed and scored passages exactly once per profile',async()=>{
  const store=new StudioStore(':memory:')
  try{
    const {active:profileId}=await store.load()
    const exercise=createExercise(nextPractice([],new Set(),{}))
    const passage=exercise.passage!.id
    store.rememberPassage({profileId,passage})
    store.rememberPassage({profileId,passage})
    const events=Array.from(exercise.text,(key,i)=>{
      const code=forChar(key)!.code
      return [{type:'down' as const,code,key,at:i*80},{type:'up' as const,code,key,at:i*80+35}]
    }).flat()
    const submission={id:randomUUID(),profileId,lesson:exercise.id,exercise:exercise.options,started:Date.now(),duration:events.at(-1)!.at,events}
    await store.save(submission)
    const saved=await store.save(submission)
    expect(saved.seenPassages).toEqual([passage])
    expect(saved.sessions).toHaveLength(1)
    expect(saved.sessions[0].exercise?.practice?.firstCorrect).toBe(exercise.text.length)
    expect((await store.create('Second')).seenPassages).toEqual([])
    expect((await store.select(profileId)).seenPassages).toEqual([passage])
  }finally{store.close()}
})

import {describe,it,expect,afterEach} from 'vitest'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {StudioStore} from '../packages/database/store'
import type {Submission} from '../packages/shared/types'
import {forChar} from '../packages/keyboard/layout'
import {fresh,metrics,stroke} from '../packages/typing/engine'
const stores:StudioStore[]=[]
function open(file=':memory:'){const store=new StudioStore(file);stores.push(store);return store}
afterEach(()=>{while(stores.length)stores.pop()!.close()})
function submission(id:string):Submission{return {id:randomUUID(),profileId:id,lesson:'rhythm',started:Date.now()-3000,duration:3000,events:[{type:'down',key:'F',code:'KeyF',at:0},{type:'up',key:'F',code:'KeyF',at:200},{type:'down',key:'x',code:'KeyX',at:1000}]}}
describe('local database',()=>{
 it('loads older profiles with Glide and keeps their chosen cursor across legacy updates',async()=>{
  const s=open(),profile=(await s.load()).profiles[0]
  const legacy={theme:profile.settings.theme,sound:true,volume:.3,guide:true}
  s.db.prepare('UPDATE local_profiles SET settings=? WHERE id=?').run(JSON.stringify(legacy),profile.id)
  expect((await s.load()).profiles[0].settings.cursorAnimation).toBe('glide')
  await s.configure({...legacy,cursorAnimation:'hop'})
  expect((await s.configure(legacy)).profiles[0].settings.cursorAnimation).toBe('hop')
  await expect(s.configure({...legacy,cursorAnimation:'invalid' as 'hop'})).rejects.toThrow()
  const next=await s.create('Second')
  expect(next.profiles.find(p=>p.id===next.active)?.settings.cursorAnimation).toBe('glide')
 })
 it('saves a locked final word as partial and records the live counts after repair',async()=>{
  const s=open(),profileId=(await s.load()).active,run=fresh('ab')
  const exercise={mode:'custom',format:'text',text:run.text,seed:0,level:'starter',seconds:0} as const
  const input=(key:string)=>{
    const code=key==='Backspace'?key:forChar(key)!.code,at=run.events.length
    stroke(run,{type:'down',key,code,at});stroke(run,{type:'up',key,code,at:at+1})
  }
  async function save(){
    const data={id:randomUUID(),lesson:'training-custom',profileId,exercise,started:Date.now()-1000,duration:1000,events:run.events}
    return (await s.save(data)).sessions.find(row=>row.id===data.id)
  }
  for(const char of 'ax  ')input(char)
  expect(await save()).toMatchObject({complete:false,score:metrics(run,1000),errors:{b:1}})
  input('Backspace');input('b')
  expect(await save()).toMatchObject({complete:true,score:metrics(run,1000),errors:{b:1}})
 })
 it('applies a versioned migration, batches a result and handles a retry',async()=>{
  const s=open(),a=await s.load();expect(a.profiles[0].name).toBe('Guest');expect(a.sessions).toEqual([])
  const payload=submission(a.active);await s.save(payload);const result=await s.save(payload)
  expect(result.sessions).toHaveLength(1);expect(result.sessions[0]).toMatchObject({complete:false,errors:{i:1},score:{attempts:2,incorrect:1,accuracy:50}})
  expect(s.db.prepare('PRAGMA user_version').get()?.user_version).toBe(3);expect(s.db.prepare('PRAGMA foreign_keys').get()?.foreign_keys).toBe(1)
 })
 it('reopens settings and history, isolates profiles and cascades deletion',async()=>{
  const file=join(mkdtempSync(join(tmpdir(),'typing-studio-db-')),'test.db'),s=open(file),a=await s.load()
  await s.configure({...a.profiles[0].settings,theme:'light'});await s.rename('First');await s.save(submission(a.active))
  const b=await s.create('Second');expect(b.sessions).toHaveLength(0);await expect(s.save(submission(a.active))).rejects.toThrow()
  await s.select(a.active);const reopened=open(file),r=await reopened.load();expect(r.sessions).toHaveLength(1);expect(r.profiles.find(p=>p.id===r.active)).toMatchObject({name:'First',settings:{theme:'light'}})
  expect((await reopened.removeProfile()).active).toBe(b.active);expect(reopened.db.prepare('SELECT COUNT(*) AS n FROM typing_sessions').get()?.n).toBe(0)
  const last=await reopened.removeProfile();expect(last.profiles).toHaveLength(1);expect(last.profiles[0].name).toBe('Guest')
 })
 it('rejects invalid settings, names, timestamps, keys and empty submissions',async()=>{
  const s=open(),a=await s.load(),p=submission(a.active)
  await expect(s.rename('   ')).rejects.toThrow();await expect(s.configure({...a.profiles[0].settings,volume:5})).rejects.toThrow()
  await expect(s.save({...p,events:[]})).rejects.toThrow();await expect(s.save({...p,duration:-1})).rejects.toThrow()
  await expect(s.save({...p,events:[{...p.events[0],code:'invalid'}]})).rejects.toThrow()
  expect((await s.load()).sessions).toHaveLength(0)
 })
})

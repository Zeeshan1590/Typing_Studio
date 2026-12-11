import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { eq, desc } from 'drizzle-orm'
import type { PresentedPassage, Session, Settings, State, Submission } from '../shared/types'
import { lessons } from '../typing/lessons'
import {createExercise,PassageStream,exerciseMap,isPracticeMode,type ExerciseReport} from '../typing/training'
import { isPassageComplete, metrics, replay } from '../typing/engine'
import {benchmarkSpeed,observePractice} from '../typing/adaptive'
import {getPracticePassage} from '../typing/practiceContent'
import { caps,forChar } from '../keyboard/layout'
import {assignedFinger,validateFingerOverrides} from '../keyboard/assignments'
import { themes,sounds,cameras,simulatorDefaults,cursorAnimations,defaultCursorAnimation } from '../shared/preferences'

const profiles=sqliteTable('local_profiles',{id:text().primaryKey(),name:text().notNull(),settings:text({mode:'json'}).$type<Settings>().notNull()})
const sessions=sqliteTable('typing_sessions',{id:text().primaryKey(),profileId:text('profile_id').notNull().references(()=>profiles.id),lesson:text().notNull(),started:integer().notNull(),ended:integer().notNull(),complete:integer({mode:'boolean'}).notNull(),score:text({mode:'json'}).$type<Session['score']>().notNull(),errors:text({mode:'json'}).$type<Session['errors']>().notNull(),samples:text({mode:'json'}).$type<Session['samples']>().notNull(),exercise:text({mode:'json'}).$type<ExerciseReport>()})
const defaults:Settings={theme:'dark',sound:true,volume:0.42,guide:true,cursorAnimation:defaultCursorAnimation,...simulatorDefaults}
const codes=new Set(caps.map(k=>k.code))
const uuid=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i
function displayName(value:unknown) {if(typeof value!=='string'||!value.trim()||value.trim().length>32)throw Error('Choose a name from 1 to 32 characters.');return value.trim()}
export class StudioStore {
  readonly db:DatabaseSync
  readonly orm
  constructor(file:string) {
    this.db=new DatabaseSync(file)
    this.db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;')
    const version=this.db.prepare('PRAGMA user_version').get()?.user_version
    if(version===0)this.db.exec(`BEGIN;
      CREATE TABLE local_profiles(id TEXT PRIMARY KEY,name TEXT NOT NULL,settings TEXT NOT NULL);
      CREATE TABLE app_state(slot INTEGER PRIMARY KEY CHECK(slot=1),active TEXT NOT NULL REFERENCES local_profiles(id));
      CREATE TABLE typing_sessions(id TEXT PRIMARY KEY,profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE CASCADE,lesson TEXT NOT NULL,started INTEGER NOT NULL,ended INTEGER NOT NULL,complete INTEGER NOT NULL,score TEXT NOT NULL,errors TEXT NOT NULL,samples TEXT NOT NULL);
      CREATE INDEX sessions_profile_time ON typing_sessions(profile_id,ended DESC);
      PRAGMA user_version=1; COMMIT;`)
    if(version===0||version===1)this.db.exec('BEGIN IMMEDIATE; ALTER TABLE typing_sessions ADD COLUMN exercise TEXT; PRAGMA user_version=2; COMMIT;')
    if(version===0||version===1||version===2)this.db.exec(
      'BEGIN IMMEDIATE; CREATE TABLE practice_passages(profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE CASCADE, passage TEXT NOT NULL, PRIMARY KEY(profile_id,passage)); PRAGMA user_version=3; COMMIT;'
    )
    else if(version!==3)throw Error('This database requires a newer version of Typing Studio.')
    this.orm=drizzle(async(query,params,method)=>{
      const stmt=this.db.prepare(query)
      if(method==='run'){stmt.run(...params);return {rows:[]}}
      stmt.setReturnArrays(true)
      if(method==='get')return {rows:(stmt.get(...params)??[]) as unknown as unknown[]}
      return {rows:stmt.all(...params) as unknown as unknown[][]}
    })
    if(!this.db.prepare('SELECT active FROM app_state').get())this.insertProfile('Guest')
  }
  private transaction(fn:()=>void) {this.db.exec('BEGIN IMMEDIATE');try{fn();this.db.exec('COMMIT')}catch(e){this.db.exec('ROLLBACK');throw e}}
  private insertProfile(name:string) {
    const id=randomUUID()
    this.transaction(()=>{this.db.prepare('INSERT INTO local_profiles VALUES(?,?,?)').run(id,name,JSON.stringify(defaults))
      this.db.prepare('INSERT INTO app_state VALUES(1,?) ON CONFLICT(slot) DO UPDATE SET active=excluded.active').run(id)})
  }
  private active(){return String(this.db.prepare('SELECT active FROM app_state WHERE slot=1').get()!.active)}
  async load():Promise<State>{
    const active=this.active()
    const all=await this.orm.select().from(profiles).orderBy(profiles.name)
    const saved=await this.orm.select().from(sessions).where(eq(sessions.profileId,active)).orderBy(desc(sessions.ended))
    const seenPassages=this.db.prepare('SELECT passage FROM practice_passages WHERE profile_id=?').all(active).map(row=>String(row.passage))
    return {active,profiles:all.map(p=>({...p,settings:{...defaults,...p.settings}})),sessions:saved,seenPassages}
  }
  private markPassage(profileId:string,passage:string){
    this.db.prepare('INSERT OR IGNORE INTO practice_passages(profile_id,passage) VALUES(?,?)').run(profileId,passage)
  }
  rememberPassage(data:PresentedPassage){
    if(!data||data.profileId!==this.active()||typeof data.passage!=='string'||!getPracticePassage(data.passage))throw Error('Invalid practice passage or profile.')
    this.markPassage(data.profileId,data.passage)
  }
  async create(name:string){this.insertProfile(displayName(name));return this.load()}
  async select(id:string){if(!this.db.prepare('SELECT 1 FROM local_profiles WHERE id=?').get(id))throw Error('Profile not found.');this.db.prepare('UPDATE app_state SET active=?').run(id);return this.load()}
  async rename(name:string){await this.orm.update(profiles).set({name:displayName(name)}).where(eq(profiles.id,this.active()));return this.load()}
  async configure(s:Settings){
    if(!s)throw Error('Invalid settings.')
    const id=this.active()
    const row=this.db.prepare('SELECT settings FROM local_profiles WHERE id=?').get(id)!
    const previous=JSON.parse(String(row.settings)) as Settings
    // An older caller can update its supported settings without erasing later preferences.
    const {theme,sound,volume,guide}=s
    const cursorAnimation=s.cursorAnimation===undefined?previous.cursorAnimation??defaultCursorAnimation:s.cursorAnimation
    if(!Object.hasOwn(cursorAnimations,cursorAnimation))throw Error('Invalid cursor animation.')
    const {camera,dimension,hands,motion,zoom,switchSound}={...simulatorDefaults,...previous,...s}
    if(!Object.hasOwn(themes,theme)||typeof guide!=='boolean'||typeof sound!=='boolean'||!Number.isFinite(volume)||volume<0||volume>1||!Object.hasOwn(cameras,camera)||!Object.hasOwn(sounds,switchSound)||!['3d','2d'].includes(dimension)||typeof hands!=='boolean'||!Number.isFinite(motion)||motion<0.5||motion>2||!Number.isFinite(zoom)||zoom<0.8||zoom>1.3)throw Error('Invalid settings.')
    const fingerOverrides=validateFingerOverrides(s.fingerOverrides===undefined?previous.fingerOverrides??{}:s.fingerOverrides)
    await this.orm.update(profiles).set({settings:{theme,sound,volume,guide,cursorAnimation,camera,dimension,hands,motion,zoom,switchSound,fingerOverrides}}).where(eq(profiles.id,id));return this.load()
  }
  async removeProfile(){
    const id=this.active()
    this.transaction(()=>{
      const other=this.db.prepare('SELECT id FROM local_profiles WHERE id<>? ORDER BY name LIMIT 1').get(id)
      const next=other?String(other.id):randomUUID()
      if(!other)this.db.prepare('INSERT INTO local_profiles VALUES(?,?,?)').run(next,'Guest',JSON.stringify(defaults))
      this.db.prepare('UPDATE app_state SET active=?').run(next)
      this.db.prepare('DELETE FROM local_profiles WHERE id=?').run(id)
    });return this.load()
  }
  async save(payload:Submission){
    if(!payload||!uuid.test(payload.id)||payload.profileId!==this.active())throw Error('Invalid session or profile.')
    const generated=payload.exercise?createExercise(payload.exercise):undefined
    const lesson=generated??lessons.find(l=>l.id===payload.lesson)
    const {started,duration,events}=payload
    const limit=(generated?.options?.seconds??0)*1000
    if(!lesson||lesson.id!==payload.lesson||!Array.isArray(events)||!events.length||events.length>100000||!Number.isFinite(started)||!Number.isFinite(duration)||duration<0||duration>(limit||86400000))throw Error('Invalid session.')
    let last=0
    for(const e of events){
      if(!e||!['up','down'].includes(e.type)||!codes.has(e.code)||typeof e.key!=='string'||e.key.length>20||!Number.isFinite(e.at)||e.at<last||e.at>duration)throw Error('Invalid typing event.')
      last=e.at
    }
    const run=replay(generated?new PassageStream(generated).ensure(events.length+1):lesson.text,events,isPracticeMode(generated?.options?.mode))
    if(!run.attempts)throw Error('Type at least one character to save a session.')
    const score=metrics(run,duration)
    let exercise:ExerciseReport|null=null
    if(generated?.options){
      const {mode,format,seconds,level}=generated.options,map=exerciseMap(generated.options)
      const fingerErrors:ExerciseReport['fingerErrors']={}
      for(const [char,count] of Object.entries(run.errors)){
        const key=forChar(char)
        if(key){const finger=assignedFinger(key,map);fingerErrors[finger]=(fingerErrors[finger]??0)+count}
      }
      exercise={name:lesson.name,mode,format,seconds,level,continuous:generated.options.continuous,fingerErrors}
      if(generated.passage){
        exercise.practice=observePractice(run,generated.passage.id,generated.options.target,mode==='benchmark')
        if(mode==='benchmark')score.net=benchmarkSpeed(score)
      }
    }
    const complete=!!exercise?.continuous||(limit>0&&duration===limit)||((!limit||exercise?.mode==='custom')&&isPassageComplete(run))
    await this.orm.insert(sessions).values({id:payload.id,profileId:payload.profileId,lesson:lesson.id,started,ended:Date.now(),complete,score,errors:{...run.errors},samples:run.samples,exercise}).onConflictDoNothing()
    if(exercise?.practice)this.markPassage(payload.profileId,exercise.practice.passage)
    return this.load()
  }
  close(){this.db.close()}
}

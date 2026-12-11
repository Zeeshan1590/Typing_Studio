import type {Score,Stroke} from '../typing/engine'
import type {CursorAnimation,Theme,simulatorDefaults} from './preferences'
import type {ExerciseOptions,ExerciseReport} from '../typing/training'
export type {Theme} from './preferences'
export type Settings={theme:Theme;sound:boolean;volume:number;guide:boolean;cursorAnimation?:CursorAnimation} & Partial<typeof simulatorDefaults>
export type Profile={id:string;name:string;settings:Settings}
export type Session={id:string;profileId:string;lesson:string;started:number;ended:number;complete:boolean;score:Score;errors:Record<string,number>;samples:{t:number;wpm:number}[];exercise?:ExerciseReport|null}
export type State={profiles:Profile[];active:string;sessions:Session[];seenPassages?:string[]}
export type PresentedPassage={profileId:string;passage:string}
export type Submission={id:string;profileId:string;lesson:string;started:number;duration:number;events:Stroke[];exercise?:ExerciseOptions}
export interface StudioAPI {
  load():Promise<State>;select(id:string):Promise<State>;create(name:string):Promise<State>;
  rename(name:string):Promise<State>;configure(settings:Settings):Promise<State>;
  save(data:Submission):Promise<State>;removeProfile():Promise<State>
  rememberPassage(data:PresentedPassage):Promise<void>
}
declare global {interface Window {studio:StudioAPI}}

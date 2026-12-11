import type {FingerOverrides} from '../keyboard/assignments'
export const themes = {dark:'Studio graphite',light:'Porcelain',lagoon:'Deep lagoon',ember:'Amber dusk',orchid:'Orchid arcade'} as const
export const sounds = {oreo:'EG Oreo Classic',brown:'Mechanical Brown',blue:'Mechanical Blue',red:'Mechanical Red',linear:'Mechanical Linear',membrane:'Membrane',cream:'Cream tactile',thock:'Deep thock',scissor:'Laptop scissor',buckling:'Buckling spring',silent:'Silent'} as const
export const cameras = {top:'Overhead',angled:'Desk angle',close:'Hand close-up',keys:'Keyboard only'} as const
export const cursorAnimations = {glide:'Glide',hop:'Hop',pulse:'Pulse',instant:'Instant'} as const
export type CursorAnimation=keyof typeof cursorAnimations
export const defaultCursorAnimation:CursorAnimation='glide'
export type Theme=keyof typeof themes
export type SwitchSound=keyof typeof sounds
export const defaultSwitchSound:SwitchSound='oreo'
export type CameraView=keyof typeof cameras
export const simulatorDefaults={camera:'top' as CameraView,zoom:1,motion:1,hands:true,dimension:'3d' as '3d'|'2d',switchSound:defaultSwitchSound as SwitchSound,fingerOverrides:{} as FingerOverrides}

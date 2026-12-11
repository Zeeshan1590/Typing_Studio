import type {SwitchSound} from '../shared/preferences'

export const sampleRate=44100
export const soundGroups=['letter','space','large','enter','backspace'] as const
export type SoundGroup=typeof soundGroups[number]
export type AudibleSwitch=Exclude<SwitchSound,'silent'|'oreo'>
const profiles:Record<AudibleSwitch,readonly number[]>={
  brown:[1,.13,1,.32,.22],blue:[1.46,.44,1.4,.23,.62],red:[.84,.075,.9,.39,.16],
  linear:[.70,.048,.73,.41,.12],membrane:[.56,.03,1.66,.22,.10],
  cream:[.90,.12,1.12,.36,.26],thock:[.54,.035,.87,.57,.10],scissor:[1.80,.18,2.8,.12,.72],buckling:[1.18,.39,.88,.30,.54]
}
export const audibleSwitches=Object.keys(profiles) as AudibleSwitch[]

// Both the offline WAV pack and a first keystroke arriving before it decodes use this PCM.
export function switchPCM(profile:AudibleSwitch,group:SoundGroup,up:boolean,variant:number):Int16Array<ArrayBuffer>{
  const [pitch,click,damping,body,filter]=profiles[profile],index=soundGroups.indexOf(group)
  const pcm=new Int16Array(Math.floor(sampleRate*(up?.078:.14)))
  const base=(up?545:268)*pitch*[1,.65,.82,.74,1.13][index]*(1+variant*.045)
  let filtered=0,seed=271+variant*199+index*91+Number(up)*121
  const impact=(age:number,freq:number,amp:number,decay:number)=>age<0?0:amp*Math.sin(2*Math.PI*freq*age)*Math.exp(-decay*damping*age)
  for(let i=0;i<pcm.length;i++){
    const t=i/sampleRate
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const noise=seed/2147483648-1
    filtered+=filter*(noise-filtered)
    const resonant=impact(t,base,body,72)+impact(t,base*2.48,.14,109)+impact(t-.0042,base*1.19,.2,83)+impact(t-.0009,base*4.6,.08,200)
    const transient=filtered*.75*Math.exp(-110*t)+noise*click*Math.exp(-620*t)+impact(t-.007,base*6.1,click*(up?.25:.7),310)
    const mechanism=profile==='thock'?impact(t-.002,base*.63,.34,48):profile==='cream'?impact(t-.0031,base*1.81,.20,130):profile==='scissor'?impact(t-.0015,base*3.8,.22,270):profile==='buckling'?impact(t-.006,base*4.15,.37,112)+impact(t-.011,base*2.86,.17,98):0
    pcm[i]=Math.round(Math.tanh((resonant+transient+mechanism)*Math.min(1,t/.0007))*(up?18500:29900))
  }
  return pcm
}

import {defaultSwitchSound,type SwitchSound} from '../shared/preferences'
import {caps} from '../keyboard/layout'
import {oreoClips} from './oreoClips'
import {sampleRate,soundGroups,switchPCM,type SoundGroup} from './waveform'
let ctx:AudioContext|undefined
const buffers=new Map<string,AudioBuffer>(),loading=new Map<SwitchSound,Promise<void>>()
let oreoAudio:AudioBuffer|undefined
const keyRates=new Map(caps.map((cap,i)=>[cap.code,0.91+0.18*((i*37)%caps.length)/(caps.length-1)]))
export function warmAudio(profile:SwitchSound=defaultSwitchSound,activate=true){
  if(profile==='silent')return
  try{
    ctx??=new AudioContext({latencyHint:'interactive'})
    if(activate&&ctx.state==='suspended')void ctx.resume().catch(()=>{})
    if(!loading.has(profile)){
      const context=ctx
      const decode=async(file:string)=>{
        const response=await fetch('./audio/'+file);if(!response.ok)throw Error('Sound unavailable')
        return context.decodeAudioData(await response.arrayBuffer())
      }
      const load=profile==='oreo'
        ?decode('eg-oreo-classic.ogg').then(buffer=>{oreoAudio=buffer})
        :Promise.all(soundGroups.flatMap(group=>['down','up'].flatMap(dir=>[0,1,2].map(async v=>{
          const id=[profile,group,dir,v].join('-')
          if(!buffers.has(id))buffers.set(id,await decode(id+'.wav'))
        })))).then(()=>{})
      loading.set(profile,load.catch(()=>{loading.delete(profile)}))
    }
    return loading.get(profile)
  }catch{/* A missing audio device must not interrupt a drill. */}
}
const variations=new Map<string,number>()
export function playKey(code:string,up:boolean,volume:number,profile:SwitchSound=defaultSwitchSound,delayMs=0){
  if(!volume||profile==='silent')return
  warmAudio(profile);if(!ctx||ctx.state==='closed')return
  const range=profile==='oreo'&&!up&&oreoAudio?oreoClips[code]:undefined
  if(range&&range[1]/1000<=oreoAudio!.duration){
    playBuffer(oreoAudio!,volume,delayMs,1,range)
    return
  }
  const synthesized=profile==='oreo'?'brown':profile
  const group:SoundGroup=code==='Space'?'space':code==='Enter'?'enter':code==='Backspace'?'backspace':/Shift|Tab|CapsLock/.test(code)?'large':'letter'
  const family=[synthesized,group,up?'up':'down'].join('-'),previous=variations.get(family)
  const variant=previous===undefined?Math.floor(Math.random()*3):(previous+1+Math.floor(Math.random()*2))%3
  variations.set(family,variant)
  const id=family+'-'+variant
  let buffer=buffers.get(id)
  if(!buffer){
    const pcm=switchPCM(synthesized,group,up,variant)
    buffer=ctx.createBuffer(1,pcm.length,sampleRate)
    const channel=buffer.getChannelData(0)
    for(let i=0;i<pcm.length;i++)channel[i]=pcm[i]/32768
    buffers.set(id,buffer)
  }
  playBuffer(buffer,profile==='oreo'&&up?volume*.3:volume,delayMs,keyRates.get(code)??1)
}
function playBuffer(buffer:AudioBuffer,volume:number,delayMs:number,rate:number,range?:readonly [number,number]){
  const context=ctx!
  const source=context.createBufferSource(),gain=context.createGain()
  if(source.playbackRate)source.playbackRate.value=rate
  gain.gain.value=volume;source.buffer=buffer;source.connect(gain).connect(context.destination)
  source.onended=()=>{source.disconnect();gain.disconnect()}
  const when=context.currentTime+delayMs/1000
  if(range)source.start(when,range[0]/1000,(range[1]-range[0])/1000)
  else source.start(when)
}
export async function previewSound(profile:SwitchSound,volume:number){
  if(profile==='oreo')await warmAudio(profile)
  playKey('Space',false,volume,profile)
  playKey('Space',true,volume,profile,110)
}

import {readFileSync} from 'node:fs'
import {expect,it,vi} from 'vitest'
import {sampleRate,switchPCM} from '../packages/sound/waveform'
import {playKey} from '../packages/sound/keys'

it('uses the bundled press waveform immediately on a cold cache and respects silent mode',()=>{
  const sample='apps/desktop/renderer/public/audio/blue-space-down-0.wav'
  const data=readFileSync(sample)
  const pcm=switchPCM('blue','space',false,0)
  expect(data.readUInt32LE(24)).toBe(sampleRate)
  expect(Buffer.from(pcm.buffer).equals(data.subarray(44))).toBe(true)
  const starts:number[]=[],channels:Float32Array[]=[]
  class TestAudio {
    state='suspended';currentTime=3;destination={}
    resume(){this.state='running';return Promise.resolve()}
    createBuffer(_c:number,length:number){const samples=new Float32Array(length);channels.push(samples);return {getChannelData:()=>samples}}
    createBufferSource(){return {connect:(gain:unknown)=>gain,start:(when:number)=>starts.push(when)}}
    createGain(){return {gain:{value:0},connect:()=>{}}}
  }
  vi.stubGlobal('AudioContext',TestAudio);vi.stubGlobal('fetch',vi.fn(()=>new Promise(()=>{})))
  vi.spyOn(Math,'random').mockReturnValue(0)
  try{
    playKey('Space',false,.5,'blue');playKey('Space',true,.5,'blue',32)
    playKey('Space',false,.5,'silent');playKey('Space',false,0,'brown')
    expect(starts).toEqual([3,3.032]);expect(channels[0].length).toBe(pcm.length)
    expect(channels[0][167]).toBe(pcm[167]/32768)
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals()}
})

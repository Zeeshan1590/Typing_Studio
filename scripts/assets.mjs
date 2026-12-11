// Original audio and icon. All generated assets ship inside the installer.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import {audibleSwitches,sampleRate,soundGroups,switchPCM} from '../packages/sound/waveform.ts'

const pub='apps/desktop/renderer/public'
mkdirSync(pub+'/audio',{recursive:true});mkdirSync('assets',{recursive:true})
mkdirSync(pub+'/licenses',{recursive:true})
for(const [library,directory] of [['DM-Sans','@fontsource-variable/dm-sans'],['IBM-Plex-Mono','@fontsource/ibm-plex-mono'],['React','react'],['Lucide','lucide-react'],['Apache-2.0','typescript']]){
  copyFileSync('node_modules/'+directory+(directory==='typescript'?'/LICENSE.txt':'/LICENSE'),pub+'/licenses/'+library+'.txt')
}
copyFileSync('assets/brand/studio.png',pub+'/studio.png')
copyFileSync('assets/brand/studio.ico','assets/studio.ico')
copyFileSync('node_modules/three/LICENSE',pub+'/licenses/Three.txt')
for(const profile of audibleSwitches)
for(const kind of soundGroups)for(const up of [false,true])for(let variant=0;variant<3;variant++){
  const pcm=switchPCM(profile,kind,up,variant),buf=Buffer.alloc(44+pcm.byteLength)
  buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sampleRate,24);buf.writeUInt32LE(sampleRate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(pcm.byteLength,40)
  for(let i=0;i<pcm.length;i++)buf.writeInt16LE(pcm[i],44+i*2)
  writeFileSync(pub+'/audio/'+profile+'-'+kind+'-'+(up?'up':'down')+'-'+variant+'.wav',buf)
}

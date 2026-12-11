// Optional Windows bootstrap for unstable connections. Preserve verified-length chunks across retries.
import {readFile,writeFile,mkdir,stat,open,rename,access} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import path from 'node:path'
const require=createRequire(import.meta.url)
const pkg=path.dirname(require.resolve('electron/package.json'))
const {version}=JSON.parse(await readFile(path.join(pkg,'package.json'),'utf8'))
const filename='electron-v'+version+'-win32-x64.zip'
const checksum=JSON.parse(await readFile(path.join(pkg,'checksums.json'),'utf8'))[filename]
const source='https://github.com/electron/electron/releases/download/v'+version+'/'+filename
const dir=path.resolve('.tools','runtime-'+version)
await mkdir(dir,{recursive:true})
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let probe
for(let trial=0;trial<12&&!probe;trial++){
  try{probe=await fetch(source,{headers:{Range:'bytes=0-0'},signal:AbortSignal.timeout(45000)})}
  catch(e){if(trial===11)throw e;await delay(2000)}
}
if(probe.status!==206)throw Error('Electron host did not supply a byte range.')
const remote=probe.url,size=Number(probe.headers.get('content-range')?.split('/')[1])
await probe.arrayBuffer()
if(!Number.isSafeInteger(size)||size<=0)throw Error('Invalid archive size.')
const step=2*1024*1024,count=Math.ceil(size/step)
let next=0,done=0
async function part(i){
 const file=path.join(dir,'part-'+i),start=i*step,end=Math.min(size-1,start+step-1),target=end-start+1
 for(let attempt=0;attempt<45;attempt++){
   const have=(await stat(file).catch(()=>({size:0}))).size
   if(have===target)return
   if(have>target)throw Error('Invalid cached range '+i)
   const controller=new AbortController();let timeout
   const watchdog=()=>{clearTimeout(timeout);timeout=setTimeout(()=>controller.abort(),35000)}
   let handle
   try{
     watchdog()
     const r=await fetch(attempt<4?remote:source,{headers:{Range:'bytes='+(start+have)+'-'+end},signal:controller.signal})
     if(r.status!==206||r.headers.get('content-range')!=='bytes '+(start+have)+'-'+end+'/'+size)throw Error('Range response '+r.status)
     handle=await open(file,'a')
     for await(const block of r.body){watchdog();await handle.writeFile(block)}
     if((await handle.stat()).size===target)return
   }catch(e){if(attempt===44)throw e;await delay(1000+Math.min(8000,attempt*500))}finally{clearTimeout(timeout);await handle?.close()}
 }
 throw Error('Incomplete range '+i)
}
await Promise.all(Array.from({length:14},async()=>{while(next<count){const i=next++;await part(i);done++;if(done%10===0||done===count)console.log('Verified range lengths:',done,'/',count)}}))
const archive=path.join(dir,filename),out=await open(archive,'w'),hash=createHash('sha256')
try{for(let i=0;i<count;i++){const block=await readFile(path.join(dir,'part-'+i));hash.update(block);await out.writeFile(block)}}finally{await out.close()}
if(hash.digest('hex')!==checksum)throw Error('Electron SHA-256 mismatch. Refusing to extract.')
const dist=path.join(pkg,'dist');await mkdir(dist,{recursive:true})
await new Promise((resolve,reject)=>{const p=spawn('tar.exe',['-xf',archive,'-C',dist],{stdio:'inherit'});p.on('error',reject);p.on('exit',code=>code?reject(Error('tar exit '+code)):resolve())})
await access(path.join(dist,'electron.exe'))
await rename(path.join(dist,'electron.d.ts'),path.join(pkg,'electron.d.ts')).catch(e=>{if(e.code!=='ENOENT')throw e})
await writeFile(path.join(pkg,'path.txt'),'electron.exe')
console.log('Verified and installed Electron',version)

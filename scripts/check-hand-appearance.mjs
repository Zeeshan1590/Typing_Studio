// Capture the same keyboard, theme, camera and finger poses in two Windows releases.
import { _electron as electron, expect } from '@playwright/test'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const [reference, candidate, output='test-results/hand-appearance'] = process.argv.slice(2)
if (!reference || !candidate) throw Error('Usage: node scripts/check-hand-appearance.mjs <Release 2 exe> <candidate exe> [output directory]')
await mkdir(output,{recursive:true})

async function capture(executable, label) {
  const directory=await mkdtemp(path.join(tmpdir(),'studio-compare-hands-'))
  const env={...process.env,TYPING_STUDIO_E2E:'1',TYPING_STUDIO_TEST_DATA:directory}
  delete env.ELECTRON_RUN_AS_NODE
  const app=await electron.launch({executablePath:path.resolve(executable),args:[],env,timeout:90000})
  const captures=new Map()
  try {
    const win=await app.firstWindow()
    const version=await app.evaluate(({app})=>app.getVersion())
    if(label==='reference')expect(version).toBe('0.2.0')
    const stage=win.locator('.sim-stage')
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1360,900))
    await app.context().setOffline(true)
    for(const dimension of ['3d','2d']){
      await expect(win.getByRole('heading',{name:'Practice lab'})).toBeVisible()
      await win.evaluate(async dimension=>{
        const state=await window.studio.load(),profile=state.profiles.find(p=>p.id===state.active)
        await window.studio.configure({...profile.settings,theme:'dark',camera:'top',dimension,hands:true,guide:true,sound:false,zoom:1,motion:1})
      },dimension)
      await win.reload()
      await expect(stage).toHaveAttribute('data-renderer',dimension,{timeout:45000})
      await expect(stage.locator('[data-code="KeyF"]')).toHaveClass(/target/)
      await win.evaluate(()=>document.fonts.ready)
      await win.mouse.move(2,2)
      for(const pose of ['guide','held']){
        if(pose==='held'){
          await win.getByRole('button',{name:'Start typing'}).click()
          await win.keyboard.down('ShiftRight');await win.keyboard.down('KeyF')
          await expect(stage.locator('[data-code="KeyF"]')).toHaveClass(/held/)
        }
        // Let the finger interpolation arrive at its final displayed pose.
        await win.evaluate(()=>new Promise(resolve=>setTimeout(resolve,600)))
        const id=dimension+'-'+pose,screenshot=await stage.screenshot()
        await writeFile(path.join(output,label+'-'+id+'.png'),screenshot)
        captures.set(id,screenshot)
      }
      await win.keyboard.up('KeyF');await win.keyboard.up('ShiftRight')
      await win.getByRole('button',{name:'Finish',exact:true}).click()
      await expect(win.getByRole('heading',{name:'Session saved'})).toBeVisible()
    }
    console.log('Captured '+label+' '+version)
    return captures
  } finally {await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
}
const before=await capture(reference,'reference'),after=await capture(candidate,'restored')
for(const [id,png] of after)console.log(id+': '+(before.get(id).equals(png)?'identical PNG':'compare the saved captures for raster differences'))

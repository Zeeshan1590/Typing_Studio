import {test,expect,_electron as electron} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {lessons} from '../../packages/typing/lessons'
test('offline desktop, corrections, pause, sound, profile isolation and relaunch',async({},testInfo)=>{
 // This persistence test includes two full Electron startups and a graceful restart.
 test.setTimeout(180000)
 const data=mkdtempSync(path.join(tmpdir(),'typing-studio-e2e-'))
 const exe=process.env.TYPING_STUDIO_EXE
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
 const launch=()=>electron.launch({...(exe?{executablePath:exe,args:[]}:{args:[path.resolve('.')]}),env:{...env,TYPING_STUDIO_E2E:'1',TYPING_STUDIO_TEST_DATA:data},timeout:60000})
 let app=await launch()
 try{
  const win=await app.firstWindow();const faults:string[]=[]
  win.on('pageerror',e=>faults.push(e.message))
  await app.context().setOffline(true)
  const field=win.getByRole('textbox',{name:'Typing passage'})
  await expect(field).toBeVisible()
  await win.screenshot({path:testInfo.outputPath('practice-dark.png'),fullPage:true})
  await win.getByRole('button',{name:'Drill library'}).click()
  await win.getByRole('button',{name:new RegExp(lessons[0].name)}).click()
  await win.getByRole('button',{name:'Start typing'}).click()
  await win.keyboard.down('Shift');await win.keyboard.down('KeyF')
  await expect(win.locator('[data-code="KeyF"]')).toHaveClass(/held/)
  await expect(win.locator('[data-code="ShiftLeft"]')).toHaveClass(/held/)
  await win.keyboard.up('KeyF');await win.keyboard.up('Shift')
  await win.keyboard.press('x');await win.keyboard.press('Backspace');await win.keyboard.press('i')
  await win.keyboard.press('Escape');await expect(win.getByRole('button',{name:'Resume'})).toBeVisible()
  await win.keyboard.press('z');await expect(win.locator('.exercise-progress span')).toHaveText(/^2 \//)
  const clock=await win.locator('.stats-strip strong').nth(2).innerText()
  await expect.poll(()=>win.locator('.stats-strip strong').nth(2).innerText()).toBe(clock)
  await win.getByRole('button',{name:'Resume'}).click();await win.getByRole('button',{name:'Virtual KeyN',exact:true}).click()
  await expect(win.locator('.exercise-progress span')).toHaveText(/^3 \//)
  await win.getByRole('button',{name:'Finish',exact:true}).click();await expect(win.getByRole('heading',{name:'Session saved'})).toBeVisible()
  await win.getByRole('button',{name:'Session history',exact:true}).click()
  await win.getByRole('button',{name:/View result/}).click()
  await expect(win.locator('.result-grid')).toContainText('75%');await expect(win.locator('.result-grid')).toContainText('100%')
  await win.getByRole('button',{name:'Close dialog'}).click()
  await win.getByRole('button',{name:'Dashboard',exact:true}).click()
  await win.getByRole('button',{name:'I',exact:true}).click()
  await expect(win.getByText('50% accuracy · 2 attempts on I',{exact:true})).toBeVisible()
  const activeDay=win.locator('.activity-days button:not([data-level="0"])')
  await expect(activeDay).toHaveCount(1)
  await activeDay.click()
  await expect(win.locator('.insight-caption').last()).toContainText(/1 session/)
  await win.getByRole('button',{name:'Switch theme'}).click();await expect(win.locator('html')).toHaveAttribute('data-theme','light')
  await win.getByRole('button',{name:'Settings',exact:true}).click()
  await win.getByLabel('Word cursor',{exact:true}).selectOption('hop')
  await expect(win.getByLabel('Word cursor',{exact:true})).toHaveValue('hop')
  await win.getByRole('button',{name:'Practice lab',exact:true}).click()
  await win.getByRole('button',{name:'Drill library'}).click();await win.getByRole('button',{name:/Home row flow/}).click()
  await field.focus();await win.keyboard.type(lessons[1].text,{delay:2})
  await expect(win.getByRole('heading',{name:'Drill complete'})).toBeVisible()
  await win.getByRole('button',{name:'Profiles',exact:true}).click();await win.getByRole('button',{name:'Rename',exact:true}).click();await win.getByLabel('Display name').fill('Original');await win.getByRole('button',{name:'Save profile'}).click()
  await win.getByRole('button',{name:'New profile'}).click();await win.getByLabel('Display name').fill('Second');await win.getByRole('button',{name:'Save profile'}).click()
  await win.getByRole('button',{name:'Session history',exact:true}).click();await expect(win.getByText('Your first session starts here')).toBeVisible()
  await win.getByRole('button',{name:'Profiles',exact:true}).click();await win.getByRole('button',{name:'Switch profile',exact:true}).click()
  await expect(win.locator('html')).toHaveAttribute('data-theme','light')
  await app.close();app=await launch();const reopened=await app.firstWindow()
  await expect(reopened.getByRole('heading',{name:'Adaptive practice'})).toBeVisible()
  await reopened.getByRole('button',{name:'Settings',exact:true}).click()
  await expect(reopened.getByLabel('Word cursor',{exact:true})).toHaveValue('hop')
  await reopened.getByRole('button',{name:'Session history',exact:true}).click();await expect(reopened.locator('tbody tr')).toHaveCount(2)
  await reopened.getByRole('button',{name:'Practice lab',exact:true}).click()
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(780,660))
  await expect(reopened.getByRole('textbox',{name:'Typing passage'})).toBeFocused()
  expect(await reopened.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true)
  await reopened.screenshot({path:testInfo.outputPath('practice-compact-light.png'),fullPage:true})
  const audio=await reopened.evaluate(async()=>{const ctx=new AudioContext();try{const bytes=await(await fetch('./audio/brown-space-down-0.wav')).arrayBuffer();const pcm=await ctx.decodeAudioData(bytes);return {length:pcm.duration,peak:Math.max(...pcm.getChannelData(0))}}finally{await ctx.close()}})
  expect(audio.length).toBeGreaterThan(.09);expect(audio.peak).toBeGreaterThan(.05);expect(faults).toEqual([])
 }finally{
   // An assertion can fail mid-drill, where the normal close path opens a confirmation.
   const child=app.process()
   if(child.exitCode===null&&child.signalCode===null){
     const exited=new Promise<void>(resolve=>child.once('exit',()=>resolve()))
     const cutoff=setTimeout(()=>child.kill(),5000)
     try{
       await app.evaluate(({app})=>{setImmediate(()=>app.exit(0))}).catch(()=>{})
       await exited
     }finally{clearTimeout(cutoff)}
   }
 }
})

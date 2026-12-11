import {test,expect,_electron as electron} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {lessons} from '../../packages/typing/lessons'
test('offline 3D hands, chords, controls, theme and lightweight guide',async({},info)=>{
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
 const executablePath=process.env.TYPING_STUDIO_EXE
 const app=await electron.launch({executablePath,args:[...(executablePath?[]:[path.resolve('.')])],env:{...env,TYPING_STUDIO_E2E:'1',TYPING_STUDIO_TEST_DATA:mkdtempSync(path.join(tmpdir(),'studio-sim-'))}})
 try{
 const win=await app.firstWindow();win.on('pageerror',e=>console.error('Renderer:',e.message));win.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await win.getByRole('button',{name:'Drill library'}).click()
 await win.getByRole('button',{name:new RegExp(lessons[0].name)}).click()
 const stage=win.locator('.sim-stage');await expect(stage).toHaveAttribute('data-renderer','3d',{timeout:35000})
 await app.context().setOffline(true);await stage.screenshot({path:info.outputPath('overhead.png')})
 const passage=win.getByRole('textbox',{name:'Typing passage'})
 await passage.focus();await win.keyboard.down('ShiftRight');await win.keyboard.down('KeyF')
 await expect(stage.locator('[data-code="KeyF"]')).toHaveClass(/held/);await expect(stage.locator('[data-code="ShiftRight"]')).toHaveClass(/held/)
 await stage.screenshot({path:info.outputPath('chord.png')});await win.keyboard.up('KeyF');await win.keyboard.up('ShiftRight')
 await win.getByRole('button',{name:'Simulator controls'}).click()
 await win.getByLabel('Camera',{exact:true}).selectOption('angled');await win.getByRole('button',{name:'Close dialog'}).click()
 await expect(stage).toHaveAttribute('data-camera','angled');await stage.screenshot({path:info.outputPath('desk-angle.png')})
 await win.getByRole('button',{name:'Simulator controls'}).click()
 await win.getByLabel('Camera',{exact:true}).selectOption('keys');await expect(stage).toHaveAttribute('data-hands','hidden')
 await win.getByLabel('Camera',{exact:true}).selectOption('close')
 await win.getByLabel('Zoom',{exact:true}).selectOption('1.15')
 await win.getByLabel('Animation speed',{exact:true}).selectOption('1.5')
 await win.getByLabel('Show hands').uncheck();await expect(stage).toHaveAttribute('data-hands','hidden')
 await win.getByLabel('Show hands').check();await expect(stage).toHaveAttribute('data-hands','visible')
 await win.getByText('Finger assignments',{exact:true}).click()
 await win.getByLabel(/Physical key/).selectOption('KeyW')
 await win.getByLabel(/Assigned finger/).selectOption('LM')
 await win.getByLabel('Rendering',{exact:true}).selectOption('2d')
 await win.getByRole('button',{name:'Close dialog'}).click();await expect(stage.locator('.flat-hands')).toBeVisible()
 await win.getByRole('button',{name:'Settings',exact:true}).click();await win.getByLabel(/Appearance/).selectOption('orchid')
 await expect(win.locator('html')).toHaveAttribute('data-theme','orchid')
 await win.getByLabel('Switch profile',{exact:true}).selectOption('blue')
 await win.getByRole('button',{name:'Practice lab',exact:true}).click()
 await expect(win.getByText('Mechanical Blue',{exact:true})).toBeVisible()
 await win.getByRole('button',{name:'Resume'}).click();await win.keyboard.down('KeyW')
 await expect(stage.locator('.flat-hands [data-finger="LM"]')).toHaveAttribute('data-target','KeyW');await win.keyboard.up('KeyW')
 await win.getByRole('button',{name:'Finish',exact:true}).click();await expect(win.getByRole('heading',{name:'Session saved'})).toBeVisible()
 await win.getByRole('button',{name:'Dashboard',exact:true}).click();await expect(win.getByRole('heading',{name:'Key accuracy'})).toBeVisible()
 }finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
})
test('automatically keeps working on a computer without WebGL',async()=>{
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
 const executablePath=process.env.TYPING_STUDIO_EXE
 const app=await electron.launch({executablePath,args:executablePath?[]:[path.resolve('.')],env:{...env,TYPING_STUDIO_E2E:'1',TYPING_STUDIO_TEST_DATA:mkdtempSync(path.join(tmpdir(),'studio-flat-'))}})
 try{
   const initial=await app.firstWindow()
   await expect(initial.getByRole('heading',{name:'Adaptive practice'})).toBeVisible()
   // Chromium command-line switches still permit software WebGL on some
   // Windows configurations. Disable the API using Electron's window-level
   // preference, keeping the normal app URL, preload, sandbox and SQLite IPC.
   const preload=path.join(await app.evaluate(({app})=>app.getAppPath()),'build','electron','preload.cjs')
   const newWindow=app.waitForEvent('window')
   await app.evaluate(async({BrowserWindow},preload)=>{
     const normal=BrowserWindow.getAllWindows()[0]
     const fallbackWindow=new BrowserWindow({width:1050,height:780,webPreferences:{preload,contextIsolation:true,sandbox:true,nodeIntegration:false,webgl:false}})
     await fallbackWindow.loadURL(normal.webContents.getURL())
     fallbackWindow.focus()
   },preload)
   const win=await newWindow
   expect(await win.evaluate(()=>document.createElement('canvas').getContext('webgl2')===null),'WebGL 2 must be unavailable in this test').toBe(true)
   await expect(win.locator('.flat-hands')).toBeVisible()
   await expect(win.locator('.gl-surface')).toHaveCount(0)
   await expect(win.getByRole('textbox',{name:'Typing passage'})).toBeFocused();await win.keyboard.press('A')
   await win.getByRole('button',{name:'Finish',exact:true}).click();await expect(win.getByRole('heading',{name:'Practice saved'})).toBeVisible()
   await expect(win.locator('.sim-stage')).toHaveAttribute('data-renderer','2d')
   await expect(win.locator('.gl-surface')).toHaveCount(0)
 }finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
})

import {test,expect,_electron as electron} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
test('offline training, animated hands, continuous passages, imports and scored timers',async({},info)=>{
  test.setTimeout(150000)
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
  const executablePath=process.env.TYPING_STUDIO_EXE
  const app=await electron.launch({executablePath,args:executablePath?[]:[path.resolve('.')],env:{...env,TYPING_STUDIO_E2E:'1',TYPING_STUDIO_TEST_DATA:mkdtempSync(path.join(tmpdir(),'studio-training-'))}})
  try{
    const win=await app.firstWindow(),faults:string[]=[]
    win.on('pageerror',error=>faults.push(error.message))
    win.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGLProgram/i.test(msg.text()))faults.push(msg.text())})
    await app.context().setOffline(true)
    const button=(name:string)=>win.getByRole('button',{name,exact:true})
    const stage=win.locator('.sim-stage'),passage=win.getByRole('textbox',{name:'Typing passage'})
    await button('Training library').click()
    await win.screenshot({path:info.outputPath('training-library.png')})
    for(const [name,side] of [['Left hand','L'],['Right hand','R'],['Both hands','']]){
      await button(name).click();await button('Open exercise').click()
      await expect(stage).toHaveAttribute('data-renderer','3d',{timeout:35000})
      if(side)await expect(stage).toHaveAttribute('data-side',side)
      const c=await win.locator('.passage .cursor').innerText()
      await passage.focus();await win.keyboard.down(c)
      await expect(stage.locator('.held')).toHaveCount(1)
      if(side==='L')await stage.screenshot({path:info.outputPath('left-hand.png')})
      await win.keyboard.up(c);await button('Finish').click()
      await expect(win.getByRole('heading',{name:'Session saved'})).toBeVisible()
      await button('Training library').click()
    }
    await button('Typing practice').click();await expect(win.getByLabel('Duration',{exact:true})).toHaveValue('continuous')
    const before=await win.locator('.sample-text').innerText()
    await button('Shuffle').click();await expect(win.locator('.sample-text')).not.toHaveText(before)
    await button('Open exercise').click();await passage.focus()
    const firstChunk=(await win.locator('.passage').textContent())!
    await win.keyboard.type(firstChunk)
    await expect(win.locator('.passage .cursor')).toBeVisible()
    const nextCharacter=await win.locator('.passage .cursor').textContent()
    await win.keyboard.type(nextCharacter!);await button('Finish').click()
    await expect(win.getByRole('heading',{name:'Session saved'})).toBeVisible()
    const continuous=await win.evaluate(async()=>(await window.studio.load()).sessions.find(s=>s.exercise?.continuous))
    expect(continuous?.score).toMatchObject({correct:firstChunk.length+1,accuracy:100})
    await button('New exercise').click()
    await expect(win.locator('.passage')).not.toHaveText(firstChunk)
    await button('Training library').click();await button('Custom text').click()
    await win.getByLabel('Import text file').setInputFiles({name:'example.txt',mimeType:'text/plain',buffer:Buffer.from('f\r\nj')})
    await expect(win.locator('.sample-text')).toHaveText('f j')
    await button('Open exercise').click();await passage.focus();await win.keyboard.type('x  ')
    const correction=win.getByText('Use Backspace to correct the highlighted word.',{exact:true})
    await expect(correction).toBeVisible()
    await expect(win.locator('.exercise-progress span')).toHaveText('1 / 3')
    await expect(stage.locator('[data-code="Backspace"]')).toHaveClass(/target/)
    await button('Virtual Backspace').click()
    await win.emulateMedia({reducedMotion:'no-preference'})
    // Sample the actual caret at DOM commit, even when the next key interrupts its transition.
    const crossing=await passage.evaluateHandle(root=>{
      let animated=false
      const observer=new MutationObserver(()=>{
        const caret=root.querySelector('.passage-caret')
        if(caret?.parentElement?.textContent==='j'){
          animated=caret.getAnimations().length>0
          observer.disconnect()
        }
      })
      observer.observe(root,{childList:true,subtree:true})
      return ()=>animated
    })
    await win.keyboard.type('f x')
    expect(await crossing.evaluate(read=>read())).toBe(true)
    await crossing.dispose()
    await expect(correction).toBeVisible()
    await expect(win.locator('.passage-caret')).toBeVisible()
    await win.locator('.typing-card').screenshot({path:info.outputPath('final-word-correction.png')})
    await win.keyboard.press('Space');await win.keyboard.press('Backspace');await win.keyboard.press('j')
    await expect(win.getByRole('heading',{name:'Drill complete'})).toBeVisible()
    const repaired=await win.evaluate(async()=>(await window.studio.load()).sessions.find(s=>s.exercise?.mode==='custom'))
    expect(repaired).toMatchObject({complete:true,score:{correct:3,incorrect:2,corrected:2,words:2,accuracy:60,finalAccuracy:100}})
    await button('View report').click();await expect(win.getByRole('dialog')).toContainText('Right index × 1')
    await button('Close dialog').click();await button('Training library').click();await button('Key-specific training').click()
    await button('Train J').click();await expect(win.locator('.sample-text')).toHaveText(/^f+$/)
    await button('Typing test').click();await win.getByLabel('Duration',{exact:true}).selectOption('custom')
    await win.getByLabel('Custom seconds').fill('5');await button('Open typing test').click()
    await passage.focus();await win.keyboard.press('a');await win.keyboard.press('Escape')
    await expect(button('Resume')).toBeVisible();await button('Resume').click()
    await expect(win.getByRole('heading',{name:'Test complete'})).toBeVisible({timeout:12000})
    await button('View report').click();await expect(win.getByRole('dialog')).toContainText('00:05')
    await win.screenshot({path:info.outputPath('test-report.png')})
    const state=await win.evaluate(()=>window.studio.load())
    expect(state.sessions.find(s=>s.exercise?.mode==='test')).toMatchObject({complete:true,score:{elapsed:5000,attempts:1}})
    await button('Close dialog').click();await button('Dashboard').click()
    await win.getByLabel('Training mode filter').selectOption('left')
    await expect(win.locator('.metric').filter({hasText:'Saved sessions'}).locator('strong')).toHaveText('1')
    await button('Settings').click();await win.getByLabel('Switch profile',{exact:true}).selectOption('thock')
    await expect(win.getByLabel('Switch profile',{exact:true})).toHaveValue('thock')
    const audible=await win.evaluate(async()=>{
      const context=new AudioContext()
      try{const wav=await (await fetch('./audio/thock-space-down-0.wav')).arrayBuffer()
        const pcm=await context.decodeAudioData(wav);return pcm.getChannelData(0).some(n=>Math.abs(n)>.1)
      }finally{await context.close()}
    })
    expect(audible).toBe(true)
    await button('Training library').click()
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(780,660))
    await expect(button('Open exercise')).toBeVisible()
    expect(await win.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await win.screenshot({path:info.outputPath('compact-library.png'),fullPage:true})
    expect(faults).toEqual([])
  }finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
})

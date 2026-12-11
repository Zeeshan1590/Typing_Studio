import {test,expect,_electron as electron} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {getPracticePassage} from '../../packages/typing/practiceContent'

test('adaptive practice starts focused, celebrates perfect text and continues offline',async({},info)=>{
  test.setTimeout(180_000)
  const data=mkdtempSync(path.join(tmpdir(),'studio-adaptive-'))
  const env={...process.env,TYPING_STUDIO_E2E:'1',TYPING_STUDIO_TEST_DATA:data}
  delete (env as NodeJS.ProcessEnv).ELECTRON_RUN_AS_NODE
  const executablePath=process.env.TYPING_STUDIO_EXE
  const launch=()=>electron.launch({executablePath,args:executablePath?[]:[path.resolve('.')],env})
  let app=await launch()
  try{
    const page=await app.firstWindow()
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    const field=page.getByRole('textbox',{name:'Typing passage'})
    const panel=page.locator('.adaptive-passage')
    const passage=async()=>getPracticePassage((await panel.getAttribute('data-passage-id'))!)!
    await expect(page.getByRole('heading',{name:'Adaptive practice'})).toBeVisible()
    await expect(field).toBeFocused()
    const initial=await passage()
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:info.outputPath('adaptive-start.png'),fullPage:true})
    await app.context().setOffline(true)
    const audio=await page.evaluate(async()=>{
      const response=await fetch('./audio/eg-oreo-classic.ogg')
      return new TextDecoder().decode((await response.arrayBuffer()).slice(0,4))
    })
    expect(audio).toBe('OggS')
    await page.keyboard.type(initial.text[0])
    const hands=page.getByLabel('Show hands',{exact:true})
    const keyboard=page.locator('.sim-stage')
    await hands.uncheck()
    await expect(keyboard).toHaveAttribute('data-hands','hidden')
    await expect(field).toBeFocused()
    await hands.check()
    await expect(keyboard).toHaveAttribute('data-hands','visible')
    await expect(field).toBeFocused()

    await page.keyboard.type(initial.text.slice(1),{delay:3})
    const trophy=page.locator('.perfect-paragraph')
    await expect(trophy).toContainText('Perfect paragraph')
    await expect(panel).not.toHaveAttribute('data-passage-id',initial.id)
    await expect(field).toBeFocused()
    expect(await trophy.locator('img').evaluate(img=>(img as HTMLImageElement).decode().then(()=>true))).toBe(true)
    await page.screenshot({path:info.outputPath('perfect-paragraph.png'),fullPage:true})
    await expect(trophy).toHaveCount(0,{timeout:5000})
    const second=await passage()

    let mistakes=0
    for(const character of second.text){
      if(character.toLowerCase()==='t'&&mistakes<2){
        await page.keyboard.press('KeyX')
        await page.keyboard.press('Backspace')
        mistakes++
      }
      await page.keyboard.type(character)
    }
    await expect(panel).not.toHaveAttribute('data-passage-id',second.id)
    await expect(page.locator('.adaptive-focus kbd')).toHaveText('T')
    await expect(trophy).toHaveCount(0)
    await expect(field).toBeFocused()

    await page.getByRole('button',{name:/Practice key pairs/}).click()
    await expect(page.getByRole('heading',{name:'Key pair practice'})).toBeVisible()
    await expect(field).toBeFocused()

    await page.clock.install()
    await page.getByRole('button',{name:/Weekly benchmark/}).click()
    await expect(page.getByRole('heading',{name:'Weekly benchmark',level:1})).toBeVisible()
    const timed=await passage()
    await expect(field).toBeFocused()
    await page.keyboard.type(timed.text.slice(0,60))
    await page.clock.fastForward(60_100)
    await expect(page.getByRole('heading',{name:'Benchmark complete'})).toBeVisible()
    const state=await page.evaluate(()=>window.studio.load())
    const benchmark=state.sessions.find(s=>s.exercise?.mode==='benchmark')!
    expect(benchmark.complete).toBe(true)
    expect(benchmark.score.elapsed).toBe(60_000)
    expect(benchmark.exercise?.practice?.firstTotal).toBe(60)
    expect(benchmark.exercise?.practice?.firstCorrect).toBe(60)
    expect(state.seenPassages).toEqual(expect.arrayContaining([initial.id,second.id,timed.id]))
    expect(errors).toEqual([])

    await app.close()
    app=await launch()
    const reopened=await app.firstWindow()
    await expect(reopened.getByRole('textbox',{name:'Typing passage'})).toBeFocused()
    const id=await reopened.locator('.adaptive-passage').getAttribute('data-passage-id')
    expect(state.seenPassages).not.toContain(id)
    await expect(reopened.locator('.adaptive-focus kbd')).toHaveText('T')
    await expect(reopened.getByRole('button',{name:/View this week/})).toBeVisible()
  }finally{
    await app.evaluate(({app})=>app.exit(0)).catch(()=>{})
  }
})

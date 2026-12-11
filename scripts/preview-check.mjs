// Exercise the production renderer with the real SQLite store in an isolated Chromium page.
import {chromium,expect} from '@playwright/test'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import {StudioStore} from '../build/test/store.mjs'
const db=new StudioStore(':memory:')
const root=path.resolve('dist'),out=path.resolve('test-results/renderer')
await mkdir(out,{recursive:true})
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.ogg':'audio/ogg','.glb':'model/gltf-binary','.woff2':'font/woff2','.woff':'font/woff'}
const server=createServer(async(req,res)=>{try{
  const requested=new URL(req.url,'http://localhost').pathname
  const file=path.resolve(root,'.'+(requested==='/'?'/index.html':requested))
  if(!file.startsWith(root+path.sep))throw Error()
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(bytes)
}catch{res.writeHead(404).end()}})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  const methods=['load','configure','save','rename','select','create','removeProfile','rememberPassage']
  for(const name of methods)await page.exposeFunction('test_'+name,(arg)=>db[name](arg))
  await page.addInitScript(names=>{window.studio=Object.fromEntries(names.map(name=>[name,(arg)=>window['test_'+name](arg)]))},methods)
  await page.goto('http://127.0.0.1:'+server.address().port);await expect(page.getByRole('heading',{name:'Adaptive practice'})).toBeVisible()
  await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(out,'practice-dark.png'),fullPage:true})
  await page.getByRole('button',{name:'Drill library'}).click()
  await page.locator('.drill-list button').nth(1).click()
  await page.getByRole('button',{name:'Start typing'}).click()
  await page.keyboard.down('Shift');await page.keyboard.down('KeyF');await expect(page.locator('[data-code="KeyF"]')).toHaveClass(/held/)
  await page.keyboard.up('KeyF');await page.keyboard.up('Shift');await page.keyboard.press('x');await page.keyboard.press('Backspace');await page.keyboard.press('i');await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'Resume'}).click();await page.getByRole('button',{name:'Virtual KeyN',exact:true}).click()
  await expect(page.locator('.exercise-progress span')).toHaveText(/^3 \//)
  await page.getByRole('button',{name:'Finish',exact:true}).click();await expect(page.getByRole('heading',{name:'Session saved'})).toBeVisible()
  await page.getByRole('button',{name:'Session history',exact:true}).click();await page.getByRole('button',{name:/View result/}).click()
  await expect(page.locator('.result-grid')).toContainText('75%');await expect(page.locator('.result-grid')).toContainText('100%')
  await page.getByRole('button',{name:'Close dialog'}).click();await page.getByRole('button',{name:'Practice lab',exact:true}).click()
  await page.getByRole('button',{name:'Adaptive practice',exact:true}).click();await page.getByRole('button',{name:'Switch theme'}).click()
  await page.setViewportSize({width:780,height:660});await page.screenshot({path:path.join(out,'practice-compact.png'),fullPage:true})
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Compact width overflow')
  if(errors.length)throw Error(errors.join('; '));console.log('Renderer check passed: real SQLite result, keyboard chords, correction, pause, pointer input, history, theme and compact layout.')
}finally{await browser?.close();db.close();server.close()}

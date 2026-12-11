import { app, BrowserWindow, ipcMain, Menu, session, dialog, nativeImage, protocol, net } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { StudioStore } from '../../../packages/database/store'
import type { StudioAPI } from '../../../packages/shared/types'
app.setName('Typing Studio')
if(process.env.TYPING_STUDIO_TEST_DATA && process.env.TYPING_STUDIO_E2E==='1')app.setPath('userData',path.resolve(process.env.TYPING_STUDIO_TEST_DATA))
let store:StudioStore|undefined
const resources=path.resolve(__dirname,'../../dist')
const trusted='studio://app/index.html'
protocol.registerSchemesAsPrivileged([{scheme:'studio',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}])
function registerAssets(){
  protocol.handle('studio',req=>{
    const url=new URL(req.url)
    if(url.hostname!=='app'||req.method!=='GET')return new Response(null,{status:403})
    let asset:string
    try{asset=decodeURIComponent(url.pathname).slice(1)}catch{return new Response(null,{status:400})}
    if(!/^(?:index\.html|studio\.png|(?:assets|audio|models|licenses)\/[\w.-]+)$/.test(asset))return new Response(null,{status:404})
    return net.fetch(pathToFileURL(path.join(resources,asset)).href)
  })
}
function windowForStudio(){
  const win=new BrowserWindow({width:1450,height:970,minWidth:740,minHeight:580,show:false,backgroundColor:'#101116',title:'Typing Studio',icon:nativeImage.createFromPath(path.join(__dirname,'../../dist/studio.png')),autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true,spellcheck:false}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.webContents.on('will-attach-webview',e=>e.preventDefault())
  win.webContents.on('will-prevent-unload',event=>{
    const answer=dialog.showMessageBoxSync(win,{type:'question',buttons:['Keep practicing','Discard and exit'],defaultId:0,cancelId:0,title:'Unsaved session',message:'Leave your current typing session?',detail:'Finish the session to save its results, or discard it to close the app.'})
    if(answer===1)event.preventDefault()
  })
  win.once('ready-to-show',()=>win.show());void win.loadURL(trusted)
}
const single=app.requestSingleInstanceLock()
if(!single){app.quit()}else{
  app.on('second-instance',()=>{const win=BrowserWindow.getAllWindows()[0];if(win){if(win.isMinimized())win.restore();win.focus()}})
  app.whenReady().then(()=>{
    store=new StudioStore(path.join(app.getPath('userData'),'studio.sqlite3'))
    const methods=['load','select','create','rename','configure','save','removeProfile','rememberPassage'] as const satisfies readonly (keyof StudioAPI)[]
    for(const method of methods)ipcMain.handle('studio:'+method,(event,arg)=>{
      if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url!==trusted)throw Error('Untrusted application frame.')
      return (store![method] as (v:unknown)=>unknown).call(store,arg)
    })
    session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false))
    registerAssets();Menu.setApplicationMenu(null);windowForStudio()
  }).catch(error=>{dialog.showErrorBox('Typing Studio could not open',String(error));app.quit()})
  app.on('window-all-closed',()=>app.quit());app.on('will-quit',()=>store?.close())
}

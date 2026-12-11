import { contextBridge,ipcRenderer } from 'electron'
import type { StudioAPI } from '../../../packages/shared/types'
const api:StudioAPI={load:()=>ipcRenderer.invoke('studio:load'),select:id=>ipcRenderer.invoke('studio:select',id),create:name=>ipcRenderer.invoke('studio:create',name),rename:name=>ipcRenderer.invoke('studio:rename',name),configure:s=>ipcRenderer.invoke('studio:configure',s),save:data=>ipcRenderer.invoke('studio:save',data),removeProfile:()=>ipcRenderer.invoke('studio:removeProfile'),rememberPassage:data=>ipcRenderer.invoke('studio:rememberPassage',data)}
contextBridge.exposeInMainWorld('studio',api)

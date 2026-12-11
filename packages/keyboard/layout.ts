export type Finger = 'LP'|'LR'|'LM'|'LI'|'LT'|'RT'|'RI'|'RM'|'RR'|'RP'
export type Cap = { code: string; label: string; shifted?: string; width: number; finger: Finger; value?: string }
export const fingerNames: Record<Finger,string> = {
  LP:'Left little', LR:'Left ring', LM:'Left middle', LI:'Left index', LT:'Left thumb',
  RP:'Right little', RR:'Right ring', RM:'Right middle', RI:'Right index', RT:'Right thumb'
}
function cap(code:string,label:string,finger:Finger,width=1,value?:string,shifted?:string):Cap {
  return {code,label,finger,width,value,shifted}
}
function letters(chars:string,fingers:Finger[]) {return [...chars].map((c,i)=>cap('Key'+c,c,fingers[i],1,c.toLowerCase()))}
const digits = [...'1234567890'].map((n,i)=>cap('Digit'+n,n,(['LP','LR','LM','LI','LI','RI','RI','RM','RR','RP'] as Finger[])[i],1,n,'!@#$%^&*()'[i]))
export const rows:Cap[][] = [
  [cap('Escape','esc','LP',1.25),...Array.from({length:12},(_,i)=>cap('F'+(i+1),'F'+(i+1),(['LP','LR','LM','LI','LI','RI','RI','RM','RR','RP','RP','RP'] as Finger[])[i])),cap('Delete','del','RP',1.75)],
  [cap('Backquote','`','LP',1,'`','~'),...digits,cap('Minus','−','RP',1,'-','_'),cap('Equal','=','RP',1,'=','+'),cap('Backspace','backspace','RP',2)],
  [cap('Tab','tab','LP',1.5),...letters('QWERTYUIOP',['LP','LR','LM','LI','LI','RI','RI','RM','RR','RP']),cap('BracketLeft','[','RP',1,'[','{'),cap('BracketRight',']','RP',1,']','}'),cap('Backslash','\\','RP',1.5,'\\','|')],
  [cap('CapsLock','caps','LP',1.75),...letters('ASDFGHJKL',['LP','LR','LM','LI','LI','RI','RI','RM','RR']),cap('Semicolon',';','RP',1,';',':'),cap('Quote',"'","RP",1,"'",'"'),cap('Enter','enter','RP',2.25)],
  [cap('ShiftLeft','shift','LP',2.25),...letters('ZXCVBNM',['LP','LR','LM','LI','LI','RI','RI']),cap('Comma',',','RM',1,',','<'),cap('Period','.','RR',1,'.','>'),cap('Slash','/','RP',1,'/','?'),cap('ShiftRight','shift','RP',2.75)],
  [cap('ControlLeft','ctrl','LP',1.25),cap('MetaLeft','win','LP',1.25),cap('AltLeft','alt','LT',1.25),cap('Space','space','RT',6.25,' '),cap('AltRight','alt','RT',1.25),cap('MetaRight','win','RP',1.25),cap('ContextMenu','menu','RP',1.25),cap('ControlRight','ctrl','RP',1.25)]
]
export const caps = rows.flat()
export function forChar(c:string|undefined) {return c ? caps.find(k=>k.value===c.toLowerCase() || k.shifted===c) : undefined}
export function outputOf(k:Cap,shift:boolean,locked:boolean) {
  if(!k.value)return k.code
  if(k.code.startsWith('Key'))return shift!==locked?k.value.toUpperCase():k.value
  return shift && k.shifted?k.shifted:k.value
}

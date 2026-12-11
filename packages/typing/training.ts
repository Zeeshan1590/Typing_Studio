import {caps,forChar,rows,type Finger} from '../keyboard/layout'
import {assignedFinger,validateFingerOverrides,type FingerOverrides} from '../keyboard/assignments'
import type {Lesson} from './lessons'
import {countTarget,getPracticePassage,type PracticePassage} from './practiceContent'
import type {PracticeReport} from './adaptive'

export const drillModes={left:'Left hand',right:'Right hand',both:'Both hands',practice:'Typing practice',test:'Typing test',focus:'Key-specific training',custom:'Custom text'}
export const modes={adaptive:'Adaptive practice',benchmark:'Weekly benchmark',pairs:'Key pair practice',...drillModes}
export const formats={home:'Home row',top:'Top row',bottom:'Bottom row',full:'Full keyboard',words:'Words',sentences:'Sentences',paragraphs:'Paragraphs',numbers:'Numbers',punctuation:'Punctuation',capitals:'Capital letters',keys:'Selected keys',weak:'Weak keys',text:'Your passage'}
export const levels={starter:'Foundation',steady:'Intermediate',advanced:'Advanced'}
export type Mode=keyof typeof modes
export type PracticeMode='adaptive'|'benchmark'|'pairs'
export const isPracticeMode=(mode?:Mode):mode is PracticeMode=>mode==='adaptive'||mode==='benchmark'||mode==='pairs'
export type Format=keyof typeof formats
export type Level=keyof typeof levels
export const availableFormats:Record<Mode,Format[]>={
  adaptive:['paragraphs'],benchmark:['paragraphs'],pairs:['paragraphs'],
  left:['home','top','bottom','full','words','numbers'],right:['home','top','bottom','full','words','numbers'],
  both:['home','top','bottom','full','words','sentences','paragraphs','numbers','punctuation','capitals'],
  practice:['words','sentences','paragraphs','numbers','punctuation','capitals','weak'],
  test:['words','sentences','paragraphs','numbers','punctuation','capitals'],
  focus:['keys'],custom:['text']
}
export const testDurations=[15,30,60,180,300,600]
export const maxPassage=12000
export type ExerciseOptions={mode:Mode;format:Format;level:Level;seconds:number;seed:number;continuous?:boolean;keys?:string;text?:string;overrides?:FingerOverrides;passage?:string;target?:string}
export type Exercise=Lesson & {options?:ExerciseOptions;region?:string[];passage?:PracticePassage}
export type ExerciseReport={name:string;mode:Mode;format:Format;seconds:number;continuous?:boolean;level:Level;fingerErrors:Partial<Record<Finger,number>>;practice?:PracticeReport}
const bank={
  starter:`air all and apple arch back bag ball bark beam bend bird blue boat book box bowl branch bread bright brush
calm camp card cart case cave chair chalk charm chart clear cliff clock cloud coast coat cold color comb
cook cord corn cove craft creek crop cross cup cupola curl curve cut dance dark dawn day dear deck deep
desk dial dice door dot down draft draw dream dress drift drop drum dry dusk dust each ear earth east echo
edge even ever face fact fade fair farm fast fate favor feast feel feet fern few field file fill film fine
fire firm fish fist five flag flat flax fleet flew flex flight flip flit float flock floor floss flow
flush flutter foam focus fold food foot form fort four frame free fresh fret frost fruit full gain gale
game garden gate gaze gear gem get gift gild girl give glad glass gleam glow goal gold good grain grape
grass grate grave gray great grew grid grin grip grit grove grow guest guide gull gust hair half hall hand
hard harm harp has hat hay haze head heal hear heat hedge heel held help herb here high hill hint hive
hold hole home honey hoof hook hoop hope horn hour hush husk hymn idea idle ink inn into iris iron isle
item ivy jar jazz jest jewel job jog join joke jolt jolly joy joyful jump jumps jungle juniper just keep
kelp kept key kick kid kiln kilo kind king kiosk kiss kit kite knee knew knit knob knot known koi lake
lamp land lane lap lark last late lawn leaf lean leap left leg lend lens less let lid life lift light like
lily limb lime limp line link lint lion lip list lit live load loaf loft log lone long look loom loon loop
lops loss lost lot loud love low luck lull lump lung lush made mail main make many map mark mask mass mast
mat mate math maze meal meet meld melt mesh mild mile milk mill mind mint mist mix mode moon moor mop moss
most move much mug mule mull mum myth name nape near neat neck need nest net new next nice nick nine nip
nod node noon nook norm nose note noun now numb nun nut oak oar oat odd off oil oily old omit on once one
only onto open or orb ore our out oval oven owl own pace pack page paid pail pain pair pale palm pane park
part pass past path pave paw peak pear peat peck peek peel peep peer peg pen pet pick pie pier pike pile
pill pine pink pin pint pipe pit pity plan play plot plow ploy plug plum plus ply poem poet poke pole poll
polo pond pony pool poor pop port pose posy pot pour pray prep prey prim prod prop prow pry puck puff pug
pull pulp puma pump punk puny pup pupil pure purl purr push put putty quay quill quit race rack raft rag
rail rain rake ramp rang rank rap rare rasp rate rave ray read real reap rear red reed reef reel rely rent
rest rice rich ride rift rig rim ring ripe rise road roam roar robe rock rode role roll roof rook room
root rope rose rosy rote row rub ruby rude rug rule rung rush rust sack sad safe sage sail sale salt same
sand sane sang sank sap sash sat save saw say scan scar scat sea seal seam sear seat seed seek seem seen
seep self sell send sent set sew shade shaft shed shin ship shoe shop shot show shy side sift sigh sign
silk sill silo silt sing sink sip site size skin skip sky slab slam slap slat sled slew slid slim slip
slit slog slot slow slug snug soak soap sock soda sofa soft soil sold sole solo some son song soon soot
sore sort soul soup sour span spar spat sped spin spit spot spry spun spur stag star stat stay stem step
stew stir stop stow stub stud stun such suit sum sung sun sure surf swam swan swap sway swum sync tack
taco tact tag tail take tale talk tall tame tamp tang tank tap tape tart task taut taxi tea teak teal team
tear tech teem teen tell tend tent term tern test text than that thaw then they thin this tide tidy tied
tier tile till tilt time tiny tip tire toad toe toil told toll tomb tome ton tone tong took tool toot top
tore torn toss tote tour town toys trap tray tree trek trim trio trip trod trot true try tub tube tuck
tuft tug tune turf turn tusk twin two type typo undo unit unto upon urge urn used user uses vale vary vase
vast vats veil vein vend vent verb very vest vets view vine visa vise void vole volt vote vows wade wads
wage wags wait wake walk wall wand wane want ward ware warm warn warp wart wary wash wasp watt wave wavy
waxy ways weak weal wean wear web weds weed week weep weft weir weld well welt went wept were west wets
what when whet whey whim whip whir whiz whom wick wide wife wigs wild wile will wilt wily wind wine wing
wink wins wipe wire wiry wise wish wisp wist with wits woes woke wolf womb wont wood woof wool word wore
work worm worn wove wows wrap wren wry yard yarn yawn year yell yelp yips yoke yore your yowl yoyo yule
zeal zero zest zinc zing zips zone zoom`.split(/\s+/),
  steady:'amber anchor artist autumn basket beacon beyond bicycle blossom border breeze bridge bright canvas carving cedar change circle cloud copper coral corner cotton current daisy daylight design detail drift ember evening fabric feather fern flourish forest frame garden gentle gesture glimmer grain harbor horizon island journal kettle lantern letter linen little meadow mellow memory mirror motion mountain native needle ocean olive orchard paddle paper pattern pebble pencil pepper pocket polish pollen quiet ribbon ripple river rhythm saddle sample satin shadow shelter signal silver simple sketch smooth softly sparrow spiral spring square stable steady stone stream summer surface timber travel velvet voyage wander warmth water weave willow window winter woven'.split(' '),
  advanced:'architecture atmospheric balance botanical cadence calligraphy chiaroscuro composition constellation craftsmanship crystalline deliberate dimension discovery distribution embroidery exploration familiar frequency geometry harmonious illustration imaginative impression intricate landscape luminous manuscript measurement movement observation orchestration perspective photograph precision punctuation recognition reflection restoration silhouette simulation sustainable synchronized technique telescope typography understanding variation vocabulary wavelength wilderness'.split(' ')
}
const sentences=[
  'The lamp casts a circle on the desk.','A quiet path winds along the river.','Leave a little space between each word.','The train crossed the bridge just after dawn.',
  'At the edge of the harbor, a small boat rocked against its rope.','She marked the folded map with a pencil and slipped it into her pocket.',
  'Through the open window came the rustle of leaves and the soft tap of rain.','A simple wooden frame held the drawing in place while the ink dried.',
  'Each instrument joined in turn, until the quiet rehearsal filled the old theater.','Across the valley, the observatory prepared its telescope for a clear November night.',
  'By comparing the original sketch with the finished print, the artist could trace every change.','We measured the distance twice, adjusted the telescope, and watched the constellation come into focus.'
]
// Each scene keeps its setting and action consistent while varying the passage.
const scenes=[
  {places:['At the print shop','Inside the old studio','Beside the press','Under the workshop skylight'],people:['the printer','the apprentice','a visiting artist'],actions:['set a small sheet of paper beside the ink','placed a fresh block on the workbench','examined the edge of an unfinished print'],details:['A shallow tray held the tools in neat rows.','Light from the tall window fell across the bench.','The open sketchbook was covered in pencil notes.'],endings:['When the ink dried, the image could finally be lifted into the light.','By noon the first proof was ready to hang.','One last adjustment brought the fine lines into focus.']},
  {places:['Beside the river','Near the stone bridge','On the forest path','At the edge of the meadow'],people:['a field guide','the walker','a traveler'],actions:['paused to listen to the water','opened a folded map','watched a bird settle on a branch'],details:['The soft ground held the tracks of passing deer.','A narrow stream twisted between the roots.','Far away, a woodpecker tapped on a hollow tree.'],endings:['The path turned west and disappeared into the trees.','After a short rest, the walk continued along the ridge.','The sun reached the hillside just as the clouds broke apart.']},
  {places:['Inside the archive','In the map room','Upstairs in the library','Beyond the reading room'],people:['the researcher','an archivist','a local historian'],actions:['unrolled a chart on the table','looked through a box of letters','laid out a row of old photographs'],details:['Each item carried a small handwritten date.','A pencil note gave the name of an unfamiliar town.','The oldest label had faded nearly to white.'],endings:['By closing time, the missing detail had found its place.','The discovery earned a line in the catalog.','A fresh envelope would protect the paper for the next reader.']},
  {places:['During rehearsal','In the concert hall','Behind the stage curtain','At the music school'],people:['the violinist','the conductor','a young musician'],actions:['waited for the room to settle','turned to the opening page','listened to the sound of a single note'],details:['For a moment, even the chairs were still.','The piano sounded warmer from the back of the room.','The last chord hung in the quiet air.'],endings:['When the others joined in, the melody took on a different color.','By the end of the phrase, everyone had leaned a little closer.','A final soft note marked the end of the rehearsal.']}
]
export function cleanPassage(value:string){
  if(typeof value!=='string'||value.length>maxPassage*3)throw Error('Use a passage of up to 12,000 characters.')
  const text=value.replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/\s+/gu,' ').trim()
  if(!text||text.length>maxPassage)throw Error('Use a passage of 1 to 12,000 characters.')
  const invalid=[...text].find(c=>!(/^[\x20-\x7e]$/.test(c)&&forChar(c)))
  if(invalid)throw Error('The US keyboard cannot type “'+invalid+'”. Replace that character to continue.')
  return text
}
export function durationLabel(seconds:number){return seconds%60===0?seconds/60+' min':seconds+' sec'}
export function sideFor(mode:Mode){return mode==='left'?'L':mode==='right'?'R':undefined}
export function exerciseMap(options:ExerciseOptions){
  const side=sideFor(options.mode)
  return side?{...options.overrides,Space:(side+'T') as Finger}:options.overrides
}
export function createExercise(input:ExerciseOptions):Exercise {
  if(!input||!Object.hasOwn(modes,input.mode)||!availableFormats[input.mode].includes(input.format)||!Object.hasOwn(levels,input.level))throw Error('Choose a valid training mode and exercise.')
  const {mode,format,level,seconds,seed}=input
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isInteger(seconds)||seconds<0||seconds>3600||(seconds>0&&seconds<5)||(mode==='test'&&!seconds))throw Error('Choose a timer between 5 and 3,600 seconds.')
  const options:ExerciseOptions={mode,format,level,seconds,seed,overrides:validateFingerOverrides(input.overrides??{})}
  if(isPracticeMode(mode)){
    const passage=typeof input.passage==='string'&&getPracticePassage(input.passage)
    const target=input.target
    const expectedTimer=mode==='benchmark'?60:0
    const validTarget=mode==='pairs'?typeof target==='string'&&/^[a-z]{2}$/.test(target):
      target===undefined||(mode==='adaptive'&&typeof target==='string'&&target.length===1&&target===target.toLowerCase()&&!!forChar(target))
    if(!passage||!validTarget||expectedTimer!==seconds||input.continuous||
      (passage.category==='Benchmark')!==(mode==='benchmark')||(target&&!countTarget(passage.text,target))){
      throw Error('Invalid practice passage.')
    }
    options.passage=passage.id
    options.target=target
    const name=mode==='pairs'?'Key pair practice · '+target:passage.title
    return {id:'training-'+mode,name,type:formats[format],description:passage.category,text:passage.text,options,passage}
  }
  if(input.continuous){
    if(seconds||mode==='custom'||typeof input.continuous!=='boolean')throw Error('Continuous practice requires an untimed generated exercise.')
    options.continuous=true
  }
  let state=seed
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const choose=<T,>(items:T[])=>items[Math.floor(random()*items.length)]
  function freshSentence(){
    const place=choose(['At the station','On the hillside','By the canal','In the old town','Beyond the bridge','Along the waterfront','Across the square','Near the workshop'])
    const subject=choose(['a visiting artist','the young guide','a local teacher','the photographer','a curious traveler','the letter carrier','a retired musician','the architect'])
    const action=choose(['unfolded a map','paused to listen','closed the notebook','adjusted a shoulder strap','stopped for a moment','looked up from the page','took a deep breath','turned toward the street'])
    const ending=choose(['as the morning train arrived','when the bells began to ring','while the last clouds drifted away','as the streetlights flickered on','before the market opened','while a breeze stirred the leaves','as a bicycle rolled past','before the first drops of rain fell'])
    return place+', '+subject+' '+action+(rank===0?'.':' '+ending+'.')
  }
  const rank=Object.keys(levels).indexOf(level)
  const sequence=(count:number,make:()=>string)=>Array.from({length:count},make).join(' ')
  const side=sideFor(mode),map=exerciseMap(options)
  const row=format==='home'?rows[3]:format==='top'?rows[2]:format==='bottom'?rows[4]:caps
  const allowed=row.filter(k=>k.value&&k.code!=='Space'&&(!side||assignedFinger(k,map)[0]===side))
  const chars=allowed.map(k=>k.value!)
  const drawGroups=(pool:string[],spaced=true)=>{
    if(!pool.length)throw Error('This finger map has no eligible keys for the selected exercise.')
    const shuffled=[...pool]
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
    const n=3+rank
    return Array.from({length:Math.max(12+rank*5,Math.ceil(pool.length/n))},(_,g)=>Array.from({length:n},(_,i)=>shuffled[g*n+i]??choose(pool)).join('')).join(spaced?' ':'')
  }
  let text:string
  if(format==='text'){text=cleanPassage(input.text??'');options.text=text}
  else if(format==='keys'||format==='weak'){
    if(typeof input.keys!=='string'||input.keys.length>95)throw Error('Select one or more training keys.')
    const selected=[...new Set(input.keys)]
    if(!selected.some(c=>c!==' ')||selected.some(c=>!(/^[\x20-\x7e]$/.test(c)&&forChar(c))))throw Error('Select at least one printable US keyboard key.')
    options.keys=selected.join('');text=drawGroups(selected.filter(c=>c!==' '),selected.includes(' '))
  }else if(format==='numbers')text=drawGroups(chars.filter(c=>/\d/.test(c)))
  else if(['home','top','bottom'].includes(format)){
    if(!chars.length)throw Error('This finger map has no eligible keys on the selected row.')
    const span=Math.min(2+rank,chars.length)
    text=sequence(16+rank*4,()=>{
      const index=Math.floor(random()*(chars.length-span+1)),group=chars.slice(index,index+span)
      return (random()<.5?group:group.reverse()).join('')
    })
  }else if(format==='full')text=drawGroups(chars)
  else if(format==='words'){
    const words=bank[level].filter(w=>!side||[...w].every(c=>chars.includes(c)))
    const basic=side&&!words.length?bank.starter.filter(w=>[...w].every(c=>chars.includes(c))):words
    const recent:string[]=[]
    text=basic.length?sequence(20+rank*8,()=>{
      let word=choose(basic)
      for(let tries=0;basic.length>4&&recent.includes(word)&&tries<8;tries++)word=choose(basic)
      recent.push(word);if(recent.length>4)recent.shift()
      return word
    }):drawGroups(chars)
  }else if(format==='capitals')text=sequence(18+rank*6,()=>{const w=choose(bank[level]);return w[0].toUpperCase()+w.slice(1)})
  else if(format==='punctuation')text=sequence(14+rank*4,()=>choose(bank[level])+choose((rank===0?'.,?!':rank===1?'.,?!;:':'.,?!;:/%&+-').split('')))
  else if(format==='sentences')text=Array.from({length:3+rank},(_,i)=>i%2?choose(sentences.slice(rank*3,rank*3+6)):freshSentence()).join(' ')
  else {
    const scene=choose(scenes)
    text=choose(scene.places)+', '+choose(scene.people)+' '+choose(scene.actions)+'. '+choose(scene.details)+' '+choose(scene.endings)
    if(rank===2)text+=' '+freshSentence()
  }
  const name=mode==='test'?durationLabel(seconds)+' typing test':mode==='custom'?'Custom passage':mode==='focus'?'Key drill · '+options.keys!.trim():modes[mode]+' · '+formats[format]
  let region:string[]|undefined
  if(options.keys)region=[...new Set([...options.keys].map(c=>forChar(c)!.code))]
  else if(side||['home','top','bottom','full','numbers'].includes(format)){
    region=allowed.filter(k=>format!=='numbers'||/\d/.test(k.value!)).map(k=>k.code)
    region.push('Space')
  }
  return {id:'training-'+mode,name,type:formats[format],description:levels[level],text,options,region}
}

/** Chunk numbers determine the random stream, independent of input speed and re-renders. */
export class PassageStream {
  text:string
  private chunk=0
  private seen=new Set<string>()
  constructor(private exercise:Exercise){this.text=exercise.text;this.seen.add(exercise.text)}
  ensure(required:number){
    const {options}=this.exercise
    if(!options||!(options.seconds||options.continuous)||this.text.length>=required)return this.text
    if(options.mode==='custom'||isPracticeMode(options.mode))return this.text
    const separator=options.keys&&!options.keys.includes(' ')?'':' '
    while(this.text.length<required){
      // A one-key drill intentionally repeats that key. For ordinary generated
      // material, skip sections already seen in this run, even on a seed collision.
      const varied=new Set(this.exercise.text.replaceAll(' ','')).size>1
      let next=this.exercise.text
      for(let attempt=0;attempt<(varied?64:1);attempt++){
        const seed=(options.seed+Math.imul(++this.chunk,0x9e3779b9))>>>0
        next=createExercise({...options,seed}).text
        if(!this.seen.has(next))break
      }
      this.seen.add(next);this.text+=separator+next
    }
    return this.text
  }
}
export function weakCharacters(sessions:{score:{keyAttempts?:Record<string,number>};errors:Record<string,number>}[]){
  const tally=new Map<string,{tries:number;misses:number}>()
  for(const s of sessions)for(const [char,n] of Object.entries(s.score.keyAttempts??{})){
    if(char===' '||!forChar(char))continue
    const total=tally.get(char)??{tries:0,misses:0};total.tries+=n;total.misses+=s.errors[char]??0;tally.set(char,total)
  }
  return [...tally].filter(([,t])=>t.misses>0).sort(([,a],[,b])=>b.misses/b.tries-a.misses/a.tries||b.tries-a.tries).slice(0,6).map(([c])=>c).join('')
}

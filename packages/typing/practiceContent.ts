import {forChar} from '../keyboard/layout'

export type PracticePassage = {
  id:string
  title:string
  category:'Story'|'Classic'|'Research'|'Everyday writing'|'Focused practice'|'Benchmark'
  text:string
  chapter?:number
  credit?:string
}

const stories = [
  {
    title:'The Last Ferry',
    chapters:[
      'At dusk, Mira found a ticket tucked into the ferry bell. The boat had left years ago, yet the ticket was warm, and someone had written her name across the back.',
      'She carried the ticket to the quiet quay. Across the water, a square window lit up in the old boathouse, then went dark before she could count to three.',
      'The harbor keeper had gone home. In the ticket booth, Mira found his ledger open to a blank page. Each time the bell rang, another line of green ink appeared.',
      "A map took shape on the page. It showed a sandbar that only rose at low tide and a route marked with six tiny crosses. Mira fetched her boots from the hook.",
      "At the last cross, she dug up a tin box with a cracked blue lid. Inside was a note from her grandmother. The ferry, it said, would return when someone rang twice.",
      'Mira rang the bell, and the light in the boathouse came on again. A familiar figure stepped out onto the deck. She had saved a seat by the window, just as before.'
    ]
  },
  {
    title:'The Clockmaker’s Note',
    chapters:[
      'The clock above the bakery ran exactly seven minutes fast. Ezra had ignored it for years, until the clockmaker slipped him a note and asked him to watch the minute hand.',
      'At noon, the hand jumped back. A train ticket slid from behind the clock face and landed on a tray of almond cakes. The printed departure was three years in the future.',
      'Ezra took the ticket to the station. The clerk squinted at the date, then quietly drew a key from her coat pocket. It fit a locker at the far end of the platform.',
      'The locker held a small wooden train and a list of names. Beside each name was a time. Ezra found his own at the bottom, with just enough time to get to the clock shop.',
      'The clockmaker was waiting with tea. He explained that the train was an invitation to join him in his workshop. The clock had been running fast to give Ezra a head start.',
      'The next morning, Ezra set the bakery clock to the right time. Before he left for the workshop, he pinned a train ticket to the wall for the next curious visitor.'
    ]
  },
  {
    title:'The Library After Rain',
    chapters:[
      'After the rain, June returned a book to the smallest library in town. The librarian was gone, but warm yellow light spilled from between two books on the bottom shelf.',
      'She pulled the books aside and found a tiny greenhouse. A brass plaque asked visitors to water the plants and leave a question that they had never found an answer to.',
      'June wrote her question on a scrap of paper. By the time she turned back, a vine had twisted around the note and pulled it down into the dark soil.',
      'The next day, the vine held a row of waxy leaves. Each leaf carried a single word. June read them in the order they grew and wrote the answer in her notebook.',
      'On Friday, she brought her neighbor to the library. Together they left a second question, this time about a fox that had been collecting gloves from the garden.',
      'The plant offered a route through the hedge. They followed it to a snug den lined with mismatched gloves. June left a warm scarf beside the entrance and walked home smiling.'
    ]
  },
  {
    title:'The Lantern Survey',
    chapters:[
      'No one on the island remembered who lit the lantern under the bridge. Hana borrowed a bicycle, packed a notebook, and decided to count every light along the shore.',
      'The first four lights belonged to houses. The fifth burned inside an empty shed. On the wall, a faded chart marked the places where seabirds came to rest at night.',
      'By the bridge, Hana watched a row of silver fish turn in the water. The lantern went out for a moment, then flared blue. A distant light across the inlet did the same.',
      'A fisher named Felix explained that the lights helped him read the tide. He had set them up with his sister when the island lost its lighthouse one winter.',
      'Hana filled a page with notes and sketched a map for new arrivals. At its edge, she drew the blue lantern so no one would mistake it for a light on the road.',
      'At sunset, the islanders put copies of the map in the ferry shelter. Hana cycled home while Felix trimmed the wick. Beneath the bridge, the lantern was already bright.'
    ]
  }
]

export const storyPassages = stories.map(({title,chapters},story)=>chapters.map((text,chapter):PracticePassage=>({
  id:'story-'+story+'-'+chapter, title, category:'Story', text, chapter:chapter+1
})))

const sources = [
  {title:'Can Plants Grow on Mars and the Moon?', category:'Research', credit:'Wamelink et al., PLOS One · CC BY 4.0', passages:[
    'When humans will settle on the moon or Mars they will have to eat there. Food may be flown in. An alternative could be to cultivate plants at the site itself, preferably in native soils.',
    'We report on the first large-scale controlled experiment to investigate the possibility of growing plants in Mars and moon soil simulants.',
    'The results show that plants are able to germinate and grow on both Martian and moon soil simulant for a period of 50 days without any addition of nutrients.'
  ]},
  {title:'The Moon and African Lions', category:'Research', credit:'Packer et al., PLOS One · CC BY 4.0', passages:[
    'Nocturnal carnivores are widely believed to have played an important role in human evolution, driving the need for night-time shelter, the control of fire and our innate fear of darkness.',
    'At night, people are most active between dusk and 10:00 pm, thus most lion attacks occur in the first weeks following the full moon (when the moon rises at least an hour after sunset).',
    'Consequently, the full moon is a reliable indicator of impending danger, perhaps helping to explain why the full moon has been the subject of so many myths and misconceptions.'
  ]},
  {title:'A Scandal in Bohemia', category:'Classic', credit:'Arthur Conan Doyle · The Adventures of Sherlock Holmes', passages:[
    'To Sherlock Holmes she is always the woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex.',
    'One night - it was on the twentieth of March, 1888 - I was returning from a journey to a patient (for I had now returned to civil practice), when my way led me through Baker Street.',
    'His manner was not effusive. It seldom was. But he was glad, I think, to see me. With hardly a word spoken, but with a kindly eye, he waved me to an armchair.'
  ]},
  {title:'The Red-Headed League', category:'Classic', credit:'Arthur Conan Doyle · The Adventures of Sherlock Holmes', passages:[
    'I had called upon my friend, Mr. Sherlock Holmes, one day in the autumn of last year and found him in deep conversation with a very stout, florid-faced, elderly gentleman with fiery red hair.',
    'Sherlock Holmes pushed him down into the easy-chair and, sitting in his own, crossed his knees and put his finger-tips together, as was his custom when in judicial moods.'
  ]},
  {title:'Everyday Notes', category:'Everyday writing', passages:[
    'Would you check the revised map before lunch? The north entrance is closed on Tuesday, and visitors should follow the signs past the bakery to the glass door.',
    "Your package is ready at the front desk. Please bring the pickup code, 4172, and a bag for the smaller items. We'll hold the order until the shop closes at 6:30.",
    'Leave the large jars on shelf 2. Put the labels, spare lids, and blue tape in the drawer. If the markers run out, ask Quinn for the set in the supply room.',
    'The evening tour starts at 7:15, just after the last bus. Meet at the square by the wooden kiosk. Bring a jacket, a bottle of water, and a light for the walk back.',
    'For the exhibition, please print 12 copies of the map and 24 copies of the schedule. The proof must fit inside a 6 x 9 inch frame. Send the final file by Friday.'
  ]}
] satisfies {title:string;category:PracticePassage['category'];credit?:string;passages:string[]}[]

export const shortPassages:PracticePassage[] = sources.flatMap((source,index)=>
  source.passages.map((text,part)=>({
    id:'reading-'+index+'-'+part, title:source.title, category:source.category, text,
    credit:'credit' in source?source.credit:undefined
  }))
)
const originals = [...storyPassages.flat(),...shortPassages]
const byId = new Map(originals.map(passage=>[passage.id,passage]))
const additionalWords = [
  'azure buzz breeze bronze cozy dazzle drizzle dozen freeze frozen gaze hazel jazz maze prize puzzle quartz razor sizing zebra zero zinc zip zone',
  'box exact exam exchange excited exhibit exit expect explore extra fox index mix next pixel saxophone six text wax',
  'acquire equal equation liquid quaint quail quarter quarry quartz queen query quest question queue quick quiet quilt quote request square',
  'adjacent adjust bluejay enjoy jacket jail jam jar jasmine jay jet jewel job join joke journal journey joy judge juice jump junction',
  'bookkeeper circus clockwork folklore inkkeeper keystroke kiosk knapsack knockout lakeside locksmith market notebook oak playback pocket sketch',
  'action condition direction fiction motion notion option position section station transition variation',
  'and band bridge candle end friend hand kind land mind sand send slender stand strand thunder under',
  'appearance archive arrival brush canvas charcoal clear color design draft fair fine frame glimmer grain illustration landscape line mosaic ocean orange painter paper pencil print river shade sketch stone theater tide violet window'
].join(' ').split(' ')
const vocabulary = [...new Set([...originals.flatMap(p=>(p.text.toLowerCase().match(/[a-z]{3,}/g)??[])),...additionalWords])].sort()
const settings = ['print shop','ferry terminal','market lane','stone bridge','orchard','railway station','observatory','gallery','library','clock tower','garden gate','school hall']
const people = ['Mira','Felix','June','Iris','Quinn','Ezra','Ravi','Zara','Hana','Tessa','Noah','Bea','Omar','Lena','Ada','Astrid','Jo','Sofia','Sam']
const times = ['Before dawn','At lunch','In the last light','Early on Monday','Shortly after sunrise','Just after the rain','When the clouds cleared','Before the doors opened','After the first bell','At sunset','On the way home','An hour before closing','During a quiet afternoon']
const finds = ['a brass compass','a wax seal','a roll of film','a paper lantern','a pressed violet','a sketch of the harbor','a small silver key','a ribbon from the fair','an unfinished map','a worn postcard','a chipped porcelain cup','a scrap of sheet music','a glass paperweight','a feather from the garden']
const followups = [
  'A faint mark on the back gave away its owner.',
  'There was a familiar name written just below the date.',
  'It looked ordinary until the light from the window passed over it.',
  'Someone had wrapped it carefully in fresh newspaper.',
  'The little note beside it was still smudged with ink.',
  'It had been sitting there for years, exactly where its owner left it.'
]

function pick<T>(list:readonly T[], index:number){return list[index%list.length]}

function fieldJournal(index:number){
  const time=pick(times,index)
  const place=pick(settings,index*5+Math.floor(index/11))
  const person=pick(people,index*7+Math.floor(index/13))
  const found=pick(finds,index*3+Math.floor(index/19))
  const detail=pick(followups,index*7+Math.floor(index/17))
  return time+', '+person+' found '+found+' near the '+place+'. '+detail
}

const symbolNotes:Record<string,readonly string[]> = {
  '.':['The gate is open. The path is dry. Bring a map. Follow the river. The bench is empty.','The street is clear. The door is unlocked. Turn left. Cross the bridge. Wait for us.'],
  ',':['Bring a notebook, a pencil, a map, a flask, and a raincoat. Pack the lamp, the cord, and the spare key last.','We counted boats, nets, oars, ropes, and lanterns. Back inside, we hung the map, dried the coats, and made tea.'],
  "'":["It's nearly time. We can't leave until the guide's here. I'll check the gate while you're getting the bags.","The store's open. We'll collect Lina's order, then stop at Sam's desk. Don't forget the receipt."],
  '"':['"Which gate?" asked Lin. "The blue one," said Ravi. "Leave it open."','"Bring the small bag," said Mia. "Is it ready?" "It is by the door."'],
  '?':['Where is the spare key? Can you see the map? Was the light left on? Shall we check?','Is this the right pier? Did the boat leave? Who has the red ticket? Can we catch the next one?'],
  '!':['Look at the time! The doors are open! We made it! Come see the view!','Watch the tide! Look at those birds! The lighthouse is lit! What a night!'],
  '-':['Bring a well-used map, a wind-proof coat, and a spare key-ring on the two-day trip.','We ordered a one-way ticket, a pocket-sized guide, and a long-sleeved shirt for the half-day walk.'],
  ':':['Route: west. Start: 8:30. Finish: 10:15. Bring: notebook and water.','Station: East. Departure: 7:45. Arrival: 9:20. Weather: clear.'],
  ';':['The rain stopped; the path dried. The gate opened; we set out. The hill was steep; the view was worth it.'],
  '/':['Print the dates as 04/12, 04/15, 04/18, and 04/22 on the revised calendar.','The ratios on the recipe card read 1/2, 1/3, 1/4, and 2/3.'],
  '%':['The survey is 25% complete. Checkpoints are at 35%, 55%, 75%, and 100%.','We kept 15% of the first proof, 25% of the second, and 50% of the third.']
}

export function countTarget(text:string,target:string){
  return text.toLowerCase().split(target).length-1
}

export function generatedPassageId(index:number,target?:string){
  return 'field-'+index+(target?'-'+[...target].map(c=>c.charCodeAt(0).toString(16)).join(''):'')
}

function focusedJournal(index:number,target:string){
  if(target===' ')return fieldJournal(index)
  if(/^[a-z]{1,2}$/.test(target)){
    const available=vocabulary.filter(word=>word.includes(target))
    const list=available.length?available:[target]
    const [a,b,c,d]=Array.from({length:4},(_,n)=>pick(list,index*3+n))
    const editor=pick(people,index)
    const frames=[
      editor+' marked "'+a+'" and "'+b+'" in the first draft. She found "'+c+'" and "'+d+'" on the next page.',
      'The puzzle at the '+pick(settings,index)+' had four clues. '+editor+' penciled in "'+a+'", "'+b+'", "'+c+'", and "'+d+'".',
      'The word cards read "'+a+'" and "'+b+'". '+editor+' turned over two more cards and read "'+c+'" and "'+d+'".',
      editor+' read the four entries from the proof. The first two were "'+a+'" and "'+b+'". The last two were "'+c+'" and "'+d+'".'
    ]
    return pick(frames,index)
  }
  if(/^\d$/.test(target)){
    return 'The '+pick(settings,index)+' needs signs for desks '+target+'1, '+target+'2, '+target+'3, and '+target+'4. Leave them beside the door at '+pick(people,index)+"'s request."
  }
  const notes=symbolNotes[target]
  if(notes)return pick(notes,index)
  return 'The proof from the '+pick(settings,index)+' includes four marks for testing the label printer. The marked samples are '+['A','B','C','D'].map(c=>c+target).join(' ')+'.'
}

const benchmarkPlaces=['canal','sports hall','farm stand','train depot','workshop','marsh','courtyard','nature center','marina','school garden','bus station']
const benchmarkObjects=['a small speaker','the blue sign','a box of chalk','the old bell','a spare chair','the glass panel','a storage bin','the folding table','a wooden crate','the long bench','the floor lamp','a tool tray','a stack of maps']
const benchmarkDetails=['A nearby shelf held the supplies for the next job.','The morning light made the surface easy to see.','Someone had swept the floor and opened the windows.','A new notice was pinned to the board by the door.','The work went smoothly after a small adjustment.','They made room for a second group near the entrance.','The rest of the team arrived before the work was done.']

function benchmark(index:number):PracticePassage {
  const text=Array.from({length:24},(_,part)=>{
    const sample=index*24+part
    const name=pick(people,sample)
    const place=pick(benchmarkPlaces,sample*5)
    const object=pick(benchmarkObjects,sample*3)
    const lines=[
      name+' visited the '+place+' and decided where to put '+object+'.',
      'At the '+place+', '+name+' drew a simple plan for moving '+object+'.',
      name+' brought '+object+' to the '+place+' with help from a neighbor.',
      'The team at the '+place+' asked '+name+' to take a look at '+object+'.'
    ]
    return pick(lines,sample+index)+' '+pick(benchmarkDetails,sample+Math.floor(sample/11))
  }).join(' ')
  return {id:'benchmark-'+index,title:'Weekly benchmark',category:'Benchmark',text}
}

/** IDs describe versioned local content so history and replay need no external text. */
export function getPracticePassage(id:string):PracticePassage|undefined {
  const existing=byId.get(id)
  if(existing)return existing
  const bench=/^benchmark-(0|[1-9]\d{0,7})$/.exec(id)
  if(bench)return benchmark(Number(bench[1]))
  const field=/^field-(0|[1-9]\d{0,7})(?:-([2-7][\da-f]{1}(?:[2-7][\da-f])?))?$/.exec(id)
  if(!field)return
  const index=Number(field[1])
  const target=field[2]?.match(/../g)?.map(n=>String.fromCharCode(parseInt(n,16))).join('')
  if(target && !(target.length===1&&forChar(target)||/^[a-z]{2}$/.test(target)))return
  const note=target?focusedJournal(index,target):fieldJournal(index)
  return {id,title:target?'Field Notes':'The Field Journal',category:target?'Focused practice':'Story',text:note+' The entry was filed as note '+(index+1)+'.'}
}

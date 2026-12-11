export const lessons = [
  {id:'rhythm',name:'Find your rhythm',type:'Passage',description:'Settle into an even pace with a short passage.',text:'Find your rhythm in the quiet space between each word. Let your fingers move lightly across the keys and give each letter a little room to breathe.'},
  {id:'home',name:'Home row flow',type:'Home row',description:'Build muscle memory on the middle row.',text:'fj fj jf jf asdf jkl; fj dk sl a; ask a lad; a flask falls; a sad lass adds a salad'},
  {id:'morning',name:'Morning light',type:'Passage',description:'Practice flowing sentences and capital letters.',text:'Morning light spills across the wooden desk. A cup of tea warms your hands as the city wakes. Outside, the first train rolls quietly past the station.'},
  {id:'symbols',name:'Numbers & symbols',type:'Precision',description:'Work on shifts, numbers, and punctuation.',text:'Meet at 9:45 on May 27. Bring 3 pens, 2 maps, and $15. Is the gate marked #4? Yes! Use code (A-72) to enter.'}
] as const
export type Lesson = {id:string;name:string;type:string;description:string;text:string}

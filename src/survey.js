// Inside dimensions in metres. The video survey supplies the starting values
// with their likely error. Anything measured on site replaces them exactly.
const field=(id,group,label,value,error,min,max)=>({id,group,label,value,error,min,max})
export const fields=[
  field('oneX','Rooms','Zimmer 1, window wall to Zimmer 2',5.112,.15,4.3,6),
  field('twoX','Rooms','Zimmer 2, Zimmer 1 to window wall',4.487,.10,3.7,5.3),
  field('bedroomZ','Rooms','Zimmer 1 and 2, across',3.18,.08,2.7,3.8),
  field('kitchenX','Rooms','Küche, window wall to door wall',3.75,.05,3.5,4.4),
  field('kitchenZ','Rooms','Küche, across',2.785,.03,2.55,3.3),
  field('hallX','Rooms','Flur, length',3.393,.09,2.9,4.1),
  field('hallZ','Rooms','Flur and Bad, across',1.403,.03,1.3,1.8),
  field('bathX','Rooms','Bad, door to window wall',2.331,.07,2.2,2.9),
  field('ceiling','Rooms','Ceiling height',2.38,.04,2.3,3.2),
  field('windowZ','Zimmer 1 window','North wall to window opening',1.78,.15,.1,2.6),
  field('windowW','Zimmer 1 window','Width of the opening',.97,.15,.5,1.9),
  field('windowSill','Zimmer 1 window','Floor to sill',.97,.10,.3,1.3),
  field('windowTop','Zimmer 1 window','Floor to top of the opening',2.04,.10,1.6,2.25),
  field('doorX','Zimmer 2 door','Zimmer 1 wall to door opening',.578,.25,.1,1.5),
  field('doorW','Zimmer 2 door','Width of the opening',.80,.05,.6,1)
]
const walls={oneTwo:.17,kitchenHall:.14,hallBath:.155},wallError=.02

// Both rows of rooms end at the same facade. Measured values stay untouched and
// the remaining estimates absorb the difference, the least certain ones most.
export function solve(measured={}){
  const v={...walls}
  for(const f of fields){
    const own=measured[f.id]
    if(own!==undefined&&!(Number.isFinite(own)&&own>=f.min&&own<=f.max))
      throw Error(`${f.label}: enter ${Math.round(f.min*100)} to ${Math.round(f.max*100)} cm`)
    v[f.id]=own??f.value
  }
  const north=['oneX','oneTwo','twoX'],south=['kitchenX','kitchenHall','hallX','hallBath','bathX']
  const sum=list=>list.reduce((n,id)=>n+v[id],0),gap=sum(north)-sum(south)
  const weight=id=>id in walls?wallError**2:id in measured?0:fields.find(f=>f.id===id).error**2
  const total=[...north,...south].reduce((n,id)=>n+weight(id),0)
  for(const id of north)v[id]-=gap*weight(id)/total
  for(const id of south)v[id]+=gap*weight(id)/total
  const off=id=>id in walls?v[id]<.06||v[id]>.35:v[id]<fields.find(f=>f.id===id).min||v[id]>fields.find(f=>f.id===id).max
  if([...north,...south].some(off))throw Error(
    `Zimmer 1 + Zimmer 2 and Küche + Flur + Bad should span the same width, but they differ by ${Math.round(Math.abs(gap)*100)} cm. Check these lengths.`)
  if(v.windowZ+v.windowW>v.bedroomZ-.05)throw Error('The Zimmer 1 window reaches past the wall')
  if(v.windowTop>v.ceiling-.1)throw Error('The Zimmer 1 window reaches the ceiling')
  if(v.windowTop-v.windowSill<.4)throw Error('The Zimmer 1 window is too low')
  const doorEnd=v.oneX+v.oneTwo+v.doorX+v.doorW,hallEnd=v.kitchenX+v.kitchenHall+v.hallX
  if(doorEnd>hallEnd-.05)throw Error('The Zimmer 2 door reaches past the end of the hall')
  return v
}

// A survey is {measured:{id:metres},changedAt}. Saved layouts carry the one
// they were made with.
export function readSurvey(data){
  const empty={measured:{},changedAt:0}
  if(!data||typeof data!=='object')return empty
  const measured={}
  for(const {id} of fields)if(Number.isFinite(data.measured?.[id]))measured[id]=data.measured[id]
  try{solve(measured)}catch{return empty}
  return {measured,changedAt:Number.isSafeInteger(data.changedAt)?data.changedAt:0}
}
const key='forma.survey.v1'
export function storeSurvey(survey){
  try{
    const raw=JSON.stringify(readSurvey(survey))
    window.localStorage.setItem(key,raw)
    return window.localStorage.getItem(key)===raw
  }catch{return false}
}
function load(){
  try{return readSurvey(JSON.parse(globalThis.window.localStorage.getItem(key)))}catch{return readSurvey()}
}
// Fixed while the page is open. The tour reloads after a change.
export const survey=load()
export const sameSurvey=(a,b)=>fields.every(({id})=>a.measured[id]===b.measured[id])

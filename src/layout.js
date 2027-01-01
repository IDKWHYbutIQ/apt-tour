import {roomById} from './apartment.js'
export const mountHeights={upper:1.44,hood:1.53,heater:1.47,mirror:1.155,shower:.55,glassShelf:.955,coatRack:1.73}
// Height of the kitchen worktop, measured over the 60 cm units.
export const worktopHeight=.845
export function monitorSize(inches=27,portrait=false,gap=.12,aspect=16){
  const unit=inches*.0254/Math.hypot(aspect,9)
  const w=(portrait?9:aspect)*unit+.014
  const h=(portrait?aspect:9)*unit+.014+gap
  return {w,h,d:.20,inches,portrait,gap,aspect}
}
// Seat and headrest controls use whole centimetres. The foot pad travels 42 cm.
export function chairSize(seat=50,head=4,extended=false){
  return {seat,head,extended,w:.70,h:(seat+71+head)/100,d:extended?1.0225:.685}
}
const office=chairSize()
const screen=monitorSize()
export const sizes={
  obn61:[office.w,office.h,office.d],
  a3:[.194,.3215,.443],
  monitor:[screen.w,screen.h,screen.d],
  yicensen:[1.20,.56,2],
  songmics:[.75,1.60,.45],
  upper:[1,.535,.37],
  hood:[.60,.445,.50],
  heater:[.35,.46,.17],
  mirror:[.51,.51,.03],
  shower:[.42,1.25,.20],
  glassShelf:[.60,.05,.13],
  coatRack:[.98,.235,.26],
  washer:[.595,.845,.60],
  dishwasher:[.60,.845,.57],
  hutch:[1,.845,.60],
  cabinet:[.60,.845,.57],
  endCabinet:[.46,.845,.60],
  corner:[.985,.845,.57],
  hob:[.60,.852,.60],
  sink:[1,1.10,.60],
  fridge:[.60,1.985,.57],
  tub:[1.70,.445,.675],
  basin:[.60,.80,.48],
  toilet:[.38,1.09,.87],
  redTable:[1.01,.72,.63],
  foldedChairs:[.46,.89,.28],
  bed:[1.4,.95,2.1],
  jummico:[1.2,.73,.60],
  desk:[1.4,.75,.68],
  table:[1.6,.75,.8],
  chair:[.46,.82,.5],
  wardrobe:[1.6,2.24,.6],
  sofa:[2.2,.87,.94],
}
// Free depth in front that doors, flaps and drawers need to open fully.
export function opening(i){
  const half=w=>w>.72?w/2:w
  const depth={wardrobe:i.w/2,washer:.45,dishwasher:.62,fridge:i.w-.04,cabinet:half(i.w),hutch:half(i.w),
    endCabinet:.45,sink:i.w/2,hob:.48}[i.type]
  return depth?{depth,name:{wardrobe:'wardrobe doors',washer:'washing machine door',dishwasher:'dishwasher door',
    fridge:'fridge doors',endCabinet:'drawers',hob:'oven door'}[i.type]??'cabinet doors'}:null
}
export function item(type,x,z,rotation=0,w=sizes[type][0]){
  const [,h,d]=sizes[type]
  const piece={type,x,z,w,h,d,rotation}
  if(type==='monitor')Object.assign(piece,screen)
  if(type==='obn61')Object.assign(piece,office)
  if(type in mountHeights)Object.assign(piece,{wall:'back',y:mountHeights[type]})
  return piece
}
// Everything that belongs to the apartment, plus the planned desk in Zimmer 1.
// Loose things seen in the video (boxes, air purifier, table, chairs) stay out.
export function initialLayout(room=roomById){
  const k=room('kitchen'),b=room('bath'),h=room('hall')
  const mount=(type,wall,x,z,w)=>({...item(type,x,z,{back:0,front:180}[wall],w),wall})
  const top=(type,x,w)=>mount(type,'back',k.x+x,k.z+sizes[type][2]/2,w)
  const west=(type,z,w)=>item(type,sizes[type][2]/2,k.z+z,90,w)
  const north=(type,x)=>item(type,x,k.z+sizes[type][2]/2)
  return [
    // West run under the window, from the fridge to the open corner.
    west('fridge',k.d-.30),west('cabinet',k.d-.90),west('dishwasher',k.d-1.50),west('corner',(k.d-1.80)/2,k.d-1.80),
    // North run from the washing machine to the drawers beside the door.
    north('washer',.8675),north('sink',1.665),north('hob',2.465),north('endCabinet',2.995),
    top('upper',.845),top('upper',1.845),top('hood',2.645),top('upper',3.195,.50),
    item('tub',b.X-.85,b.z+.3375),
    item('basin',b.x+.325,b.z+.24),
    item('toilet',b.X-.435,b.z+1.0,-90),
    mount('mirror','back',b.x+.355,b.z+.015),
    mount('glassShelf','back',b.x+.355,b.z+.065),
    mount('shower','back',b.x+1.55,b.z+.10),
    mount('heater','back',b.x+1.95,b.z+.085),
    mount('coatRack','front',h.x+.57,h.Z-.13),
    item('jummico',.82,room('one').Z-.34,180)
  ]
}

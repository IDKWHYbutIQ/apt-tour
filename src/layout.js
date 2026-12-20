import {roomById} from './apartment.js'
export const mountHeights={upper:1.45,hood:1.58,heater:1.35,mirror:1.13,shower:.62}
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
  upper:[.60,.78,.38],
  hood:[.60,.65,.50],
  heater:[.35,.71,.21],
  mirror:[.50,.70,.035],
  shower:[.80,1.50,.27],
  washer:[.60,.85,.60],
  dishwasher:[.60,.85,.60],
  hutch:[.6,.91,.65],
  cabinet:[.6,.91,.65],
  endCabinet:[.46,.91,.40],
  hob:[.6,.93,.65],
  sink:[.90,1.18,.65],
  fridge:[.62,1.78,.65],
  tub:[1.86,.60,.76],
  basin:[.55,1.02,.47],
  toilet:[.44,1.12,.69],
  bed:[1.4,.95,2.1],
  jummico:[1.2,.73,.60],
  desk:[1.4,.75,.68],
  table:[1.6,.75,.8],
  chair:[.46,.82,.5],
  wardrobe:[1.6,2.24,.6],
  sofa:[2.2,.87,.94],
}
export function item(type,x,z,rotation=0,w=sizes[type][0]){
  const [,h,d]=sizes[type]
  const piece={type,x,z,w,h,d,rotation}
  if(type==='monitor')Object.assign(piece,screen)
  if(type==='obn61')Object.assign(piece,office)
  if(type in mountHeights)Object.assign(piece,{wall:'back',y:mountHeights[type]})
  return piece
}
export function initialLayout(){
  const {z,Z,X}=roomById('kitchen'),b=roomById('bath')
  const lastWidth=Z-z-.63-1.85
  return addFittings([
    item('cabinet',.328,z+.325,90,.65),
    item('dishwasher',.33,z+.95,90),item('washer',.33,z+1.55,90),
    item('cabinet',.328,z+1.85+lastWidth/2,90,lastWidth),
    item('fridge',.33,Z-.314,90),
    // Continuous return from the window counter to the door wall.
    // The last 46 cm steps back so the doorway remains clear.
    item('hutch',.988,z+.325,0,.67),item('hutch',1.658,z+.325,0,.67),
    item('hob',2.293,z+.325),item('sink',3.043,z+.325),
    item('endCabinet',(X+3.493)/2,z+.2,0,X-3.493),
    item('tub',b.X-.933,b.z+.382),
    item('basin',b.x+.283,b.z+.24),
    item('toilet',b.X-.35,b.Z-.327,-90),
    ...[.95,1.55].map(offset=>({...item('cabinet',.328,z+offset,90),stored:true})),
    item('jummico',.82,roomById('one').Z-.34,180)
  ])
}

// Upgrade legacy floor-only arrangements once. Each fitting then has its own lifecycle.
export function addFittings(layout){
  const b=roomById('bath'),k=roomById('kitchen')
  const fittings=[]
  for(const base of layout){
    if(base.stored)continue
    if(['hutch','endCabinet','hob','sink'].includes(base.type)&&
      Math.abs(base.z-base.d/2-k.z)<.05&&base.x<=k.X&&base.rotation%360===0){
      const type=base.type==='hob'?'hood':'upper'
      fittings.push(item(type,base.x,k.z+sizes[type][2]/2,0,base.w))
    }
  }
  for(const [type,offset] of [['mirror',.283],['heater',.815],['shower',b.w-.933]]){
    fittings.push(item(type,b.x+offset,b.z+sizes[type][2]/2))
  }
  return layout.concat(fittings)
}

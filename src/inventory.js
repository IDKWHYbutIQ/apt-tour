import {equipment,surface,onTop,parentOf} from './surfaces.js'
import {roomAt,roomById,ceiling,listedArea,legacyRooms} from './apartment.js'
import {mountHeights,monitorSize,chairSize,initialLayout} from './layout.js'
import {mounted,constrain,warning,freePosition} from './placement.js'

const fixtures=['hob','sink','fridge','cabinet','hutch','endCabinet','tub','toilet','basin','washer','dishwasher',
  'upper','hood','mirror','heater','shower']
export const layoutVersion=7

// Version 7 uses the surveyed rooms. Older layouts keep their loose furniture and
// stored items, but the kitchen and bathroom are replaced with the real fittings.
export function loadLayout(data,catalog){
  if(data?.version===layoutVersion&&data.listedArea===listedArea)return validate(data,catalog)
  const input=Array.isArray(data)?data:[4,5,6].includes(data?.version)?data.items:null
  const area=data?.listedArea??54
  if(!Array.isArray(input)||input.length>300||![49,54].includes(area))throw Error('Invalid layout')
  const before=legacyRooms(area)
  const kept=[]
  for(const i of input){
    if(!i||!Object.hasOwn(catalog,i.type)||![i.x,i.z,i.w,i.h,i.d,i.rotation].every(Number.isFinite))throw Error('Invalid layout')
    const old=before.find(r=>i.x>=r.x-1e-6&&i.x<=r.X+1e-6&&i.z>=r.z-1e-6&&i.z<=r.Z+1e-6)
    if(!old)throw Error('Invalid layout')
    // The spare cabinets belonged to the assumed kitchen.
    if(fixtures.includes(i.type)&&(i.stored?i.type==='cabinet':['kitchen','bath'].includes(old.id)))continue
    const r=roomById(old.id)
    const next={...i,x:r.x+(i.x-old.x)*r.w/old.w,z:r.z+(i.z-old.z)*r.d/old.d}
    // The earliest layouts stored the bare frame height.
    if(i.type==='yicensen'&&data.version!==6)next.h=Math.min(ceiling,i.h+.20)
    kept.push([i,next])
  }
  const items=initialLayout().filter(i=>i.type!=='jummico')
  for(const [source,i] of kept){
    if(i.onSurface){
      // Keep the original desktop offsets when a support moves.
      const support=kept.find(([,a])=>a.surfaceId===i.onSurface)
      if(!support){delete i.onSurface;delete i.y;i.stored=true}
      else {i.x=support[1].x+source.x-support[0].x;i.z=support[1].z+source.z-support[0].z}
    }else if(!i.stored){
      const r=roomAt(i.x,i.z),pos=constrain(i,r,i.x,i.z)
      const free=pos&&!warning({...i,...pos},items)?pos:freePosition(i,r,items,i)
      if(free)Object.assign(i,free)
      else i.stored=true
    }
    items.push(i)
  }
  // Devices follow a support that had to move or be stored.
  for(const i of items)if(i.onSurface&&items.find(a=>a.surfaceId===i.onSurface).stored){
    delete i.onSurface;delete i.y;i.stored=true
  }
  return validate({version:layoutVersion,items},catalog)
}

export function validate(data,catalog){
  const input=data?.version===layoutVersion?data.items:null
  if(!Array.isArray(input)||input.length>300||!input.every(i=>i&&Object.hasOwn(catalog,i.type)&&[i.w,i.h,i.d].every(n=>Number.isFinite(n)&&n>=.01&&n<=12)&&[i.x,i.z,i.rotation].every(Number.isFinite)&&roomAt(i.x,i.z)))throw Error('Invalid layout')
  for(const i of input){
    const range=catalog[i.type].lift
    if(range&&(i.h<range[0]/100||i.h>range[1]/100))throw Error('Desk outside lift range')
  }
  const ids=new Set()
  const clean=input.map(({type,x,z,w,h,d,rotation,stored,wall,y,surfaceId,onSurface,inches,portrait,gap,aspect,seat,head,extended})=>{
    const i={type,x,z,w,h,d,rotation,stored:stored===true}
    if(type==='obn61'){
      if(!Number.isInteger(seat)||seat<45||seat>55||!Number.isInteger(head)||head<0||head>7)throw Error('Invalid chair settings')
      Object.assign(i,chairSize(seat,head,extended===true))
    }
    if(type==='monitor'){
      if(!Number.isFinite(inches)||inches<10||inches>85||![16,21,32].includes(aspect)||
        !Number.isFinite(gap)||gap<0||gap>ceiling)throw Error('Invalid monitor')
      Object.assign(i,monitorSize(inches,portrait===true,gap,aspect))
      if(i.h>ceiling+1e-8)throw Error('Monitor too high')
    }
    if(surface(i)&&surfaceId!==undefined){
      if(!Number.isSafeInteger(surfaceId)||surfaceId<1||surfaceId>1e9||ids.has(surfaceId))throw Error('Invalid surface')
      i.surfaceId=surfaceId;ids.add(surfaceId)
    }
    if(equipment(i)&&onSurface!==undefined)i.onSurface=onSurface
    if(Object.hasOwn(mountHeights,type)){
      if(!wall)throw Error('Missing wall')
      if(!Number.isFinite(y))throw Error('Missing height')
      const pos=mounted({...i,y,wall},roomAt(x,z),x,z)
      if(!pos)throw Error('Invalid mount')
      Object.assign(i,pos)
    }
    return i
  })
  for(const i of clean)if(i.onSurface!==undefined){
    const p=onTop(i,parentOf(i,clean),i.x,i.z)
    if(!p)throw Error('Invalid surface placement')
    Object.assign(i,p)
  }
  return clean
}

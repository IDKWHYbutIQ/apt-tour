import {equipment,surface,onTop,parentOf} from './surfaces.js'
import {roomAt,roomById,ceiling,listedArea,legacyRooms,roomsFor,footprint} from './apartment.js'
import {survey,readSurvey,sameSurvey} from './survey.js'
import {mountHeights,monitorSize,chairSize,initialLayout} from './layout.js'
import {mounted,constrain,warning,freePosition} from './placement.js'

const fixtures=['hob','sink','fridge','cabinet','hutch','endCabinet','tub','toilet','basin','washer','dishwasher',
  'upper','hood','mirror','heater','shower']
export const layoutVersion=7

// Version 7 uses the surveyed rooms. Older layouts keep their loose furniture and
// stored items, but the kitchen and bathroom are replaced with the real fittings.
export function loadLayout(data,catalog){
  if(data?.version===layoutVersion&&data.listedArea===listedArea){
    const source=readSurvey(data.survey)
    return validate(sameSurvey(source,survey)?data:{...data,items:refit(data.items,roomsFor(source.measured),catalog)},catalog)
  }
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

// Checks that do not depend on the room sizes, for the project file as well.
export function wellFormed(items,catalog){
  return Array.isArray(items)&&items.length<=300&&items.every(i=>i&&Object.hasOwn(catalog,i.type)&&
    [i.w,i.h,i.d].every(n=>Number.isFinite(n)&&n>=.01&&n<=12)&&[i.x,i.z,i.rotation].every(Number.isFinite))
}

// Carry furniture over when the rooms were measured again. Fitted pieces return
// to their place, everything else keeps its distance to the nearest walls.
export function refit(items,before,catalog){
  if(!wellFormed(items,catalog))throw Error('Invalid layout')
  const old=initialLayout(id=>before.find(r=>r.id===id)),fitted=initialLayout()
  const near=(a,b)=>Math.abs(a-b)<.002
  const moved=items.map(i=>{
    const r=before.find(r=>i.x>=r.x-1e-6&&i.x<=r.X+1e-6&&i.z>=r.z-1e-6&&i.z<=r.Z+1e-6)
    if(!r)throw Error('Invalid layout')
    const n=old.findIndex(a=>a.type===i.type&&near(a.x,i.x)&&near(a.z,i.z)&&a.rotation===i.rotation&&near(a.w,i.w))
    if(n>=0)return {...i,x:fitted[n].x,z:fitted[n].z,w:fitted[n].w}
    const next=roomById(r.id),b=footprint(i)
    const along=(v,lo,hi)=>b[lo]-r[lo]<=r[hi]-b[hi]?next[lo]+v-r[lo]:next[hi]+v-r[hi]
    return {...i,x:along(i.x,'x','X'),z:along(i.z,'z','Z')}
  })
  moved.forEach((i,n)=>{
    const support=i.onSurface===undefined?-1:items.findIndex(a=>a.surfaceId===i.onSurface)
    if(support>=0){
      i.x=moved[support].x+items[n].x-items[support].x
      i.z=moved[support].z+items[n].z-items[support].z
      return
    }
    const r=roomById(before.find(r=>items[n].x>=r.x-1e-6&&items[n].x<=r.X+1e-6&&items[n].z>=r.z-1e-6&&items[n].z<=r.Z+1e-6).id)
    const pos=constrain(i,r,i.x,i.z)
    if(pos)Object.assign(i,pos)
    else Object.assign(i,{x:r.cx,z:r.cz,stored:true},i.wall&&{w:Math.min(i.w,r.w,r.d),h:Math.min(i.h,ceiling)})
  })
  // A device whose desk no longer fits moves to storage with it.
  for(const i of moved)if(i.onSurface!==undefined){
    const base=moved.find(a=>a.surfaceId===i.onSurface)
    if(!base||base.stored||!onTop(i,base,i.x,i.z)){
      const r=roomAt(base?.x,base?.z)??roomById('one')
      delete i.onSurface;delete i.y;Object.assign(i,{x:r.cx,z:r.cz,stored:true})
    }
  }
  return moved
}

// Other named arrangements saved next to the current one.
export const layoutLimit=12
export const layoutName=(name,fallback='Layout')=>(typeof name==='string'&&name.trim().slice(0,40))||fallback
export function loadOthers(data,catalog){
  const list=Array.isArray(data?.layouts)?data.layouts.slice(0,layoutLimit-1):[]
  return list.flatMap((l,n)=>{
    try{return [{name:layoutName(l?.name,'Layout '+(n+2)),items:loadLayout({...data,items:l.items},catalog)}]}
    catch{return []}
  })
}

export function validate(data,catalog){
  const input=data?.version===layoutVersion?data.items:null
  if(!wellFormed(input,catalog)||!input.every(i=>roomAt(i.x,i.z)))throw Error('Invalid layout')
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

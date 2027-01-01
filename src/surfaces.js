import {footprint,ceiling,roomAt} from './apartment.js'
import {constrain,warning} from './placement.js'

export const equipment=i=>i.type==='monitor'||i.type==='a3'
export const surface=i=>['desk','jummico','table','cabinet','hutch','endCabinet','corner','washer','fridge','redTable'].includes(i.type)
export const parentOf=(i,items)=>i.onSurface?items.find(a=>a.surfaceId===i.onSurface):undefined
export const childrenOf=(i,items)=>i.surfaceId?items.filter(a=>a.onSurface===i.surfaceId):[]

// The stand must fit on the tabletop. A screen can overhang the edge.
export function onTop(i,base,x,z,step=0){
  if(!base||!surface(base)||base.stored||base.h+i.h>ceiling+1e-8)return null
  const b=footprint(base)
  const contact=i.type==='monitor'?{...i,w:.18}:i
  const top={...b,w:b.X-b.x,d:b.Z-b.z}
  const point=constrain(contact,top,x,z,step)
  if(!point)return null
  const inside=constrain(i,roomAt(base.x,base.z),point.x,point.z)
  if(!inside)return null
  const supported=constrain(contact,top,inside.x,inside.z)
  if(Math.hypot(supported.x-inside.x,supported.z-inside.z)>.0001)return null
  return {...inside,y:base.h}
}

export function attach(i,base,items,step=0){
  const turn=i.onSurface&&i.onSurface===base.surfaceId?i.rotation:base.rotation
  const others=items.filter(a=>a!==i)
  const b=footprint(base)
  const xs=[base.x,b.x,b.X],zs=[base.z,b.z,b.Z]
  for(const other of childrenOf(base,others)){
    const o=footprint(other)
    const half=footprint({...i,x:0,z:0,rotation:turn})
    xs.push(o.x-half.X-.012,o.X+half.X+.012)
    zs.push(o.z-half.Z-.012,o.Z+half.Z+.012)
  }
  let fallback
  for(const x of xs)for(const z of zs){
    const p=onTop({...i,rotation:turn},base,x,z,step)
    if(!p)continue
    fallback??=p
    if(!warning({...i,...p,rotation:turn},others)){
      return connect(i,base,items,p,turn)
    }
  }
  // Manual placement permits collisions and highlights them in the inspector.
  return fallback?connect(i,base,items,fallback,turn):false
}
function connect(i,base,items,p,rotation){
  base.surfaceId??=1+Math.max(0,...items.map(a=>a.surfaceId??0))
  Object.assign(i,p,{onSurface:base.surfaceId,rotation})
  return true
}
export function detach(i){
  delete i.onSurface
  delete i.y
}

// Apply a move atomically so a lift or resize cannot leave devices in mid-air.
export function changePiece(i,patch,items){
  const next={...i,...patch},parent=parentOf(i,items)
  if(parent){
    const p=onTop(next,parent,next.x,next.z)
    if(!p)return false
    Object.assign(next,p)
  }
  const children=childrenOf(i,items)
  const moves=[]
  const angle=(next.rotation-i.rotation)*Math.PI/180
  const c=Math.cos(angle),s=Math.sin(angle)
  for(const device of children){
    const dx=device.x-i.x,dz=device.z-i.z
    const rotation=device.rotation+next.rotation-i.rotation
    const pos=onTop({...device,rotation},next,next.x+c*dx+s*dz,next.z-s*dx+c*dz)
    if(!pos)return false
    moves.push({...pos,rotation})
  }
  Object.assign(i,next)
  children.forEach((a,n)=>Object.assign(a,moves[n]))
  return true
}

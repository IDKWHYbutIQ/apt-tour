import {footprint,roomAt,openings,ceiling,windowSill,windowTop,doorTop,leaves,radiators,posts} from './apartment.js'
import {chairSize,opening} from './layout.js'

export const placed=pieces=>pieces.filter(i=>!i.stored)
const overlaps=(a,b)=>a.x<b.X-.003&&a.X>b.x+.003&&a.z<b.Z-.003&&a.Z>b.z+.003

export const sides=['back','left','front','right']
export const alongX=wall=>wall==='back'||wall==='front'
export const snap=(value,step)=>step?Math.round(Math.round(value/step)*step*1000)/1000:value
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const sameHeight=(a,b)=>(a.y??0)<(b.y??0)+b.h-.003&&(b.y??0)<(a.y??0)+a.h-.003

// Wall coordinates are the center along the wall and the lower edge above the floor.
export function mounted(i,r,x,z,step=0,wall=i.wall){
  if(!r||i.h>ceiling||!sides.includes(wall))return null
  const horizontal=alongX(wall),axis=horizontal?'x':'z'
  if(i.w>(horizontal?r.w:r.d)||i.d>(horizontal?r.d:r.w))return null
  const along=clamp(snap(horizontal?x:z,step),r[axis]+i.w/2,r[axis.toUpperCase()]-i.w/2)
  const inset=i.d/2
  return {wall,rotation:sides.indexOf(wall)*90,y:clamp(i.y,0,ceiling-i.h),
    x:horizontal?along:wall==='left'?r.x+inset:r.X-inset,
    z:horizontal?(wall==='back'?r.z+inset:r.Z-inset):along}
}
export function nearestWall(i,r,x,z,step){
  let best=null,dist=Infinity
  for(const side of [i.wall,...sides]){
    const p=mounted(i,r,x,z,step,side)
    if(!p)continue
    const d=Math.hypot(p.x-x,p.z-z)
    if(d<dist){best=p;dist=d}
  }
  return best
}
export function constrain(i,r,x,z,step=0){
  if(i.wall)return mounted(i,r,x,z,step)
  x=snap(x,step);z=snap(z,step)
  const half=footprint({...i,x:0,z:0})
  if(!r||2*half.X>r.w+1e-8||2*half.Z>r.d+1e-8)return null
  return {x:Math.min(r.X-half.X,Math.max(r.x+half.X,x)),
          z:Math.min(r.Z-half.Z,Math.max(r.z+half.Z,z))}
}

// Shift the bounding-box center along the local front so the casters stay put.
export function adjustChair(i,seat,head,extended){
  const next=chairSize(seat,head,extended)
  const angle=i.rotation*Math.PI/180,shift=(next.d-i.d)/2
  const x=i.x+shift*Math.sin(angle),z=i.z+shift*Math.cos(angle)
  const fit=constrain({...i,...next},roomAt(i.x,i.z),x,z)
  if(!fit||Math.hypot(fit.x-x,fit.z-z)>.0001)return null
  return {...next,x,z}
}

const keepClear=[
  ...openings.filter(o=>o.type!=='window').map(o=>{
    o={...o,h:1.7} // Shelves and coat racks can hang above the passage.
    return o.axis==='x'?{...o,z:o.z-.45,Z:o.Z+.45}:{...o,x:o.x-.45,X:o.X+.45}
  }),
  ...leaves,...radiators,...posts
]
const conflict={radiator:'Check the radiator clearance.',post:'This overlaps a boxed pipe.',leaf:'An open door reaches this spot.'}

function coversOpening(i,b){
  return openings.some(o=>{
    const sill=o.type==='window'?windowSill(o):0
    return i.y<(o.type==='window'?windowTop(o):doorTop)&&i.y+i.h>sill&&
      overlaps(b,{x:o.x-.03,X:o.X+.03,z:o.z-.03,Z:o.Z+.03})
  })
}
export function warning(piece,others){
  const r=roomAt(piece.x,piece.z),b=footprint(piece)
  if(!r||b.x<r.x-.001||b.X>r.X+.001||b.z<r.z-.001||b.Z>r.Z+.001)return 'This piece extends through a wall.'
  if(others.some(i=>i!==piece&&!i.stored&&sameHeight(piece,i)&&overlaps(b,footprint(i))))return 'This overlaps another piece.'
  if(piece.wall&&coversOpening(piece,b))return 'This covers a door or window.'
  const obstacle=keepClear.find(a=>sameHeight(piece,a)&&overlaps(a,b))
  if(obstacle)return conflict[obstacle.type]??'This may block a doorway.'
  return ''
}

// The floor in front of a piece that its doors sweep, slightly narrower than
// the piece so neighbours in a row do not count.
export function frontZone(i){
  const need=opening(i)
  if(!need||i.wall)return null
  const a=i.rotation*Math.PI/180,out=(i.d+need.depth)/2
  return {...footprint({x:i.x+Math.sin(a)*out,z:i.z+Math.cos(a)*out,w:i.w-.03,d:need.depth,rotation:i.rotation}),
    y:i.y??0,h:i.h,...need}
}
// Chairs are quickly moved aside and room doors can be closed.
const movable=i=>['chair','obn61'].includes(i.type)||i.onSurface!==undefined
export function openingWarning(piece,others){
  const zone=frontZone(piece),body=footprint(piece),r=roomAt(piece.x,piece.z)
  const rest=others.filter(i=>i!==piece&&!i.stored)
  if(zone&&r){
    const outside=zone.x<r.x-.003||zone.X>r.X+.003||zone.z<r.z-.003||zone.Z>r.Z+.003
    const fixed=[...radiators,...posts].some(a=>sameHeight(zone,a)&&overlaps(a,zone))
    if(outside||fixed||rest.some(i=>!movable(i)&&sameHeight(zone,i)&&overlaps(footprint(i),zone)))
      return `The ${zone.name} need${/doors|drawers/.test(zone.name)?'':'s'} ${Math.round(zone.depth*100)} cm in front to open fully.`
  }
  if(movable(piece))return ''
  const blocked=rest.map(frontZone).find(z=>z&&sameHeight(z,piece)&&overlaps(body,z))
  return blocked?`This keeps the ${blocked.name} from opening fully.`:''
}

// Search near the preferred location first, then try the other orientation.
// Spots that leave room for doors to open win over ones that do not.
export function freePosition(piece,room,items,preferred={},step=0){
  return search(piece,room,items,preferred,step,true)??search(piece,room,items,preferred,step,false)
}
function search(piece,room,items,preferred,step,roomy){
  const x=preferred.x??room.cx,z=preferred.z??room.cz
  if(piece.wall){
    const others=items.filter(i=>i!==piece)
    for(const wall of new Set([piece.wall,...sides])){
      const start=mounted(piece,room,x,z,step,wall)
      if(!start)continue
      const axis=alongX(wall)?'x':'z',delta=step||.01
      for(let n=0;n*delta<=Math.max(room.w,room.d)+delta;n++){
        for(const sign of [1,-1]){
          const v=start[axis]+sign*n*delta
          const p=mounted(piece,room,v,v,step,wall)
          const candidate={...piece,...p}
          if(!warning(candidate,others)&&!(roomy&&openingWarning(candidate,others)))return p
        }
      }
    }
    return null
  }
  const fits=pos=>!roomy||!openingWarning({...piece,...pos},items.filter(i=>i!==piece))
  const blocked=[...keepClear.filter(a=>sameHeight(piece,a)),...items.filter(i=>i!==piece&&!i.stored&&sameHeight(piece,i)).map(footprint)]
  const free=b=>!blocked.some(a=>overlaps(a,b))
  for(const rotation of [piece.rotation,(piece.rotation+90)%360]){
    const variant={...piece,rotation}
    const start=constrain(variant,room,x,z,step)
    if(!start)continue
    if(free(footprint({...variant,...start}))&&fits({...start,rotation}))return {...start,rotation}
    const half=footprint({...variant,x:0,z:0})
    const coordinates=(lo,hi,axis,offset,center)=>{
      const set=new Set([lo,hi,center])
      for(const b of blocked){
        for(const v of [b[axis]-offset-.04,b[axis.toUpperCase()]+offset+.04]){
          if(v>=lo&&v<=hi)set.add(clamp(snap(v,step),lo,hi))
        }
      }
      return set
    }
    const xs=coordinates(room.x+half.X,room.X-half.X,'x',half.X,start.x)
    const zs=coordinates(room.z+half.Z,room.Z-half.Z,'z',half.Z,start.z)
    let best=null,score=Infinity
    for(const a of xs)for(const b of zs){
      const dist=(x-a)**2+(z-b)**2
      if(dist<score&&free({x:a-half.X,z:b-half.Z,X:a+half.X,Z:b+half.Z})&&fits({x:a,z:b,rotation})){
        best={x:a,z:b,rotation};score=dist
      }
    }
    if(best)return best
  }
  return null
}

import {footprint,roomAt,openings,ceiling,windowSill,windowTop,doorTop,leaves,radiators,posts} from './apartment.js'
import {chairSize} from './layout.js'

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

// Search near the preferred location first, then try the other orientation.
export function freePosition(piece,room,items,preferred={},step=0){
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
          if(!warning(candidate,others))return p
        }
      }
    }
    return null
  }
  const blocked=[...keepClear.filter(a=>sameHeight(piece,a)),...items.filter(i=>i!==piece&&!i.stored&&sameHeight(piece,i)).map(footprint)]
  const free=b=>!blocked.some(a=>overlaps(a,b))
  for(const rotation of [piece.rotation,(piece.rotation+90)%360]){
    const variant={...piece,rotation}
    const start=constrain(variant,room,x,z,step)
    if(!start)continue
    if(free(footprint({...variant,...start})))return {...start,rotation}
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
      if(dist<score&&free({x:a-half.X,z:b-half.Z,X:a+half.X,Z:b+half.Z})){
        best={x:a,z:b,rotation};score=dist
      }
    }
    if(best)return best
  }
  return null
}

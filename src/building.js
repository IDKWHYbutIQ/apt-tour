import * as T from 'three'
import {rooms, walls, openings, ceiling, windowSill, windowTop, scale, width, depth} from './apartment.js'
import {initialLayout} from './layout.js'
import {backsplash} from './furniture.js'
import {finishBathroom} from './bathroom.js'
import {ceilingWood,rail,edge,wallFade,flooring} from './materials.js'
import {windowView} from './outside.js'
import {box,mat,plane,chrome,shadow} from './shapes.js'
const plaster=new T.MeshStandardMaterial({map:wallFade,color:'#fffefb'})
const sash='#f9f8f2', sill='#ebe7de', cut=mat('#696962'),outside='#e3ded4'
const floorEdge=new T.MeshBasicMaterial({map:edge,transparent:true,opacity:.66,depthWrite:false})
const base='#c1baad'
function wall(g,r,y,h,cap){
  const block=box(g,r.cx,y+h/2,r.cz,r.w,h,r.d,[plaster,plaster,cap?cut:mat(outside),mat(outside),plaster,plaster])
  if(cap)block.castShadow=false
}
function pane(g,r,height,walk){
  const {cx,cz,d,w,side}=r
  const bottom=windowSill(r)
  const top=walk?windowTop:height
  wall(g,r,0,bottom,false)
  box(g,cx,.046,cz,w+.023,.092,d+.023,sash)
  if(walk)wall(g,r,top,ceiling-top,false)
  box(g,cx,bottom,cz,w+.115,.05,d+.073,sill)
  const h=top-bottom
  if(h<.08)return
  const isLeft=side==='left'
  const middle=bottom+h/2
  const glass=windowView(r)
  const pane=box(g,cx+(isLeft?-.029:.029),middle,cz,.018,h,d,glass)
  pane.userData.glass=side;pane.castShadow=false
  for(const z of [-1,1])box(g,cx,middle,cz+z*(d/2-.028),.093,h,.06,sash)
  for(const y of [bottom+.041,top-.041])box(g,cx,y,cz,.092,.08,d,sash)
  if(d>.65)box(g,cx,middle,cz,.089,h,.065,sash)
  if(h>1.2)box(g,cx,top-.38,cz,.08,.048,d,sash)
  if(walk){
    box(g,cx+(isLeft?.06:-.06),middle,cz+.03,.045,.155,.018,chrome)
    if(cz>3.5)return
    const v=cx+(isLeft?1:-1)*(w/2+.065)
    box(g,v,.407,cz,.113,.52,d*.89,'#efeee9',.013)
    for(let i=0;i<d*.86;i+=.046)box(g,v+(isLeft?.055:-.055),.405,cz-d*.43+i,.022,.49,.032,sash,.006)
  }
}
function door(g,r,walk,H){
  const along=r.axis==='x',entry=r.type==='entry'
  const h=walk?2.1:H
  if(walk)wall(g,r,2.1,ceiling-2.1,false)
  box(g,r.cx,-.006,r.cz,r.w,.02,r.d,'#c9ac85')
  if(entry){
    box(g,r.cx,h/2,r.cz,r.w,h,.055,'#b79979')
    if(walk){
      box(g,r.cx,.98,r.cz-.064,r.w*.65,.033,.065,'#967c61')
      box(g,r.x+.16,1.053,r.cz-.063,.146,.028,.072,chrome)
    }
  }
  for(const s of [-1,1]){
    box(g,r.cx+(along?s*(r.w/2-.012):0),h/2,r.cz+(!along?s*(r.d/2-.012):0),along?.052:r.w+.054,h,along?r.d+.054:.052,sash)
  }
  if(walk)box(g,r.cx,h-.025,r.cz,r.w+.05,.067,r.d+.05,sash)
}
export function architecture(walk){
  const g=new T.Group()
  const height=s=>walk?ceiling:({back:1.75,inner:.89,front:.43,middle:1.28,left:1.75,right:1.75})[s]
  finishBathroom(g,height)
  for(const w of walls){
    wall(g,w,0,height(w.side),!walk)
    box(g,w.cx,.046,w.cz,w.w+.023,.092,w.d+.023,sash)
  }
  for(const a of openings){
    if(a.type==='window')pane(g,a,height(a.side),walk)
    else door(g,a,walk,height(a.side))
  }
  if(walk){
    // The backsplash belongs to the fitted wall, even after moving a base unit.
    for(const base of initialLayout()){
      if(['hutch','sink','hob','endCabinet'].includes(base.type))backsplash(g,base)
    }
    // Subtle shading at the vertical room corners.
    const soft=new T.MeshBasicMaterial({map:edge,transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide})
    for(const r of rooms){
      for(const x of [r.x,r.X])for(const z of [r.z,r.Z]){
        const sx=x===r.x?1:-1,sz=z===r.z?1:-1
        const reach=Math.min(.24,r.d*.14)
        for(const across of [true,false]){
          const p=plane(g,x+sx*(across?reach/2:.002),ceiling/2,z+sz*(across?.002:reach/2),ceiling,reach,soft)
          p.rotation.set(0,across?0:Math.PI/2,across?-sx*Math.PI/2:sz*Math.PI/2,'YXZ')
        }
      }
    }
    box(g,width/2,ceiling+.04,depth/2,width+1,.08,depth+.76,ceilingWood)
    for(const r of rooms){
      for(const s of [-1,1]){
        box(g,r.cx,ceiling-.024,r.cz+s*(r.d/2-.014),r.w,.048,.028,rail,.006)
        box(g,r.cx+s*(r.w/2-.014),ceiling-.024,r.cz,.028,.048,r.d,rail,.006)
      }
    }
  }
  return g
}
export function floors(){
  const g=new T.Group()
  for(const r of [...rooms,...walls,...openings]){
    box(g,r.cx,-.087,r.cz,r.w+.002,.16,r.d+.002,base)
    if(!r.id)continue
    const floor=plane(g,r.cx,0,r.cz,r.w,r.d,flooring(r))
    floor.userData.room=r
    for(const s of [-1,1]){
      plane(g,r.cx,.002,r.cz+s*(r.d/2-.19),r.w,.38,floorEdge,s===1?0:Math.PI)
      plane(g,r.cx+s*(r.w/2-.19),.002,r.cz,r.d,.38,floorEdge,s===1?Math.PI/2:-Math.PI/2)
    }
  }
  return g
}
export function grounding(){
  const g=new T.Group()
  // Main exterior rectangle and kitchen projection, in drawing units.
  for(const rect of [[245,124.5,514,273],[94.5,296,213,70]]){
    const [x,z,w,d]=rect.map(v=>v*scale)
    shadow(g,x+.07,z+.13,w*1.07,d*1.1,.23,-.202)
    shadow(g,x+.24,z+.32,w*1.12,d*1.22,.19,-.205)
  }
  return g
}

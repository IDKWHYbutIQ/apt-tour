import * as T from 'three'
import {rooms,roomAt,walls,openings,niche,ceiling,windowSill,windowTop,width,depth} from './apartment.js'
import {finishBathroom} from './bathroom.js'
import {fixtures} from './fixtures.js'
import {door} from './doors.js'
import {tileField} from './tiles.js'
import {panelling,rail,lightRail,edge,wallFade,flooring,whiteWall,darkWorktop} from './materials.js'
import {windowView} from './outside.js'
import {box,mat,plane,chrome,shadow} from './shapes.js'
const plaster=new T.MeshStandardMaterial({map:wallFade,color:'#fff8ef'})
const sash='#f9f8f2', sill='#d9d0bf', cut=mat('#696962'),outside='#e3ded4'
// Window profiles face X. Their returns read as thin shadow lines.
const profile=[mat(sash),mat(sash),...Array(4).fill(mat('#a5a49c'))]
const casing=[plaster,plaster,...Array(4).fill(mat('#b5b0a6'))]
const floorEdge=new T.MeshBasicMaterial({map:edge,transparent:true,opacity:.5,depthWrite:false})
const base='#c1baad'
function wall(g,r,y,h,cap){
  const block=box(g,r.cx,y+h/2,r.cz,r.w,h,r.d,[plaster,plaster,cap?cut:mat(outside),mat(outside),plaster,plaster])
  if(cap)block.castShadow=false
}
// A single casement set close to the inner face of the wall.
function pane(g,r,height,walk){
  const {cz,d}=r,left=r.side==='left',into=left?1:-1
  const bottom=windowSill(r),top=walk?windowTop(r):Math.min(windowTop(r),height)
  const inner=left?r.X:r.x,x=inner-into*.045
  wall(g,r,0,Math.min(bottom,height),false)
  if(walk)wall(g,r,top,ceiling-top,false)
  const h=top-bottom
  if(h<.12)return
  const middle=bottom+h/2
  const glass=windowView(r)
  const view=box(g,x-into*.012,middle,cz,.016,h-.2,d-.2,glass)
  view.userData.glass=r.side;view.castShadow=false
  // Outer frame, then the slightly raised sash with a dark gasket.
  const ring=(inset,wide,deep,offset,color)=>{
    const D=d-2*inset,H=h-2*inset,u=x+into*offset
    for(const s of [-1,1]){
      box(g,u,middle,cz+s*(D-wide)/2,deep,H,wide,color)
      box(g,u,middle+s*(H-wide)/2,cz,deep,wide,D-2*wide,color)
    }
  }
  // It reaches slightly into the masonry so no daylight shows around it.
  ring(-.012,.067,.085,0,profile)
  ring(.04,.07,.07,.022,profile)
  ring(.105,.006,.02,.012,'#4b4d4c')
  // Outer window ledge.
  box(g,left?r.x-.03:r.X+.03,bottom-.012,cz,.16,.02,d+.06,'#b9b8b2')
  if(r.ledge!==0){
    const reach=r.ledge??.14
    box(g,inner+into*(reach/2-.02),bottom-.018,cz,reach+.04,.034,d+.17,sill,.004)
  }
  if(!walk)return
  // The handle sits on the north stile, except in the bathroom.
  const z=cz+(r.frosted?1:-1)*(d/2-.075),hx=inner+into*.018
  box(g,hx,middle,z,.012,.07,.03,sash,.004)
  box(g,hx+into*.018,middle-.05,z,.014,.12,.018,r.frosted?chrome:sash,.006)
  for(const y of [bottom+.10,top-.10])box(g,hx,y,cz-(r.frosted?1:-1)*(d/2-.02),.018,.06,.016,'#c9c8c1',.004)
  // Papered roller shutter box above the frame.
  if(r.shutter)box(g,inner+into*.006,(top+r.shutter)/2+.01,cz,.012,r.shutter-top-.03,d+.03,casing)
}
export function architecture(walk){
  const g=new T.Group()
  const height=s=>walk?ceiling:({back:1.75,inner:.89,front:.43,middle:1.28,left:1.75,right:1.75})[s]
  finishBathroom(g,height)
  for(const w of walls)wall(g,w,0,height(w.side),!walk)
  for(const a of openings){
    if(a.type==='window')pane(g,a,height(a.side),walk)
    else{
      if(walk)wall(g,a,2,ceiling-2,false)
      door(g,a,walk,height(a.side))
    }
  }
  skirting(g)
  fixtures(g,walk,height)
  if(walk){
    // Kitchen tiles fill the gap between worktop and cupboards and end beside the hood.
    const k=rooms.find(r=>r.id==='kitchen')
    tileField(g,'back',k.z,k.x+.30,k.x+3.07,.84,1.72,whiteWall,k.x+.03,1.455)
    box(g,k.x+2.195,.862,k.z+.009,2.06,.034,.018,darkWorktop,.003)
    // Subtle shading at the vertical room corners.
    const soft=new T.MeshBasicMaterial({map:edge,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})
    for(const r of rooms){
      for(const x of [r.x,r.X])for(const z of [r.z,r.Z]){
        // The bathroom has tiles, casings and a niche in its corners.
        if(r.id==='bath')continue
        const sx=x===r.x?1:-1,sz=z===r.z?1:-1
        const reach=Math.min(.24,r.d*.14)
        for(const across of [true,false]){
          const p=plane(g,x+sx*(across?reach/2:.002),ceiling/2,z+sz*(across?.002:reach/2),ceiling,reach,soft)
          p.rotation.set(0,across?0:Math.PI/2,across?-sx*Math.PI/2:sz*Math.PI/2,'YXZ')
        }
      }
    }
    box(g,width/2,ceiling+.045,depth/2,width+1,.08,depth+.76,'#eceae3')
    for(const r of rooms){
      const wood=r.id!=='bath'
      const panel=box(g,r.cx,ceiling+.0025,r.cz,r.w,.005,r.d,wood?panelling(r):plaster)
      panel.castShadow=false
      if(!wood)continue
      for(const s of [-1,1]){
        box(g,r.cx,ceiling-.019,r.cz+s*(r.d/2-.011),r.w,.038,.022,rail,.006)
        box(g,r.cx+s*(r.w/2-.011),ceiling-.019,r.cz,.022,.038,r.d,rail,.006)
      }
    }
  }
  return g
}
// Brown wooden skirting along every wall except in the tiled bathroom.
function skirting(g){
  for(const r of rooms){
    if(r.id==='bath')continue
    const h=r.id==='kitchen'?.075:.058,m=r.id==='kitchen'?lightRail:rail
    for(const w of [...walls,...openings.filter(o=>o.type==='window')]){
      const x=Math.max(w.x,r.x),X=Math.min(w.X,r.X),z=Math.max(w.z,r.z),Z=Math.min(w.Z,r.Z)
      if(w.axis==='x'&&X-x>.02){
        if(Math.abs(w.Z-r.z)<.001)box(g,(x+X)/2,h/2,r.z+.007,X-x,h,.014,m)
        if(Math.abs(w.z-r.Z)<.001)box(g,(x+X)/2,h/2,r.Z-.007,X-x,h,.014,m)
      }
      if(w.axis==='z'&&Z-z>.02){
        if(Math.abs(w.X-r.x)<.001)box(g,r.x+.007,h/2,(z+Z)/2,.014,h,Z-z,m)
        if(Math.abs(w.x-r.X)<.001)box(g,r.X-.007,h/2,(z+Z)/2,.014,h,Z-z,m)
      }
    }
  }
}
export function floors(){
  const g=new T.Group()
  for(const r of [...rooms,...walls,...openings,niche]){
    box(g,r.cx,-.087,r.cz,r.w+.002,.16,r.d+.002,base)
    if(['door','entry'].includes(r.type)){
      // The two floors meet under the brass strip in the middle of the doorway.
      const x=r.axis==='x'
      for(const s of [-1,1]){
        const next=x?roomAt(r.cx,r.cz+s*(r.d/2+.01)):roomAt(r.cx+s*(r.w/2+.01),r.cz)
        if(!next)continue
        const w=x?r.w:r.w/2,d=x?r.d/2:r.d
        plane(g,r.cx+(x?0:s*w/2),.0005,r.cz+(x?s*d/2:0),w,d,flooring({id:next.id,w,d}))
      }
    }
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
  // Main exterior rectangle and the kitchen projection.
  for(const [x,z,w,d] of [[4.88,2.35,10.25,5.17],[1.83,5.62,4.13,1.38]]){
    shadow(g,x+.07,z+.13,w*1.07,d*1.1,.23,-.202)
    shadow(g,x+.24,z+.32,w*1.12,d*1.22,.19,-.205)
  }
  return g
}

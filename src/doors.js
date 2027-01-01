import * as T from 'three'
import {box,cyl,chrome} from './shapes.js'
import {doorTop,leaf} from './apartment.js'
import {reeded} from './materials.js'

const frame='#ece2ca',white='#f3efe3',bronze=new T.MeshStandardMaterial({color:'#57493c',roughness:.42,metalness:.4})
const brass=new T.MeshStandardMaterial({color:'#c9a04d',roughness:.35,metalness:.5})

function handle(g,x,side,entry){
  const metal=entry?bronze:chrome
  const z=side*.026
  if(entry)box(g,x,1.02,z,.045,.24,.012,metal,.005)
  else for(const y of [1.05,.97])cyl(g,x,y,z,.025,.009,metal).rotation.x=Math.PI/2
  cyl(g,x,1.05,z+side*.02,.009,.045,metal).rotation.x=Math.PI/2
  box(g,x-.052,1.05,z+side*.042,.12,.019,.016,metal,.007)
}
export function turnLeaf(group,o){
  const {dx,dz}=leaf(o)
  group.rotation.y=Math.atan2(-dz,dx)
}
// Leaves are built along +X from the hinge, then turned to the filmed angle.
export function door(g,o,walk,height){
  const top=walk?doorTop:Math.min(doorTop,height)
  const along=o.axis==='x',entry=o.type==='entry'
  const run=along?o.w:o.d,thick=along?o.d:o.w
  const unit=new T.Group()
  unit.position.set(o.cx,0,o.cz);unit.rotation.y=along?0:Math.PI/2
  g.add(unit)
  // Lining and the 7 cm cover frame on both faces.
  for(const s of [-1,1]){
    box(unit,s*(run/2-.008),top/2,0,.016,top,thick+.004,frame)
    for(const f of [-1,1])box(unit,s*(run/2+.033),(top+(walk?.07:0))/2,f*(thick/2+.007),.07,top+(walk?.07:0),.016,frame,.004)
  }
  if(walk){
    box(unit,0,top-.008,0,run,.016,thick+.004,frame)
    for(const f of [-1,1])box(unit,0,top+.035,f*(thick/2+.007),run+.066,.07,.016,frame,.004)
  }
  // Brass strip between the two floors.
  if(!entry)box(unit,0,.003,0,run,.007,.036,brass,.002)
  const {x,z,length}=leaf(o)
  const p=new T.Group()
  p.position.set(x,0,z);turnLeaf(p,o)
  if(!entry)p.userData={live:true,door:o}
  g.add(p)
  const w=length-.004,mid=w/2,h=top-.012
  if(o.glass){
    // Obscured glass between two 13 cm stiles, with a deeper bottom rail.
    for(const u of [.065,w-.065])box(p,u,h/2+.006,0,.13,h,.04,white,.004)
    const low=Math.min(.32,h)
    box(p,mid,low/2+.006,0,w-.26,low,.04,white,.003)
    if(walk){
      box(p,mid,h-.06,0,w-.26,.13,.04,white,.003)
      const pane=box(p,mid,(low+h-.12)/2,0,w-.26,h-.12-low,.006,reeded)
      pane.castShadow=false
    }
  }else box(p,mid,h/2+.006,0,w,h,.04,white,.004)
  if(walk){
    for(const s of [1,-1])handle(p,w-.055,s,entry)
    for(const y of [.24,1.74])cyl(p,.004,y,o.open>60?.022:-.022,.008,.075,chrome)
  }
}

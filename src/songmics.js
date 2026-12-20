import * as T from 'three'
import {box,cyl,mesh} from './shapes.js'

// SONGMICS RYG83H, black non-woven cover. Dimensions in metres, front at +Z.
const fabric=new T.MeshStandardMaterial({color:'#27282b',roughness:.97,side:T.DoubleSide})
const trim='#141517',frame='#68696a'
function cloth(g,x,y,z,w,h,angle=0){
  const panel=new T.PlaneGeometry(w,h,24,16)
  const p=panel.attributes.position
  for(let n=0;n<p.count;n++){
    const u=p.getX(n)/w+.5,v=p.getY(n)/h+.5
    p.setZ(n,.0027*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*
      (Math.sin(27*u+v)+.42*Math.cos(45*u-9*v)))
  }
  panel.computeVertexNormals()
  mesh(g,panel,fabric,x,y,z).rotation.y=angle
}
export function songmics(g){
  for(const s of [-1,1]){
    for(const z of [-.209,.209]){
      cyl(g,s*.359,.798,z,.008,1.575,frame)
      cyl(g,s*.359,.014,z,.013,.028,trim)
      box(g,s*.359,.099,z,.028,.038,.028,trim,.004)
    }
    cloth(g,s*.37,.84,0,.442,1.51,s*Math.PI/2)
    cloth(g,s*.341,.84,.221,.062,1.51)
    box(g,s*.31,.809,.222,.007,1.382,.006,'#626265')
    box(g,s*.37,.84,.22,.009,1.51,.009,trim,.002)
    box(g,s*.218,1.509,.206,.031,.106,.037,trim,.004)
  }
  cloth(g,0,.84,-.22,.74,1.51,Math.PI)
  box(g,0,1.594,0,.75,.012,.45,fabric,.005)
  for(const y of [.106,.39])box(g,0,y,0,.726,.018,.434,'#38393c',.005)
  box(g,0,.10,.22,.738,.05,.009,trim)
  cyl(g,0,1.462,0,.008,.72,frame).rotation.z=Math.PI/2
  cloth(g,0,1.551,.219,.62,.082)
  cyl(g,0,1.51,.191,.033,.617,'#343539').rotation.z=Math.PI/2
}

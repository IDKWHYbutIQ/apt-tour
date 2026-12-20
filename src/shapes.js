import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ao} from './materials.js'
const materials=new Map()
export function mat(color){
  if(color?.isMaterial)return color
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.72}))
  return materials.get(color)
}
export const chrome=new T.MeshStandardMaterial({color:'#b2bbbe',roughness:.25,metalness:.32})
export function mesh(parent,g,m,x,y,z){
  const o=new T.Mesh(g,Array.isArray(m)?m:mat(m))
  o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=true
  parent.add(o);return o
}
export function box(parent,x,y,z,w,h,d,m,r=0){
  return mesh(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function cyl(parent,x,y,z,r,h,m,bottom=r){
  return mesh(parent,new T.CylinderGeometry(r,bottom,h,32),m,x,y,z)
}
export function plane(parent,x,y,z,w,d,m,rot=0){
  const p=mesh(parent,new T.PlaneGeometry(w,d),m,x,y,z)
  p.rotation.order='YXZ';p.rotation.x=-Math.PI/2;p.rotation.y=rot
  p.castShadow=false;return p
}
export function shadow(parent,x,z,w,d,opacity=.39,y=.006){
  const p=plane(parent,x,y,z,w*1.48,d*1.48,new T.MeshBasicMaterial({map:ao,transparent:true,opacity,depthWrite:false}))
  p.receiveShadow=false;return p
}

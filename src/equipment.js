import * as T from 'three'
import {box,cyl,mesh} from './shapes.js'

// Standard black A3-mATX, front at +Z. One repeating texture for all vent panels.
const black='#212328'
let vent
function perforated(){
  if(vent)return vent
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ctx=c.getContext('2d')
  ctx.fillStyle='#414349';ctx.fillRect(0,0,256,256)
  ctx.fillStyle='#111318'
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    ctx.beginPath();ctx.arc(i*16+8,j*16+8,6,0,2*Math.PI);ctx.fill()
  }
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  vent=new T.MeshStandardMaterial({map,roughness:.63,metalness:.22})
  return vent
}
function grille(g,x,y,z,w,h){
  const geom=new T.PlaneGeometry(w,h)
  const uv=geom.attributes.uv
  for(let n=0;n<uv.count;n++)uv.setXY(n,uv.getX(n)*w/.052,uv.getY(n)*h/.052)
  return mesh(g,geom,perforated(),x,y,z)
}
export function danA3(g){
  for(const s of [-1,1])for(const t of [-1,1])
    box(g,s*.076,.00775,t*.18,.032,.0155,.042,'#141517',.004)
  box(g,0,.168,-.002,.193,.305,.439,black,.003)
  for(const side of [-1,1]){
    grille(g,side*.097,.171,-.002,.418,.277).rotation.y=side*Math.PI/2
  }
  grille(g,0,.3215,-.002,.173,.417).rotation.x=-Math.PI/2
  box(g,0,.182,.218,.193,.277,.007,'#303236',.002)
  box(g,0,.029,.218,.192,.026,.004,'#15171a')
  for(const x of [-.058,-.037])box(g,x,.029,.220,.014,.006,.002,'#395669')
  box(g,-.013,.029,.220,.009,.004,.002,'#686d73',.001)
  for(const x of [.009,.025,.065])cyl(g,x,.029,.22,x>.05?.007:.0025,.002,'#686c72').rotation.x=Math.PI/2
  grille(g,.039,.22,-.2215,.095,.154).rotation.y=Math.PI
  for(let n=0;n<4;n++)box(g,0,.048+n*.021,-.220,.151,.016,.002,'#3a3b40',.001)
}

const glass=new T.MeshStandardMaterial({color:'#162632',roughness:.21,metalness:.22,emissive:'#091826'})
export function monitor(g,{w,h,gap,d}){
  const panel=h-gap,mid=gap+panel/2
  box(g,0,.005,0,.18,.01,d,'#373b3e',.005)
  box(g,0,mid/2,-.073,.033,mid,.032,black,.006)
  box(g,0,mid,-.041,.095,.085,.05,'#36383b',.009)
  box(g,0,mid,0,w,panel,.043,black,.006).name='Screen'
  box(g,0,mid,.022,w-.014,panel-.014,.002,glass,.001)
  box(g,w/2-.022,gap+.003,.022,.005,.0015,.002,'#b7d4d0')
}

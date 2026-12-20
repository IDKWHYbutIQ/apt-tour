import * as T from 'three'
import {box,cyl,mesh,chrome} from './shapes.js'
import {sizes} from './layout.js'

const nylon='#202226',trim='#383b40',rubber='#141518'
const cloth=new T.MeshStandardMaterial({color:'#2d3035',roughness:.98})
let weave
function netting(){
  if(weave)return weave
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d')
  ctx.fillStyle='#414349';ctx.fillRect(0,0,64,64)
  for(let j=0;j<4;j++)for(let i=0;i<8;i++)ctx.clearRect(i*8+2,j*16+3,4,10)
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(16,19);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  weave=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.46,roughness:.91})
  return weave
}

function base(g,seat){
  for(let n=0;n<5;n++){
    const leg=new T.Group()
    leg.rotation.y=n*Math.PI*2/5
    g.add(leg)
    box(leg,0,.104,.166,.046,.032,.308,nylon,.012).rotation.x=.15
    cyl(leg,0,.076,.305,.021,.04,nylon)
    box(leg,0,.046,.311,.018,.044,.04,trim,.007)
    for(const s of [-1,1]){
      cyl(leg,s*.013,.027,.3155,.027,.016,rubber).rotation.z=Math.PI/2
      cyl(leg,s*.022,.027,.3155,.017,.003,trim).rotation.z=Math.PI/2
    }
  }
  cyl(g,0,.114,0,.052,.054,nylon)
  cyl(g,0,.162,0,.034,.15,nylon)
  cyl(g,0,.23,0,.031,.026,trim)
  cyl(g,0,(seat+.12)/2,0,.018,seat-.32,chrome)
  box(g,0,seat-.097,-.039,.18,.061,.215,nylon,.016)
  cyl(g,.15,seat-.102,-.043,.006,.18,chrome).rotation.z=Math.PI/2
  box(g,.231,seat-.103,-.041,.079,.016,.034,trim,.007)
}

// Bow the mesh around the body and curve it forward at the lumbar support.
function backrest(g){
  const cols=18,rows=28,net=new T.PlaneGeometry(1,1,cols,rows)
  const p=net.attributes.position
  const rim=[]
  for(let j=0;j<=rows;j++){
    const t=1-j/rows
    const width=.225+.018*Math.sin(Math.PI*t)-.022*Math.pow(2*t-1,12)
    const spine=-.234-.052*t+.056*Math.exp(-42*(t-.33)**2)
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1
      const y=-.06+.61*t+.018*Math.pow(u,8)*(1-2*t)
      p.setXYZ(j*(cols+1)+i,u*width,y,spine+.037*u*u)
    }
  }
  net.computeVertexNormals()
  mesh(g,net,netting(),0,0,0)
  const point=(i,j)=>rim.push(new T.Vector3().fromBufferAttribute(p,j*(cols+1)+i))
  for(let i=0;i<cols;i++)point(i,0)
  for(let j=0;j<rows;j++)point(cols,j)
  for(let i=cols;i>0;i--)point(i,rows)
  for(let j=rows;j>0;j--)point(0,j)
  mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),112,.015,8,true),nylon,0,0,0)
  box(g,0,.138,-.299,.069,.48,.045,nylon,.015).rotation.x=-.063
  box(g,0,-.083,-.18,.081,.038,.24,nylon,.014)
  for(const s of [-1,1]){
    box(g,.106*s,.283,-.278,.036,.32,.034,nylon,.012).rotation.z=-s*.75
  }
  box(g,0,.139,-.255,.084,.047,.101,trim,.01)
  box(g,0,.142,-.211,.305,.113,.044,cloth,.021)
}

export function officeChair(parent,{seat,head,extended,d}){
  // The inventory is centered on the full footprint, including the pulled-out pad.
  const g=new T.Group()
  g.position.z=-(d-sizes.obn61[2])/2
  parent.add(g)
  base(g,seat/100)
  const upper=new T.Group()
  upper.position.y=seat/100
  g.add(upper)
  box(upper,0,-.069,.01,.47,.035,.462,nylon,.017)
  box(upper,0,-.036,.01,.50,.072,.50,cloth,.035).name='Seat'
  backrest(upper)
  const top=.71+head/100
  box(upper,0,(top+.22)/2,-.321,.052,top-.38,.043,nylon,.01)
  cyl(upper,0,top-.082,-.297,.023,.114,trim).rotation.z=Math.PI/2
  box(upper,0,top-.075,-.267,.32,.136,.049,nylon,.024)
  box(upper,0,top-.07,-.239,.316,.14,.061,cloth,.03)
  const offset=extended ? .42 : 0
  for(const s of [-1,1]){
    box(upper,s*.215,-.078,-.07,.192,.032,.058,nylon,.01)
    box(upper,s*.305,.024,-.07,.035,.226,.069,nylon,.011)
    box(upper,s*.305,.161,-.07,.028,.098,.052,trim,.008)
    box(upper,s*.305,.219,-.018,.09,.04,.254,nylon,.019)
    box(upper,s*.305,.237,-.018,.088,.018,.25,trim,.009)
    cyl(upper,s*.129,-.113,.065+offset/2,.008,.18+offset,chrome).rotation.x=Math.PI/2
    box(upper,s*.129,-.097,.136,.03,.046,.09,nylon,.008)
  }
  const pad=box(upper,0,-.145,.155+offset,.36,.056,.21,cloth,.025)
  pad.name='Footrest'
}

import * as T from 'three'
import {box,cyl,mesh,shadow} from './shapes.js'

// JUMMICO B0BMG8XJ4W. Top dimensions and lift range are catalog dimensions.
// The smaller features and steel profiles are proportioned from the product image.
const enamel='#f3f5f6', trim='#d4d7da', foot='#333637', laminate='#fafafa'
const displays=new Map()
function readout(height){
  const value=Math.round(height*100)
  if(!displays.has(value)){
    const c=document.createElement('canvas')
    c.width=384;c.height=100
    const ctx=c.getContext('2d')
    ctx.fillStyle='#212424';ctx.fillRect(0,0,384,100)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold 49px monospace';ctx.fillStyle='#e3f7ff';ctx.fillText(value,47,51)
    ctx.font='bold 33px sans-serif'
    ;['M','+','−','1','2','◷'].forEach((label,i)=>{
      const x=117+i*48
      ctx.fillStyle='#101212';ctx.beginPath();ctx.arc(x,51,23,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='#404141';ctx.beginPath();ctx.arc(x,49,21,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='white';ctx.fillText(label,x,51)
    })
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    displays.set(value,new T.MeshBasicMaterial({map}))
  }
  return displays.get(value)
}
function top(g,h){
  const shape=new T.Shape()
  const a=.575,b=.275,r=.025
  shape.moveTo(-a,-.3)
  shape.lineTo(a,-.3);shape.absarc(a,-b,r,-Math.PI/2,0)
  shape.lineTo(.60,b);shape.absarc(a,b,r,0,Math.PI/2)
  shape.lineTo(-a,.3);shape.absarc(-a,b,r,Math.PI/2,Math.PI)
  shape.lineTo(-.60,-b);shape.absarc(-a,-b,r,Math.PI,1.5*Math.PI)
  const slab=new T.ExtrudeGeometry(shape,{depth:.021,bevelEnabled:false,curveSegments:8})
  slab.rotateX(-Math.PI/2)
  mesh(g,slab,[new T.MeshStandardMaterial({color:laminate}),new T.MeshStandardMaterial({color:'#e4e6e8'})],0,h-.021,0)
  for(const s of [-1,1]){
    box(g,s*.221,h-.01045,0,.00115,.02125,.6003,'#c9cbcd')
    cyl(g,s*.51,h+.0003,-.229,.0305,.001,'#a9abad')
    cyl(g,s*.51,h+.001,-.229,.029,.001,trim)
    cyl(g,s*.51,h+.0018,-.229,.026,.001,laminate)
    box(g,s*.51,h+.0024,-.247,.018,.0007,.008,'#93999b')
  }
}
function controls(g,h){
  const pad=new T.Group()
  pad.position.set(.428,h-.043,.293);pad.rotation.x=-.57;g.add(pad)
  box(g,.428,h-.028,.267,.119,.012,.061,foot,.003)
  box(pad,0,0,0,.126,.038,.019,'#262929',.005)
  mesh(pad,new T.PlaneGeometry(.119,.031),readout(h),0,0,.0096).castShadow=false
  box(pad,.063,0,0,.0015,.008,.014,'#999da1')
  box(pad,.064,0,0,.001,.005,.011,'#101317')
}
export function jummico(g,{h}){
  top(g,h);controls(g,h)
  const under=h-.021
  // The moving outer leg slides up over the stationary lower stage.
  for(const s of [-1,1]){
    const x=.49*s
    shadow(g,x,0,.092,.535,.46,.008)
    for(const z of [-.224,.224])cyl(g,x,.006,z,.023,.012,foot)
    box(g,x,.023,0,.076,.022,.536,enamel,.010)
    box(g,x,.318,0,.061,.57,.055,'#dedfe1',.004)
    const lower=under-.578
    box(g,x,lower+.27,0,.075,.54,.069,enamel,.005)
    box(g,x,lower,0,.076,.012,.07,trim,.003)
    box(g,x,under-.025,0,.087,.05,.106,enamel,.006)
    box(g,x,under-.011,0,.063,.022,.478,enamel,.005)
    for(const z of [-.20,.20])cyl(g,x,under-.023,z,.004,.002,'#8e9296')
  }
  box(g,0,under-.032,-.023,.94,.045,.045,trim,.003)
  box(g,.308,under-.035,.013,.193,.059,.079,enamel,.009)
  cyl(g,0,under-.052,.033,.007,.77,'#878a8b').rotation.z=Math.PI/2
  // White accessory hook on the right, shown empty.
  box(g,.563,under-.005,.133,.066,.01,.024,enamel,.003)
  box(g,.572,under-.039,.133,.009,.075,.024,enamel,.003)
  box(g,.585,under-.075,.133,.03,.008,.024,enamel,.002)
  box(g,.597,under-.067,.133,.006,.02,.024,enamel,.002)
}

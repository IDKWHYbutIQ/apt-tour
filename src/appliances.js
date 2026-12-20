import * as T from 'three'
import {box,cyl,mesh,chrome} from './shapes.js'
import {worktop,rail} from './materials.js'
import {roomById} from './apartment.js'

const white='#f4f4f1',dark='#34393b',gap='#74797a'
const glass=new T.MeshStandardMaterial({color:'#34434d',roughness:.16,metalness:.22})
function dial(g,x,y,z,r,depth,m){
  const o=cyl(g,x,y,z,r,depth,m)
  o.rotation.x=Math.PI/2
  return o
}
function timer(g,x,y,z){
  box(g,x,y,z,.125,.043,.005,dark,.003)
  const segments=['abcedf','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg']
  const led='#ff7044'
  for(const [number,left] of [[1,-.027],[3,.005],[0,.029]]){
    const offsets={a:[0,.012],b:[.007,.006],c:[.007,-.006],d:[0,-.012],e:[-.007,-.006],f:[-.007,.006],g:[0,0]}
    for(const segment of segments[number]){
      const [dx,dy]=offsets[segment]
      box(g,x+left+dx,y+dy,z+.003,dx?.002:.012,dx?.010:.002,.001,led)
    }
  }
  for(const s of [-1,1])box(g,x-.012,y+s*.004,z+.003,.002,.003,.001,led)
}
function housing(g,i,front){
  const r=roomById('kitchen')
  box(g,0,.427,-.024,.596,.832,.55,white,.009)
  box(g,0,.032,.221,.576,.06,.044,dark,.005)
  box(g,0,.835,-.018,.60,.030,.564,white,.005)
  box(g,0,.436,.251,.59,.757,.012,gap)
  if(front)box(g,0,.390,.258,.593,.656,.016,white,.004)
  // Fit a length of countertop only while the unit is under the window.
  if(Math.abs(i.x-.33)<.012&&i.z>r.z+.90&&i.z<r.Z-.88&&i.rotation%360===90&&
     Math.abs(i.w-.6)<.002&&Math.abs(i.h-.85)<.002&&Math.abs(i.d-.6)<.002){
    box(g,0,.88,-.002,.6,.055,.65,worktop,.004)
    box(g,0,.879,.321,.599,.052,.007,rail,.003)
  }
}
export function washingMachine(g,i){
  housing(g,i,true)
  box(g,0,.772,.261,.591,.099,.023,white,.006)
  box(g,-.186,.773,.274,.197,.082,.005,'#969895',.002)
  box(g,-.186,.773,.277,.193,.078,.005,white,.002)
  box(g,-.186,.753,.281,.125,.013,.004,'#7c807e',.002)
  for(let j=0;j<13;j++){
    const a=-2.3+j*4.6/12
    box(g,Math.sin(a)*.045,.772+Math.cos(a)*.044,.274,.003,.006,.003,gap).rotation.z=-a
  }
  dial(g,0,.772,.285,.031,.023,chrome)
  dial(g,0,.772,.298,.026,.004,white)
  box(g,0,.791,.3,.003,.012,.001,dark)
  timer(g,.158,.784,.275)
  for(let n=0;n<5;n++)dial(g,.101+n*.029,.742,.277,.007,.008,chrome)
  dial(g,.257,.773,.279,.017,.013,dark)
  dial(g,0,.416,.268,.203,.01,gap)
  dial(g,0,.416,.276,.199,.018,chrome)
  dial(g,0,.416,.286,.187,.014,white)
  dial(g,0,.416,.291,.158,.012,dark)
  dial(g,0,.416,.298,.139,.002,glass)
  for(const [angle,arc,rad,color] of [[.45,1.39,.118,'#879396'],[3.9,1.42,.123,'#586972'],[0,Math.PI*2,.142,'#242a2d']]){
    const o=mesh(g,new T.TorusGeometry(rad,.004,8,48,arc),color,0,.416,.3)
    o.rotation.z=angle
  }
  box(g,.18,.416,.294,.023,.093,.012,'#d7d9d8',.006)
  dial(g,.202,.144,.268,.052,.004,'#b4b8b9')
  dial(g,.202,.144,.271,.049,.004,white)
}
export function dishwasher(g,i){
  housing(g,i,false)
  box(g,0,.396,.267,.594,.652,.05,white,.007)
  box(g,0,.775,.268,.594,.098,.052,'#eaece8',.007)
  box(g,0,.763,.294,.205,.04,.008,dark,.004)
  box(g,0,.778,.298,.211,.014,.006,chrome,.003)
  timer(g,.19,.772,.295)
  dial(g,-.255,.779,.295,.016,.009,chrome)
  for(let n=0;n<4;n++){
    const x=-.211+n*.027
    dial(g,x,.766,.295,.008,.009,gap)
    dial(g,x,.790,.295,.003,.004,n===1?'#e37435':gap)
  }
  box(g,0,.086,.293,.534,.004,.002,'#d1d2cc')
}

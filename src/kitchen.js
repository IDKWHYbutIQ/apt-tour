import * as T from 'three'
import {box,cyl,chrome,mesh} from './shapes.js'
import {cream,darkWorktop,fridgeWood,reflection} from './materials.js'
import {worktopHeight as top} from './layout.js'

// Fitted kitchen as filmed: flat cream fronts, brown worktop and brown handle
// plates. Fronts face +Z and every unit is centred on its own footprint.
const carcass='#4b3a2b',plinth='#3a2a1f',black='#272523'
const bronze=new T.MeshStandardMaterial({color:'#8a6a3c',roughness:.38,metalness:.5})
const plateBrown=new T.MeshStandardMaterial({color:'#94692f',roughness:.42,metalness:.3})
const steel=new T.MeshStandardMaterial({color:'#b9bfbf',roughness:.27,metalness:.4,envMap:reflection,envMapIntensity:.7})
const ceramic=new T.MeshStandardMaterial({color:'#0c0d0f',roughness:.12,metalness:.1,envMap:reflection,envMapIntensity:.45})
const slab=.038

function tube(g,points,r,m){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(path,points.length*8,r,10),m,0,0,0)
}
function front(g,x,lo,hi,z,w){
  return box(g,x,(lo+hi)/2,z,w-.004,hi-lo-.004,.018,cream,.002)
}
// Recessed brown plate with a finger groove.
function plate(g,x,y,z){
  box(g,x,y,z+.010,.10,.040,.010,plateBrown,.003)
  box(g,x,y-.006,z+.0155,.084,.018,.002,'#3b260f')
}
// Slim curved handle.
function bow(g,x,y,z){
  tube(g,[[x-.056,y,z+.008],[x-.040,y-.002,z+.026],[x,y-.005,z+.031],[x+.040,y-.002,z+.026],[x+.056,y,z+.008]],.0045,bronze)
}
function counter(g,x,w,d){
  box(g,x,top-slab/2,0,w,slab,d,darkWorktop,.004)
}
function body(g,w,d,hi=top-slab){
  box(g,0,.05,-.045,w-.004,.10,d-.13,plinth)
  box(g,0,(.10+hi)/2,-.022,w-.004,hi-.10,d-.05,carcass)
}
function base(w,d){return d/2-.026}

export function cabinet(g,{w},d=.57){
  body(g,w,d)
  const z=base(w,d),s=w>.72?2:1
  for(let i=0;i<s;i++){
    const x=(i-(s-1)/2)*w/s
    front(g,x,.665,top-slab,z,w/s)
    front(g,x,.10,.665,z,w/s)
    plate(g,x+(s===2&&i?-1:1)*(w/s/2-.095),.615,z)
  }
  counter(g,0,w,d)
}
export function drawers(g,{w}){
  const d=.60,z=base(w,d)
  body(g,w,d)
  for(const [lo,hi] of [[.10,.335],[.335,.57],[.57,top-slab]]){
    front(g,0,lo,hi,z,w)
    plate(g,-.04,hi-.055,z)
  }
  counter(g,0,w,d)
  // Aluminium cover strip where two worktops meet.
  box(g,-w/2+.035,top+.001,0,.016,.003,d-.01,'#d8c89c')
}
// Worktop over the open corner between dishwasher and washing machine.
export function corner(g,{w}){
  const d=.57
  counter(g,0,w,d)
  box(g,0,top-slab-.03,-d/2+.012,w,.06,.02,carcass)
  box(g,-w/2+.012,(top-slab)/2,-.02,.018,top-slab,d-.05,carcass)
  box(g,w*-.115,top+.001,0,.016,.003,d-.01,'#c9cbc8')
}

const rounded=(x,z,w,d,r)=>{
  const s=new T.Path(),[a,b,c,e]=[x-w/2,x+w/2,-z-d/2,-z+d/2]
  s.moveTo(a+r,c);s.lineTo(b-r,c);s.absarc(b-r,c+r,r,-Math.PI/2,0)
  s.lineTo(b,e-r);s.absarc(b-r,e-r,r,0,Math.PI/2)
  s.lineTo(a+r,e);s.absarc(a+r,e-r,r,Math.PI/2,Math.PI)
  s.lineTo(a,c+r);s.absarc(a+r,c+r,r,Math.PI,Math.PI*1.5)
  return s
}
function sheet(g,outline,hole,depth,y,m){
  const shape=new T.Shape(outline.getPoints(12))
  shape.holes.push(new T.Path(hole.getPoints(12)))
  const o=mesh(g,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),m,0,y,0)
  o.rotation.x=-Math.PI/2
  return o
}
export function sink(g,{w}){
  const unit=new T.Group();g.add(unit);unit.scale.x=w
  const d=.60,z=base(1,d)
  box(unit,0,.05,-.045,.996,.10,d-.13,plinth)
  box(unit,0,.35,-.022,.996,.50,d-.05,carcass)
  for(const s of [-1,1])box(unit,s*.489,.70,-.022,.018,.21,d-.05,carcass)
  box(unit,0,.70,z-.016,.96,.21,.012,carcass)
  for(const s of [-1,1]){
    front(unit,s*.25,.10,top-slab,z,.5)
    bow(unit,s*.075,.725,z)
  }
  // Worktop with a cut-out, then the inset steel sink with its drainer.
  const bowl=[.165,.015,.30,.33]
  sheet(unit,rounded(0,0,1,d,.004),rounded(bowl[0],bowl[1],bowl[2]+.004,bowl[3]+.004,.09),slab,top-slab,darkWorktop)
  sheet(unit,rounded(-.04,.0,.75,.43,.05),rounded(...bowl,.09),.003,top,steel)
  const wall=(inset,y)=>rounded(bowl[0],bowl[1],bowl[2]-inset*2,bowl[3]-inset*2,.09-inset*.5).getSpacedPoints(64).map(p=>[p.x,y,-p.y])
  const rings=[wall(0,top+.003),wall(.004,top-.02),wall(.018,top-.12),wall(.05,top-.15)]
  const n=rings[0].length,vertices=rings.flat(2),faces=[]
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,a=(j-1)*n+i,b=(j-1)*n+k,c=j*n+i,e=j*n+k
    faces.push(a,b,e,e,c,a)
  }
  vertices.push(bowl[0],top-.152,bowl[1])
  for(let i=0;i<n;i++)faces.push((rings.length-1)*n+i,(rings.length-1)*n+(i+1)%n,rings.length*n)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(faces);geometry.computeVertexNormals()
  const inner=steel.clone();inner.side=T.DoubleSide
  mesh(unit,geometry,inner,0,0,0)
  cyl(unit,bowl[0],top-.149,bowl[1],.036,.004,chrome)
  cyl(unit,bowl[0],top-.146,bowl[1],.022,.003,'#50575a')
  for(let i=0;i<9;i++)box(unit,-.205,top+.0045,-.145+i*.036,.32,.004,.012,steel,.0018)
  // Swan-neck mixer behind the bowl.
  const x=.115,b=-.185
  cyl(unit,x,top+.026,b,.024,.05,chrome,.028)
  tube(unit,[[x,top+.04,b],[x,top+.15,b],[x,top+.222,b+.03],[x,top+.238,b+.075],[x,top+.215,b+.125],[x,top+.165,b+.14]],.0105,chrome)
  cyl(unit,x,top+.16,b+.14,.013,.022,chrome)
  for(const s of [-1,1]){
    cyl(unit,x+s*.038,top+.045,b,.012,.05,chrome).rotation.z=Math.PI/2
    cyl(unit,x+s*.068,top+.045,b,.021,.026,chrome).rotation.z=Math.PI/2
  }
}
export function stove(g){
  const d=.60,w=.60,z=d/2-.026
  body(g,w,d)
  counter(g,0,w,d)
  // Frameless glass hob let into the worktop.
  box(g,0,top+.0035,-.005,.575,.007,.505,ceramic,.003)
  const ring=new T.MeshBasicMaterial({color:'#34373a'})
  for(const [x,y,r] of [[-.145,.115,.105],[.145,.115,.075],[-.145,-.125,.075],[.145,-.125,.09]]){
    const o=mesh(g,new T.RingGeometry(r-.0015,r,56),ring,x,top+.0074,y)
    o.rotation.x=-Math.PI/2;o.castShadow=false
  }
  // Built-in oven, black from the control panel to the door.
  box(g,0,.745,z,.594,.115,.022,black,.003)
  for(let i=0;i<6;i++){
    const x=[-.235,-.165,.045,.115,.185,.25][i]
    cyl(g,x,.742,z+.024,.019,.03,'#2b2a29',.022).rotation.x=Math.PI/2
    box(g,x,.753,z+.040,.003,.014,.002,'#d9d5c8')
  }
  box(g,-.06,.745,z+.012,.085,.034,.003,'#0a0b0c',.002)
  box(g,0,.44,z,.594,.485,.024,black,.004)
  box(g,0,.41,z+.0125,.50,.36,.003,ceramic,.002)
  tube(g,[[-.235,.652,z+.012],[-.225,.652,z+.046],[0,.652,z+.050],[.225,.652,z+.046],[.235,.652,z+.012]],.009,'#2b2a29')
  front(g,0,.10,.195,z,w)
}
export function fridge(g){
  const w=.60,h=1.985,d=.57,z=d/2-.012
  for(const s of [-1,1])box(g,s*(w/2-.009),h/2,0,.018,h,d,fridgeWood)
  box(g,0,h-.009,0,w,.018,d,fridgeWood)
  box(g,0,h/2,-.02,w-.03,h-.03,d-.06,'#3b2f28')
  box(g,0,.05,d/2-.06,w-.036,.10,.018,plinth)
  // Freezer door, refrigerator door and the drawer below.
  for(const [lo,hi] of [[.10,.462],[.476,1.518],[1.530,1.962]])box(g,0,(lo+hi)/2,z,w-.042,hi-lo,.02,fridgeWood,.003)
  for(const y of [1.565,1.47])plate(g,.205,y,z)
  plate(g,0,.415,z)
}
export function upper(g,{w}){
  const h=.535,d=.37,n=w>.62?2:1,z=d/2-.010
  box(g,0,h/2,-.011,w-.003,h,d-.022,'#e2d4b6',.002)
  box(g,0,h/2,d/2-.021,w-.006,h-.006,.003,carcass)
  for(let i=0;i<n;i++)front(g,(i-(n-1)/2)*w/n,0,h,z,w/n)
  if(n===2)for(const s of [-1,1])bow(g,s*.075,.045,z)
  else plate(g,-w/2+.145,.065,z)
}
// Short cupboard above the black extractor. Its visor stands proud of the
// fronts, the cheeks below taper back towards the wall.
export function hood(g){
  const low=.232,h=.445,w=.60,d=.50,shift=-.065
  const shell=new T.MeshStandardMaterial({color:'#2c2522',roughness:.38})
  box(g,0,(low+h)/2,shift-.011,w-.003,h-low,.348,'#e2d4b6',.002)
  front(g,0,low,h,shift+.175,w)
  plate(g,0,low+.045,shift+.175)
  box(g,0,.185,-.005,w,.088,d-.01,shell,.006)
  box(g,0,.168,.2465,w-.03,.004,.004,'#161211')
  for(const s of [-1,1]){
    const cheek=new T.Shape()
    for(const [z,y] of [[-d/2,0],[-d/2,.15],[.242,.15],[.205,.085],[.190,0]])cheek.lineTo(z,y)
    const o=mesh(g,new T.ExtrudeGeometry(cheek,{depth:.018,bevelEnabled:false}),shell,s>0?w/2-.018:-w/2,0,0)
    // Profile X becomes +Z, extrusion runs along X.
    o.rotation.y=-Math.PI/2;o.scale.z=-1
  }
  box(g,0,.085,.150,w-.036,.10,.012,shell)
  box(g,0,.055,-.05,w-.036,.008,.38,'#6d6a63')
  // Two rocker switches on the right of the visor.
  for(const [x,l] of [[.165,.036],[.222,.022]])box(g,x,.196,.247,l,.014,.007,'#e9e4d2',.002)
}

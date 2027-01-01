import * as T from 'three'
import {box,cyl,chrome,mesh,mat} from './shapes.js'
import {roomById,openings,radiators,posts,niche,ceiling} from './apartment.js'
import {shelfWood} from './materials.js'

const enamel='#f0ecdc',plastic='#f2eee2',ivory='#e9dfbf',shade='#8b8a83',dark='#35332f'
// Fronts stay bright while the narrow returns read as shadow lines.
const shaded=[4,5].reduce((all,i)=>{all[i]=mat(enamel);return all},Array(6).fill(mat('#a9a79e')))
const angle={back:0,left:Math.PI/2,front:Math.PI,right:-Math.PI/2}
// Local frame of a wall: +X along it, +Z into the room, origin on the plaster.
export function onWall(g,r,wall,along){
  const o=new T.Group()
  const horizontal=wall==='back'||wall==='front'
  o.position.set(horizontal?along:wall==='left'?r.x:r.X,0,horizontal?(wall==='back'?r.z:r.Z):along)
  o.rotation.y=angle[wall];g.add(o)
  return o
}
function disc(g,x,y,z,r,depth,m){
  const o=cyl(g,x,y,z,r,depth,m);o.rotation.x=Math.PI/2
  return o
}
function radiator(g,r,limit){
  const horizontal=r.wall==='front'||r.wall==='back',length=horizontal?r.w:r.d,out=horizontal?r.d:r.w
  const o=new T.Group()
  o.position.set(r.wall==='left'?r.x:r.wall==='right'?r.X:r.cx,0,r.wall==='front'?r.Z:r.cz)
  o.rotation.y=angle[r.wall];g.add(o)
  const h=Math.min(r.h,limit-r.y),y=r.y+h/2,front=out-.012
  if(h<.1)return
  box(o,0,y,.035+(front-.035)/2,length,h,front-.035,'#cfcbbd',.004)
  const ribs=Math.round(length/(r.flat?.03:.041))
  for(let i=0;i<ribs;i++)box(o,(i+.5)*length/ribs-length/2,y,front,length/ribs*.6,h-.045,.012,shaded)
  // Louvred cover plate.
  box(o,0,r.y+h,(.03+front)/2,length+.006,.012,front-.022,enamel,.003)
  for(let i=0;i<5;i++)box(o,0,r.y+h+.007,.05+i*(front-.07)/5,length-.05,.002,.006,shade)
  // Thermostat at the upper corner, supply pipes at the lower one.
  const s=r.wall==='left'?1:-1,x=s*(length/2+.035)
  const valve=cyl(o,x+s*.02,r.y+h-.055,front*.6,.021,.075,r.flat||r.wall==='front'?ivory:dark);valve.rotation.z=Math.PI/2
  disc(o,x-s*.02,r.y+h-.055,front*.6-.03,.013,.06,chrome)
  for(const d of [.05,.10])cyl(o,s*(length/2-d),r.y/2,.06,.008,r.y,chrome)
}
function socket(o,x,y,n=1,m=plastic){
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)/2)*.071
    box(o,u,y,.005,n>1?.071:.081,.081,.011,m,.004)
    disc(o,u,y,.0115,.021,.003,'#d8d3c5')
    for(const s of [-1,1])disc(o,u+s*.0095,y,.0135,.0025,.001,dark)
  }
}
function rocker(o,x,y){
  box(o,x,y,.005,.081,.081,.011,plastic,.004)
  box(o,x,y+.002,.012,.056,.056,.006,'#faf7ee',.003)
}
function sockets(g){
  const [one,two,kitchen,bath,hall]=['one','two','kitchen','bath','hall'].map(roomById)
  let o=onWall(g,two,'back',two.x)
  socket(o,1.50,.32);socket(o,4.02,.32)
  socket(onWall(g,one,'right',.12),0,.14)
  o=onWall(g,kitchen,'back',kitchen.x)
  socket(o,.33,1.11,3);socket(o,1.80,1.10)
  socket(onWall(g,bath,'front',bath.x+.567),0,1.63)
  rocker(onWall(g,hall,'back',hall.x+.10),0,1.05)
}
function hall(g){
  const r=roomById('hall'),door=openings.find(o=>o.type==='entry').x
  // Painted service box above the entrance, touching the ceiling.
  let o=onWall(g,r,'front',door+.04)
  box(o,0,(2.035+ceiling)/2,.06,.29,ceiling-2.035,.12,'#d8d4c8',.004)
  box(o,0,(2.035+ceiling)/2,.121,.278,ceiling-2.05,.003,'#dedacf')
  rocker(onWall(g,r,'front',door-.17),0,1.55)
  // Entry phone with its curled cord.
  o=onWall(g,r,'front',door-.38)
  box(o,0,1.53,.018,.085,.215,.036,ivory,.01)
  box(o,-.005,1.53,.05,.048,.205,.03,ivory,.014)
  for(const y of [1.455,1.605])box(o,-.005,y,.052,.052,.05,.042,ivory,.014)
  const points=Array.from({length:70},(_,i)=>{
    const t=i/69,a=i*1.5
    return new T.Vector3(-.006+.028*Math.sin(t*Math.PI)+.006*Math.cos(a),1.43-.10*Math.sin(t*Math.PI),.03+.006*Math.sin(a))
  })
  const cord=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),140,.0022,5),new T.MeshStandardMaterial({color:'#d9cda8',roughness:.7}))
  o.add(cord)
}
function bathroom(g){
  const r=roomById('bath')
  // Sloping vent pipe between the boxed riser and the ceiling.
  const a=new T.Vector3(r.X-.29,2.07,r.Z-.115),b=new T.Vector3(r.X-.86,ceiling+.02,r.Z-.165)
  const pipe=cyl(g,...a.clone().add(b).multiplyScalar(.5).toArray(),.055,a.distanceTo(b),'#f1efe7')
  pipe.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
  const cap=mesh(g,new T.SphereGeometry(.055,24,16),'#f1efe7',...a.toArray())
  cap.castShadow=false
  // Slim pipe casing in the corner behind the tub.
  box(g,r.X-.042,(ceiling+.44)/2,r.z+.031,.083,ceiling-.44,.061,'#eceade',.006)
  box(g,r.X-.045,1.58,r.z+.034,.10,.05,.075,'#eceade',.004)
  let o=onWall(g,r,'front',r.x)
  // Local X points west on this wall.
  const rail=(x,X,y)=>{
    cyl(o,-(x+X)/2,y,.065,.008,X-x,chrome).rotation.z=Math.PI/2
    for(const u of [x,X]){disc(o,-u,y,.033,.008,.066,chrome);disc(o,-u,y,.006,.021,.012,chrome)}
  }
  rail(.47,1.07,1.33)
  // Paper holder with a flap.
  box(o,-1.27,.69,.012,.13,.03,.024,chrome,.004)
  box(o,-1.27,.665,.055,.135,.012,.09,chrome,.004)
  cyl(o,-1.27,.62,.06,.006,.13,chrome).rotation.z=Math.PI/2
  const hook=(p,x,y)=>{disc(p,x,y,.006,.014,.012,chrome);box(p,x,y-.012,.024,.009,.009,.036,chrome,.004)}
  hook(o,-.17,1.45);hook(o,-.93,1.45)
  o=onWall(g,r,'back',r.x)
  hook(o,.755,1.045)
  // Glass soap dish on a chrome bracket beside the basin.
  disc(o,.60,.79,.012,.028,.024,chrome)
  box(o,.615,.765,.085,.115,.012,.10,'#cfe0dd',.006)
  // Two oval stick-on hooks on the tiled pier.
  o=onWall(g,r,'left',r.z)
  for(const [z,y] of [[.415,1.35],[.268,1.21]]){
    const oval=disc(o,-z,y,.0115,.026,.011,'#f7f4ec');oval.scale.z=1.6
    box(o,-z,y-.03,.021,.012,.018,.014,'#f7f4ec',.004)
  }
}
// Pine shelf set into the wall between the tiled pier and the corner.
function shelf(g){
  const depth=niche.w-.012,x=niche.x+depth/2+.004,lo=.77,hi=1.64
  for(const z of [niche.z+.018,niche.Z-.018])box(g,x,(lo+hi)/2,z,depth,hi-lo,.016,shelfWood)
  box(g,niche.x+.006,(lo+hi)/2,niche.cz,.006,hi-lo,niche.d-.04,shelfWood)
  box(g,niche.x+.004,lo/2,niche.cz,.006,lo,niche.d,'#4a3a2c')
  for(const y of [lo,.97,1.17,1.30,1.46,hi])box(g,x,y,niche.cz,depth,.016,niche.d-.036,shelfWood)
}
export function fixtures(g,walk,height){
  for(const r of radiators)radiator(g,r,walk?ceiling:height(r.wall))
  for(const p of posts){
    const h=walk?ceiling:height('right')
    box(g,p.cx,h/2,p.cz,p.w,h,p.d,'#f6f2ea')
  }
  if(!walk)return
  sockets(g);hall(g);bathroom(g);shelf(g)
  // Smoke detector in Zimmer 2.
  const r=roomById('two')
  cyl(g,r.x+1.37,ceiling-.018,1.40,.05,.036,'#f2f1ea',.044)
  cyl(g,r.x+1.37,ceiling-.038,1.40,.018,.006,'#dcdad2')
}

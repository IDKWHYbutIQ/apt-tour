import {survey,solve} from './survey.js'

// World coordinates in metres. X runs east from the inner face of the west
// facade, Z runs south from the inner face of the north wall, Y is height.
// The dimensions come from a video survey (see README, Measurements) that was
// adjusted together with the floor plan and the advertised 49 m².
export const listedArea=49
export const size=solve(survey.measured)
export const measuredOnSite=Object.keys(survey.measured).length>0
export const ceiling=size.ceiling
// Lines along the inner wall faces that the rooms share.
function axes(v){
  const two=v.oneX+v.oneTwo,north=v.bedroomZ,mid=north+.155
  const hallX=v.kitchenX+v.kitchenHall,hallEnd=hallX+v.hallX
  return {west:v.oneX,two,north,mid,hallX,hallEnd,bathX:hallEnd+v.hallBath,
    kitchenX:v.kitchenX,kitchenZ:mid+v.kitchenZ,hallZ:mid+v.hallZ,width:two+v.twoX}
}
const {west,two,north,mid,hallX,hallEnd,bathX,kitchenX,kitchenZ,hallZ,width:width_}=axes(size)
export const width=width_,depth=kitchenZ
const room=(id,name,icon,x,z,X,Z)=>({id,name,icon,x,z,X,Z,w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2,area:(X-x)*(Z-z)})
function layoutRooms(a){
  return [
    room('one','Zimmer 1','bed',0,0,a.west,a.north),
    room('two','Zimmer 2','bed',a.two,0,a.width,a.north),
    room('kitchen','Küche','cooking-pot',0,a.mid,a.kitchenX,a.kitchenZ),
    room('bath','Bad','bath',a.bathX,a.mid,a.width,a.hallZ),
    room('hall','Flur','door-open',a.hallX,a.mid,a.hallEnd,a.hallZ)
  ]
}
export const rooms=layoutRooms(axes(size))
// The rooms another survey would give, to carry saved furniture over.
export const roomsFor=measured=>layoutRooms(axes(solve(measured)))
const totalArea=rooms.reduce((n,r)=>n+r.area,0)
export const shownArea=measuredOnSite?totalArea.toFixed(1):String(listedArea)
export const roomById = id=>rooms.find(r=>r.id===id)
export const roomAt = (x,z)=>rooms.find(r=>x>=r.x&&x<=r.X&&z>=r.z&&z<=r.Z)

// Outlines traced from the floor plan photo before the video survey. Only used
// to carry furniture over from layouts saved with the earlier geometry.
export function legacyRooms(area){
  const trace={one:[0,0,262,168],two:[271,0,490,168],kitchen:[0,176,194,321],bath:[367,176,490,251],hall:[201,176,359,251]}
  const total=Object.values(trace).reduce((n,[x,z,X,Z])=>n+(X-x)*(Z-z),0),scale=Math.sqrt(area/total)
  return Object.entries(trace).map(([id,box])=>room(id,'','',...box.map(v=>v*scale)))
}

// Each segment is [xmin,zmin,xmax,zmax]. Openings replace the entire
// corresponding segment so collisions, rendering and the plan stay in sync.
export const walls=[],openings=[]
function run(axis,a,b,lo,hi,side,gaps=[]){
  const piece=(u,v,detail)=>{
    const [x,z,X,Z]=axis==='x'?[u,a,v,b]:[a,u,b,v]
    ;(detail?openings:walls).push({x,z,X,Z,axis,side,type:'wall',w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2,...detail})
  }
  for(const [u,v,detail] of gaps){ if(u>lo)piece(lo,u);piece(u,v,detail);lo=v }
  if(lo<hi)piece(lo,hi)
}
const pane=(sill,top,detail)=>({type:'window',sill,top,...detail})
// A leaf turns about hinge from its closed direction toward swing by open degrees.
const door=(hinge,closed,swing,open,detail)=>({type:'door',hinge,closed,swing,open,...detail})
export const doorTop=2.0
run('x',-.24,0,-.24,width+.24,'back')
run('z',-.24,0,0,kitchenZ,'left',[
  [size.windowZ,size.windowZ+size.windowW,pane(size.windowSill,size.windowTop,{shutter:size.windowTop+.15})],
  [mid+.463,mid+1.402,pane(.97,1.99,{shutter:2.19,ledge:.07})]])
run('z',width,width+.24,0,hallZ,'right',[
  [1.98,2.95,pane(.97,2.04,{shutter:2.19})],
  [mid+.148,mid+1.109,pane(1.25,2.10,{frosted:true,ledge:0})]])
run('x',kitchenZ,kitchenZ+.19,-.24,hallX,'front')
run('z',kitchenX,hallX,mid,kitchenZ,'inner',[
  // The leaf stops against the end of the worktop.
  [mid+.4,mid+1.18,door([kitchenX,mid+.4],[0,1],[-1,0],66,{glass:true})]])
run('x',hallZ,hallZ+.19,hallX,width+.24,'front',[[hallEnd-1.003,hallEnd-.143,{...door([hallEnd-.143,hallZ],[-1,0],[0,-1],0),type:'entry'}]])
// The bathroom wall is hollowed out beside the washbasin for a narrow shelf.
export const niche={x:hallEnd+.035,X:bathX,z:mid,Z:mid+.236,w:bathX-hallEnd-.035,d:.236,cx:(hallEnd+.035+bathX)/2,cz:mid+.118}
run('z',hallEnd,niche.x,mid,niche.Z,'inner')
run('z',hallEnd,bathX,niche.Z,hallZ,'inner',[[hallZ-.762,hallZ-.072,door([bathX,hallZ-.072],[0,-1],[1,0],84)]])
const doorOne=Math.min(hallX+.21,west-.86),doorTwo=two+size.doorX
run('x',north,mid,0,width,'inner',[
  [doorOne,doorOne+.8,door([doorOne+.8,north],[-1,0],[0,-1],90,{glass:true})],
  [doorTwo,doorTwo+size.doorW,door([doorTwo,north],[1,0],[0,-1],90)]])
run('z',west,two,0,north,'middle')
export const windowSill=o=>o.sill
export const windowTop=o=>o.top

const rect=(x,z,X,Z,detail)=>({x,z,X,Z,w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2,...detail})
// Panel radiators. y is the lower edge, wall the side they hang on.
export const radiators=[
  rect(0,size.windowZ+.07,.135,size.windowZ+.89,{type:'radiator',wall:'left',y:.13,h:.655}),
  rect(width-.135,2.05,width,2.87,{type:'radiator',wall:'right',y:.13,h:.655}),
  rect(kitchenX-.13,kitchenZ-.74,kitchenX,kitchenZ-.10,{type:'radiator',wall:'right',y:.12,h:.845,flat:true}),
  rect(bathX+.29,hallZ-.10,bathX+1.10,hallZ,{type:'radiator',wall:'front',y:.20,h:.62})
]
// Boxed riser pipes that reach the ceiling.
export const posts=[
  rect(two,0,two+.094,.094,{type:'post',y:0,h:ceiling}),
  rect(width-.254,hallZ-.21,width,hallZ,{type:'post',y:0,h:ceiling})
]
// Filmed lamp positions as a fraction of each room.
export const lamps=Object.fromEntries(Object.entries({
  one:[.495,.522],two:[.521,.459],kitchen:[.437,.447],bath:[.493,.488],hall:[.466,.556]
}).map(([id,[x,z]])=>{
  const r=roomById(id)
  return [id,[r.x+x*r.w,r.z+z*r.d]]
}))

export function leaf(o){
  const a=o.open*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const dx=o.closed[0]*c+o.swing[0]*s,dz=o.closed[1]*c+o.swing[1]*s
  const length=Math.max(o.w*(o.axis==='x'),o.d*(o.axis==='z'))+.03
  return {x:o.hinge[0],z:o.hinge[1],dx,dz,length}
}
// Short pieces follow an open leaf closely, including the angled kitchen door.
function segments(o,open=o.open){
  const {x,z,dx,dz,length}=leaf({...o,open}),step=length/8
  return Array.from({length:8},(_,i)=>{
    const [a,b]=[x+dx*i*step,x+dx*(i+1)*step],[c,d]=[z+dz*i*step,z+dz*(i+1)*step]
    return rect(Math.min(a,b),Math.min(c,d),Math.max(a,b),Math.max(c,d),{type:'leaf',y:0,h:doorTop})
  })
}
export const doors=openings.filter(o=>o.type==='door')
// Furniture should stay clear of the filmed, open position.
export const leaves=doors.flatMap(o=>segments(o))
let swung=leaves
// True if somebody standing at x, z is in the way of a door turning to an angle.
export function inSwing(o,open,x,z,radius=.2){
  for(let i=0;i<=8;i++)if(segments(o,o.open+(open-o.open)*i/8).some(r=>away(r,x,z)<radius))return true
  return false
}
export function turnDoor(o,open){
  o.open=open
  swung=doors.flatMap(d=>segments(d))
}
export const inside=(x,z,r)=> x>=r.x&&x<=r.X&&z>=r.z&&z<=r.Z
export function footprint({x,z,w,d,rotation=0}){
  const a=rotation*Math.PI/180
  const dx=(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*d)/2
  const dz=(Math.abs(Math.cos(a))*d+Math.abs(Math.sin(a))*w)/2
  return {x:x-dx,X:x+dx,z:z-dz,Z:z+dz}
}
export const obstacles=[...walls,...openings.filter(o=>o.type!=='door')]
const solid=[...obstacles,...radiators,...posts]
const away=(r,x,z)=>Math.hypot(x-Math.max(r.x,Math.min(x,r.X)),z-Math.max(r.z,Math.min(z,r.Z)))
export function passable(x,z,items=[],radius=.18){
  const intersects=r=>away(r,x,z)<radius
  return (roomAt(x,z)||openings.some(o=>o.type==='door'&&inside(x,z,o))) &&
    !solid.some(intersects)&&!swung.some(intersects)&&!items.some(i=>(i.y??0)<1.8&&(i.y??0)+i.h>.06&&intersects(footprint(i)))
}
export function spawnPoint(room,items){
  const spots=[]
  for(let i=0;i<room.w;i+=.12)for(let j=0;j<room.d;j+=.12){
    const x=room.x+i,z=room.z+j
    if(passable(x,z,items,.22))spots.push({x,z,score:Math.hypot(x-room.cx,z-room.cz)})
  }
  return spots.sort((a,b)=>a.score-b.score)[0]
}

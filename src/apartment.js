// World coordinates in metres. X runs east from the inner face of the west
// facade, Z runs south from the inner face of the north wall, Y is height.
// The dimensions come from a video survey (see README, Measurements) that was
// adjusted together with the floor plan and the advertised 49 m².
export const listedArea=49
export const ceiling=2.38
const west=5.112,two=5.282,width_=9.769      // Zimmer 1 | Zimmer 2 | east facade
const north=3.18,mid=3.335                   // bedrooms | hall side of that wall
const kitchenX=3.75,hallX=3.89,hallEnd=7.283,bathX=7.438
const kitchenZ=6.12,hallZ=4.738
export const width=width_,depth=kitchenZ
const room=(id,name,icon,x,z,X,Z)=>({id,name,icon,x,z,X,Z,w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2,area:(X-x)*(Z-z)})
export const rooms=[
  room('one','Zimmer 1','bed',0,0,west,north),
  room('two','Zimmer 2','bed',two,0,width,north),
  room('kitchen','Küche','cooking-pot',0,mid,kitchenX,kitchenZ),
  room('bath','Bad','bath',bathX,mid,width,hallZ),
  room('hall','Flur','door-open',hallX,mid,hallEnd,hallZ)
]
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
  [1.78,2.75,pane(.97,2.04,{shutter:2.19})],
  [mid+.463,mid+1.402,pane(.97,1.99,{shutter:2.19,ledge:.07})]])
run('z',width,width+.24,0,hallZ,'right',[
  [1.98,2.95,pane(.97,2.04,{shutter:2.19})],
  [mid+.148,mid+1.109,pane(1.25,2.10,{frosted:true,ledge:0})]])
run('x',kitchenZ,kitchenZ+.19,-.24,hallX,'front')
run('z',kitchenX,hallX,mid,kitchenZ,'inner',[
  // The leaf stops against the end of the worktop.
  [3.735,4.515,door([kitchenX,3.735],[0,1],[-1,0],66,{glass:true})]])
run('x',hallZ,hallZ+.19,hallX,width+.24,'front',[[6.28,7.14,{...door([7.14,hallZ],[-1,0],[0,-1],0),type:'entry'}]])
// The bathroom wall is hollowed out beside the washbasin for a narrow shelf.
export const niche={x:hallEnd+.035,X:bathX,z:mid,Z:mid+.236,w:bathX-hallEnd-.035,d:.236,cx:(hallEnd+.035+bathX)/2,cz:mid+.118}
run('z',hallEnd,niche.x,mid,niche.Z,'inner')
run('z',hallEnd,bathX,niche.Z,hallZ,'inner',[[3.976,4.666,door([bathX,4.666],[0,-1],[1,0],84)]])
run('x',north,mid,0,width,'inner',[
  [4.10,4.90,door([4.90,north],[-1,0],[0,-1],90,{glass:true})],
  [5.86,6.66,door([5.86,north],[1,0],[0,-1],90)]])
run('z',west,two,0,north,'middle')
export const windowSill=o=>o.sill
export const windowTop=o=>o.top

const rect=(x,z,X,Z,detail)=>({x,z,X,Z,w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2,...detail})
// Panel radiators. y is the lower edge, wall the side they hang on.
export const radiators=[
  rect(0,1.85,.135,2.67,{type:'radiator',wall:'left',y:.13,h:.655}),
  rect(width-.135,2.05,width,2.87,{type:'radiator',wall:'right',y:.13,h:.655}),
  rect(kitchenX-.13,5.38,kitchenX,6.02,{type:'radiator',wall:'right',y:.12,h:.845,flat:true}),
  rect(bathX+.29,hallZ-.10,bathX+1.10,hallZ,{type:'radiator',wall:'front',y:.20,h:.62})
]
// Boxed riser pipes that reach the ceiling.
export const posts=[
  rect(two,0,two+.094,.094,{type:'post',y:0,h:ceiling}),
  rect(width-.254,hallZ-.21,width,hallZ,{type:'post',y:0,h:ceiling})
]
export const lamps={one:[2.53,1.66],two:[7.62,1.46],kitchen:[1.64,mid+1.244],bath:[bathX+1.15,mid+.685],hall:[hallX+1.58,mid+.78]}

export function leaf(o){
  const a=o.open*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const dx=o.closed[0]*c+o.swing[0]*s,dz=o.closed[1]*c+o.swing[1]*s
  const length=Math.max(o.w*(o.axis==='x'),o.d*(o.axis==='z'))+.03
  return {x:o.hinge[0],z:o.hinge[1],dx,dz,length}
}
// Short pieces follow an open leaf closely, including the angled kitchen door.
export const leaves=openings.filter(o=>o.type==='door').flatMap(o=>{
  const {x,z,dx,dz,length}=leaf(o),step=length/8
  return Array.from({length:8},(_,i)=>{
    const [a,b]=[x+dx*i*step,x+dx*(i+1)*step],[c,d]=[z+dz*i*step,z+dz*(i+1)*step]
    return rect(Math.min(a,b),Math.min(c,d),Math.max(a,b),Math.max(c,d),{type:'leaf',y:0,h:doorTop})
  })
})
export const inside=(x,z,r)=> x>=r.x&&x<=r.X&&z>=r.z&&z<=r.Z
export function footprint({x,z,w,d,rotation=0}){
  const a=rotation*Math.PI/180
  const dx=(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*d)/2
  const dz=(Math.abs(Math.cos(a))*d+Math.abs(Math.sin(a))*w)/2
  return {x:x-dx,X:x+dx,z:z-dz,Z:z+dz}
}
export const obstacles=[...walls,...openings.filter(o=>o.type!=='door')]
const solid=[...obstacles,...radiators,...posts,...leaves]
export function passable(x,z,items=[],radius=.18){
  const intersects=r=> Math.hypot(x-Math.max(r.x,Math.min(x,r.X)),z-Math.max(r.z,Math.min(z,r.Z)))<radius
  return (roomAt(x,z)||openings.some(o=>o.type==='door'&&inside(x,z,o))) &&
    !solid.some(intersects)&&!items.some(i=>(i.y??0)<1.8&&(i.y??0)+i.h>.06&&intersects(footprint(i)))
}
export function spawnPoint(room,items){
  const spots=[]
  for(let i=0;i<room.w;i+=.12)for(let j=0;j<room.d;j+=.12){
    const x=room.x+i,z=room.z+j
    if(passable(x,z,items,.22))spots.push({x,z,score:Math.hypot(x-room.cx,z-room.cz)})
  }
  return spots.sort((a,b)=>a.score-b.score)[0]
}

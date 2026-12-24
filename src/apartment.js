// Plan coordinates in rectified drawing units. X goes down the original
// image (east, toward the Zimmer 2 window) and Z goes left (south).
// Rooms are measured to the inside faces of walls.
export const listedArea = 49
export const ceiling = 2.6
export const bathSill=1.19
export const windowTop=2.28
export const windowSill=o=>o.side==='right'&&o.cz>roomById('bath').z?bathSill:.83
const trace = [
  ['one','Zimmer 1','bed',0,0,262,168],
  ['two','Zimmer 2','bed',271,0,490,168],
  ['kitchen','Küche','cooking-pot',0,176,194,321],
  ['bath','Bad','bath',367,176,490,251],
  ['hall','Flur','door-open',201,176,359,251]
]
const tracedArea=trace.reduce((n,[,,,x,z,X,Z])=>n+(X-x)*(Z-z),0)
const scaleForArea=area=>Math.sqrt(area/tracedArea)
export const scale = scaleForArea(listedArea)
export const roomsForArea = area=>trace.map(([id,name,icon,a,b,c,d])=>{
  const [x,z,X,Z]=[a,b,c,d].map(v=>v*scaleForArea(area))
  return {id,name,icon,x,z,X,Z,w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2,area:(X-x)*(Z-z)}
})
export const rooms = roomsForArea(listedArea)
export const roomById = id=>rooms.find(r=>r.id===id)
export const roomAt = (x,z)=>rooms.find(r=>x>=r.x&&x<=r.X&&z>=r.z&&z<=r.Z)
export const width=490*scale, depth=321*scale
// Each segment is [xmin,zmin,xmax,zmax]. Openings replace the entire
// corresponding segment so collisions, rendering and the plan stay in sync.
export const walls=[],openings=[]
function run(axis,a,b,lo,hi,side,gaps=[]){
  const piece=(u,v,type='wall')=>{
    let [x,z,X,Z]=(axis==='x'?[u,a,v,b]:[a,u,b,v]).map(t=>t*scale)
    ;(type==='wall'?walls:openings).push({x,z,X,Z,axis,side,type,w:X-x,d:Z-z,cx:(x+X)/2,cz:(z+Z)/2})
  }
  for(const [u,v,type] of gaps){ if(u>lo)piece(lo,u);piece(u,v,type);lo=v }
  if(lo<hi)piece(lo,hi)
}
run('x',-12,0,-12,502,'back')
run('z',-12,0,0,321,'left',[[97,156,'window'],[213,268,'window']])
run('z',490,502,0,251,'right',[[101,158,'window'],[181,225,'window']])
run('x',321,331,-12,201,'front')
run('z',194,201,176,321,'inner',[[198,240,'door']])
run('x',251,261,201,502,'front',[[305,347,'entry']])
run('z',359,367,176,251,'inner',[[210,248,'door']])
run('x',168,176,0,490,'inner',[[215,255,'door'],[286,326,'door']])
run('z',262,271,0,168,'middle')
export const inside=(x,z,r)=> x>=r.x&&x<=r.X&&z>=r.z&&z<=r.Z
export function footprint({x,z,w,d,rotation=0}){
  const a=rotation*Math.PI/180
  const dx=(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*d)/2
  const dz=(Math.abs(Math.cos(a))*d+Math.abs(Math.sin(a))*w)/2
  return {x:x-dx,X:x+dx,z:z-dz,Z:z+dz}
}
export const obstacles=[...walls,...openings.filter(o=>o.type!=='door')]
export function passable(x,z,items=[],radius=.18){
  const intersects=r=> Math.hypot(x-Math.max(r.x,Math.min(x,r.X)),z-Math.max(r.z,Math.min(z,r.Z)))<radius
  return (roomAt(x,z)||openings.some(o=>o.type==='door'&&inside(x,z,o))) &&
    !obstacles.some(intersects)&&!items.some(i=>(i.y??0)<1.8&&(i.y??0)+i.h>.06&&intersects(footprint(i)))
}
export function spawnPoint(room,items){
  const spots=[]
  for(let i=0;i<room.w;i+=.12)for(let j=0;j<room.d;j+=.12){
    const x=room.x+i,z=room.z+j
    if(passable(x,z,items,.22))spots.push({x,z,score:Math.hypot(x-room.cx,z-room.cz)})
  }
  return spots.sort((a,b)=>a.score-b.score)[0]
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms,roomAt,openings,obstacles,passable,spawnPoint,footprint,leaf} from '../src/apartment.js'
import {initialLayout} from '../src/layout.js'
import {placed,freePosition,constrain,warning} from '../src/placement.js'
const pieces=placed(initialLayout())
test('Five inside areas match the survey and the advertised total',()=>{
  assert.equal(rooms.length,5)
  assert.ok(Math.abs(rooms.reduce((s,r)=>s+r.area,0)-49)<.01)
  const measured={one:[5.16,3.25,.18,.12],two:[4.52,3.11,.15,.08],kitchen:[3.746,2.779,.045,.026],bath:[2.29,1.383,.07,.03]}
  for(const [id,[w,d,dw,dd]] of Object.entries(measured)){
    const r=rooms.find(r=>r.id===id)
    assert.ok(Math.abs(r.w-w)<=dw&&Math.abs(r.d-d)<=dd,id)
  }
})
test('All pieces fit, with only the JUMMICO desk as loose furniture',()=>{
  const where={jummico:'one',coatRack:'hall'}
  for(const i of pieces){
    const r=roomAt(i.x,i.z)
    if(where[i.type])assert.equal(r.id,where[i.type])
    else assert.ok(['kitchen','bath'].includes(r.id),i.type)
    const b=footprint(i)
    assert.ok(b.x>=r.x-1e-9&&b.z>=r.z-1e-9&&b.X<=r.X+1e-9&&b.Z<=r.Z+1e-9,i.type)
  }
  assert.ok(!pieces.some(i=>['redTable','foldedChairs'].includes(i.type)))
})
test('Walls, closed entrance and windows block walking, all four interior doors are open',()=>{
  for(const o of obstacles)assert.ok(!passable(o.cx,o.cz,pieces))
  const doors=openings.filter(o=>o.type==='door')
  assert.equal(doors.length,4)
  for(const o of doors)assert.ok(passable(o.cx,o.cz,pieces))
})
test('All rooms reachable on foot from the entrance with the fitted pieces visible',()=>{
  const entry=openings.find(o=>o.type==='entry')
  const queue=[[Math.round(entry.cx*20),Math.round((entry.z-.27)*20)]],seen=new Set(),visited=new Set()
  for(let i=0;i<queue.length;i++){
    const [a,b]=queue[i],key=a+','+b
    if(seen.has(key))continue
    seen.add(key)
    const x=a/20,z=b/20
    if(!passable(x,z,pieces))continue
    const r=roomAt(x,z)
    if(r)visited.add(r.id)
    queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])
  }
  for(const r of rooms){
    assert.ok(visited.has(r.id),r.name)
    assert.ok(spawnPoint(r,pieces))
  }
})

test('JUMMICO placement leaves window clearance and access to the working side',()=>{
  const desks=pieces.filter(i=>i.type==='jummico')
  assert.equal(desks.length,1)
  const desk=desks[0]
  assert.deepEqual([desk.w,desk.d,desk.h,desk.rotation],[1.2,.6,.73,180])
  const bounds=footprint(desk)
  assert.ok(bounds.x>.13)
  assert.ok(passable(desk.x,bounds.z-.54,pieces,.36))
})
test('Both kitchen runs are gapless and leave room for the door leaf',()=>{
  const kitchen=rooms.find(r=>r.id==='kitchen')
  const door=openings.find(o=>o.type==='door'&&Math.abs(o.x-kitchen.X)<.001)
  const run=rotation=>pieces.filter(i=>roomAt(i.x,i.z)===kitchen&&!i.wall&&i.rotation===rotation)
  const north=run(0),west=run(90)
  assert.deepEqual(north.map(i=>i.type),['washer','sink','hob','endCabinet'])
  assert.deepEqual(west.map(i=>i.type),['fridge','cabinet','dishwasher','corner'])
  const [n,w]=[north,west].map(list=>list.map(footprint))
  for(let i=1;i<4;i++){
    assert.ok(Math.abs(n[i-1].X-n[i].x)<.001)
    assert.ok(Math.abs(w[i-1].z-w[i].Z)<.001)
  }
  assert.ok(Math.abs(w[0].Z-kitchen.Z)<.001&&Math.abs(w[3].z-kitchen.z)<.001)
  // The open leaf passes the corner of the last worktop.
  const {x,z,dx,dz}=leaf(door),t=(n[3].X-x)/dx
  assert.ok(z+t*dz>n[3].Z)
  for(const p of pieces)assert.equal(warning(p,pieces),'',p.type)
})
test('Stored units are omitted from the scene and return to their old place',()=>{
  const layout=initialLayout()
  assert.ok(!layout.some(i=>i.stored))
  for(const type of ['washer','dishwasher']){
    const i=layout.find(a=>a.type===type)
    i.stored=true
    assert.ok(!placed(layout).includes(i))
    const location=freePosition(i,roomAt(i.x,i.z),layout,i)
    assert.ok(Math.abs(location.x-i.x)<.001&&Math.abs(location.z-i.z)<.001)
    i.stored=false
  }
})
test('A 90-degree desk turn near the wall keeps it inside and copies find vacant space',()=>{
  const desk=pieces.find(i=>i.type==='jummico')
  const room=roomAt(desk.x,desk.z)
  const turned={...desk,rotation:270}
  Object.assign(turned,constrain(turned,room,turned.x,turned.z))
  assert.ok(footprint(turned).Z<=room.Z+.001)
  const copy={...desk}
  Object.assign(copy,freePosition(copy,room,pieces,desk))
  assert.equal(warning(copy,pieces),'')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms,roomAt,openings,obstacles,passable,spawnPoint,footprint} from '../src/apartment.js'
import {initialLayout} from '../src/layout.js'
import {placed,freePosition,constrain,warning} from '../src/placement.js'
const pieces=placed(initialLayout())
test('Five inside areas sum to the advertised total',()=>{
  assert.equal(rooms.length,5)
  assert.ok(Math.abs(rooms.reduce((s,r)=>s+r.area,0)-49)<1e-8)
})
test('All pieces fit, with only the JUMMICO desk in Zimmer 1',()=>{
  for(const i of pieces){
    const r=roomAt(i.x,i.z)
    if(i.type==='jummico')assert.equal(r.id,'one')
    else assert.ok(['kitchen','bath'].includes(r.id))
    const b=footprint(i)
    assert.ok(b.x>=r.x&&b.z>=r.z&&b.X<=r.X&&b.Z<=r.Z,i.type)
  }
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
test('Oak run ends at the doorway wall with the cooker and sink together',()=>{
  const kitchen=rooms.find(r=>r.id==='kitchen')
  const door=openings.find(o=>o.type==='door'&&Math.abs(o.x-kitchen.X)<.001)
  const run=pieces.filter(i=>roomAt(i.x,i.z)===kitchen&&!i.wall&&i.rotation===0)
  assert.deepEqual(run.map(i=>i.type),['hutch','hutch','hob','sink','endCabinet'])
  const boxes=run.map(footprint)
  for(let n=1;n<boxes.length;n++)assert.ok(Math.abs(boxes[n-1].X-boxes[n].x)<.001)
  assert.ok(Math.abs(boxes.at(-1).X-kitchen.X)<.001)
  assert.ok(boxes.at(-1).Z<door.z)
  for(const p of pieces)assert.equal(warning(p,pieces),'',p.type)
})
test('Stored units are omitted from the scene and can replace either appliance',()=>{
  const layout=initialLayout(),stored=layout.filter(i=>i.stored)
  assert.equal(stored.length,2)
  for(const i of stored){
    assert.ok(!placed(layout).includes(i))
    const appliance=layout.find(a=>!a.stored&&a.z===i.z)
    assert.ok(['washer','dishwasher'].includes(appliance.type))
    appliance.stored=true
    const location=freePosition(i,roomAt(i.x,i.z),layout,i)
    assert.ok(Math.abs(location.x-i.x)<.001&&Math.abs(location.z-i.z)<.001)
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

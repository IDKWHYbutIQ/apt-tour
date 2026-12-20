import test from 'node:test'
import assert from 'node:assert/strict'
import {roomById,footprint,passable,openings} from '../src/apartment.js'
import {item,initialLayout} from '../src/layout.js'
import {warning,constrain,freePosition,mounted,nearestWall} from '../src/placement.js'

test('Grid rounds centers, supports free movement and keeps rotated edges inside',()=>{
  const r=roomById('two'),bed=item('yicensen',r.cx,r.cz,90)
  assert.deepEqual(constrain(bed,r,7.777,1.623,.05),{x:7.8,z:1.6})
  assert.deepEqual(constrain(bed,r,7.777,1.623),{x:7.777,z:1.623})
  const p=constrain(bed,r,r.X,r.Z,.1)
  assert.equal(footprint({...bed,...p}).X,r.X)
  assert.equal(footprint({...bed,...p}).Z,r.Z)
  const added=freePosition(bed,r,[],{},.1)
  assert.equal(added.x,7.8)
  assert.equal(added.z,1.7)
})
test('Mounted fixtures change walls, face the room, clamp to ceiling and avoid windows',()=>{
  const r=roomById('one'),i=item('mirror',r.cx,r.cz)
  const p=nearestWall(i,r,r.X,1.234,.05)
  assert.equal(p.rotation,270)
  assert.equal(p.z,1.25)
  assert.equal(footprint({...i,...p}).X,r.X)
  assert.equal(mounted({...i,y:3},r,2,2).y,2.6-i.h)
  const window=openings.find(o=>o.type==='window')
  const over={...i,...mounted(i,r,0,window.cz,0,'left')}
  assert.match(warning(over,[]),/window/)
  assert.equal(mounted({...i,w:8},r,2,2),null)
  assert.equal(warning({...over,...freePosition(over,r,[],over,.05)},[]),'')
})
test('Wall cupboards and fittings are independent of their bases',()=>{
  const items=initialLayout(),uppers=items.filter(i=>['upper','hood'].includes(i.type))
  assert.equal(uppers.length,5)
  for(const i of uppers){
    const base=items.find(a=>!a.wall&&a.x===i.x)
    assert.equal(i.w,base.w)
    assert.equal(warning(i,items),'')
    assert.match(warning({...i,y:.65},[base]),/overlaps/)
  }
  const mirror=items.find(i=>i.type==='mirror')
  assert.equal(mirror.x,items.find(i=>i.type==='basin').x)
  assert.ok(items.find(i=>i.type==='heater').x>mirror.x+mirror.w/2)
  const i=item('upper',2,.19)
  assert.equal(passable(2,.31,[i]),false)
  assert.equal(passable(2,.31,[{...i,y:1.81}]),true)
})

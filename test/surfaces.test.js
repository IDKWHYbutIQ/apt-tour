import test from 'node:test'
import assert from 'node:assert/strict'
import {footprint} from '../src/apartment.js'
import {item,monitorSize,initialLayout} from '../src/layout.js'
import {warning} from '../src/placement.js'
import {attach,detach,parentOf,onTop,changePiece} from '../src/surfaces.js'
import {validate} from '../src/inventory.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
test('PC and monitor share the original JUMMICO desk and track its lift',()=>{
  const desk=initialLayout().find(i=>i.type==='jummico')
  const pc=item('a3',1,1),screen=item('monitor',1,1)
  const items=[desk,pc,screen]
  assert.ok(attach(screen,desk,items,.05))
  assert.ok(attach(pc,desk,items,.05))
  for(const a of items)assert.equal(warning(a,items),'',a.type)
  assert.equal(screen.rotation,180)
  assert.equal(parentOf(pc,items),desk)
  assert.ok(changePiece(desk,{h:1.18},items))
  assert.equal(pc.y,1.18)
  assert.equal(screen.y,1.18)
  const before=structuredClone(items)
  assert.equal(changePiece(desk,{h:2.5},items),false)
  assert.deepEqual(items,before)
  detach(pc)
  assert.equal(pc.y,undefined)
  assert.equal(parentOf(pc,items),undefined)
})
test('Dragging and rotating a desk carries the equipment, keeping feet on the surface',()=>{
  const desk=item('desk',2,1.5),pc=item('a3',1,1),items=[desk,pc]
  assert.ok(attach(pc,desk,items))
  assert.ok(changePiece(pc,{x:10,z:10},items))
  close(footprint(pc).X,footprint(desk).X)
  close(footprint(pc).Z,footprint(desk).Z)
  const dx=pc.x-desk.x,dz=pc.z-desk.z
  assert.ok(changePiece(desk,{x:3,z:2,rotation:90},items))
  close(pc.x,3+dz);close(pc.z,2-dx)
  assert.equal(pc.rotation,90)
  assert.equal(onTop(pc,{...desk,w:.1},2,2),null)
})
test('Monitor orientation, size, stand extension and surface survive export',()=>{
  const desk=item('desk',2,1.5),screen=item('monitor',1,1)
  const wide=monitorSize(34,false,.17,21),tall=monitorSize(34,true,.32,21)
  close(wide.w,tall.h-.32)
  close(wide.h-.17,tall.w)
  close(Math.hypot(wide.w-.014,wide.h-.17-.014),34*.0254)
  Object.assign(screen,tall)
  const items=[screen,desk]
  assert.ok(attach(screen,desk,items))
  const data=JSON.parse(JSON.stringify({version:6,items}))
  const saved=validate(data,{desk:{},monitor:{}})
  assert.equal(saved[0].portrait,true)
  assert.equal(saved[0].inches,34)
  assert.equal(saved[0].gap,.32)
  assert.equal(saved[0].aspect,21)
  assert.equal(parentOf(saved[0],saved),saved[1])
  assert.equal(saved[0].y,desk.h)
  data.items.pop()
  assert.throws(()=>validate(data,{monitor:{}}))
})

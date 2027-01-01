import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {doors,leaves,passable,turnDoor,inSwing,roomById,roomsFor,roomAt,footprint,size} from '../src/apartment.js'
import {solve,readSurvey,fields} from '../src/survey.js'
import {initialLayout,item,sizes} from '../src/layout.js'
import {warning,openingWarning,frontZone,freePosition} from '../src/placement.js'
import {attach,parentOf} from '../src/surfaces.js'
import {loadLayout,refit,layoutLimit} from '../src/inventory.js'
import {openInventory,openSnapshot,snapshot} from '../src/persistence.js'
import {snapPoint,straighten,describe} from '../src/measure.js'

const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' differs from '+b)
const north=v=>v.oneX+v.oneTwo+v.twoX,south=v=>v.kitchenX+v.kitchenHall+v.hallX+v.hallBath+v.bathX

test('On-site sizes are kept exactly while the estimates absorb the difference',()=>{
  close(north(solve()),south(solve()))
  for(const f of fields)close(solve()[f.id],f.value)
  const v=solve({oneX:5.25,kitchenX:3.82})
  close(v.oneX,5.25);close(v.kitchenX,3.82);close(north(v),south(v))
  assert.ok(Math.abs(v.hallX-3.393)>Math.abs(v.oneTwo-.17))
  // With all five lengths measured only the walls are left to adjust.
  const all=solve({oneX:5.15,twoX:4.48,kitchenX:3.76,hallX:3.38,bathX:2.34})
  close(north(all),south(all));close(all.twoX,4.48)
  assert.throws(()=>solve({oneX:5.9,twoX:5.2,kitchenX:3.6,hallX:3,bathX:2.3}),/differ by \d+ cm/)
  assert.throws(()=>solve({oneX:52}),/430 to 600 cm/)
  assert.throws(()=>solve({doorX:1.5,doorW:1,hallX:2.95}))
  assert.deepEqual(readSurvey({measured:{oneX:99},changedAt:5}),{measured:{},changedAt:0})
  assert.deepEqual(readSurvey({measured:{oneX:5.2,other:1},changedAt:5}),{measured:{oneX:5.2},changedAt:5})
})
test('The whole apartment stays consistent after new measurements',()=>{
  // The geometry is fixed when the page loads, so check it in a fresh process.
  const measured={oneX:5.25,kitchenX:3.82,kitchenZ:2.7,hallZ:1.45,ceiling:2.45,windowW:1.2,doorX:.4}
  const code=`
    globalThis.window={localStorage:{getItem:()=>${JSON.stringify(JSON.stringify({measured,changedAt:1}))}}}
    const {rooms,doors,passable,roomAt,footprint,ceiling,shownArea}=await import('./src/apartment.js')
    const {initialLayout}=await import('./src/layout.js')
    const {warning}=await import('./src/placement.js')
    const {drawing}=await import('./src/drawing.js')
    const items=initialLayout()
    console.log(JSON.stringify({rooms,ceiling,shownArea,plan:drawing(),open:doors.map(o=>passable(o.cx,o.cz,items)),
      issues:items.map(i=>warning(i,items)).filter(Boolean),
      west:items.filter(i=>roomAt(i.x,i.z).id==='kitchen'&&i.rotation===90).map(footprint)}))`
  const out=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',code],{encoding:'utf8',stdio:['ignore','pipe','ignore']}))
  const r=Object.fromEntries(out.rooms.map(r=>[r.id,r]))
  close(r.one.w,5.25);close(r.kitchen.w,3.82);close(r.kitchen.d,2.7);close(r.bath.d,1.45);close(r.hall.d,1.45);close(out.ceiling,2.45)
  close(r.two.X,r.bath.X)
  assert.ok(out.open.every(Boolean)&&out.open.length===4)
  assert.deepEqual(out.issues,[])
  // The corner worktop closes the run under the window.
  for(let i=1;i<4;i++)close(out.west[i-1].z,out.west[i].Z)
  close(out.west[3].z,r.kitchen.z)
  assert.ok(out.plan.includes('>5.25 m<')&&out.plan.includes('>'+out.shownArea+' m²<'))
})
test('Saved furniture follows new room sizes: fitted pieces return to their place, the rest keeps its wall distance',()=>{
  const measured={oneX:5.4,kitchenX:3.9,kitchenZ:2.9},before=roomsFor(measured),old=id=>before.find(r=>r.id===id)
  const items=initialLayout(old),desk=items.find(i=>i.type==='jummico')
  const shelf=item('songmics',old('one').X-.5,.3),screen=item('monitor',0,0)
  items.push(shelf,screen)
  assert.ok(attach(screen,desk,items))
  const offset=[screen.x-desk.x,screen.z-desk.z]
  const loaded=loadLayout({version:7,listedArea:49,survey:{measured,changedAt:9},items},sizes)
  const fitted=initialLayout()
  fitted.forEach((f,n)=>{for(const k of ['x','z','w'])close(loaded[n][k],f[k],1e-9)})
  close(roomById('one').X-loaded.at(-2).x,.5)
  const saved=loaded.at(-1),base=parentOf(saved,loaded)
  close(saved.x-base.x,offset[0]);close(saved.z-base.z,offset[1])
  // Something too long for the smaller room goes to storage instead of into a wall.
  const long=item('table',old('one').cx,1,0,5.3)
  assert.equal(refit([long],before,sizes)[0].stored,true)
  for(const i of loaded){
    const r=roomAt(i.x,i.z),b=footprint(i)
    assert.ok(b.x>=r.x-1e-6&&b.X<=r.X+1e-6&&b.z>=r.z-1e-6&&b.Z<=r.Z+1e-6,i.type)
  }
})
test('Several layouts are saved together and broken ones are skipped',async()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const first=await openInventory(sizes,storage,null,()=>{})
  assert.equal(first.name,'Layout 1')
  first.others.push({name:'Desk by the door',items:[item('desk',2,1)]})
  first.name='Empty';await first.save([])
  const again=await openInventory(sizes,storage,null,()=>{})
  assert.equal(again.name,'Empty');assert.deepEqual(again.items,[])
  assert.deepEqual(again.others.map(l=>[l.name,l.items.length]),[['Desk by the door',1]])
  const raw=snapshot([],{name:'x'.repeat(80),others:[{name:3,items:[]},{name:'bad',items:[{type:'nope'}]},...Array(30).fill({name:'n',items:[]})]})
  const opened=openSnapshot(raw,sizes)
  assert.equal(opened.name.length,40)
  assert.ok(opened.others.length<layoutLimit&&opened.others.every(l=>typeof l.name==='string'&&l.name!=='bad'))
})
test('Newer measurements in a saved layout are offered before anything is overwritten',async()=>{
  const raw=JSON.stringify({version:7,listedArea:49,savedAt:5,survey:{measured:{oneX:5.3},changedAt:7},items:[]})
  let written=0
  const storage={getItem:k=>k==='forma.inventory.v7'?raw:undefined,setItem:()=>written++}
  const inventory=await openInventory(sizes,storage,null,()=>{})
  assert.deepEqual(inventory.survey,{measured:{oneX:5.3},changedAt:7})
  assert.equal(written,0)
})
test('Doors block the way when closed and refuse to hit the visitor',()=>{
  const items=initialLayout()
  for(const o of doors){
    const filmed=o.open
    assert.ok(passable(o.cx,o.cz,items))
    turnDoor(o,0)
    assert.ok(!passable(o.cx,o.cz,items))
    for(const other of doors)if(other!==o)assert.ok(passable(other.cx,other.cz,items))
    // Standing where the leaf ends up, in the middle of its path and across the room.
    const [dx,dz]=[o.closed[0]+o.swing[0],o.closed[1]+o.swing[1]]
    assert.ok(inSwing(o,filmed,o.hinge[0]+dx*.4,o.hinge[1]+dz*.4))
    assert.ok(!inSwing(o,filmed,o.hinge[0]-o.swing[0]*.6,o.hinge[1]-o.swing[1]*.6))
    turnDoor(o,filmed)
    assert.ok(passable(o.cx,o.cz,items))
  }
  assert.equal(leaves.length,32)
})
test('Doors and drawers of furniture need free space in front',()=>{
  const all=initialLayout(),room=roomById('two')
  for(const i of all)assert.equal(openingWarning(i,all),'',i.type)
  const wardrobe={...item('wardrobe',room.cx,.3)}
  close(frontZone(wardrobe).Z-frontZone(wardrobe).z,.8)
  assert.equal(openingWarning(wardrobe,all),'')
  const table=item('table',room.cx,1)
  assert.match(openingWarning(wardrobe,[table]),/wardrobe doors need 80 cm/)
  assert.match(openingWarning(table,[wardrobe]),/keeps the wardrobe doors/)
  assert.equal(openingWarning(wardrobe,[item('chair',room.cx,1)]),'')
  assert.equal(openingWarning(wardrobe,[{...table,stored:true}]),'')
  assert.match(openingWarning({...wardrobe,z:room.Z-.9},all),/wardrobe doors/)
  // A new piece prefers a spot that keeps the doors usable.
  const spot=freePosition(item('table',0,0),room,[wardrobe],{x:room.cx,z:1})
  assert.equal(openingWarning({...item('table',0,0),...spot},[wardrobe]),'')
  assert.equal(warning({...item('table',0,0),...spot},[wardrobe]),'')
})
test('Measured points stick to edges, and nearly straight lines become straight',()=>{
  const r=roomById('one'),box={x:r.x,X:r.X,y:0,Y:size.ceiling,z:r.z,Z:r.Z}
  const a=snapPoint({x:.03,y:1.1,z:1.5},[box],.05)
  assert.deepEqual(a.point,{x:0,y:1.1,z:1.5})
  const b=snapPoint({x:r.X-.02,y:1.13,z:1.52},[box],.05)
  const end=straighten(a.point,b,.05)
  assert.deepEqual(end,{x:r.X,y:1.1,z:1.5})
  assert.deepEqual(describe(a.point,end),{total:'5.11 m',detail:''})
  assert.equal(snapPoint({x:20,y:0,z:0},[box],.05).point.x,20)
  assert.equal(describe({x:0,y:0,z:0},{x:3,y:0,z:4}).detail,'E–W 3.00 · N–S 4.00')
})

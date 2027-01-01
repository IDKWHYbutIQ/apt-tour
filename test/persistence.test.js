import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {legacyRooms,roomById,roomAt,footprint} from '../src/apartment.js'
import {initialLayout,item,sizes} from '../src/layout.js'
import {warning,placed} from '../src/placement.js'
import {attach,parentOf} from '../src/surfaces.js'
import {openInventory,snapshot} from '../src/persistence.js'
import {loadLayout} from '../src/inventory.js'
import {layoutServer} from '../scripts/layout-server.mjs'
import {drawing} from '../src/drawing.js'

function browser(){
  const data=new Map()
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}
const ignore=()=>{}

test('The dimensioned plan matches the surveyed apartment',()=>{
  const plan=drawing()
  assert.match(plan,/>49 m²</)
  assert.doesNotMatch(plan,/54 m²/)
  for(const label of ['5.11 m','4.49 m','3.18 m','3.75 m','2.79 m','2.33 m','1.40 m','3.39 m'])
    assert.ok(plan.includes('>'+label+'<'),label)
})

// A layout as the earlier versions saved it: assumed kitchen and bathroom,
// two spare cabinets and the user's own furniture.
function oldLayout(area){
  const at=id=>legacyRooms(area).find(r=>r.id===id)
  const one=at('one'),two=at('two'),k=at('kitchen'),b=at('bath')
  const desk={...item('jummico',.82,one.Z-.34,180),h:1.04,surfaceId:1}
  const screen={...item('monitor',desk.x+.12,desk.z),onSurface:1}
  return [
    {...item('hob',k.x+1.5,k.z+.325),w:.6,h:.9,d:.65},{...item('fridge',k.X-.4,k.Z-.4),w:.62,h:1.78,d:.65},
    {...item('tub',b.X-.93,b.z+.38),w:1.86,h:.6,d:.76},{...item('mirror',b.x+.4,b.z+.02),h:.7},
    {...item('cabinet',.33,k.z+1.2,90),stored:true},{...item('cabinet',.33,k.z+1.8,90),stored:true},
    desk,screen,item('yicensen',two.X-1,1.3,90),{...item('obn61',one.X-1,1),stored:true}
  ]
}
for(const [key,area,extra] of [['forma.54.inventory.v6',54,{}],['forma.inventory.v6',49,{listedArea:49}]])
test(`${area} m² browser edits migrate once: own furniture stays, assumed fittings are replaced`,async()=>{
  const storage=browser(),items=oldLayout(area),bed=items.find(i=>i.type==='yicensen')
  const raw=JSON.stringify({version:6,...extra,items})
  storage.setItem(key,raw)
  const first=await openInventory(sizes,storage,null,ignore)
  assert.equal(storage.getItem(key),raw)
  for(const i of placed(first.items))assert.equal(warning(i,first.items),'',i.type)
  const count=type=>first.items.filter(i=>i.type===type).length
  const fitted=initialLayout().filter(i=>i.type!=='jummico')
  assert.equal(first.items.length,fitted.length+4)
  for(const type of ['jummico','monitor','yicensen','obn61','hob','fridge','tub','mirror'])assert.equal(count(type),1,type)
  assert.ok(first.items.find(i=>i.type==='obn61').stored)
  const saved=first.items.find(i=>i.type==='monitor')
  assert.equal(saved.y,1.04)
  assert.equal(parentOf(saved,first.items).type,'jummico')
  const moved=first.items.find(i=>i.type==='yicensen')
  assert.equal(moved.w,bed.w)
  assert.equal(roomAt(moved.x,moved.z).id,'two')
  assert.ok(footprint(moved).X<=roomById('two').X)
  const again=await openInventory(sizes,storage,null,ignore)
  assert.deepEqual(again.items,first.items)
})
test('Legacy imports keep mounted pieces from other rooms and reject broken files',()=>{
  const mirror={...item('mirror',2,.02),y:1.3,h:.7}
  const loaded=loadLayout({version:6,listedArea:49,items:[mirror]},sizes)
  assert.equal(loaded.filter(i=>i.type==='mirror').length,2)
  assert.ok(loaded.every(i=>i.wall===undefined||Number.isFinite(i.y)))
  for(const bad of [{version:3,items:[]},{version:6,listedArea:49,items:[{type:'nope'}]},{version:6,listedArea:49,items:[{...mirror,x:99}]}])
    assert.throws(()=>loadLayout(bad,sizes))
})

test('Offline autosave keeps stored and deleted pieces across reloads, even for an empty layout',async()=>{
  const storage=browser()
  const {items,save}=await openInventory(sizes,storage,null,ignore)
  items.pop()
  items.push({...item('obn61',2,1.2),stored:true})
  await save(items)
  const restored=await openInventory(sizes,storage,null,ignore)
  assert.equal(restored.items.length,items.length)
  assert.ok(restored.items.at(-1).stored)
  assert.equal(restored.items.at(-1).type,'obn61')
  await restored.save([])
  assert.deepEqual((await openInventory(sizes,storage,null,ignore)).items,[])
})

test('Project autosave restores the latest inventory in a clean browser after a server restart',async t=>{
  const root=mkdtempSync(join(tmpdir(),'forma-test-'))
  let server
  t.after(()=>{
    server?.close()
    rmSync(root,{recursive:true,force:true})
  })
  async function start(){
    server=createServer(layoutServer(root))
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    return 'http://127.0.0.1:'+server.address().port+'/api/layout'
  }
  const url=await start()
  const status=[]
  const {items,save}=await openInventory(sizes,browser(),url,s=>status.push(s))
  const desk=items.find(i=>i.type==='jummico'),pc=item('a3',1,1)
  items.push(pc)
  assert.ok(attach(pc,desk,items))
  const first=save(items)
  items.push(item('bed',7,1.5))
  await Promise.all([first,save(items)])
  assert.equal(status.at(-1),'Saved to project')
  const send=data=>fetch(url,{method:'PUT',headers:{'X-Forma':'layout'},body:JSON.stringify(data)})
  assert.equal((await send({...snapshot([]),savedAt:1})).status,409)
  assert.equal((await send({...snapshot([{}]),savedAt:Date.now()})).status,400)
  assert.equal((await fetch(url)).status,403)
  await new Promise(resolve=>server.close(resolve))
  const fresh=browser()
  const restored=await openInventory(sizes,fresh,await start(),ignore)
  assert.equal(restored.items.at(-1).type,'bed')
  assert.equal(parentOf(restored.items.at(-2),restored.items).type,'jummico')
  assert.deepEqual((await openInventory(sizes,fresh,null,ignore)).items,restored.items)
})

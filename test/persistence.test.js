import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {roomsForArea,roomById,footprint} from '../src/apartment.js'
import {initialLayout,item,sizes} from '../src/layout.js'
import {warning,placed} from '../src/placement.js'
import {attach,parentOf} from '../src/surfaces.js'
import {openInventory,snapshot} from '../src/persistence.js'
import {layoutServer} from '../scripts/layout-server.mjs'
import {drawing} from '../src/drawing.js'

function browser(){
  const data=new Map()
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}
const ignore=()=>{}

test('The dimensioned plan matches the corrected apartment',()=>{
  const plan=drawing()
  assert.match(plan,/>49 m²</)
  assert.doesNotMatch(plan,/54 m²/)
  for(const label of ['5.09 m','4.25 m','3.26 m','3.77 m','2.81 m','2.39 m','1.46 m','3.07 m'])
    assert.ok(plan.includes('>'+label+'<'),label)
})

test('54 m² browser edits migrate once, retaining fitted units, equipment and custom furniture',async()=>{
  const storage=browser(),oldRooms=roomsForArea(54)
  const items=initialLayout(id=>oldRooms.find(r=>r.id===id))
  const desk=items.find(i=>i.type==='jummico')
  desk.h=1.04
  const screen=item('monitor',desk.x+.12,desk.z)
  desk.surfaceId=1
  screen.onSurface=1
  const bed=item('yicensen',8.98,1.3,90)
  items.push(screen,bed)
  const raw=JSON.stringify({version:6,items})
  storage.setItem('forma.54.inventory.v6',raw)
  const first=await openInventory(sizes,storage,null,ignore)
  assert.equal(first.items.length,items.length)
  assert.equal(storage.getItem('forma.54.inventory.v6'),raw)
  for(const i of placed(first.items))assert.equal(warning(i,first.items),'',i.type)
  const saved=first.items.find(i=>i.type==='monitor')
  assert.equal(saved.y,1.04)
  assert.equal(parentOf(saved,first.items).type,'jummico')
  const moved=first.items.find(i=>i.type==='yicensen')
  assert.equal(moved.w,bed.w)
  assert.equal(footprint(moved).X,roomById('two').X)
  const again=await openInventory(sizes,storage,null,ignore)
  assert.deepEqual(again.items,first.items)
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

import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLighting} from '../src/lighting.js'
import {rooms,openings,niche,lamps,roomById,ceiling} from '../src/apartment.js'
import {item,sizes,initialLayout,monitorSize} from '../src/layout.js'
import {validate,loadLayout} from '../src/inventory.js'
import {adjustChair} from '../src/placement.js'

// Build the real Three.js meshes without a GPU. Only texture painting is stubbed.
const noop=()=>{}
const pixels=()=>({data:new Uint8ClampedArray(0)})
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),createImageData:pixels,getImageData:pixels},
  {get:(target,key)=>target[key]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {catalog,makePiece}=await import('../src/furniture.js')
const {architecture,floors}=await import('../src/building.js')
const {blueWall}=await import('../src/materials.js')
const {merge}=await import('../src/merge.js')
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' differs from '+b)

test('One 420 lm ceiling light per room, with inverse-square decay and full walls casting shadows',()=>{
  const full=architecture(true),cutaway=architecture(false),eye=new T.PerspectiveCamera()
  const {apply,bulbs,sun}=createLighting(full,cutaway,eye)
  const {toneMapping}=apply('model','evening',true)
  assert.equal(toneMapping,T.ACESFilmicToneMapping)
  assert.equal(bulbs.length,rooms.length)
  assert.equal(sun.visible,false)
  for(const light of bulbs){
    const room=roomById(light.name)
    close(light.power,420)
    close(light.intensity,420/(4*Math.PI))
    assert.equal(light.decay,2)
    assert.equal(light.distance,0)
    assert.ok(light.visible&&light.castShadow)
    // Lamps hang where they were filmed. The kitchen has a pendant.
    assert.deepEqual([light.position.x,light.position.z],lamps[room.id])
    assert.ok(Math.abs(light.position.x-room.cx)<.35&&Math.abs(light.position.z-room.cz)<.35)
    assert.ok(light.position.y<ceiling&&light.position.y>ceiling-(room.id==='kitchen'?.40:.14))
    assert.ok(light.shadow.camera.layers.test(full.layers))
  }
  assert.ok(!new T.OrthographicCamera().layers.test(full.layers))
  assert.ok(eye.layers.test(full.layers))
  apply('walk','evening',false)
  assert.ok(!cutaway.visible&&full.visible)
  assert.ok(bulbs.every(light=>!light.visible&&light.power===0))
  assert.equal(apply('plan','morning',true).toneMapping,T.NoToneMapping)
  assert.ok(cutaway.visible&&!full.visible&&!sun.castShadow)
  assert.ok(bulbs.every(light=>!light.visible))
})
test('Sun reaches Zimmer 2 through the east window in the morning and Zimmer 1 in the afternoon',()=>{
  const full=architecture(true)
  const {apply,sun}=createLighting(full,architecture(false),new T.PerspectiveCamera())
  full.updateMatrixWorld()
  const ray=new T.Raycaster()
  ray.layers.mask=sun.shadow.camera.layers.mask
  for(const [time,side,id,sign] of [['morning','right','two',1],['afternoon','left','one',-1]]){
    apply('model',time,false)
    const r=roomById(id),window=openings.find(o=>o.side===side&&o.type==='window')
    const direction=sun.position.clone().sub(sun.target.position).normalize()
    assert.equal(Math.sign(direction.x),sign)
    const x=(sign===1?r.X:r.x)-sign*2.6
    const hits=z=>{
      ray.set(new T.Vector3(x,.01,z),direction)
      return ray.intersectObject(full,true)
    }
    const through=hits(window.cz+.2-(window.cx-x)*direction.z/direction.x)
    assert.ok(through.some(hit=>hit.object.userData.glass))
    assert.ok(!through.some(hit=>hit.object.castShadow))
    assert.ok(hits(.4).some(hit=>hit.object.castShadow))
  }
})
// Decode the same seven RGBA volumes the Three.js fragment shader reads.
function sampleDaylight(grid,x,y,z,normal){
  const {x:nx,y:ny,z:nz}=grid.resolution
  const offset=((z+1)*ny*nx+y*nx+x)*4,stride=(nz+2)*ny*nx*4
  const data=grid.texture.image.data
  const coeffs=Array.from({length:27},(_,i)=>
    T.DataUtils.fromHalfFloat(data[offset+Math.floor(i/4)*stride+i%4]))
  return new T.SphericalHarmonics3().fromArray(coeffs)
    .getIrradianceAt(new T.Vector3(...normal),new T.Vector3())
}

test('Diffuse daylight falls off into Zimmer 2, lights window-facing surfaces and reaches the hall',()=>{
  const {apply,sun,daylight}=createLighting(architecture(true),architecture(false),new T.PerspectiveCamera())
  const room=roomById('two'),window=openings.find(o=>o.side==='right'&&o.type==='window')
  for(const period of ['morning','overcast']){
    apply('walk',period,false)
    assert.equal(sun.visible,period==='morning')
    assert.ok(daylight.visible)
    assert.equal(daylight.children.length,rooms.length)
    const grid=daylight.getObjectByName('two'),hall=daylight.getObjectByName('hall')
    const {x:nx,z:nz}=grid.resolution
    const z=Math.floor((window.cz-room.z)/room.d*nz)
    const near=sampleDaylight(grid,nx-3,0,z,[0,1,0])
    const far=sampleDaylight(grid,1,0,z,[0,1,0])
    const inside=sampleDaylight(hall,Math.floor(hall.resolution.x/2),0,1,[0,1,0])
    assert.ok(near.y>3*far.y&&far.y>inside.y&&inside.y>0)
    const east=sampleDaylight(grid,nx-3,4,z,[1,0,0])
    const west=sampleDaylight(grid,nx-3,4,z,[-1,0,0])
    assert.ok(east.y>4*west.y&&west.y>0)
    assert.ok(east.z>east.x&&west.x>west.z)
  }
})

test('Daylight and glazing follow the sun, reuse cached grids and stay out of plan and evening views',()=>{
  const full=architecture(true),cutaway=architecture(false)
  const {apply,daylight}=createLighting(full,cutaway,new T.PerspectiveCamera())
  const pane=(group,side)=>group.children.find(c=>c.userData.glass===side).material.color
  apply('model','morning',false)
  const morning=daylight.getObjectByName('two')
  for(const group of [full,cutaway])assert.ok(pane(group,'right').r>pane(group,'left').r)
  apply('model','afternoon',true)
  assert.notEqual(daylight.getObjectByName('two'),morning)
  for(const group of [full,cutaway])assert.ok(pane(group,'left').r>pane(group,'right').r)
  apply('plan','morning',true)
  assert.ok(!daylight.visible)
  apply('walk','evening',true)
  assert.ok(!daylight.visible)
  apply('walk','morning',true)
  assert.ok(daylight.visible)
  assert.equal(daylight.getObjectByName('two'),morning)
})
test('Window views share two outdoor layers per facade, track the sun and stay out of the plan and shadow maps',()=>{
  const full=architecture(true),cutaway=architecture(false)
  const {apply,sun}=createLighting(full,cutaway,new T.PerspectiveCamera())
  const panes=[...full.children,...cutaway.children].filter(c=>c.userData.glass)
  const windows=openings.filter(o=>o.type==='window')
  assert.equal(panes.length,windows.length*2)
  const views={}
  for(const pane of panes)views[pane.userData.glass]??=pane.material.uniforms
  assert.notEqual(views.left.street.value,views.right.street.value)
  for(const {street,garden} of Object.values(views)){
    assert.ok(street.value.isCanvasTexture&&garden.value.isCanvasTexture)
    assert.notEqual(street.value,garden.value)
  }
  for(const [mode,period] of [['walk','morning'],['model','afternoon'],['walk','overcast'],['model','evening'],['plan','morning']]){
    apply(mode,period,false)
    for(const pane of panes){
      const u=pane.material.uniforms,{street,garden}=views[pane.userData.glass]
      assert.equal(pane.castShadow,false)
      assert.equal(u.street.value,street.value)
      assert.equal(u.garden.value,garden.value)
      assert.equal(u.east.value,pane.userData.glass==='right'?1:-1)
      close(u.center.value,pane.position.z)
      assert.equal(u.plan.value,mode==='plan')
      assert.equal(u.dusk.value,period==='evening')
      assert.equal(u.cloudy.value,period==='overcast')
      if(sun.visible&&mode!=='plan'){
        const direction=sun.position.clone().sub(sun.target.position).normalize()
        close(direction.distanceTo(u.sunDirection.value),0)
      }
    }
  }
})
test('Case, wardrobe and furnished bed match catalog dimensions and sit on the floor',()=>{
  for(const [type,dimension] of [['a3',[.194,.3215,.443]],['songmics',[.75,1.6,.45]],['yicensen',[1.2,.56,2]]]){
    assert.deepEqual(sizes[type],dimension)
    const group=makePiece(new T.Group(),item(type,0,0))
    for(const obj of [...group.children])if(obj.material?.transparent)obj.removeFromParent()
    const bounds=new T.Box3().setFromObject(group,true)
    close(bounds.min.y,0)
    bounds.getSize(new T.Vector3()).toArray().forEach((value,i)=>close(value,dimension[i]))
  }
})
test('OBN61BKV1 fits the listed envelope, seat range and telescoping headrest',()=>{
  const chair=item('obn61',2,1.5)
  for(const [seat,head,total] of [[45,0,1.16],[50,4,1.25],[55,7,1.33]]){
    Object.assign(chair,adjustChair(chair,seat,head,false))
    const group=makePiece(new T.Group(),chair)
    for(const c of [...group.children])if(c.material?.transparent)c.removeFromParent()
    const bounds=new T.Box3().setFromObject(group,true)
    close(bounds.min.y,0)
    close(bounds.max.y,total)
    close(bounds.max.x-bounds.min.x,.70)
    close(bounds.max.z-bounds.min.z,.685)
    const cushion=new T.Box3().setFromObject(group.getObjectByName('Seat'),true)
    close(cushion.max.y,seat/100)
    close(cushion.max.x-cushion.min.x,.50)
    close(cushion.max.z-cushion.min.z,.50)
  }
})
test('Chair footrest travels 42 cm without shifting the seat, including after reload',()=>{
  const positions=i=>{
    const group=makePiece(new T.Group(),i)
    group.updateMatrixWorld()
    return ['Seat','Footrest'].map(name=>group.getObjectByName(name).getWorldPosition(new T.Vector3()))
  }
  for(const rotation of [0,90,180,270]){
    const i=item('obn61',2,1.5,rotation)
    const [seat,pad]=positions(i)
    Object.assign(i,adjustChair(i,50,4,true))
    const [saved]=validate({version:7,items:[i]},catalog)
    assert.equal(saved.extended,true)
    close(saved.d,1.0225)
    const [after,out]=positions(saved)
    close(after.distanceTo(seat),0)
    close(out.distanceTo(pad),.42)
    const reset=adjustChair(saved,50,4,false)
    close(reset.x,2);close(reset.z,1.5)
  }
  assert.equal(adjustChair(item('obn61',2,3),50,4,true),null)
})
test('Portrait monitor stands on its surface with the screen at the selected height',()=>{
  const i={...item('monitor',0,0),...monitorSize(32,true,.27,16),y:.75}
  const group=makePiece(new T.Group(),i)
  const bounds=new T.Box3().setFromObject(group,true)
  close(bounds.min.y,.75)
  close(bounds.max.y,.75+i.h)
  const panel=new T.Box3().setFromObject(group.getObjectByName('Screen'),true)
  close(panel.min.y,1.02)
  close(panel.max.x-panel.min.x,i.w)
  assert.ok(panel.max.y-panel.min.y>i.w)
})
test('The mattress sits on the slats and old layouts gain it exactly once',()=>{
  const frame={...item('yicensen',2,1.4,90),h:.36}
  const [bed]=loadLayout({version:5,items:[frame]},catalog).filter(i=>i.type==='yicensen')
  close(bed.h,.56)
  assert.deepEqual(validate({version:7,items:[bed]},catalog),[bed])
  close(loadLayout({version:6,listedArea:49,items:[bed]},catalog).find(i=>i.type==='yicensen').h,.56)
  const group=makePiece(new T.Group(),bed)
  const mattress=group.getObjectByName('Mattress')
  group.updateMatrixWorld()
  const bounds=new T.Box3().setFromObject(mattress,true)
  close(bounds.max.y,.56)
  close(bounds.min.y,.36)
  mattress.removeFromParent()
  close(new T.Box3().setFromObject(group,true).max.y,bounds.min.y)
})
test('Blue tiles cover the filmed bathroom walls up to their measured heights',()=>{
  const r=roomById('bath'),window=openings.find(o=>o.frosted)
  const fields=walk=>architecture(walk).children.filter(o=>o.material===blueWall).map(o=>new T.Box3().setFromObject(o))
  const tops=fields(true).map(b=>b.max.y).sort((a,b)=>a-b)
  assert.deepEqual(tops.map(y=>y.toFixed(2)),['1.25','1.43','1.43','1.54'])
  assert.ok(Math.max(...fields(false).map(b=>b.max.y))<=window.sill+1e-6)
  const all=fields(true).reduce((a,b)=>a.union(b),new T.Box3())
  close(all.min.y,0)
  close(all.min.x,niche.x)
  assert.ok(all.max.x<r.X&&all.max.z<r.Z&&all.min.z>r.z)
  const floor=floors().children.find(o=>o.userData.room===r)
  assert.notEqual(floor.material,blueWall)
})
test('Fittings stay inside their catalog size so they cannot poke through walls',()=>{
  for(const i of initialLayout().filter(i=>i.type!=='jummico')){
    if(i.type==='shower')continue // Its hose and hand shower lie in the tub.
    const group=makePiece(new T.Group(),{...i,x:0,z:0,rotation:0})
    for(const o of [...group.children])if(o.material?.isMeshBasicMaterial)o.removeFromParent()
    const b=new T.Box3().setFromObject(group,true),y=i.y??0
    assert.ok(b.min.x>=-i.w/2-.012&&b.max.x<=i.w/2+.012,i.type+' width '+[b.min.x,b.max.x])
    assert.ok(b.min.z>=-i.d/2-.012,i.type+' back '+b.min.z)
    assert.ok(b.max.z<=i.d/2+.06,i.type+' front '+b.max.z)
    assert.ok(b.min.y>=y-.06&&b.max.y<=y+i.h+.012,i.type+' height '+[b.min.y,b.max.y])
  }
})
test('Catalog and saved wall placements round-trip',()=>{
  for(const type of Object.keys(sizes)){
    const model=makePiece(new T.Group(),item(type,0,0))
    assert.ok(!new T.Box3().setFromObject(model).isEmpty(),type)
  }
  const items=validate({version:7,items:initialLayout()},catalog)
  assert.equal(items.length,initialLayout().length)
  const mirror=items.find(i=>i.type==='mirror')
  mirror.y=1.44
  const data={version:7,items:items.filter(i=>i.type!=='upper')}
  const restored=validate(JSON.parse(JSON.stringify(data)),catalog)
  assert.equal(restored.length,data.items.length)
  assert.equal(restored.find(i=>i.type==='mirror').y,1.44)
  mirror.wall='invalid'
  assert.throws(()=>validate(data,catalog))
})
test('Merging keeps every triangle in place and leaves the doors movable',()=>{
  const measure=root=>{
    root.updateMatrixWorld(true)
    let triangles=0,meshes=0,area=0
    const [a,b,c]=[0,0,0].map(()=>new T.Vector3())
    root.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return
      const {position}=o.geometry.attributes,index=o.geometry.index,n=index?.count??position.count
      meshes++;triangles+=n/3
      for(let i=0;i<n;i+=3){
        ;[a,b,c].forEach((v,k)=>v.fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(o.matrixWorld))
        area+=b.sub(a).cross(c.sub(a)).length()/2
      }
    })
    return {triangles,meshes,area,box:new T.Box3().setFromObject(root,true)}
  }
  const kitchen=type=>makePiece(new T.Group(),{...item(type,2,1,90),w:sizes[type][0]*.9})
  for(const build of [()=>architecture(true),()=>architecture(false),floors,()=>kitchen('sink'),()=>kitchen('hood'),()=>kitchen('washer')]){
    const plain=measure(build()),root=merge(build()),merged=measure(root)
    assert.equal(merged.triangles,plain.triangles)
    assert.ok(Math.abs(merged.area/plain.area-1)<1e-4)
    assert.ok(merged.box.min.distanceTo(plain.box.min)<1e-5&&merged.box.max.distanceTo(plain.box.max)<1e-5)
    assert.ok(merged.meshes<plain.meshes)
    if(plain.meshes>300)assert.ok(merged.meshes<plain.meshes/4)
  }
  const full=merge(architecture(true)),leaves=[]
  full.traverse(o=>{if(o.userData.door)leaves.push(o)})
  assert.equal(leaves.length,4)
  // Front faces still point outward on a mirrored part, such as the hood's cheeks.
  const hood=merge(makePiece(new T.Group(),item('hood',0,0))),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
  hood.traverse(o=>{
    if(!o.isMesh)return
    const {position,normal}=o.geometry.attributes,index=o.geometry.index
    for(let i=0;i<index.count;i+=3){
      const [p,q,r]=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(position,index.getX(i+k)))
      n.crossVectors(u.subVectors(q,p),v.subVectors(r,p))
      if(n.length()>1e-9)assert.ok(n.dot(v.fromBufferAttribute(normal,index.getX(i)))>0)
    }
  })
})

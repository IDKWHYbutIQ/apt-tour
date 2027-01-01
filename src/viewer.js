import * as T from 'three'
import {footprint,rooms,roomAt,roomById,walls,openings,passable,spawnPoint,doors,inSwing,turnDoor,
  radiators,posts,ceiling,doorTop,windowSill,windowTop} from './apartment.js'
import {createLighting,periods} from './lighting.js'
import {surface} from './surfaces.js'
import {architecture,grounding,floors} from './building.js'
import {makePiece,catalog,item} from './furniture.js'
import {plane} from './shapes.js'
import {turnLeaf} from './doors.js'
import {merge} from './merge.js'
import {snapPoint,straighten,describe} from './measure.js'
const clamp=T.MathUtils.clamp
const canvas=document.querySelector('#canvas')
const ui=id=>document.getElementById(id)
const small=()=>matchMedia('(max-width:820px),(max-height:600px)').matches
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
const lightsChanged=()=>renderer.shadowMap.needsUpdate=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2))
const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,120)
const eye=new T.PerspectiveCamera(73,1,.035,50)
const cutaway=architecture(false),full=architecture(true),base=grounding(),ground=floors(),furniture=new T.Group()
const lighting=createLighting(full,cutaway,eye)
scene.add(lighting.rig,cutaway,full,base,ground,furniture)
const leafGroups=[]
for(const group of [cutaway,full])group.traverse(o=>{if(o.userData.door)leafGroups.push(o)})
for(const group of [...leafGroups,cutaway,full,ground])merge(group)
const skyColor=new T.Color()
let period='morning',bulbs=true
// Every combination of lights needs its own shaders. They compile in the
// background while the previous picture stays on screen.
const prepared=new Set(),pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const lightKey=(m,time,on)=>m==='plan'?'plan':time+on
let busy=true,request=0,started=false
async function shadersReady(){
  for(const waiting=new Set(renderer.info.programs);waiting.size;await pause(12))
    for(const p of waiting)if(!renderer.info.programs.includes(p)||p.isReady())waiting.delete(p)
}
async function updateLighting(){
  Object.assign(renderer,lighting.apply(mode,period,bulbs))
  skyColor.set(period==='evening'?'#19283c':'#edf4f6')
  lightsChanged()
  const turn=++request,key=lightKey(mode,period,bulbs)
  if(!prepared.has(key)){
    busy=true
    if(started)viewer.onBusy(true)
    await pause(0)
    if(turn!==request)return
    renderer.compile(scene,ortho)
    await shadersReady()
    prepared.add(key)
    if(turn!==request)return
  }
  if(busy&&started)viewer.onBusy(false)
  busy=false;invalidate()
}
async function prepareOthers(){
  const states=[['plan',period,false],['model',period,!bulbs]]
  for(const time of periods)for(const on of [bulbs,!bulbs])states.push(['model',time,on])
  for(const state of states){
    const key=lightKey(...state)
    if(prepared.has(key))continue
    do await pause(120); while(busy||drag||swinging||pressed.size||teleport||document.hidden)
    if(prepared.has(key))continue
    lighting.apply(...state)
    renderer.toneMapping=state[0]==='plan'?T.NoToneMapping:T.ACESFilmicToneMapping
    renderer.compile(scene,ortho)
    Object.assign(renderer,lighting.apply(mode,period,bulbs))
    await shadersReady()
    prepared.add(key)
  }
}
const selector=plane(scene,0,.009,0,1,1,new T.MeshBasicMaterial({transparent:true,opacity:.105,toneMapped:false,color:'#2cb697',depthWrite:false}))
selector.visible=false
// Floor area that the doors of the selected piece need to open.
const zone=plane(scene,0,.011,0,1,1,new T.MeshBasicMaterial({transparent:true,opacity:.24,toneMapped:false,depthWrite:false}))
zone.visible=false
const arrow=document.querySelector('#needle')
const ray=new T.Raycaster(),flat=new T.Plane(new T.Vector3(0,1,0),0)
let W,H,dirty=false,mode='model',selected='',items=[],editing=false
let yaw=.52,angle=.91,zoom=1,panX=0,panY=0,px,pressed=new Set(),drag=null
let heading=0,pitch=-.12,teleport=null,mark=null
let labelNodes=[],frame=null
let swinging=0,measuring=false,points=[],hover=null
const walking=()=>mode==='walk'
const activeItems=()=>furniture.visible?items:[]
function invalidate(){
  if(!dirty)requestAnimationFrame(animate)
  dirty=true
}
const guides=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
  color:0x176c57,toneMapped:false,transparent:true,opacity:.26,depthWrite:false
}))
guides.visible=false
scene.add(guides)
function grid(step){
  if(guides.userData.step===step)return
  guides.userData.step=step
  guides.geometry.dispose()
  const points=[]
  if(step)for(const r of rooms){
    for(let n=Math.ceil(r.x/step);n*step<=r.X;n++)points.push(n*step,.012,r.z,n*step,.012,r.Z)
    for(let n=Math.ceil(r.z/step);n*step<=r.Z;n++)points.push(r.x,.012,n*step,r.X,.012,n*step)
  }
  guides.geometry=new T.BufferGeometry()
  guides.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  invalidate()
}
function size(){
  W=canvas.clientWidth;H=canvas.clientHeight
  renderer.setSize(W,H,false)
  eye.aspect=W/H;eye.updateProjectionMatrix();invalidate()
}
new ResizeObserver(size).observe(canvas)
size()
function render(){
  const walk=walking()
  guides.visible=!!guides.userData.step&&!walk&&(editing||!!drag?.item)
  for(const group of furniture.children){
    const it=group.userData.item
    if(!it)continue
    group.visible=!it.wall||walk||editing||mode==='model'
  }
  base.visible=mode==='model'
  selector.visible=!walk&&!!selected
  zone.visible=!!zone.userData.on&&!walk&&furniture.visible
  scene.background=walk?skyColor:null
  if(walk){
    eye.rotation.set(pitch,heading,0,'YXZ')
    viewer.onEnter(roomAt(eye.position.x,eye.position.z))
  }else{
    const c=Math.cos(yaw),s=Math.sin(yaw),sa=Math.sin(angle),ca=Math.cos(angle)
    ortho.position.set(5+s*ca*34,sa*34,3+c*ca*34)
    ortho.up.set(-s*sa,ca,-c*sa)
    ortho.lookAt(5,0,3)
    ortho.updateMatrixWorld()
    const focus=roomById(selected)
    const bounds=new T.Box2()
    const targets=focus?[focus]:[...walls,...openings]
    for(const r of targets){
      const h=mode==='plan'?0:focus?2.45:({front:.43,inner:.94,middle:1.28})[r.side]??1.8
      for(const x of [r.x,r.X])for(const z of [r.z,r.Z])for(const y of [-.16,h]){
        bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(ortho.matrixWorldInverse))
      }
    }
    const mid=bounds.getCenter(new T.Vector2()),ext=bounds.getSize(new T.Vector2())
    const compact=small()
    const L=compact||editing&&W<=1070?10:(ui('rooms').classList.contains('closed')?52:ui('rooms').offsetWidth+43)
    const R=editing&&W>640?ui('editor').offsetWidth+36:compact?10:43
    const top=compact?(H<470?58:editing?68:112):38
    const bottom=editing&&W<=640?.465*H:compact?(H<470?54:95):114
    px=Math.min(Math.max(100,W-L-R)/ext.x,Math.max(100,H-top-bottom)/ext.y)*(focus?.87:compact?.94:.96)*zoom
    const x=mid.x-((L-R)/2+panX)/px,y=mid.y+((top-bottom)/2+panY)/px
    Object.assign(ortho,{left:x-W/2/px,right:x+W/2/px,top:y+H/2/px,bottom:y-H/2/px})
    ortho.updateProjectionMatrix()
    ui('percent').textContent=Math.round(zoom*100)+'%'
    if(!ui('labels').hidden)for(const {node,r} of labelNodes){
      const loc=new T.Vector3(r.cx,.105,r.cz).project(ortho)
      node.style.left=(loc.x+1)*W/2+'px'
      node.style.top=(1-loc.y)*H/2+'px'
      node.hidden=!!selected&&selected!==r.id
      node.classList.toggle('selected',r.id===selected)
    }
  }
  arrow.setAttribute('transform','rotate('+((walk?heading:yaw)*180/Math.PI)+' 32 32)')
  renderer.render(scene,walk?eye:ortho)
  drawRuler()
  dirty=false
}
function reset(){
  angle=mode==='plan'?Math.PI/2:.91
  yaw=small()&&W<H?Math.PI/2+(mode==='plan'?0:.39):mode==='plan'?0:.52
  zoom=1;panX=panY=0;invalidate()
}
function rotate(a){
  const origin=yaw,start=performance.now()
  cancelAnimationFrame(frame)
  const step=now=>{
    const f=Math.min(1,(now-start)/335)
    yaw=origin+a*(1-(1-f)**3)
    invalidate()
    if(f<1)frame=requestAnimationFrame(step)
  }
  frame=requestAnimationFrame(step)
}
function jump(id){
  const r=roomById(id||'hall')
  // Start where the walkthrough video was filmed, just inside each door.
  const [x,z,turn,tilt]={
    hall:[r.X-.563,r.z+.825,1.36,-.16],one:[r.X-.792,r.Z-.76,1.30,-.24],two:[r.x+1.138,r.Z-.83,-1.22,-.20],
    kitchen:[r.X-.47,r.z+1.645,1.37,-.17],bath:[r.x+.362,r.z+.705,-1.45,-.34]
  }[r.id]
  const spawn=passable(x,z,activeItems(),.19)?{x,z}:spawnPoint(r,activeItems())
  if(!spawn){viewer.message('No free space in this room');return false}
  eye.position.set(spawn.x,1.58,spawn.z)
  heading=turn;pitch=tilt;teleport=null
  invalidate();return true
}
function update(dt){
  let x=0,z=0
  if(pressed.has('ArrowLeft'))heading+=dt*1.72
  if(pressed.has('ArrowRight'))heading-=dt*1.72
  const forward=Number(pressed.has('w')||pressed.has('ArrowUp'))-Number(pressed.has('s')||pressed.has('ArrowDown'))
  const right=Number(pressed.has('d'))-Number(pressed.has('a'))
  if(pressed.size){
    x=right*Math.cos(heading)-forward*Math.sin(heading)
    z=-forward*Math.cos(heading)-right*Math.sin(heading)
    teleport=null
  }else if(teleport){
    x=teleport.x-eye.position.x;z=teleport.z-eye.position.z
    if(Math.hypot(x,z)<.06)teleport=null
  }else return
  const pos=eye.position,dist=2.05*dt/(Math.hypot(x,z)||1)
  const movedX=passable(pos.x+x*dist,pos.z,activeItems())
  if(movedX)pos.x+=x*dist
  const movedZ=passable(pos.x,pos.z+z*dist,activeItems())
  if(movedZ)pos.z+=z*dist
  if(!movedX&&Math.abs(z)<.08||!movedZ&&Math.abs(x)<.08||!movedX&&!movedZ)teleport=null
  invalidate()
}
function aim(caster,e){
  const rect=canvas.getBoundingClientRect()
  caster.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/W-1,1-2*(e.clientY-rect.top)/H),walking()?eye:ortho)
}
const coords=e=>{
  aim(ray,e)
  return ray.ray.intersectPlane(flat,new T.Vector3())
}
// Nearest solid surface under the pointer. The full walls live on layer 1.
const probe=new T.Raycaster()
probe.layers.enable(1)
function surfaceAt(e){
  aim(probe,e)
  return probe.intersectObjects([walking()?full:cutaway,ground,...furniture.visible?[furniture]:[]],true).find(({object})=>{
    if(!object.isMesh||object.material.transparent&&!object.material.depthWrite)return false
    for(let o=object;o;o=o.parent)if(!o.visible)return false
    return true
  })
}
function doorAt(e){
  const hit=surfaceAt(e)
  if(!hit||walking()&&hit.distance>4.5)return null
  for(let o=hit.object;o;o=o.parent)if(o.userData.door)return o.userData.door
  return null
}
const filmed=new Map(doors.map(o=>[o,o.open]))
function toggleDoor(o){
  if(swinging)return
  const from=o.open,to=from>5?0:filmed.get(o),start=performance.now()
  if(walking()&&inSwing(o,to,eye.position.x,eye.position.z))return viewer.message('Step back so the door can swing')
  const leaves=leafGroups.filter(g=>g.userData.door===o)
  const step=now=>{
    const f=Math.min(1,Math.max(0,now-start)/420),open=from+(to-from)*f*f*(3-2*f)
    for(const g of leaves)turnLeaf(g,{...o,open})
    swinging=f<1?requestAnimationFrame(step):0
    if(swinging){lightsChanged();invalidate();return}
    turnDoor(o,to);updateLighting()
  }
  swinging=requestAnimationFrame(step)
}
// The closest door within reach. One in view wins over one behind.
function nearestDoor(){
  const {x,z}=eye.position,far=o=>Math.hypot(o.cx-x,o.cz-z)
  const behind=o=>-(o.cx-x)*Math.sin(heading)-(o.cz-z)*Math.cos(heading)<.3*far(o)
  return doors.filter(o=>far(o)<1.7).sort((a,b)=>behind(a)-behind(b)||far(a)-far(b))[0]
}
// Edges a measured point can stick to, as boxes from the floor to the ceiling.
function edges(flatPlan){
  const box=(r,y,Y)=>({x:r.x,X:r.X,z:r.z,Z:r.Z,y:flatPlan?0:y,Y:flatPlan?0:Y})
  return [
    ...rooms.map(r=>box(r,0,ceiling)),
    ...openings.map(o=>o.type==='window'?box(o,windowSill(o),windowTop(o)):box(o,0,doorTop)),
    ...[...radiators,...posts].map(r=>box(r,r.y,r.y+r.h)),
    ...activeItems().map(i=>box(footprint(i),i.y??0,(i.y??0)+i.h))
  ]
}
function measurePoint(e){
  let p,reach
  if(mode==='plan'){p=coords(e);reach=9/px}
  else{
    const hit=surfaceAt(e)
    if(!hit)return null
    p=hit.point;reach=walking()?hit.distance*.013:9/px
    // Wall tops in the cutaway are only where the view is cut.
    if(!walking()&&hit.face.normal.y>.5&&cutaway.children.includes(hit.object))p.y=0
  }
  const snapped=snapPoint(p,edges(mode==='plan'),reach)
  return points.length===1?straighten(points[0],snapped,reach):snapped.point
}
const ruler=ui('ruler'),rulerLabel=ui('rulerLabel')
function drawRuler(){
  const a=points[0],b=points[1]??hover??a
  ruler.toggleAttribute('hidden',!measuring||!a)
  rulerLabel.hidden=!measuring||!a||a===b
  if(!measuring||!a)return
  const camera=walking()?eye:ortho
  const [u,v]=[a,b].map(p=>new T.Vector3(p.x,p.y,p.z).applyMatrix4(camera.matrixWorldInverse))
  // Cut the line where it passes behind the viewer.
  const near=-.06,behind=p=>walking()&&p.z>near
  const hidden=[behind(u),behind(v)]
  if(hidden[0]&&hidden[1]){ruler.toggleAttribute('hidden',true);rulerLabel.hidden=true;return}
  const clip=(p,q)=>p.lerp(q,(near-p.z)/(q.z-p.z))
  if(hidden[0])clip(u,v)
  if(hidden[1])clip(v,u)
  const [A,B]=[u,v].map(p=>p.applyMatrix4(camera.projectionMatrix)).map(p=>[(p.x+1)*W/2,(1-p.y)*H/2])
  for(const line of ruler.querySelectorAll('line'))
    for(const [k,value] of [['x1',A[0]],['y1',A[1]],['x2',B[0]],['y2',B[1]]])line.setAttribute(k,value)
  ruler.querySelectorAll('circle').forEach((dot,i)=>{
    dot.setAttribute('cx',[A,B][i][0]);dot.setAttribute('cy',[A,B][i][1])
    dot.toggleAttribute('hidden',hidden[i])
  })
  const {total,detail}=describe(a,b)
  rulerLabel.innerHTML=total+(detail?'<small>'+detail+'</small>':'')
  rulerLabel.style.left=clamp((A[0]+B[0])/2,70,W-70)+'px'
  rulerLabel.style.top=clamp((A[1]+B[1])/2,30,H-30)+'px'
}
const pointers=new Map()
let pinch=0
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pointers.size>1){
    if(drag?.item)viewer.onCancel(drag.item)
    drag=null;pinch=0;return
  }
  cancelAnimationFrame(frame)
  const p=coords(e)
  drag={x:e.clientX,y:e.clientY,moved:0,pan:e.button===2||e.shiftKey||mode==='plan'}
  if(!walking()&&!measuring&&ui('tip').hidden&&furniture.visible&&p&&e.button===0&&!e.shiftKey){
    let target=ray.intersectObjects(furniture.children,true).find(hit=>{
      if(hit.object.material.transparent)return false
      for(let o=hit.object;o;o=o.parent)if(!o.visible)return false
      return true
    })?.object
    while(target&&!target.userData.item)target=target.parent
    if(target){
      drag.item=target.userData.item;drag.offset=[p.x-drag.item.x,p.z-drag.item.z]
      viewer.onGrab(drag.item)
    }
  }
}
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId)){
    if(e.pointerType!=='mouse'||busy)return
    if(measuring){
      if(points.length===1){hover=measurePoint(e);invalidate()}
    }else canvas.classList.toggle('door',walking()&&!!doorAt(e))
    return
  }
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pointers.size===2&&!walking()){
    const [a,b]=Array.from(pointers.values())
    const gap=Math.hypot(a[0]-b[0],a[1]-b[1])
    if(pinch)viewer.zoom(gap/pinch)
    pinch=gap;return
  }
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy)
  if(drag.item){
    if(drag.moved<4)return
    const p=coords(e)
    if(p)viewer.onMove(drag.item,p.x-drag.offset[0],p.z-drag.offset[1])
  }else if(walking()){
    heading-=dx*.006;pitch=clamp(pitch-dy*.005,-1.34,1.34)
  }else if(drag.pan){panX+=dx;panY+=dy}
  else {yaw-=dx*.008;angle=clamp(angle+dy*.005,.26,Math.PI/2)}
  invalidate()
}
canvas.onpointerup=e=>{
  pointers.delete(e.pointerId)
  if(drag?.item){lightsChanged();viewer.onDrop(drag.item)}
  else if(drag&&drag.moved<6){
    const p=coords(e)
    const door=!measuring&&!editing&&e.button===0&&doorAt(e)
    if(measuring){
      const point=e.button===0&&measurePoint(e)
      if(point){
        points=points.length===1?[points[0],point]:[point]
        hover=null;invalidate()
      }
    }else if(door)toggleDoor(door)
    else if(walking()){
      if(p&&passable(p.x,p.z,activeItems())){teleport=p;invalidate()}
    }else if(!editing)viewer.onRoom(p&&roomAt(p.x,p.z)?.id||'')
    else if(p){
      let hit
      if(!ui('tip').hidden){
        const top=ray.intersectObjects(furniture.children.filter(o=>o.userData.item&&surface(o.userData.item)),true)
          .find(h=>!h.object.material.transparent)
        if(top){
          let obj=top.object
          while(!obj.userData.item)obj=obj.parent
          hit={base:obj.userData.item,point:top.point}
        }
      }
      viewer.onFloor(p.x,p.z,hit)
    }
  }
  drag=null
}
canvas.onpointercancel=e=>{
  pointers.delete(e.pointerId)
  if(drag?.item)viewer.onCancel(drag.item)
  drag=null
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(!walking())viewer.zoom(Math.exp(-e.deltaY*.0012))
},{passive:false})
const keyName=e=>e.key.length===1?e.key.toLowerCase():e.key
window.addEventListener('keydown',e=>{
  if(ui('dialog').open||/INPUT|SELECT/.test(e.target.tagName))return
  if(walking()&&['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','w','a','s','d'].includes(keyName(e))){
    e.preventDefault();pressed.add(keyName(e));invalidate()
  }
  if(walking()&&keyName(e)==='e'&&!e.repeat){
    const o=nearestDoor()
    if(o)toggleDoor(o)
  }
})
window.addEventListener('keyup',e=>pressed.delete(keyName(e)))
window.addEventListener('blur',()=>pressed.clear())
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);pressed.add(button.dataset.key);invalidate()}
  button.onlostpointercapture=()=>pressed.delete(button.dataset.key)
}
function dispose(obj){
  obj.traverse(child=>{child.geometry?.dispose();if(child.material?.transparent)child.material.dispose()})
  obj.removeFromParent()
}
// Render item previews with the tour's renderer. No remote images are needed.
const thumbnails=new Map()
function thumbnail(type){
  if(thumbnails.has(type))return thumbnails.get(type)
  if(!catalog[type].build)return ''
  const stage=new T.Scene()
  const piece={...item(type,0,0),y:0}
  const model=makePiece(stage,piece)
  const rim=new T.DirectionalLight('#fff8e9',2.2)
  rim.position.set(-2,4,1)
  // The unlit second light matches the floor plan, which shares its shaders.
  stage.add(new T.HemisphereLight('#f9fcff','#e1e2e1',1.8),rim,new T.DirectionalLight('#ffffff',0))
  const extent=Math.max(piece.w*.87+piece.d*.5,piece.h*.97+piece.d*.48+piece.w*.26)*.565
  const camera=new T.OrthographicCamera(-extent,extent,extent,-extent,.01,30)
  camera.position.set(4,4+piece.h/2,7)
  camera.lookAt(0,piece.h/2,0)
  const thumb=document.createElement('canvas')
  const n=thumb.width=thumb.height=160
  const old=renderer.getViewport(new T.Vector4())
  const dim=n/renderer.getPixelRatio()
  renderer.setViewport(0,0,dim,dim)
  const mapping=renderer.toneMapping
  renderer.toneMapping=T.NoToneMapping
  renderer.render(stage,camera)
  renderer.toneMapping=mapping
  thumb.getContext('2d').drawImage(canvas,0,canvas.height-n,n,n,0,0,n,n)
  renderer.setViewport(old)
  dispose(model)
  thumbnails.set(type,thumb.toDataURL())
  invalidate()
  return thumbnails.get(type)
}
const models=new Map()
// The dishwasher gains a worktop in its original bay under the window.
const modelKey=it=>[it.w,it.h,it.d,it.gap,it.seat,!!it.onSurface,...(catalog[it.type].fitted?[it.x,it.z,it.rotation]:[])].join()
function position(it,obj,selected){
  obj.position.set(it.x,it.y??0,it.z)
  obj.rotation.y=it.rotation*Math.PI/180
  if(selected&&mark){
    const b=footprint(it),y=it.y??0
    mark.box.min.set(b.x,y,b.z)
    mark.box.max.set(b.X,y+it.h,b.Z)
  }
}
export const viewer={
  thumbnail,grid,
  lighting(time,enabled){
    period=time;bulbs=enabled;updateLighting()
  },
  direction(dx,dz){return [dx*Math.cos(yaw)+dz*Math.sin(yaw),-dx*Math.sin(yaw)+dz*Math.cos(yaw)]},
  invalidate,reset,rotate,
  zoom(k){zoom=clamp(k?zoom*k:1,.45,4);invalidate()},
  orient(){if(walking()){heading=Math.PI/2;pitch=-.12;invalidate()}else rotate(Math.atan2(Math.cos(yaw),Math.sin(yaw)))},
  labels(list){labelNodes=list;invalidate()},
  mode(next,id){
    cancelAnimationFrame(frame)
    if(next==='walk'&&!jump(id))return false
    pressed.clear();mode=next;updateLighting();reset();return true
  },
  measure(on){
    measuring=on;points=[];hover=null
    canvas.classList.toggle('measuring',on);canvas.classList.remove('door')
    invalidate()
  },
  zone(r,blocked){
    zone.userData.on=!!r
    if(r){
      zone.position.set((r.x+r.X)/2,.011,(r.z+r.Z)/2)
      zone.scale.set(r.X-r.x,r.Z-r.z,1)
      zone.material.color.set(blocked?'#d4641b':'#2cb697')
    }
    invalidate()
  },
  select(id){
    if(walking())return jump(id)
    selected=id;panX=panY=0;zoom=1
    const r=roomById(id)
    if(r){selector.position.set(r.cx,.009,r.cz);selector.scale.set(r.w,r.d,1)}
    invalidate()
  },
  edit(open){editing=open;lightsChanged();invalidate()},
  show(visible){
    lightsChanged();furniture.visible=visible
    if(walking()&&!passable(eye.position.x,eye.position.z,activeItems()))jump(roomAt(eye.position.x,eye.position.z)?.id)
    invalidate()
  },
  furniture(list,chosen){
    items=list
    // Reuse unchanged meshes while editing, including the expensive fitted kitchen.
    const active=new Set(list)
    for(const [it,obj] of models){
      if(active.has(it)&&obj.userData.key===modelKey(it))continue
      dispose(obj);models.delete(it);lightsChanged()
    }
    if(!chosen&&mark){dispose(mark);mark=null}
    if(chosen&&!mark){
      mark=new T.Box3Helper(new T.Box3(),0x008561)
      mark.material.toneMapped=false;mark.material.depthTest=false;mark.material.transparent=true;mark.renderOrder=10
      furniture.add(mark)
    }
    for(const it of list){
      let obj=models.get(it)
      if(!obj){
        obj=makePiece(furniture,it,()=>{lightsChanged();invalidate()},()=>viewer.message('Could not load product model'))
        obj.userData.key=modelKey(it)
        if(catalog[it.type].build)merge(obj)
        models.set(it,obj);lightsChanged()
      }
      if(obj.position.x!==it.x||obj.position.z!==it.z||obj.position.y!==(it.y??0)||obj.rotation.y!==it.rotation*Math.PI/180)lightsChanged()
      position(it,obj,chosen===it)
    }
    invalidate()
  },
  markWarning(flag){
    if(mark)mark.material.color.setHex(flag?0xd4641b:0x008561)
    invalidate()
  },
  move(it,selected=true){
    // Avoid re-rendering 30 cube faces on every pointer event.
    if(!drag?.item)lightsChanged()
    position(it,models.get(it),selected)
    invalidate()
  }
}
reset()
let last=0
function animate(now){
  if(busy){dirty=false;last=now;return}
  if(!started){
    started=true
    setTimeout(()=>{viewer.onStart();prepareOthers()})
  }
  if(walking())update(Math.min((now-last)*.001,.04))
  render()
  last=now
  if(walking()&&(pressed.size||teleport))invalidate()
}

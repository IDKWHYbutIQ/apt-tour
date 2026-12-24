import * as T from 'three'
import {footprint,rooms,roomAt,roomById,walls,openings,passable,spawnPoint,scale} from './apartment.js'
import {createLighting} from './lighting.js'
import {surface} from './surfaces.js'
import {architecture,grounding,floors} from './building.js'
import {makePiece,catalog,item} from './furniture.js'
import {plane} from './shapes.js'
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
const skyColor=new T.Color()
let period='morning',bulbs=true
function updateLighting(){
  Object.assign(renderer,lighting.apply(mode,period,bulbs))
  skyColor.set(period==='evening'?'#19283c':'#edf4f6')
  lightsChanged();invalidate()
}
const selector=plane(scene,0,.009,0,1,1,new T.MeshBasicMaterial({transparent:true,opacity:.105,toneMapped:false,color:'#2cb697',depthWrite:false}))
selector.visible=false
const arrow=document.querySelector('#needle')
const ray=new T.Raycaster(),flat=new T.Plane(new T.Vector3(0,1,0),0)
let W,H,dirty=false,mode='model',selected='',items=[],editing=false
let yaw=.52,angle=.91,zoom=1,panX=0,panY=0,px,pressed=new Set(),drag=null
let heading=0,pitch=-.12,teleport=null,mark=null
let labelNodes=[],frame=null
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
    for(let n=Math.ceil(r.z/step);n*step<=r.Z;n++)points.push(r.x,.012,n*step,r.X,.012,n*step,r.Z)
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
  // Keep the walk viewpoints anchored to the floor plan.
  const preferred={
    hall:[326,237],one:[110,51],two:[308,118],kitchen:[158,309],bath:[378,237]
  }[r.id].map(v=>v*scale)
  const spawn=preferred&&passable(...preferred,activeItems(),.21)?{x:preferred[0],z:preferred[1]}:spawnPoint(r,activeItems())
  if(!spawn){viewer.message('No free space in this room');return false}
  eye.position.set(spawn.x,1.58,spawn.z)
  heading=({hall:1.10,one:2.55,two:-1.35,bath:-.824,kitchen:.54})[r.id]
  pitch=r.id==='one'?-.405:r.id==='bath'?-.29:r.id==='kitchen'?-.10:-.18;teleport=null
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
const coords=e=>{
  const rect=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/W-1,1-2*(e.clientY-rect.top)/H),walking()?eye:ortho)
  return ray.ray.intersectPlane(flat,new T.Vector3())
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
  if(!walking()&&ui('tip').hidden&&furniture.visible&&p&&e.button===0&&!e.shiftKey){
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
  if(!pointers.has(e.pointerId))return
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
    if(walking()){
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
  stage.add(new T.HemisphereLight('#f9fcff','#e1e2e1',1.8),rim)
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
  lightsChanged();invalidate()
  return thumbnails.get(type)
}
const models=new Map()
// The washer and dishwasher gain a worktop in their original window bays.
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
  if(walking())update(Math.min((now-last)*.001,.04))
  render()
  last=now
  if(walking()&&(pressed.size||teleport))invalidate()
}

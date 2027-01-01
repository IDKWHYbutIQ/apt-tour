import './firstPaint.js'
import {periods} from './lighting.js'
import {survey,fields,solve,storeSurvey,sameSurvey} from './survey.js'
import {surface,equipment,parentOf,childrenOf,onTop,attach,detach,changePiece} from './surfaces.js'
import {monitorSize} from './layout.js'
import {layoutName,layoutLimit} from './inventory.js'
import {openInventory,openSnapshot,snapshot} from './persistence.js'
import {placed,adjustChair,nearestWall,mounted,alongX,sides,snap,constrain,freePosition,warning,openingWarning,frontZone} from './placement.js'
import {drawing} from './drawing.js'
import './style.css'
import {createIcons,Sun,Lightbulb,Box,Scan,Footprints,Sofa,CircleHelp,Maximize,ChevronUp,Grid2x2,Bed,CookingPot,Bath,DoorOpen,Tags,Ruler,Armchair,Minus,Plus,RotateCcw,RotateCw,LogOut,Info,Pencil,X,Trash2,Undo2,Download,Upload,ChevronLeft,Package,Archive,Copy,Redo2,ChevronRight,Move,CopyPlus} from 'lucide'
import {rooms,roomById,roomAt,listedArea,shownArea,ceiling,size as dimensions,measuredOnSite} from './apartment.js'
import {catalog,item,initialLayout} from './furniture.js'
import {viewer} from './viewer.js'
const icons=()=>createIcons({icons:{Sun,Lightbulb,Box,Scan,Footprints,Sofa,CircleHelp,Maximize,ChevronUp,Grid2x2,Bed,CookingPot,Bath,DoorOpen,Tags,Ruler,Armchair,Minus,Plus,RotateCcw,RotateCw,LogOut,Info,Pencil,X,Trash2,Undo2,Download,Upload,ChevronLeft,Package,Archive,Copy,Redo2,ChevronRight,Move,CopyPlus}})
const el=id=>document.getElementById(id)
const all=q=>[...document.querySelectorAll(q)]
const icon=name=>'<i data-lucide="'+name+'"></i>'
const compact=()=>matchMedia('(max-width:820px),(max-height:600px)').matches
const area=r=>r.area.toFixed(1)+' m²'
const size=r=>r.w.toFixed(2)+' × '+r.d.toFixed(2)+' m'
let selected='',mode='model',editing=false,measuring=false,chosen=null,timer
let grid=.05,storage,saveStatus
function reportSave(status){
  saveStatus=status
  if(el('saveStatus'))el('saveStatus').textContent=status
}
try{
  storage=window.localStorage
  const storedGrid=storage.getItem('forma.grid')
  if(['0','0.05','0.1'].includes(storedGrid))grid=Number(storedGrid)
  el('title').firstChild.textContent=storage.getItem('forma.title')||'My apartment'
}catch{}
const inventory=await openInventory(catalog,storage,import.meta.env.DEV?'/api/layout':null,reportSave)
if(inventory.survey&&storeSurvey(inventory.survey)){
  location.reload()
  await new Promise(()=>{})
}
let items=inventory.items
viewer.grid(grid)
let tab='placed',targetRoom='one',moving=false,grab=null
const past=[],future=[]
let current=JSON.stringify(items)
function save(){
  const next=JSON.stringify(items)
  if(current===next)return
  past.push(current)
  if(past.length>60)past.shift()
  future.length=0;current=next
  persist()
}
function persist(){
  if(el('undo'))el('undo').disabled=!past.length
  if(el('redo'))el('redo').disabled=!future.length
  inventory.save(items)
}
function message(text){
  el('hint').textContent=text;el('hint').hidden=false
  clearTimeout(timer);timer=setTimeout(()=>el('hint').hidden=true,3300)
}
viewer.message=message
viewer.onStart=()=>{
  el('loading').classList.add('done')
  setTimeout(()=>el('loading').remove(),300)
}
let waiting
viewer.onBusy=on=>{
  clearTimeout(waiting)
  if(on)waiting=setTimeout(()=>message('Preparing the light…'),200)
}
function measure(on){
  if(on&&editing)edit(false)
  measuring=on
  viewer.measure(on)
  for(const b of all('[data-measure]'))b.setAttribute('aria-pressed',on)
  labels()
  if(on)message('Mark two points to measure between them')
  else el('hint').hidden=true
}
for(const b of all('[data-measure]'))b.onclick=()=>{measure(!measuring);b.blur()}
const list=[{id:'',name:'All rooms',icon:'grid-2x2'},...rooms]
el('roomlist').innerHTML=list.map(r=>`<button data-room="${r.id}">${icon(r.icon)}${r.name}<span>${r.id?area(r):shownArea+' m²'}</span></button>`).join('')
function labels(){
  const show=el('names').checked,measure=el('dims').checked
  el('labels').hidden=editing||measuring||mode==='walk'||(!show&&!measure)
  el('labels').replaceChildren()
  viewer.labels(rooms.map(r=>{
    const node=document.createElement('button')
    node.className='tag'
    node.innerHTML=(show?r.name:'')+'<small>'+(measure?size(r):area(r))+'</small>'
    node.onclick=()=>select(r.id)
    el('labels').append(node)
    return {r,node}
  }))
}
function collapse(flag){
  el('rooms').classList.toggle('closed',flag)
  el('collapse').setAttribute('aria-expanded',!flag)
  viewer.invalidate()
}
function highlight(id){
  selected=id
  for(const node of all('[data-room]'))node.classList.toggle('selected',node.dataset.room===id)
}
function select(id){
  if(mode==='walk'&&!id){switchMode('model','');return}
  if(mode!=='walk'&&selected===id)id=''
  if(viewer.select(id)===false)return
  highlight(id)
  if(editing&&id){
    targetRoom=id
    if(el('destination'))el('destination').value=id
    if(chosen&&roomAt(chosen.x,chosen.z).id!==id)pick(null)
  }
  if(compact()||mode==='walk')collapse(true)
}
viewer.onRoom=select
viewer.onEnter=r=>{
  if(!r)return
  if(el('here').textContent!==r.name)el('here').textContent=r.name
  if(r.id!==selected)highlight(r.id)
}
el('collapse').onclick=()=>collapse(!el('rooms').classList.contains('closed'))
for(const node of all('[data-room]'))node.onclick=()=>select(node.dataset.room)
el('names').onchange=el('dims').onchange=labels
function setLighting(){
  viewer.lighting(el('period').value,el('bulbs').checked)
}
try{
  const time=localStorage.getItem('forma.period')
  if(periods.includes(time))el('period').value=time
  el('bulbs').checked=localStorage.getItem('forma.bulbs')!=='off'
}catch{}
setLighting()
el('period').onchange=el('bulbs').onchange=()=>{
  setLighting()
  try{
    localStorage.setItem('forma.period',el('period').value)
    localStorage.setItem('forma.bulbs',el('bulbs').checked?'on':'off')
  }catch{}
  el('period').blur()
  el('bulbs').blur()
}
el('pieces').onchange=()=>{
  if(!el('pieces').checked&&editing)edit(false)
  viewer.show(el('pieces').checked)
}
function switchMode(next,id=selected){
  if(next==='walk'&&editing)edit(false)
  const walk=next==='walk'
  if(mode==='walk'&&!walk)id=''
  if(!viewer.mode(next,id))return
  mode=next
  for(const b of all('[data-view]'))b.classList.toggle('selected',b.dataset.view===next)
  el('tools').hidden=walk;el('walkTools').hidden=!walk
  el('pad').hidden=!walk||!matchMedia('(pointer:coarse)').matches
  el('pieces').closest('.settings').hidden=walk
  el('lighting').hidden=next==='plan'
  el('estimates').hidden=walk
  el('furnish').hidden=walk
  collapse(compact()||walk)
  highlight(id)
  if(!walk)viewer.select(id)
  labels()
}
for(const button of all('[data-view]'))button.onclick=()=>switchMode(button.dataset.view)
el('plus').onclick=()=>viewer.zoom(1.2)
el('minus').onclick=()=>viewer.zoom(1/1.2)
el('percent').onclick=()=>viewer.zoom(0)
el('fit').onclick=()=>{select('');viewer.reset()}
el('cw').onclick=()=>viewer.rotate(mode==='plan'?Math.PI/2:Math.PI/4)
el('ccw').onclick=()=>viewer.rotate(mode==='plan'?-Math.PI/2:-Math.PI/4)
el('compass').onclick=()=>viewer.orient()
el('leave').onclick=()=>switchMode('model')
el('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{message('Full screen is unavailable in this browser')}
}
document.addEventListener('keydown',e=>{
  if(!el('dialog').open&&!/INPUT|SELECT/.test(e.target.tagName)&&e.key.toLowerCase()==='m'&&!e.ctrlKey&&!e.metaKey)measure(!measuring)
  if(e.key==='Escape'&&!el('dialog').open){
    if(measuring)measure(false)
    else if(mode==='walk')switchMode('model')
    else if(moving)setMoving(false)
    else if(chosen)pick(null)
    else if(editing)edit(false)
    else select('')
  }
})
function dialog(title,content){
  el('dialogBody').innerHTML=`<div class="row"><h2>${title}</h2><button class="icon" title="Close" id="close">${icon('x')}</button></div>${content}`
  icons()
  el('close').onclick=()=>el('dialog').close()
  el('dialog').showModal()
}
el('title').onclick=()=>{
  dialog('Apartment name','<form method="dialog"><p><input aria-label="Apartment name" id="newName" required maxlength="45"></p><button class="primary">Save</button></form>')
  el('newName').value=el('title').firstChild.textContent
  el('newName').select()
  el('newName').form.onsubmit=()=>{
    const name=el('newName').value.trim()||'My apartment'
    el('title').firstChild.textContent=name;localStorage.setItem('forma.title',name)
  }
}
el('estimates').onclick=()=>dialog('Measurements',`
<p>${measuredOnSite?'You entered '+Object.keys(survey.measured).length+' of '+fields.length+' measurements. The other sizes still':'These sizes'} come from the walkthrough video. Camera positions were solved from fixed points in 38 frames, with the 15 cm wall tiles, 60 cm appliances and standard door leaves as scale. The result was then balanced with the floor plan and the listed ${listedArea} m². The hall is included. Walls and the shared staircase are excluded.</p>
<table><tr><th>Room</th><th>Inside dimensions</th><th>Area</th></tr>
${rooms.map(r=>`<tr><td>${r.name}</td><td>${size(r)}</td><td>${area(r)}</td></tr>`).join('')}
<tr><th>Total</th><td></td><th>${shownArea} m²</th></tr></table>
<p>Expect an error of 3–7 cm in the kitchen and bathroom, 5–10 cm in Zimmer 2 and the hall, and up to 15 cm in Zimmer 1. The ceiling is about ${ceiling.toFixed(2)} m high (± 4 cm). The Zimmer 1 window was barely visible in the video, so its size is copied from Zimmer 2. Measure on site before ordering anything that has to fit exactly.</p><div class="row choices"><button class="primary" id="enterSizes">Enter my measurements</button><button class="outline" id="downloadPlan">Download floor plan</button></div>`)
function measurementForm(){
  const cm=v=>Number((v*100).toFixed(1))
  dialog('Enter measurements',`<p>Fill in what you measured on site, in centimetres, between finished walls. Leave the rest empty. Empty sizes stay estimates and adjust so that the rooms still fit together. Your furniture keeps its distance to the nearest walls.</p>
    <form id="sizes" novalidate>${[...new Set(fields.map(f=>f.group))].map(group=>`<h3>${group}</h3>`+fields.filter(f=>f.group===group).map(f=>
      `<label><span>${f.label}</span><input type="number" step="0.1" inputmode="decimal" name="${f.id}" value="${survey.measured[f.id]===undefined?'':cm(survey.measured[f.id])}" placeholder="${cm(dimensions[f.id])}"><small>${survey.measured[f.id]===undefined?'± '+cm(f.error):''}</small></label>`).join('')).join('')}
      <div id="sizesError" class="warning" role="alert"></div>
      <div class="row choices"><button class="primary">Apply</button>${measuredOnSite?'<button type="button" class="outline" id="clearSizes">Back to the video sizes</button>':''}</div></form>`)
  const apply=measured=>{
    try{solve(measured)}catch(error){el('sizesError').textContent=error.message;return}
    if(sameSurvey({measured},survey)){el('dialog').close();return}
    if(storeSurvey({measured,changedAt:Math.max(Date.now(),survey.changedAt+1)}))location.reload()
    else el('sizesError').textContent='This browser does not allow saving, so the sizes cannot be applied.'
  }
  el('sizes').onsubmit=e=>{
    e.preventDefault()
    const inputs=[...el('sizes').querySelectorAll('input')]
    const bad=inputs.find(i=>i.validity.badInput)
    if(bad){el('sizesError').textContent='Enter numbers only';bad.focus();return}
    apply(Object.fromEntries(inputs.filter(i=>i.value!=='').map(i=>[i.name,Math.round(i.valueAsNumber*10)/1000])))
  }
  if(el('clearSizes'))el('clearSizes').onclick=()=>apply({})
}
el('help').onclick=()=>dialog('Tour guide',`
<p><strong>3D View</strong> &nbsp; Drag to orbit. Scroll or pinch to zoom. Right-drag or Shift-drag to pan. Select a room to focus on it.</p>
<p><strong>Floor Plan</strong> &nbsp; Drag to pan. Use the compass to match the orientation of your blueprint. Turn on Dimensions for approximate inside lengths.</p>
<p><strong>Lighting</strong> &nbsp; In Rooms, choose morning for the east-facing Zimmer 2 window, afternoon for the west side, overcast for soft daylight, or evening for the bulbs alone. The 420 lm switch controls one warm bulb per room. The compass needle points north. Sun angles and reflected light are estimates.</p>
<p><strong>Walk</strong> &nbsp; Drag to look around. Move with WASD, turn with the left and right arrows, or tap a nearby floor. Click a door to open or close it, or press E next to one. The Rooms menu lets you jump to any room.</p>
<p><strong>Measure</strong> &nbsp; Press the ruler or M, then click two points in any view. Points stick to walls, windows, doors and furniture edges. The label also splits a slanted line into east–west, north–south and height.</p>
<p><strong>Inventory</strong> &nbsp; Drag pieces directly in 3D View or Floor Plan. Select an item to move it to another room, rotate it, duplicate it or store it. Choose 5 cm, 10 cm or Off for grid snapping. Select a monitor or PC case and use Place on to choose a desk, cabinet or floor. Move also lets you tap a surface. Drag a wall fitting to another wall and adjust its height in Inventory. Typed measurements override snapping. Stored pieces keep their dimensions. Use Catalog for new pieces. The green floor area shows the space that doors and drawers need to open. Save several layouts under different names and switch between them at the top of Inventory. Export keeps a copy of all layouts.</p>
<button class="outline" id="measureHelp">How were the rooms measured?</button>`)
el('dialogBody').addEventListener('click',e=>{
  if(e.target.id!=='downloadPlan')return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([drawing()],{type:'image/svg+xml'}))
  link.download=`Apartment-${listedArea}.svg`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
})
el('dialogBody').addEventListener('click',e=>{
  if(e.target.id==='measureHelp')el('estimates').click()
  if(e.target.id==='enterSizes')measurementForm()
})
function edit(open,selection=null){
  if(open&&measuring)measure(false)
  editing=open;chosen=selection;tab='placed'
  el('stage').classList.toggle('editing',open)
  el('editor').hidden=!open
  el('furnish').classList.toggle('primary',open)
  el('furnish').setAttribute('aria-expanded',open)
  if(open){
    targetRoom=selected||'one'
    el('pieces').checked=true;viewer.show(true)
    if(compact())collapse(true)
  }
  viewer.edit(open);labels();panel()
}
el('furnish').onclick=()=>edit(!editing)
function pick(i){
  chosen=i
  if(i){
    const room=roomAt(i.x,i.z)
    targetRoom=room.id;tab='placed'
    if(selected&&room.id!==selected)select(room.id)
  }
  panel()
}
function historyStep(redo){
  const from=redo?future:past,to=redo?past:future
  if(!from.length||grab)return
  to.push(current);current=from.pop()
  const index=items.indexOf(chosen)
  items=JSON.parse(current)
  const next=items[index]
  chosen=next&&!next.stored&&next.type===chosen?.type&&items.length===JSON.parse(to.at(-1)).length?next:null
  persist();panel();message(redo?'Edit redone':'Edit undone')
}
function check(){
  if(!chosen)return
  const hard=warning(chosen,items)||childrenOf(chosen,items).map(i=>warning(i,items)).find(Boolean)
  const doors=openingWarning(chosen,items),reason=hard||doors
  if(el('collision'))el('collision').textContent=reason
  viewer.markWarning(!!reason)
  viewer.zone(frontZone(chosen),!!doors)
}
function setMoving(on){
  moving=on
  el('stage').classList.toggle('moving',on)
  if(el('move'))el('move').textContent=on?'Cancel':'Move'
  el('tip').textContent=chosen?.wall?'Tap near a wall to place the item':
    chosen&&equipment(chosen)?'Tap a surface or the floor':'Tap a floor spot to place the item'
  el('tip').hidden=!on
}
function wallOffset(i){
  const axis=alongX(i.wall)?'x':'z'
  return Math.round((i[axis]-roomAt(i.x,i.z)[axis])*100)
}
function moveTo(i,x,z){
  const r=roomAt(x,z)||(i.wall&&grab?roomAt(i.x,i.z):null)
  const pos=i.onSurface?onTop(i,parentOf(i,items),x,z,grid):
    i.wall?nearestWall(i,r,x,z,grid):constrain(i,r,x,z,grid)
  if(!pos||!changePiece(i,pos,items))return false
  viewer.move(i)
  for(const a of childrenOf(i,items))viewer.move(a,false)
  if(el('wall')){
    el('wall').value=i.wall
    el('along').value=wallOffset(i)
  }
  if(el('roomChoice')){
    if(!i.wall)for(const k of ['x','z'])el('val'+k).value=Number((i[k]*100).toFixed(2))
    el('roomChoice').value=roomAt(i.x,i.z).id
  }
  check()
  return true
}
viewer.onGrab=i=>{
  grab=[i,...childrenOf(i,items)].map(a=>[a,{...a}])
  chosen=i
  if(editing)panel()
  else viewer.furniture(placed(items),i)
  el('labels').hidden=true
}
viewer.onMove=moveTo
viewer.onCancel=i=>{
  if(grab)for(const [a,previous] of grab)Object.assign(a,previous)
  grab=null;chosen=null;labels();panel()
}
viewer.onDrop=i=>{
  grab=null
  save()
  if(!editing)edit(true,i)
  else pick(i)
}
viewer.onFloor=(x,z,hit)=>{
  if(!moving||!chosen)return
  if(equipment(chosen)){
    if(hit){
      const {base,point}=hit
      if(!attach(chosen,base,items,grid))return message('This item does not fit on that surface')
      const pos=onTop(chosen,base,point.x,point.z,grid)
      if(pos)Object.assign(chosen,pos)
    }else{
      const pos=constrain(chosen,roomAt(x,z),x,z,grid)
      if(!pos)return message('Choose a room with enough space')
      detach(chosen);Object.assign(chosen,pos)
    }
    save();pick(chosen);return
  }
  if(!moveTo(chosen,x,z))return message('Choose a room with enough space')
  save();pick(chosen)
}
function changeWall(wall){
  const r=roomAt(chosen.x,chosen.z)
  const pos=mounted(chosen,r,r.cx,r.cz,grid,wall)
  if(pos){Object.assign(chosen,pos);save()}
  else message('Not enough space on this wall')
  panel()
}
function rotatePiece(){
  if(chosen.wall)return changeWall(sides[(sides.indexOf(chosen.wall)+1)%4])
  const turn={...chosen,rotation:(chosen.rotation+90)%360}
  const pos=turn.onSurface?onTop(turn,parentOf(turn,items),turn.x,turn.z,grid):
    constrain(turn,roomAt(turn.x,turn.z),turn.x,turn.z,grid)
  if(!pos||!changePiece(chosen,{...turn,...pos},items))return message('Not enough room to rotate this piece')
  save();panel()
}
function relocate(i,room,add=false,preferLast=false){
  if(add&&items.length>=300)return message('Layout limit reached')
  if(add)delete i.surfaceId
  const support=parentOf(i,items)
  const desk=items.find(a=>!a.stored&&['jummico','desk','table'].includes(a.type)&&roomAt(a.x,a.z)===room)
  const target=support||(add&&!preferLast&&i.type==='monitor'?desk:null)
  if(target&&roomAt(target.x,target.z)===room&&attach(i,target,items,grid)){
    i.stored=false
    if(add)items.push(i)
    save();pick(i);return
  }
  // Replacing a stored unit should preserve its exact fitted position if still free.
  const floor={...i}
  if(equipment(i))detach(floor)
  const pos=freePosition(floor,room,items.filter(a=>a!==i&&(!i.surfaceId||a.onSurface!==i.surfaceId)),preferLast?i:undefined,preferLast&&!add?0:grid)
  if(!pos){
    if(el('roomChoice'))el('roomChoice').value=roomAt(i.x,i.z).id
    return message('No clear space found in '+room.name)
  }
  if(equipment(i))detach(i)
  if(!changePiece(i,{...pos,stored:false},items))return message('The equipment does not fit here')
  if(add)items.push(i)
  save();pick(i)
}
function storeDevices(base){
  for(const device of childrenOf(base,items)){
    detach(device)
    device.stored=true
  }
}
function storePiece(){
  const name=catalog[chosen.type].name
  storeDevices(chosen)
  if(equipment(chosen))detach(chosen)
  chosen.stored=true
  save();tab='stored';pick(null);message(name+' moved to storage')
}
function removePiece(i){
  storeDevices(i)
  items=items.filter(o=>o!==i)
  save();pick(null);message('Item deleted · Undo to restore')
}
function changeTab(next){
  tab=next;chosen=null;panel()
}
function options(id){
  return rooms.map(r=>`<option value="${r.id}" ${r.id===id?'selected':''}>${r.name}</option>`).join('')
}
function picture(type){
  const image=viewer.thumbnail(type)
  return image?`<img class="thumb" alt="" src="${image}">`:icon('box')
}
function description(i){
  const label=i.type==='monitor'?i.inches+'″ '+(i.portrait?'portrait':'landscape')+' monitor':catalog[i.type].name
  const dims=[i.w,i.d,i.h].map(v=>Number((v*100).toFixed(i.type==='a3'?2:1))).join(' × ')
  return `<span class="item-info"><strong>${label}</strong><small>${dims} cm</small></span>`
}
function listButton(i){
  const n=items.indexOf(i)
  if(!i.stored)return `<button class="piece" data-num="${n}">${picture(i.type)}${description(i)}${icon('chevron-right')}</button>`
  return `<div class="piece">${picture(i.type)}${description(i)}<button class="primary" data-place="${n}">Place</button><button class="icon danger" title="Delete ${catalog[i.type].name}" data-delete="${n}">${icon('trash-2')}</button></div>`
}
// The open layout autosaves. The others wait under their own names.
function openLayout(next){
  inventory.name=next.name;items=next.items
  past.length=future.length=0;current=JSON.stringify(items);chosen=null
  persist();panel()
}
function freeName(name){
  const taken=[inventory,...inventory.others].map(l=>l.name)
  let result=name
  for(let n=2;taken.includes(result);n++)result=name.slice(0,36)+' '+n
  return result
}
function askName(title,value,done){
  dialog(title,'<form method="dialog"><p><input aria-label="Layout name" id="newLayout" required maxlength="40"></p><button class="primary">Save</button></form>')
  el('newLayout').value=value;el('newLayout').select()
  el('newLayout').form.onsubmit=()=>done(layoutName(el('newLayout').value,value))
}
function layoutControls(){
  const list=[{name:inventory.name,value:''},...inventory.others.map(({name},n)=>({name,value:n}))]
    .sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
  el('layout').replaceChildren(...list.map(({name,value})=>new Option(name,value,value==='',value==='')))
  const keep=()=>({name:inventory.name,items})
  el('layout').onchange=e=>{
    const n=Number(e.target.value),next=inventory.others[n]
    inventory.others.splice(n,1,keep())
    openLayout(next);message(next.name+' opened')
  }
  el('layoutAdd').onclick=()=>{
    if(inventory.others.length>=layoutLimit-1)return message('You can keep up to '+layoutLimit+' layouts')
    askName('Save as a new layout',freeName('Layout '+(inventory.others.length+2)),name=>{
      name=freeName(name)
      inventory.others.push({name:inventory.name,items:structuredClone(items)})
      inventory.name=name;persist();panel();message('You are now editing '+name)
    })
  }
  el('layoutRename').onclick=()=>askName('Rename layout',inventory.name,name=>{
    if(name===inventory.name)return
    inventory.name=freeName(name);persist();panel()
  })
  el('layoutDelete').onclick=()=>{
    dialog('Delete this layout?','<p></p><button class="primary" id="confirm">Delete layout</button>')
    el('dialogBody').querySelector('p').textContent=`“${inventory.name}” and its furniture will be removed. The other layouts stay. This cannot be undone.`
    el('confirm').onclick=()=>{el('dialog').close();openLayout(inventory.others.shift())}
  }
}
function importLayouts(data){
  const saved=openSnapshot(data,catalog)
  if(inventory.others.length+1+saved.others.length>=layoutLimit)return message('Delete a layout first. You can keep up to '+layoutLimit)
  inventory.others.push({name:inventory.name,items})
  const name=freeName(saved.name)
  for(const l of saved.others)inventory.others.push({name:freeName(l.name),items:l.items})
  tab='placed';openLayout({name,items:saved.items})
  message('Imported as '+name+'. Your previous layout is still in the list')
  if(saved.survey.changedAt<=survey.changedAt||sameSurvey(saved.survey,survey))return
  dialog('Use the measurements from this file?','<p>The file contains newer room measurements than this browser. All layouts will adjust to them.</p><button class="primary" id="confirm">Use these measurements</button>')
  el('confirm').onclick=async()=>{
    await inventory.save(items)
    if(storeSurvey(saved.survey))location.reload()
  }
}
function listPanel(a){
  const active=placed(items),stored=items.filter(i=>i.stored)
  const tabs=[['placed','Placed '+active.length],['stored','Stored '+stored.length],['catalog','Catalog']]
  a.innerHTML+=`<div class="inv-tabs">${tabs.map(([key,label])=>`<button data-tab="${key}" aria-pressed="${tab===key}">${label}</button>`).join('')}</div>
    ${tab==='placed'?'':`<label class="target">Place in<select id="destination">${options(targetRoom)}</select></label>`}
    <div id="shelf"></div>
    <div class="inv-footer"><div class="row"><button class="outline" id="export">${icon('download')}Export</button><button class="outline" id="import">${icon('upload')}Import</button></div>
    <button id="restore">${icon('undo-2')}Restore original layout</button></div>`
  const shelf=el('shelf')
  if(tab==='placed'){
    shelf.innerHTML=rooms.map(r=>{
      const pieces=active.filter(i=>roomAt(i.x,i.z)===r)
      if(!pieces.length)return ''
      return '<h3>'+r.name+'</h3>'+pieces.map(listButton).join('')
    }).join('')||'<p class="empty">The apartment is empty. Choose a piece from Stored or Catalog.</p>'
    for(const node of all('[data-num]'))node.onclick=()=>pick(items[node.dataset.num])
  }else if(tab==='stored'){
    shelf.innerHTML=stored.map(listButton).join('')||`<div class="empty">${icon('archive')}<h3>Nothing stored yet</h3><p>Select a placed piece and choose Store to keep it here.</p></div>`
    for(const node of all('[data-place]'))node.onclick=()=>relocate(items[node.dataset.place],roomById(targetRoom),false,true)
    for(const node of all('[data-delete]'))node.onclick=()=>removePiece(items[node.dataset.delete])
  }else{
    shelf.className='product-grid'
    shelf.innerHTML=['obn61','monitor','a3','table','jummico','songmics','yicensen','upper','hood','mirror','heater','shower','washer','dishwasher','bed','chair','desk','sofa','wardrobe',...Object.keys(catalog)].filter((k,n,arr)=>arr.indexOf(k)===n&&catalog[k]).map(type=>{
      const i=item(type,0,0)
      return `<button title="Add ${catalog[type].name}" data-add="${type}">${picture(type)}${icon('plus')}${description(i)}</button>`
    }).join('')
    for(const node of all('[data-add]'))node.onclick=()=>relocate(item(node.dataset.add,0,0),roomById(targetRoom),true)
  }
  if(el('destination'))el('destination').onchange=e=>targetRoom=e.target.value
  for(const node of all('[data-tab]'))node.onclick=()=>changeTab(node.dataset.tab)
  el('restore').onclick=()=>{
    dialog('Restore original layout?','<p>This replaces the edits and stored pieces in this layout with the desk and the kitchen and bathroom fixtures. Your other layouts stay.</p><button class="primary" id="confirm">Restore layout</button>')
    el('confirm').onclick=()=>{items=initialLayout();save();changeTab('placed');el('dialog').close()}
  }
  el('export').onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(items,inventory),null,2)],{type:'application/json'}))
    link.download='forma-inventory.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  el('import').onclick=()=>{
    const file=document.createElement('input')
    file.type='file';file.accept='.json'
    file.onchange=async()=>{
      try{importLayouts(JSON.parse(await file.files[0].text()))}
      catch{message('Choose a valid Forma layout file')}
    }
    file.click()
  }
}
function supportFields(i){
  if(!equipment(i))return ''
  const choices=items.map((base,n)=>{
    if(base.stored||!surface(base))return ''
    const label=catalog[base.type].name+' · '+roomAt(base.x,base.z).name+' #'+(n+1)
    return `<option value="${n}" ${base===parentOf(i,items)?'selected':''}>${label}</option>`
  }).join('')
  return `<label>Place on<select id="support"><option value="-1">Floor</option>${choices}</select></label>`
}
function monitorFields(i){
  return `<div class="row"><label>Diagonal (in)<input type="number" id="diagonal" value="${i.inches}" min="10" max="85" step="0.1"></label>
    <label>Aspect ratio<select id="aspect">${[16,21,32].map(a=>'<option value="'+a+'" '+(a===i.aspect?'selected':'')+'>'+a+':9</option>').join('')}</select></label></div>
    <label>Screen orientation<select id="orientation"><option value="landscape">Horizontal</option><option value="portrait" ${i.portrait?'selected':''}>Vertical</option></select></label>
    <label>Screen bottom above surface (cm)<input type="number" id="gap" min="0" step="0.1" value="${Number((i.gap*100).toFixed(2))}"></label>
    <input type="range" id="gapSlider" aria-label="Screen height" min="0" max="${Math.floor((ceiling-(i.y??0)-i.h+i.gap)*100)}" value="${Math.round(i.gap*100)}">`
}
function chairFields(i){
  return `<div class="row">
    <label>Seat (45–55 cm)<input id="seat" type="number" min="45" max="55" step="1" value="${i.seat}"></label>
    <label>Headrest (0–7 cm)<input id="head" type="number" min="0" max="7" step="1" value="${i.head}"></label>
  </div>
  <label>Footrest<select id="footrest"><option value="in">Tucked away</option>
    <option value="out" ${i.extended?'selected':''}>Extended · 42 cm</option></select></label>`
}
function itemPanel(a){
  const lift=catalog[chosen.type].lift
  const wall=chosen.wall
  const maxY=Math.floor((ceiling-chosen.h)*100+1e-6)
  const screen=chosen.type==='monitor',office=chosen.type==='obn61'
  const field=(k,name)=>`<label>${name}<input type="number" step="0.01" id="val${k}" value="${Number((chosen[k]*100).toFixed(2))}"></label>`
  a.innerHTML+=`<div class="selected-piece">${picture(chosen.type)}${description(chosen)}</div>
  <div class="item-actions">
    <button id="moveBtn">${icon('move')}<span id="move">Move</span></button>
    <button id="spin">${icon('rotate-cw')}Rotate</button>
    <button id="copy">${icon('copy')}Copy</button>
    <button id="store">${icon('archive')}Store</button>
  </div>
  <div id="collision" class="warning" role="status"></div>
  <section><label>Room<select id="roomChoice">${options(roomAt(chosen.x,chosen.z).id)}</select></label>
  ${supportFields(chosen)}
  ${lift?`<label class="lift">Desk height · ${lift[0]}–${lift[1]} cm<input id="lift" type="range" min="${lift[0]}" max="${lift[1]}" value="${Math.round(chosen.h*100)}"></label>`:''}
  ${office?chairFields(chosen):screen?monitorFields(chosen):`<div class="row">${field('w','Width (cm)')}${field('d','Depth (cm)')}${field('h','Height (cm)')}</div>`}
  ${wall?`<label>Wall<select id="wall">${sides.map(side=>'<option '+(side===wall?'selected':'')+' value="'+side+'">'+side[0].toUpperCase()+side.slice(1)+'</option>').join('')}</select></label>
  <div class="row"><label>Along wall (cm)<input type="number" id="along" value="${wallOffset(chosen)}"></label>${field('y','Bottom (cm)')}</div>
  <label>Height above floor<input type="range" min="0" max="${maxY}" id="height" value="${Math.round(chosen.y*100)}"></label>
  <p>Drag to a wall. Left and right slide along it. Up and down adjust height. Along wall measures to the center from the left or back corner.</p>`:
  `<div class="row">${field('x','X position (cm)')}${field('z','Z position (cm)')}</div>
  <p>${chosen.onSurface?'Drag along the surface. Use Move to tap another surface or the floor.':'Drag or tap Move to place. Arrows follow the grid, or move 1 cm with snapping off. Shift moves 10 cm.'}</p>`}
  <div class="row"><button class="outline danger" id="remove">${icon('trash-2')}Delete</button><button id="done" class="primary">Done</button></div></section>`
  if(chosen.type==='washer'||chosen.type==='dishwasher'){
    const swap=document.createElement('button')
    swap.className='outline'
    swap.textContent='Swap washer and dishwasher'
    const other=items.find(i=>!i.stored&&i.type===(chosen.type==='washer'?'dishwasher':'washer'))
    if(other){
      swap.onclick=()=>{
        for(const k of ['x','z','rotation']){
          const value=chosen[k];chosen[k]=other[k];other[k]=value
        }
        // The two differ slightly in depth. Keep both backs against their wall.
        for(const i of [chosen,other])Object.assign(i,constrain(i,roomAt(i.x,i.z),i.x,i.z))
        save();pick(chosen)
      }
      el('roomChoice').closest('label').after(swap)
    }
  }
  el('roomChoice').onchange=e=>relocate(chosen,roomById(e.target.value))
  el('moveBtn').onclick=()=>setMoving(!moving)
  el('spin').onclick=rotatePiece
  el('copy').onclick=()=>relocate({...chosen},roomAt(chosen.x,chosen.z),true,true)
  el('store').onclick=storePiece
  el('remove').onclick=()=>removePiece(chosen)
  el('done').onclick=()=>pick(null)
  const redraw=()=>{
    el('editor').querySelector('.item-info').outerHTML=description(chosen)
    viewer.furniture(placed(items),chosen);check()
  }
  if(equipment(chosen)){
    el('support').onchange=e=>{
      const base=items[Number(e.target.value)]
      if(base){
        if(!attach(chosen,base,items,grid))message('This item does not fit on that surface')
      }else{
        const floor={...chosen}
        detach(floor)
        const pos=freePosition(floor,roomAt(chosen.x,chosen.z),items.filter(i=>i!==chosen),chosen,grid)
        if(pos){detach(chosen);Object.assign(chosen,pos)}
        else message('No clear floor space in this room')
      }
      save();pick(chosen)
    }
  }
  if(office){
    for(const id of ['seat','head','footrest'])el(id).onchange=()=>{
      const seat=el('seat').valueAsNumber,head=el('head').valueAsNumber
      const valid=el('seat').value&&el('head').value&&el('seat').validity.valid&&el('head').validity.valid
      const next=valid&&adjustChair(chosen,seat,head,el('footrest').value==='out')
      if(next){
        Object.assign(chosen,next);save()
        for(const k of ['x','z'])el('val'+k).value=Number((chosen[k]*100).toFixed(2))
        redraw()
      }else{
        message(valid?'Move the chair farther from the wall':'Enter a whole number in the specified range')
        el('seat').value=chosen.seat
        el('head').value=chosen.head
        el('footrest').value=chosen.extended?'out':'in'
      }
    }
  }
  if(screen){
    const adjust=()=>{
      const inches=el('diagonal').valueAsNumber,gap=el('gap').valueAsNumber/100
      const size=monitorSize(inches,el('orientation').value==='portrait',gap,Number(el('aspect').value))
      if(!(inches>=10&&inches<=85&&gap>=0&&size.h+(chosen.y??0)<=ceiling+1e-8)){
        message('Choose 10–85 inches and a height below the ceiling')
        return false
      }
      const next={...chosen,...size}
      const pos=chosen.onSurface?onTop(next,parentOf(chosen,items),next.x,next.z):
        constrain(next,roomAt(next.x,next.z),next.x,next.z)
      if(!pos){message('The screen does not fit here');return false}
      Object.assign(chosen,size,pos)
      return true
    }
    for(const id of ['diagonal','aspect','orientation','gap']){
      el(id).onchange=()=>{if(adjust())save();panel()}
    }
    el('gapSlider').oninput=e=>{
      el('gap').value=e.target.value
      if(adjust())redraw()
    }
    el('gapSlider').onchange=save
  }
  if(lift){
    el('lift').oninput=e=>{
      if(!changePiece(chosen,{h:e.target.valueAsNumber/100},items)){
        e.target.value=chosen.h*100
        return message('Equipment would reach the ceiling')
      }
      el('valh').value=e.target.value
      redraw()
    }
    el('lift').onchange=save
  }
  if(wall){
    el('wall').onchange=e=>changeWall(e.target.value)
    el('along').onchange=e=>{
      const v=e.target.valueAsNumber/100
      const r=roomAt(chosen.x,chosen.z)
      if(Number.isFinite(v))Object.assign(chosen,mounted(chosen,r,r.x+v,r.z+v))
      save();panel()
    }
    el('height').oninput=e=>setHeight(snap(e.target.valueAsNumber/100,grid))
    el('height').onchange=save
    el('valy').onchange=e=>{
      setHeight(e.target.valueAsNumber/100);save()
    }
  }
  for(const k of wall?['w','h','d']:screen||office?['x','z']:['w','h','d','x','z']){
    const input=el('val'+k)
    input.onchange=()=>{
      const n=input.valueAsNumber/100
      const ok=k==='x'?roomAt(n,chosen.z):k==='z'?roomAt(chosen.x,n):n>=.01&&n<=12
      if(wall){
        const pos=ok&&mounted({...chosen,[k]:n},roomAt(chosen.x,chosen.z),chosen.x,chosen.z)
        if(pos){chosen[k]=n;Object.assign(chosen,pos);save()}
        else message('Enter a size that fits this wall')
        panel();return
      }
      if(lift&&k==='h'&&ok){
        const h=Math.max(lift[0],Math.min(lift[1],Math.round(n*100)))/100
        if(!changePiece(chosen,{h},items))message('Equipment would reach the ceiling')
        el('lift').value=Math.round(chosen.h*100)
      }else if(!ok||!changePiece(chosen,{[k]:n},items))message('Enter a size and position that fit')
      input.value=Number((chosen[k]*100).toFixed(2))
      if(chosen.onSurface)for(const axis of ['x','z'])el('val'+axis).value=Number((chosen[axis]*100).toFixed(2))
      el('roomChoice').value=roomAt(chosen.x,chosen.z).id
      save();redraw()
    }
  }
  check()
}
function setHeight(y){
  if(Number.isFinite(y))chosen.y=Math.max(0,Math.min(ceiling-chosen.h,y))
  el('valy').value=el('height').value=Math.round(chosen.y*100)
  viewer.move(chosen);check()
}
function panel(){
  setMoving(false)
  viewer.furniture(placed(items),chosen)
  if(!chosen)viewer.zone(null)
  const a=el('editor')
  if(!editing){a.replaceChildren();return}
  a.innerHTML=`<div class="inv-head row">
    ${chosen?`<button id="back">${icon('chevron-left')}Inventory</button>`:'<h2>Inventory</h2>'}
    <button class="icon" title="Undo" id="undo" ${past.length?'':'disabled'}>${icon('undo-2')}</button>
    <button class="icon" title="Redo" id="redo" ${future.length?'':'disabled'}>${icon('redo-2')}</button>
    <button class="icon" id="endEdit" title="Close inventory">${icon('x')}</button></div>
    <div id="saveStatus" role="status">${saveStatus}</div>
    ${chosen?'':`<div class="layouts"><select id="layout" aria-label="Layout"></select>
      <button class="icon" id="layoutAdd" title="Save as a new layout">${icon('copy-plus')}</button>
      <button class="icon" id="layoutRename" title="Rename this layout">${icon('pencil')}</button>
      <button class="icon danger" id="layoutDelete" title="Delete this layout" ${inventory.others.length?'':'disabled'}>${icon('trash-2')}</button></div>`}
    <label class="snap">${icon('grid-2x2')}Snap to grid<select id="snap">
    <option value="0">Off</option><option value="0.05">5 cm</option><option value="0.1">10 cm</option></select></label>`
  if(chosen)itemPanel(a)
  else listPanel(a)
  el('snap').value=String(grid)
  el('snap').onchange=e=>{
    grid=Number(e.target.value);viewer.grid(grid)
    try{localStorage.setItem('forma.grid',String(grid))}catch{}
    e.target.blur()
  }
  a.scrollTop=0
  if(chosen)el('back').onclick=()=>pick(null)
  else layoutControls()
  el('undo').onclick=()=>historyStep(false)
  el('redo').onclick=()=>historyStep(true)
  el('endEdit').onclick=()=>edit(false)
  icons()
}
document.addEventListener('keydown',e=>{
  if(!editing||grab||el('dialog').open||/INPUT|SELECT/.test(e.target.tagName))return
  const k=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){
    if(k==='z'||k==='y'){e.preventDefault();historyStep(k==='y'||e.shiftKey)}
    return
  }
  if(!chosen)return
  const step=e.shiftKey ? .10 : grid||.01
  if(k==='delete')removePiece(chosen)
  if(k==='r')rotatePiece()
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(dir){
    e.preventDefault()
    if(chosen.wall){
      if(dir[1])setHeight(snap(chosen.y-dir[1]*step,grid))
      else {
        const delta=dir[0]*step*(chosen.wall==='front'||chosen.wall==='left'?-1:1)
        const r=roomAt(chosen.x,chosen.z)
        Object.assign(chosen,mounted(chosen,r,chosen.x+delta,chosen.z+delta,grid))
        el('along').value=wallOffset(chosen)
        viewer.move(chosen);check()
      }
      save();return
    }
    let [dx,dz]=viewer.direction(...dir)
    if(grid){
      if(Math.abs(dx)>=Math.abs(dz)){dx=Math.sign(dx);dz=0}
      else {dx=0;dz=Math.sign(dz)}
    }
    if(moveTo(chosen,chosen.x+dx*step,chosen.z+dz*step))save()
  }
})
icons();viewer.furniture(placed(items));switchMode('model')

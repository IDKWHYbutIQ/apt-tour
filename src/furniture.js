import {officeChair} from './officeChair.js'
import {danA3,monitor} from './equipment.js'
import {songmics} from './songmics.js'
import {bathtub,heater,tubFittings,washbasin,toilet,roundMirror,glassShelf} from './bathroom.js'
import {cabinet,drawers,corner,sink,stove,fridge,upper,hood} from './kitchen.js'
import {redTable,foldedChairs,coatRack} from './loose.js'
import * as T from 'three'
import {box,cyl,shadow} from './shapes.js'
import {washingMachine,dishwasher} from './appliances.js'
import {jummico} from './jummico.js'
import {quiltedCotton,worktop} from './materials.js'
import {sizes} from './layout.js'
export {initialLayout,item} from './layout.js'

// Native model dimensions in metres [width, height, depth]. Local front = +Z.
// A new product can use either a custom build(g) function or a GLB URL.
const white='#fbfaf5',oak='#c39466',green='#83998d',iron='#373c3b'
function legs(g,w,h,d,m){
  for(const x of [-1,1])for(const z of [-1,1])cyl(g,x*(w/2-.055),h/2,z*(d/2-.055),.026,h,m,.019)
}
// YiE14-1220M, 36 cm steel platform with a 20 cm mattress.
const steel=new T.MeshStandardMaterial({color:'#262729',roughness:.48,metalness:.31})
function yicensen(g){
  for(const s of [-1,1]){
    box(g,0,.333,s*.982,1.20,.054,.036,steel,.003)
    box(g,s*.582,.333,0,.036,.054,1.928,steel,.003)
  }
  for(const x of [-.58,0,.58])for(const z of [-.975,0,.975]){
    box(g,x,.157,z,.038,.302,.038,steel,.003)
    box(g,x,.005,z,.04,.01,.04,'#111214',.002)
  }
  box(g,0,.316,0,.036,.044,1.928,steel,.002)
  for(let n=0;n<14;n++)box(g,0,.349,-.91+n*.14,1.128,.022,.035,steel,.002)
  const mattress=new T.Group()
  mattress.name='Mattress'
  mattress.position.y=.36
  g.add(mattress)
  box(mattress,0,.088,0,1.194,.176,1.994,'#e1e2de',.023)
  for(const y of [.022,.167])box(mattress,0,y,0,1.2,.007,2,'#acb8b8',.0035)
  box(mattress,0,.182,0,1.198,.036,1.998,quiltedCotton,.018)
}
export const catalog={
  obn61:{name:'SONGMICS OBN61BKV1 chair',size:sizes.obn61,build:officeChair,dynamic:true},
  a3:{name:'Lian Li DAN A3-mATX',size:sizes.a3,build:danA3},
  monitor:{name:'Monitor',size:sizes.monitor,build:monitor,dynamic:true},
  yicensen:{name:'Yicensen bed + mattress',size:sizes.yicensen,build:yicensen},
  washer:{name:'Washing machine',size:sizes.washer,build:washingMachine},
  dishwasher:{name:'Dishwasher',size:sizes.dishwasher,fitted:true,build:dishwasher},
  endCabinet:{name:'Drawer cabinet',size:sizes.endCabinet,wide:true,build:drawers},
  hutch:{name:'Double base cabinet',size:sizes.hutch,wide:true,build:(g,i)=>cabinet(g,i,.60)},
  cabinet:{name:'Base cabinet',size:sizes.cabinet,wide:true,build:cabinet},
  corner:{name:'Corner worktop',size:sizes.corner,wide:true,build:corner},
  hob:{name:'Stove & oven',size:sizes.hob,build:stove},
  sink:{name:'Kitchen sink',size:sizes.sink,wide:true,build:sink},
  fridge:{name:'Built-in fridge',size:sizes.fridge,build:fridge},
  songmics:{name:'SONGMICS RYG83H wardrobe',size:sizes.songmics,build:songmics},
  upper:{name:'Kitchen wall cupboard',size:sizes.upper,wide:true,build:upper},
  hood:{name:'Cupboard with extractor',size:sizes.hood,build:hood},
  shower:{name:'Bath mixer & shower rail',size:sizes.shower,build:tubFittings},
  heater:{name:'Durchlauferhitzer',size:sizes.heater,build:heater},
  mirror:{name:'Round mosaic mirror',size:sizes.mirror,build:roundMirror},
  glassShelf:{name:'Glass shelf',size:sizes.glassShelf,build:glassShelf},
  coatRack:{name:'Coat rack',size:sizes.coatRack,build:coatRack},
  redTable:{name:'Table with red legs',size:sizes.redTable,build:redTable},
  foldedChairs:{name:'Two folding chairs',size:sizes.foldedChairs,build:foldedChairs},
  tub:{name:'Bathtub',size:sizes.tub,build:bathtub},
  basin:{name:'Washbasin',size:sizes.basin,build:washbasin},
  toilet:{name:'Toilet',size:sizes.toilet,build:toilet},
  bed:{name:'Bed',size:sizes.bed,build(g){
    box(g,0,.22,0,1.4,.32,2.08,oak,.024)
    box(g,0,.49,-1,1.4,.92,.09,oak,.02)
    box(g,0,.48,.04,1.39,.24,1.99,white,.095)
    box(g,0,.58,.365,1.4,.16,1.37,green,.07)
    for(const x of [-.34,.34])box(g,x,.66,-.665,.619,.18,.44,white,.085)
  }},
  jummico:{name:'JUMMICO desk',size:sizes.jummico,build:jummico,lift:[73,118]},
  desk:{name:'Desk',size:sizes.desk,build(g){
    legs(g,1.4,.70,.68,iron);box(g,0,.724,0,1.4,.052,.68,oak,.012)
  }},
  table:{name:'Oak table',size:sizes.table,build(g){
    box(g,0,.73,0,1.6,.04,.8,worktop,.009)
    for(const x of [-.73,.73])for(const z of [-.33,.33])
      box(g,x,.355,z,.065,.71,.065,oak,.004)
  }},
  chair:{name:'Chair',size:sizes.chair,build(g){
    legs(g,.46,.44,.46,oak);box(g,0,.45,0,.46,.067,.46,green,.028)
    box(g,0,.63,-.225,.46,.38,.05,green,.02)
  }},
  wardrobe:{name:'Wardrobe',size:sizes.wardrobe,build(g){
    box(g,0,1.12,-.01,1.6,2.24,.58,oak)
    for(const s of [-1,1]){
      box(g,s*.4,1.14,.28,.792,2.19,.027,'#ebdfce')
      box(g,s*.055,1,.3,.02,.4,.03,iron)
    }
  }},
  sofa:{name:'Sofa',size:sizes.sofa,build(g){
    legs(g,2.12,.19,.85,oak)
    const cloth='#ad6347'
    box(g,0,.234,0,2.2,.23,.94,cloth,.06)
    for(const s of [-1,1]){
      box(g,s*1,.45,0,.2,.48,.94,cloth,.08)
      box(g,s*.45,.45,.083,.89,.2,.75,cloth,.075)
      box(g,s*.45,.639,-.34,.895,.46,.25,cloth,.1)
    }
  }}
}
export function makePiece(parent,it,onLoad,onError){
  const def=catalog[it.type],g=new T.Group()
  g.position.set(it.x,it.y??0,it.z);g.rotation.y=it.rotation*Math.PI/180
  g.userData.item=it;parent.add(g)
  const [w,h,d]=def.size
  // Wide units redraw their doors for the current width and only stretch otherwise.
  if(!def.dynamic)g.scale.set(def.wide?1:it.w/w,def.lift?1:it.h/h,it.d/d)
  if(!it.wall)shadow(g,0,0,it.type==='monitor' ? .20 : def.wide ? it.w : w,def.dynamic ? it.d : d,it.onSurface ? .23 : .39,it.onSurface ? .002 : .006)
  if(def.build)def.build(g,it)
  else import('three/addons/loaders/GLTFLoader.js')
    .then(({GLTFLoader})=>new GLTFLoader().loadAsync(def.url))
    .then(({scene})=>{
      const bbox=new T.Box3().setFromObject(scene)
      const dim=bbox.getSize(new T.Vector3()),center=bbox.getCenter(new T.Vector3())
      const fitted=new T.Group()
      scene.position.sub(new T.Vector3(center.x,bbox.min.y,center.z))
      fitted.scale.set(w/dim.x,h/dim.y,d/dim.z)
      scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
      fitted.add(scene);g.add(fitted);onLoad()
    }).catch(onError)
  return g
}

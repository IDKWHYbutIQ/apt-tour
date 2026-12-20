import {officeChair} from './officeChair.js'
import {danA3,monitor} from './equipment.js'
import {songmics} from './songmics.js'
import {bathtub,heater,tubFittings} from './bathroom.js'
import * as T from 'three'
import {box,cyl,chrome,shadow} from './shapes.js'
import {washingMachine,dishwasher} from './appliances.js'
import {jummico} from './jummico.js'
import {quiltedCotton,reflection,stile,rail,insetWood,sideWood,worktop} from './materials.js'
import {sizes} from './layout.js'
export {initialLayout,item} from './layout.js'

// Native model dimensions in metres [width, height, depth]. Local front = +Z.
// A new product can use either a custom build(g) function or a GLB URL.
const white='#fbfaf5',oak='#c39466',green='#83998d',iron='#373c3b'
function faucet(g,x,y,z){
  cyl(g,x,y+.095,z,.018,.19,chrome)
  box(g,x,y+.18,z+.068,.035,.034,.17,chrome,.012)
  cyl(g,x,y+.15,z+.14,.016,.06,chrome)
}
const brass=new T.MeshStandardMaterial({color:'#c48f4f',roughness:.44,metalness:.27})
function knob(g,x,y,z){
  const base=cyl(g,x,y,z,.017,.007,'#613a1c')
  base.rotation.x=Math.PI/2
  const neck=cyl(g,x,y,z+.01,.008,.02,brass)
  neck.rotation.x=Math.PI/2
  const pull=new T.Mesh(new T.SphereGeometry(.016,16,10),brass)
  pull.position.set(x,y,z+.023);pull.scale.z=.75
  pull.castShadow=true;g.add(pull)
}
function oakDoor(g,x,y,z,w,h,knobX,knobY){
  const rim=Math.min(.042,h*.2)
  box(g,x,y,z,w,h,.015,'#58351d',.003)
  box(g,x,y,z+.007,w-rim*2-.006,h-rim*2-.006,.015,insetWood,.007)
  for(const s of [-1,1]){
    box(g,x+s*(w-rim)/2,y,z+.012,rim,h,.019,stile,.003)
    box(g,x,y+s*(h-rim)/2,z+.012,w-rim*2,rim,.019,rail,.003)
    box(g,x+s*(w/2-rim-.004),y,z+.015,.008,h-rim*2,.008,'#a26a38',.003)
    box(g,x,y+s*(h/2-rim-.004),z+.015,w-rim*2,.008,.008,'#a87441',.003)
  }
  knob(g,x+knobX,y+knobY,z+.022)
}
function overhead(g,hood=false){
  const upper=new T.Group()
  upper.position.set(0,hood?-1.58:-1.45,hood?.08:.135)
  g.add(upper)
  const low=hood?1.67:1.47
  const height=2.18-low
  box(upper,0,low+height/2,-.173,.598,height,.3,sideWood)
  for(const s of [-1,1])oakDoor(upper,s*.148,low+height/2,-.014,.291,height-.013,-s*.117,-height/2+.083)
  box(upper,0,2.185,-.15,.599,.048,.355,rail,.005)
  box(upper,0,2.215,-.139,.60,.023,.379,rail,.004)
  box(upper,0,low,-.158,.599,.04,.33,rail,.004)
  if(hood){
    box(upper,0,1.626,-.084,.596,.08,.48,'#dfd9c9',.009)
    box(upper,0,1.627,.155,.586,.043,.012,'#393733')
    for(let i=0;i<4;i++)box(upper,.13+i*.027,1.627,.164,.017,.022,.009,'#f1e9d8',.003)
    box(upper,0,1.584,-.09,.49,.008,.28,'#716e68')
  }
}
export function backsplash(g,base){
  const upper=new T.Group()
  const {type,x,z,w,d}=base
  upper.position.set(x,0,z)
  upper.scale.set(w/.6,1,d/.65)
  g.add(upper)
  const hood=type==='hob'
  box(upper,0,1.18,-.316,.599,.55,.014,'#a09786')
  const count=type==='sink'?7:type==='endCabinet'?4:5
  const dx=.6/count
  for(let i=0;i<count;i++)for(let j=0;j<(hood?5:4);j++){
    const x=-.30+dx*(i+.5),y=.976+j*.135
    box(upper,x,y,-.304,dx-.003,.132,.012,(i+j)%3?'#ece7d7':'#e3ddc9',.004)
    if(j===2&&i%2===0)box(upper,x,y,-.296,dx*.30,.036,.005,'#64796d',.001).rotation.z=Math.PI/4
  }
}
function oldCooker(g){
  const enamel='#ede8d9',black='#302d29'
  box(g,0,.46,0,.595,.89,.616,enamel,.01)
  box(g,0,.892,0,.599,.035,.648,'#faf6e9',.008)
  for(const x of [-.143,.143])for(const z of [-.135,.135]){
    const r=x*z<0?.097:.076
    cyl(g,x,.912,z,r+.006,.008,chrome)
    cyl(g,x,.922,z,r,.013,black)
    cyl(g,x,.929,z,r*.58,.001,'#393733')
    cyl(g,x,.93,z,.012,.001,'#8e4b38')
  }
  box(g,0,.10,.305,.572,.141,.02,'#ded8c9',.007)
  box(g,0,.45,.309,.574,.512,.019,'#514e47',.01)
  box(g,0,.45,.317,.563,.503,.018,enamel,.009)
  box(g,0,.421,.328,.476,.316,.012,black,.006)
  box(g,0,.421,.335,.425,.255,.003,'#46423b')
  for(const s of [-1,1])box(g,s*.22,.652,.343,.032,.03,.046,black,.005)
  box(g,0,.652,.361,.504,.031,.023,black,.008)
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.09
    cyl(g,x,.8,.325,.031,.041,black).rotation.x=Math.PI/2
    box(g,x,.817,.347,.004,.018,.002,enamel)
    for(let k=-2;k<=2;k++)box(g,x+.04*Math.sin(k*.65),.8+.04*Math.cos(k*.65),.31,.003,.004,.004,black)
  }
  box(g,0,.043,.318,.50,.017,.006,'#5b554d')
}
function drainboard(g){
  // The actual 90 cm sink is built in 60 cm cabinet coordinates.
  const metal=new T.MeshStandardMaterial({color:'#adb6b7',metalness:.18,roughness:.36})
  const unit=new T.Group()
  g.add(unit);unit.scale.x=1/1.5
  const block=(x,z,w,d)=>box(unit,x,.88,z,w,.06,d,metal,.006)
  block(-.208,0,.484,.65)
  block(.42,0,.06,.65)
  block(.212,-.246,.367,.158)
  block(.212,.272,.367,.106)
  box(unit,.211,.767,.026,.365,.022,.40,'#818989',.009)
  for(const s of [-1,1]){
    box(unit,.212+s*.18,.825,.026,.01,.16,.39,chrome)
    box(unit,.212,.825,.026+s*.19,.366,.16,.01,chrome)
    box(unit,.212+s*.183,.911,.026,.014,.009,.395,chrome,.004)
    box(unit,.212,.911,.026+s*.196,.37,.009,.013,chrome,.004)
  }
  cyl(unit,.212,.78,.024,.044,.006,chrome)
  cyl(unit,.212,.784,.024,.029,.005,iron)
  for(let n=0;n<10;n++)box(unit,-.206,.914,-.175+n*.042,.365,.009,.017,chrome,.004)
  for(const s of [-1,1]){
    const x=.21+s*.097
    cyl(unit,x,.95,-.232,.026,.078,chrome)
    cyl(unit,x,.996,-.232,.035,.047,'#ebe5d7')
    cyl(unit,x,1.021,-.232,.012,.005,s<0?'#ab3727':'#406b88')
  }
  const path=new T.CatmullRomCurve3([[0,.91,-.23],[0,1.104,-.23],[0,1.156,-.18],[0,1.156,-.074],[0,1.104,-.04]].map(([x,y,z])=>new T.Vector3(x+.21,y,z)))
  unit.add(new T.Mesh(new T.TubeGeometry(path,34,.014,14,false),chrome))
  cyl(unit,.21,1.1,-.04,.018,.038,chrome)
}
function cabinet(g,type){
  if(type==='hob')return oldCooker(g)
  box(g,0,.065,-.022,.599,.13,.51,'#53331f')
  if(type==='sink'){
    box(g,0,.40,-.014,.594,.56,.545,sideWood)
    for(const side of [-1,1])box(g,side*.29,.76,-.014,.014,.18,.545,sideWood)
  }else box(g,0,.49,-.014,.594,.74,.545,sideWood)
  if(type==='sink'){
    for(const s of [-1,1])oakDoor(g,s*.148,.49,.266,.29,.715,-s*.119,.269)
    drainboard(g)
  }else{
    if(type==='end')oakDoor(g,0,.402,.266,.59,.546,.215,.21)
    else for(const s of [-1,1])oakDoor(g,s*.148,.402,.266,.29,.546,-s*.119,.202)
    oakDoor(g,0,.766,.266,.586,.168,0,0)
    box(g,0,.88,0,.60,.055,.65,worktop,.004)
    box(g,0,.879,.323,.599,.052,.007,rail,.003)
  }
}
function oldToilet(g){
  const porcelain='#f4efdf'
  // Wall-mounted flush tank with separate lid, handle and exposed downpipe.
  box(g,0,.945,-.247,.424,.307,.183,porcelain,.032)
  box(g,0,1.092,-.247,.431,.01,.19,'#9b988e',.004)
  box(g,0,1.108,-.247,.44,.024,.194,'#faf7ed',.011)
  cyl(g,-.14,1.03,-.148,.021,.027,chrome).rotation.x=Math.PI/2
  box(g,-.105,1.03,-.13,.087,.015,.021,chrome,.006).rotation.z=-.10
  cyl(g,0,.606,-.258,.027,.41,'#e1decc')
  for(const y of [.426,.78])cyl(g,0,y,-.258,.037,.036,chrome)
  box(g,0,.355,-.158,.224,.119,.265,porcelain,.033)
  cyl(g,0,.117,.016,.096,.234,porcelain,.126).scale.z=1.48
  cyl(g,0,.274,.068,.186,.19,porcelain,.095).scale.z=1.42
  cyl(g,0,.382,.068,.19,.04,porcelain).scale.z=1.42
  cyl(g,0,.413,.068,.188,.021,'#aaa79d').scale.z=1.41
  cyl(g,0,.436,.068,.192,.03,'#fffcf1').scale.z=1.42
  for(const x of [-.105,.105])box(g,x,.416,-.146,.035,.036,.053,chrome,.006)
}
function legs(g,w,h,d,m){
  for(const x of [-1,1])for(const z of [-1,1])cyl(g,x*(w/2-.055),h/2,z*(d/2-.055),.026,h,m,.019)
}
const mirrorGlass=new T.MeshStandardMaterial({color:'#e4eff1',metalness:.84,roughness:.08,envMap:reflection,envMapIntensity:1.55})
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
  washer:{name:'Washing machine',size:sizes.washer,fitted:true,build:washingMachine},
  dishwasher:{name:'Dishwasher',size:sizes.dishwasher,fitted:true,build:dishwasher},
  endCabinet:{name:'End cabinet',size:sizes.endCabinet,build:g=>cabinet(g,'end')},
  hutch:{name:'Oak cupboard',size:sizes.hutch,build:g=>cabinet(g,'hutch')},
  cabinet:{name:'Base cabinet',size:sizes.cabinet,build:g=>cabinet(g)},
  hob:{name:'Stove & oven',size:sizes.hob,build:g=>cabinet(g,'hob')},
  sink:{name:'Kitchen sink',size:sizes.sink,build:g=>cabinet(g,'sink')},
  fridge:{name:'Fridge',size:sizes.fridge,build(g){
    box(g,0,.89,-.024,.62,1.78,.60,'#d7dad5',.03)
    for(const [y,h] of [[.301,.58],[1.192,1.17]]){
      box(g,0,y,.29,.614,h,.06,white,.022)
      box(g,-.255,y,.323,.018,.34,.026,chrome,.006)
    }
  }},
  songmics:{name:'SONGMICS RYG83H wardrobe',size:sizes.songmics,build:songmics},
  upper:{name:'Kitchen wall cupboard',size:sizes.upper,build:g=>overhead(g)},
  hood:{name:'Cupboard with extractor',size:sizes.hood,build:g=>overhead(g,true)},
  shower:{name:'Shower & mixer',size:sizes.shower,build:tubFittings},
  heater:{name:'Durchlauferhitzer',size:sizes.heater,build:heater},
  mirror:{name:'Bathroom mirror',size:sizes.mirror,build(g){
    box(g,0,.35,0,.50,.70,.033,chrome,.009)
    box(g,0,.35,.016,.478,.678,.003,mirrorGlass)
  }},
  tub:{name:'Bathtub',size:sizes.tub,build:bathtub},
  basin:{name:'Washbasin',size:sizes.basin,build(g){
    box(g,0,.43,-.024,.51,.78,.39,oak,.02)
    box(g,0,.84,0,.55,.10,.46,white,.038)
    box(g,0,.89,.036,.45,.023,.30,'#c0cbcb',.011)
    cyl(g,0,.905,0,.024,.008,chrome)
    faucet(g,0,.88,-.173)
  }},
  toilet:{name:'Toilet & cistern',size:sizes.toilet,build:oldToilet},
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
  if(!def.dynamic)g.scale.set(it.w/w,def.lift?1:it.h/h,it.d/d)
  if(!it.wall)shadow(g,0,0,it.type==='monitor' ? .20 : w,def.dynamic ? it.d : d,it.onSurface ? .23 : .39,it.onSurface ? .002 : .006)
  if(def.build){
    def.build(g,it)
    // Sink and end units have the same nominal cabinet geometry with different footprints.
    if(it.type==='sink')g.scale.x=it.w/.6
    if(it.type==='endCabinet'){g.scale.x=it.w/.6;g.scale.z=it.d/.65}
  }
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

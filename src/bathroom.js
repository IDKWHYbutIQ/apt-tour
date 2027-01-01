import * as T from 'three'
import {box,cyl,mesh,mat} from './shapes.js'
import {blueWall,reflection} from './materials.js'
import {roomById,openings,niche,posts} from './apartment.js'
import {tileField} from './tiles.js'

const brassChrome=new T.MeshStandardMaterial({color:'#e4e6e5',metalness:.79,roughness:.17,envMap:reflection})
const graphite='#3c484e',hose=new T.MeshStandardMaterial({color:'#a9aca4',roughness:.5,metalness:.25})
const marble=new T.CanvasTexture(swirls())
marble.colorSpace=T.SRGBColorSpace
const seat=new T.MeshStandardMaterial({map:marble,roughness:.2,envMap:reflection,envMapIntensity:.4})
const porcelain=new T.MeshStandardMaterial({color:'#f4f1e7',roughness:.2,envMap:reflection,envMapIntensity:.5})
// Blue marbling of the toilet lid.
function swirls(){
  const c=document.createElement('canvas');c.width=c.height=256
  const ctx=c.getContext('2d')
  ctx.fillStyle='#1c4a63';ctx.fillRect(0,0,256,256)
  const colors=['#2b7085','#17384c','#3f8d97','#235a77','#152f42','#4f9aa3']
  for(let i=0;i<260;i++){
    const x=(i*97)%256,y=(i*57+(i*i)%31)%256
    ctx.globalAlpha=.10+(i%5)*.06;ctx.strokeStyle=colors[i%6];ctx.lineWidth=2+(i*13)%11
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.bezierCurveTo(x+30,y-28+(i%7)*8,x+54,y+36-(i%5)*14,x+88,y+(i%9)*5-20);ctx.stroke()
  }
  return c
}
function front(g,x,y,z,r,depth,m){
  const o=cyl(g,x,y,z,r,depth,m)
  o.rotation.x=Math.PI/2
  return o
}
function pipe(g,path,radius,material=brassChrome){
  const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  const o=new T.Mesh(new T.TubeGeometry(line,56,radius,12,false),mat(material))
  o.castShadow=true;g.add(o)
}
// Slim instantaneous water heater, mounted on the upper edge of the tiles.
export function heater(g){
  box(g,0,.23,-.079,.345,.452,.012,'#4a3b30')
  box(g,0,.23,-.008,.35,.46,.13,'#d9cdb0',.012)
  box(g,0,.23,.066,.342,.452,.038,'#e9e0c6',.02)
  box(g,.09,.10,.086,.10,.075,.004,'#d2c7a8',.003)
  front(g,.09,.10,.092,.02,.016,'#f4eedb')
  front(g,.09,.105,.101,.004,.003,graphite)
  box(g,-.06,.10,.086,.055,.016,.003,graphite,.002)
  for(const s of [-1,1])cyl(g,s*.075,-.012,-.03,.009,.05,brassChrome)
}
// Two-handle bath mixer just above the rim and a slim riser rail beside it.
export function tubFittings(g){
  const m=brassChrome
  for(const s of [-1,1]){
    const x=-.045+s*.075
    front(g,x,.13,-.085,.031,.03,m)
    front(g,x,.13,-.045,.016,.07,m)
    const knob=cyl(g,x+s*.045,.13,-.012,.026,.045,m);knob.rotation.z=Math.PI/2
    front(g,x+s*.045,.13,.017,.012,.006,s<0?'#b2423a':'#4676a4')
  }
  cyl(g,-.045,.13,-.012,.021,.13,m).rotation.z=Math.PI/2
  box(g,-.045,.117,.045,.032,.024,.115,m,.008)
  cyl(g,-.045,.10,.09,.013,.03,m)
  // Rail from 1.18 to 1.76 m with a sliding hand shower holder.
  const rail=.06
  cyl(g,rail,.92,-.045,.009,.60,m)
  for(const y of [.63,1.21]){front(g,rail,y,-.075,.011,.055,m);front(g,rail,y,-.095,.024,.01,m)}
  box(g,rail,1.13,-.038,.035,.045,.05,m,.008)
  cyl(g,rail-.005,1.135,.02,.009,.14,m).rotation.z=Math.PI/2
  // The hose and hand shower lie in the tub.
  pipe(g,[[-.045,.11,-.0],[.01,.03,.05],[.07,-.05,.10],[.16,-.19,.19],[.20,-.355,.30],[.13,-.375,.36],[.04,-.375,.31],[.06,-.375,.22]],.006,hose)
  cyl(g,.05,-.367,.19,.012,.12,m).rotation.set(Math.PI/2,0,.25)
  cyl(g,.035,-.362,.115,.029,.022,m)
}
export function finishBathroom(g,heights){
  const r=roomById('bath')
  const window=openings.find(o=>o.frosted),opening=openings.find(o=>o.type==='door'&&o.hinge[0]===r.x)
  const riser=posts[1],top=1.43,inner=Math.min(top,heights('inner')),right=heights('right')
  const field=(side,plane,start,end,lo,hi,...grid)=>tileField(g,side,plane,start,end,lo,hi,blueWall,...grid)
  // North wall above the tub and behind the basin.
  field('back',r.z,niche.x,r.X-.083,0,inner,r.x+.04,top)
  // Under the window down to the floor, framed by the two casings.
  field('right',r.X,r.z+.061,riser.z,0,Math.min(window.sill,right),r.z+.024,window.sill)
  // The south wall is tiled about 11 cm higher.
  field('front',r.Z,r.x,riser.x,0,Math.min(1.54,heights('front')),r.x+.09,1.54)
  // The pier between niche and door carries one and a half columns of tiles.
  field('left',r.x,niche.Z,niche.Z+.205,.55,inner,niche.Z+.053,top)
  field('left',r.x,opening.Z+.07,r.Z,0,Math.min(1.54,heights('inner')),r.Z,1.54)
}
export function apron(g){
  // Tiled front and head of the built-in tub.
  const [w,rim,d]=[1.70,.445,.675]
  // Backing for the tiles, hollow so the tub stays visible.
  for(const s of [-1,1]){
    box(g,s*(w/2-.022),.20,0,.014,.40,d-.03,'#dcdcd4')
    box(g,0,.20,s*(d/2-.022),w-.03,.40,.014,'#dcdcd4')
  }
  tileField(g,'left',w/2-.014,-d/2,d/2-.014,0,rim-.045,blueWall,-d/2,rim-.03).position.x=-w/2+.008
  const side=tileField(g,'back',d/2-.014,-w/2+.014,w/2,0,rim-.045,blueWall,-w/2,rim-.03)
  g.children.at(-2).rotation.y=-Math.PI/2
  return side
}

// Connect concentric rounded profiles so the rim leads into a hollow basin.
const chromeDark=new T.MeshStandardMaterial({color:'#8f999c',roughness:.3,metalness:.5})
const enamel=new T.MeshStandardMaterial({color:'#fffdf3',roughness:.225,side:T.DoubleSide,envMap:reflection,envMapIntensity:.65})
export function bathtub(g){
  apron(g)
  const vertices=[],faces=[],segments=12,count=segments*4
  const profiles=[
    [.832,.320,.392,.03],[.85,.3375,.400,.035],[.85,.3375,.436,.035],[.842,.330,.445,.035],
    [.785,.272,.445,.11],[.770,.258,.432,.11],[.715,.225,.17,.12],
    [.685,.200,.09,.12],[.63,.165,.065,.10],[.62,.16,.063,.10]
  ]
  profiles.forEach(([a,b,y,r],j)=>{
    for(let n=0;n<count;n++){
      const side=Math.floor(n/segments)
      const t=(side+(n%segments)/(segments-1))*Math.PI/2
      vertices.push((side===1||side===2?-1:1)*(a-r)+r*Math.cos(t),y,(side>1?-1:1)*(b-r)+r*Math.sin(t))
      const q=j*count+n,k=j*count+(n+1)%count
      if(j)faces.push(q-count,q,k,k,k-count,q-count)
      if(j===profiles.length-1)faces.push(count*profiles.length,k,q)
    }
  })
  vertices.push(0,.063,0)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(faces);geometry.computeVertexNormals()
  mesh(g,geometry,enamel,0,0,0)
  // Drain and overflow at the window end.
  cyl(g,.33,.067,.03,.034,.005,brassChrome)
  cyl(g,.33,.07,.03,.022,.003,graphite)
  const overflow=cyl(g,.752,.375,0,.03,.012,brassChrome);overflow.rotation.z=Math.PI/2-.11
}
// Wall-hung basin, 60 cm wide, with a flat back ledge and a bowed front.
export function washbasin(g){
  const outline=(w,back,bow,r=.05)=>{
    const s=new T.Shape()
    s.moveTo(-w,back);s.lineTo(w,back);s.lineTo(w,.02)
    s.bezierCurveTo(w,bow*.72,w*.62,bow,0,bow)
    s.bezierCurveTo(-w*.62,bow,-w,bow*.72,-w,.02)
    return s
  }
  const slab=(shape,depth,y,m,bevel=.008)=>{
    const o=mesh(g,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:24}),m,0,y,0)
    o.rotation.x=Math.PI/2
    return o
  }
  const rim=outline(.292,-.232,.232)
  const bowl=new T.Path()
  bowl.absellipse(0,.035,.235,.155,0,Math.PI*2)
  rim.holes.push(bowl)
  slab(rim,.045,.652,porcelain)
  // Tapered bowl under the rim.
  const inner=new T.Mesh(new T.SphereGeometry(1,40,20,0,Math.PI*2,Math.PI/2,Math.PI/2),new T.MeshStandardMaterial({color:'#f4f1e7',roughness:.2,side:T.DoubleSide,envMap:reflection,envMapIntensity:.5}))
  inner.scale.set(.238,.135,.158);inner.position.set(0,.65,.035);inner.castShadow=inner.receiveShadow=true
  g.add(inner)
  const outer=mesh(g,new T.SphereGeometry(1,32,16,0,Math.PI*2,Math.PI/2,Math.PI/2),porcelain,0,.615,-.01)
  outer.scale.set(.27,.13,.20)
  cyl(g,0,.521,.035,.022,.006,'#b09a55')
  // Single-lever mixer on the ledge and the trap below.
  cyl(g,0,.692,-.165,.021,.07,brassChrome,.024)
  box(g,0,.712,-.105,.026,.022,.115,brassChrome,.008).rotation.x=.12
  box(g,0,.755,-.15,.022,.014,.09,brassChrome,.006).rotation.x=-.35
  cyl(g,0,.44,-.01,.018,.12,brassChrome);cyl(g,0,.38,-.01,.032,.07,brassChrome)
  front(g,0,.40,-.12,.016,.22,brassChrome)
}
// Floor-standing pan with a marbled lid, fed by a pressure flush pipe.
export function toilet(g){
  const pan=(y,h,r,R,z,s)=>{const o=cyl(g,0,y,z,r,h,porcelain,R);o.scale.z=s;return o}
  pan(.11,.22,.085,.115,.05,1.35)
  pan(.29,.17,.172,.088,.165,1.28)
  pan(.385,.03,.181,.176,.175,1.26)
  box(g,0,.33,-.16,.20,.12,.30,porcelain,.03)
  front(g,0,.17,-.27,.052,.32,porcelain)
  const lid=(y,h,m,r=.186)=>{const o=cyl(g,0,y,.185,r,h,m);o.scale.z=1.27;return o}
  lid(.411,.02,'#17313f',.184);lid(.432,.018,seat)
  for(const x of [-.075,.075])cyl(g,x,.425,-.055,.012,.04,chromeDark).rotation.z=Math.PI/2
  // The flush pipe leaves the wall about 1.05 m up and bends into the pan.
  pipe(g,[[.04,1.045,-.43],[.04,1.045,-.405],[.04,1.01,-.392],[.032,.72,-.385],[.02,.52,-.372],[0,.40,-.32],[0,.375,-.26]],.015,'#e4e2d8')
  front(g,.04,1.045,-.422,.026,.02,brassChrome)
}
const silver=new T.MeshStandardMaterial({color:'#e4eff1',metalness:.84,roughness:.08,envMap:reflection,envMapIntensity:1.1})
// Round mirror with four rings of small bevelled mirror tiles.
export function roundMirror(g){
  front(g,0,.255,-.006,.255,.018,'#b9c1c1')
  front(g,0,.255,.005,.172,.012,silver)
  for(let ring=0;ring<4;ring++){
    const r=.183+ring*.0195,count=Math.round(2*Math.PI*r/.0235)
    const tiles=new T.InstancedMesh(new T.BoxGeometry(.0205,.0172,.005),silver,count)
    const m=new T.Matrix4(),q=new T.Quaternion(),axis=new T.Vector3(0,0,1),tilt=new T.Quaternion()
    for(let i=0;i<count;i++){
      const a=(i+ring%2*.5)*2*Math.PI/count
      q.setFromAxisAngle(axis,a-Math.PI/2)
      tilt.setFromEuler(new T.Euler(((i*7+ring*3)%5-2)*.018,((i*3+ring)%5-2)*.018,0))
      m.compose(new T.Vector3(Math.cos(a)*r,.255+Math.sin(a)*r,.007),q.multiply(tilt),new T.Vector3(1,1,1))
      tiles.setMatrixAt(i,m)
    }
    tiles.castShadow=false;tiles.receiveShadow=true
    g.add(tiles)
  }
}
export function glassShelf(g){
  const glass=new T.MeshStandardMaterial({color:'#9fc4bb',roughness:.25,transparent:true,opacity:.62})
  box(g,0,.02,.005,.60,.008,.118,glass,.003).castShadow=false
  for(const x of [-.15,.15]){front(g,x,.026,-.05,.012,.03,brassChrome);cyl(g,x,.034,-.035,.009,.014,brassChrome)}
}

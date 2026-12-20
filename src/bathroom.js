import * as T from 'three'
import {box,cyl,mesh} from './shapes.js'
import {blueWall,reflection} from './materials.js'
import {roomById,openings,ceiling,bathSill} from './apartment.js'
import {sizes} from './layout.js'

const brassChrome=new T.MeshStandardMaterial({color:'#e4e6e5',metalness:.79,roughness:.17,envMap:reflection})
const cream='#f9f7ee',graphite='#3c484e'
function front(g,x,y,z,r,depth,m){
  const o=cyl(g,x,y,z,r,depth,m)
  o.rotation.x=Math.PI/2
  return o
}
function pipe(g,path,radius,material=brassChrome){
  const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  const o=new T.Mesh(new T.TubeGeometry(line,56,radius,12,false),material)
  o.castShadow=true;g.add(o)
}
export function heater(parent){
  const g=new T.Group(),x=0,z=-.10
  g.position.y=-1.35
  parent.add(g)
  const m=brassChrome
  // Wall-mounted electric instantaneous water heater with exposed lower connections.
  box(g,x,1.76,z+.079,.344,.586,.152,'#d7d9d4',.025)
  box(g,x,1.78,z+.104,.341,.542,.126,cream,.033)
  box(g,x,1.57,z+.165,.286,.088,.011,'#e4e3d9',.008)
  front(g,x,1.57,z+.175,.042,.012,graphite)
  front(g,x,1.57,z+.188,.035,.021,cream)
  box(g,x,1.581,z+.20,.007,.033,.004,graphite,.001)
  box(g,x-.079,1.574,z+.174,.03,.008,.003,'#5086af')
  box(g,x+.079,1.574,z+.174,.03,.008,.003,'#ad543c')
  for(const s of [-1,1]){
    const a=x+s*.075
    cyl(g,a,1.428,z+.063,.011,.11,m)
    cyl(g,a,1.455,z+.063,.019,.027,'#b69768')
    front(g,a,1.379,z+.036,.016,.083,m)
    front(g,a,1.379,z+.013,.033,.012,m)
    front(g,a,1.379,z+.082,.013,.01,s<0?'#ab422f':'#396ba1')
  }
}
export function tubFittings(g){
  const m=brassChrome
  const fixtures=new T.Group()
  fixtures.position.set(0,-.62,.25)
  g.add(fixtures)
  for(const s of [-1,1]){
    const x=s*.08
    front(fixtures,x,.779,-.352,.038,.03,m)
    front(fixtures,x,.779,-.299,.022,.105,m)
    front(fixtures,x,.779,-.241,.03,.047,cream)
    front(fixtures,x,.779,-.216,.014,.006,s<0?'#c73d32':'#478db3')
  }
  cyl(fixtures,0,.779,-.281,.025,.18,m).rotation.z=Math.PI/2
  box(fixtures,0,.768,-.212,.047,.034,.166,m,.009)
  cyl(fixtures,0,.743,-.152,.019,.033,m)
  cyl(fixtures,0,.811,-.247,.01,.036,m)
  cyl(fixtures,-.19,1.544,-.324,.012,1.114,m)
  for(const y of [1.01,2.079]){
    front(fixtures,-.19,y,-.352,.02,.061,m)
    front(fixtures,-.19,y,-.365,.037,.018,m)
  }
  front(fixtures,-.19,1.83,-.302,.030,.072,m)
  pipe(fixtures,[[-.055,.758,-.262],[-.086,.677,-.184],[-.245,.642,-.195],[-.382,.753,-.235],[-.31,1.36,-.275],[-.19,1.745,-.245]],.009)
  pipe(fixtures,[[-.19,1.74,-.245],[-.19,1.89,-.207],[-.19,1.966,-.137]],.019)
  const head=new T.Group()
  head.position.set(-.19,1.966,-.137)
  head.rotation.x=.74
  fixtures.add(head)
  front(head,0,0,0,.069,.036,m)
  front(head,0,0,.019,.06,.008,graphite)
  for(const r of [.022,.046]){
    const count=r<.03?8:16
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count
      front(head,r*Math.cos(a),r*Math.sin(a),.024,.0028,.003,cream)
    }
  }
}
export function finishBathroom(g,heights){
  const r=roomById('bath')
  const window=openings.find(o=>o.type==='window'&&o.side==='right'&&o.cz>r.z)
  const [width,rim,depth]=sizes.tub,top=(ceiling+rim)/2
  // The backsplash stays with the original alcove when furniture moves.
  function section(side,start,end,lo,hi){
    if(hi<=lo||end<=start)return
    const width=end-start,height=hi-lo,mid=(start+end)/2
    const geometry=new T.PlaneGeometry(width,height)
    const uv=geometry.attributes.uv
    const offset=(side==='back'||side==='front')?r.x:r.z
    for(let i=0;i<uv.count;i++){
      const u=side==='right'||side==='front'?1-uv.getX(i):uv.getX(i)
      uv.setXY(i,(start-offset+u*width)/1.6,(lo+uv.getY(i)*height)/1.6)
    }
    const [x,z,rot]={
      back:[mid,r.z+.013,0],front:[mid,r.Z-.013,Math.PI],
      left:[r.x+.013,mid,Math.PI/2],right:[r.X-.013,mid,-Math.PI/2]
    }[side]
    const tile=mesh(g,geometry,blueWall,x,(lo+hi)/2,z)
    tile.rotation.y=rot;tile.castShadow=false
  }
  section('back',r.X-width,r.X,rim,Math.min(top,heights('inner')))
  const end=r.z+depth
  section('right',r.z,Math.min(window.z,end),rim,Math.min(top,heights('right')))
  section('right',window.z,Math.min(window.Z,end),rim,Math.min(top,bathSill))
  section('right',window.Z,end,rim,Math.min(top,heights('right')))
}

// Connect concentric rounded profiles so the rim leads into a hollow basin.
const enamel=new T.MeshStandardMaterial({color:'#fffdf3',roughness:.225,side:T.DoubleSide,envMap:reflection,envMapIntensity:.65})
export function bathtub(g){
  const vertices=[],faces=[],segments=12,count=segments*4
  const profiles=[
    [.90,.35,.01,.04],[.90,.35,.55,.04],[.928,.379,.56,.05],
    [.928,.379,.591,.05],[.917,.369,.60,.05],[.841,.29,.60,.12],
    [.825,.274,.583,.119],[.77,.25,.246,.115],[.735,.223,.181,.115],
    [.69,.193,.162,.09],[.68,.189,.16,.09]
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
  vertices.push(0,.16,0)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(faces);geometry.computeVertexNormals()
  mesh(g,geometry,enamel,0,0,0)
  cyl(g,.544,.163,0,.043,.005,brassChrome)
  cyl(g,.544,.166,0,.027,.003,graphite)
}

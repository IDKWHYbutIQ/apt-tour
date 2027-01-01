import * as T from 'three'
import {LightProbeGridWebGL} from 'three/addons/lighting/LightProbeGridWebGL.js'
import {rooms,openings,ceiling,windowSill,windowTop,doorTop} from './apartment.js'

const vec=(x,y,z)=>new T.Vector3(x,y,z)
const pi=Math.PI
const plaster=vec(.76,.73,.68),laminate=vec(.50,.36,.21),tile=vec(.52,.48,.41),mosaic=vec(.42,.43,.43),pine=vec(.34,.19,.09)

// Sample the actual glazed area. The glass is recessed into the wall and the
// bathroom has a higher sill. The bright upper sky and muted lower view differ.
function windowSources(o,period){
  const lights=[],sill=windowSill(o)+.11,height=windowTop(o)-.11-sill
  const side=o.side==='left'?1:-1
  const facing=period===(side===1?'afternoon':'morning')
  const overcast=period==='overcast'
  const color=overcast?vec(.84,.92,1):facing?vec(.89,.94,1):vec(.69,.83,1)
  const width=o.d-.21,area=width*height/(6*8)*.89
  for(let j=0;j<8;j++)for(let k=0;k<6;k++){
    const f=(j+.5)/8
    const p=vec(o.cx,sill+f*height,o.cz+width*((k+.5)/6-.5))
    const light=color.clone().multiplyScalar((overcast?36:facing?49:41)*(.48+.84*f))
    lights.push({p,n:vec(side,0,0),area,light})
  }
  return lights
}

// Subdivide each rectangular room into diffuse wall, ceiling and floor patches.
// Doors and glass are openings, not reflecting plaster.
function shell(r){
  const panels=[]
  const openingsHere=openings.filter(o=>o.type!=='entry'&&o.X>=r.x&&o.x<=r.X&&o.Z>=r.z&&o.z<=r.Z)
  const floor={kitchen:tile,bath:mosaic}[r.id]??laminate
  const min=vec(r.x,0,r.z),max=vec(r.X,ceiling,r.Z)
  for(const [axis,u,v] of [['x','z','y'],['y','x','z'],['z','x','y']]){
    const nu=Math.ceil((max[u]-min[u])/.47),nv=Math.ceil((max[v]-min[v])/.47)
    const du=(max[u]-min[u])/nu,dv=(max[v]-min[v])/nv
    for(const sign of [-1,1]){
      const n=vec(0,0,0)
      n[axis]=sign
      const albedo=axis==='y'?(sign>0?floor:r.id==='bath'?plaster:pine):plaster
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
        const p=min.clone()
        p[axis]=sign>0?min[axis]:max[axis]
        p[u]+=(i+.5)*du;p[v]+=(j+.5)*dv
        if(axis!=='y'&&openingsHere.some(o=>p.x>=o.x&&p.x<=o.X&&p.z>=o.z&&p.z<=o.Z&&
          (o.type==='window'?p.y>windowSill(o)&&p.y<windowTop(o):p.y<doorTop)))continue
        panels.push({p,n,area:du*dv,albedo,light:vec(0,0,0)})
      }
    }
  }
  return panels
}

// Approximate projected solid angle for a finite patch. Bound the near field
// so a sample near the wall doesn't behave like a point source.
function solidAngle(source,dir,d2){
  return Math.max(0,-source.n.dot(dir))*source.area/(d2+source.area/pi)
}
function irradiance(p,n,sources){
  const sum=vec(0,0,0),dir=vec(0,0,0)
  for(const source of sources){
    dir.subVectors(source.p,p)
    const d2=dir.lengthSq()
    if(d2<1e-8)continue
    dir.multiplyScalar(1/Math.sqrt(d2))
    const cos=n.dot(dir)
    if(cos>0)sum.addScaledVector(source.light,cos*solidAngle(source,dir,d2))
  }
  return sum
}

// The renderer already casts the sun's direct shadow. Only reflect that beam
// from shell patches whose ray actually passes through the window reveal.
function sunAt(p,n,o,sun){
  const cos=n.dot(sun.direction)
  if(!o||cos<=0||!sun.intensity)return 0
  for(const x of [o.x,o.X]){
    const t=(x-p.x)/sun.direction.x
    const y=p.y+t*sun.direction.y,z=p.z+t*sun.direction.z
    if(t<0||y<windowSill(o)+.11||y>windowTop(o)-.11||z<o.z+.1||z>o.Z-.1)return 0
  }
  return cos*sun.intensity*.86
}

function reflect(room,sources,sun,window){
  const panels=shell(room)
  for(const patch of panels){
    const {p,n,albedo}=patch
    patch.light=irradiance(p,n,sources).addScaledVector(sun.color,sunAt(p,n,window,sun))
      .multiply(albedo).multiplyScalar(1/pi)
  }
  // Compute the second bounce from the first pass only, independent of order.
  const second=panels.map(a=>irradiance(a.p,a.n,panels).multiply(a.albedo).multiplyScalar(1/pi))
  panels.forEach((a,i)=>a.light.add(second[i]))
  return sources.concat(panels)
}

// All interior doors in this plan connect to the hall. Integrate the incoming
// radiance at each opening, directed from the adjacent room into the hall.
function doorSources(hall,fields){
  const sources=[]
  for(const o of openings.filter(o=>o.type==='door')){
    const axis=o.axis==='x'?'z':'x'
    const n=vec(0,0,0)
    n[axis]=Math.sign(hall['c'+axis]-o['c'+axis])
    const room=rooms.find(r=>r!==hall&&o.X>=r.x&&o.x<=r.X&&o.Z>=r.z&&o.z<=r.Z)
    const out=n.clone().negate()
    // About half of a closed glazed leaf is obscured glass.
    const through=o.open>5?1:o.glass?.4:0
    for(let i=0;i<3;i++)for(let j=0;j<5;j++){
      const p=vec(o.cx,(j+.5)*doorTop/5,o.cz)
      p[o.axis]+=(i-1)*Math.max(o.d,o.w)/3
      const light=irradiance(p,out,fields.get(room)).multiplyScalar(through/pi)
      sources.push({p,n,area:o[o.axis==='x'?'w':'d']*doorTop/15,light})
    }
  }
  return sources
}

// Store incident light by direction, so a moving chair or rotated desk picks
// up the local window light. Each room has separate samples to stop wall leaks.
function bakeRoom(r,sources){
  const nx=Math.ceil(r.w/.36),ny=8,nz=Math.ceil(r.d/.36)
  const grid=new LightProbeGridWebGL(r.w,ceiling,r.d,nx,ny,nz)
  grid.name=r.id
  grid.position.set(r.cx,ceiling/2,r.cz)
  grid.updateBoundingBox()
  // Three's WebGL grid packs 9 RGB spherical harmonics into 7 padded RGBA volumes.
  const slice=nx*ny*4,volume=slice*(nz+2)
  const data=new Uint16Array(volume*7)
  const p=vec(0,0,0),dir=vec(0,0,0),basis=new Float32Array(9),sh=new Float32Array(27)
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    grid.getProbePosition(x,y,z,p)
    sh.fill(0)
    for(const source of sources){
      dir.subVectors(source.p,p)
      const d2=dir.lengthSq()
      dir.multiplyScalar(1/Math.sqrt(d2))
      const weight=solidAngle(source,dir,d2)
      if(!weight)continue
      T.SphericalHarmonics3.getBasisAt(dir,basis)
      const c=source.light
      for(let k=0;k<9;k++){
        const a=weight*basis[k]
        sh[3*k]+=a*c.x;sh[3*k+1]+=a*c.y;sh[3*k+2]+=a*c.z
      }
    }
    const offset=(z+1)*slice+4*(y*nx+x)
    for(let k=0;k<27;k++)data[offset+(k>>2)*volume+(k%4)]=T.DataUtils.toHalfFloat(sh[k])
  }
  for(let i=0;i<7;i++){
    const a=i*volume
    data.copyWithin(a,a+slice,a+2*slice)
    data.copyWithin(a+(nz+1)*slice,a+nz*slice,a+(nz+1)*slice)
  }
  const texture=new T.Data3DTexture(data,nx,ny,7*(nz+2))
  texture.type=T.HalfFloatType
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  grid.texture=texture
  return grid
}

export function daylightGrids(period,sun){
  const fields=new Map()
  const hall=rooms.find(r=>r.id==='hall')
  for(const r of rooms){
    if(r===hall)continue
    const o=openings.find(o=>o.type==='window'&&o.cz>r.z&&o.cz<r.Z&&(o.X===r.x||o.x===r.X))
    fields.set(r,reflect(r,windowSources(o,period),sun,o))
  }
  fields.set(hall,reflect(hall,doorSources(hall,fields),sun))
  return rooms.map(r=>bakeRoom(r,fields.get(r)))
}

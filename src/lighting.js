import * as T from 'three'
import {ceiling,rooms,lamps,doors} from './apartment.js'
import {daylightGrids} from './daylight.js'

export const bulbLumens=420
export const periods=['morning','afternoon','overcast','evening']
const warm='#ffe0b6'
const insideLayer=1

// In the cutaway the viewer sees the low walls, but the lights still see the
// complete apartment. In particular, sunlight has to pass through real windows.
function shadows(light,size,near,far){
  light.castShadow=true
  light.shadow.mapSize.set(size,size)
  light.shadow.camera.layers.enable(insideLayer)
  Object.assign(light.shadow.camera,{near,far})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.00015
  light.shadow.normalBias=.012
  light.shadow.radius=2
}
export function createLighting(full,cutaway,eye){
  const rig=new T.Group()
  const bounce=new T.HemisphereLight()
  const sun=new T.DirectionalLight('#fff0d6')
  sun.target.position.set(5,1,3)
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:6,bottom:-6})
  shadows(sun,2048,.1,24)
  const planFill=new T.DirectionalLight('#eef6ff',.54)
  planFill.position.set(3,3,-4)
  const daylight=new T.Group(),cache=new Map()
  rig.add(bounce,sun,sun.target,planFill,daylight)

  const cover=new T.MeshBasicMaterial({toneMapped:false})
  const mount=new T.MeshStandardMaterial({color:'#e4dfd5',roughness:.65})
  const wire=new T.MeshStandardMaterial({color:'#3a2a25',roughness:.5,metalness:.4})
  const add=(geometry,material,x,y,z,cast=false)=>{
    const o=new T.Mesh(geometry,material)
    o.position.set(x,y,z);o.castShadow=cast;full.add(o)
    return o
  }
  // The kitchen has a wire cage pendant, all other rooms flat glass bowls.
  function pendant(x,z){
    add(new T.CylinderGeometry(.062,.066,.026,40),mount,x,ceiling-.013,z,true)
    add(new T.CylinderGeometry(.003,.003,.13,8),wire,x,ceiling-.09,z)
    add(new T.CylinderGeometry(.021,.021,.085,24),wire,x,ceiling-.195,z)
    add(new T.CylinderGeometry(.014,.017,.10,24),cover,x,ceiling-.287,z)
    const rings=[[.022,ceiling-.145],[.158,1.945],[.118,1.86]],points=[]
    const at=(j,i)=>{
      const a=i*Math.PI/4
      return [x+Math.cos(a)*rings[j][0],rings[j][1],z+Math.sin(a)*rings[j][0]]
    }
    for(let i=0;i<8;i++){
      points.push([at(0,i),at(1,i)],[at(1,i),at(2,i)],[at(1,i),at(1,i+1)],[at(2,i),at(2,i+1)])
    }
    for(const [a,b] of points){
      const u=new T.Vector3(...a),v=new T.Vector3(...b)
      const rod=add(new T.CylinderGeometry(.0024,.0024,u.distanceTo(v),6),wire,(u.x+v.x)/2,(u.y+v.y)/2,(u.z+v.z)/2)
      rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
    }
    return ceiling-.36
  }
  function bowl(x,z,radius,drop){
    add(new T.CylinderGeometry(radius*.95,radius,.026,48),mount,x,ceiling-.013,z,true)
    const lens=add(new T.SphereGeometry(radius,48,16,0,Math.PI*2,Math.PI/2,Math.PI/2),cover,x,ceiling-.026,z)
    lens.scale.y=drop/radius
    return ceiling-.026-drop-.02
  }
  const bulbs=rooms.map(r=>{
    const [x,z]=lamps[r.id]
    const y=r.id==='kitchen'?pendant(x,z):bowl(x,z,...({bath:[.12,.085]}[r.id]??[.145,.055]))
    const light=new T.PointLight(warm,0,0,2)
    light.name=r.id
    light.position.set(x,y,z)
    shadows(light,256,.02,15)
    rig.add(light)
    return light
  })
  eye.layers.enable(insideLayer)
  full.traverse(obj=>obj.layers.set(insideLayer))
  const glazing=new Map()
  for(const group of [cutaway,full])group.traverse(obj=>{
    if(group===cutaway)obj.castShadow=false
    if(obj.userData.glass)glazing.set(obj.material,obj.userData.glass)
  })

  function apply(mode,period,enabled){
    const plan=mode==='plan',day=period!=='evening'
    const on=enabled&&!plan
    full.visible=!plan
    cutaway.visible=mode!=='walk'
    for(const light of bulbs){
      light.visible=on
      light.power=on?bulbLumens:0
    }
    cover.color.set(on?'#fff5de':day?'#c4c6c5':'#515663')
    const morning=period==='morning',cloudy=period==='overcast'
    // Zimmer 2 faces east (+X). Use the same angle for the view and shadows.
    const direction=morning?new T.Vector3(10,5.8,2.1):new T.Vector3(-10,5.1,3.2)
    for(const [glass,side] of glazing){
      glass.uniforms.sunDirection.value.copy(direction).normalize()
      glass.uniforms.plan.value=plan
      glass.uniforms.dusk.value=!day
      glass.uniforms.cloudy.value=cloudy
      if(plan)glass.color.setRGB(1,1,1)
      else if(!day)glass.color.setRGB(.14,.24,.46)
      else if(cloudy)glass.color.setRGB(4.6,4.9,5.3)
      else if(side===(morning?'right':'left'))glass.color.setRGB(12,11.2,10)
      else glass.color.setRGB(6,7,8.6)
    }
    planFill.visible=plan
    daylight.visible=day&&!plan
    sun.visible=plan||(day&&!cloudy)
    sun.castShadow=!plan
    if(plan){
      sun.position.set(-3,12,7)
      sun.color.set('#fff4de');sun.intensity=1.06
      bounce.color.set('#fffefa');bounce.groundColor.set('#efdfcc');bounce.intensity=2.06
      return {toneMapping:T.NoToneMapping,toneMappingExposure:1}
    }
    sun.position.copy(sun.target.position).add(direction)
    sun.color.set(morning?'#fff0d8':'#ffdfb6')
    sun.intensity=sun.visible?(morning?96:84):0
    // Only the room shell contributes to the bake. Furniture receives this light
    // automatically and continues to cast real-time shadows in the direct beam.
    const scene=[period,...doors.map(o=>o.open>5)].join()
    if(day&&daylight.name!==scene){
      if(!cache.has(scene))cache.set(scene,daylightGrids(period,{
        direction:direction.normalize(),intensity:sun.intensity,
        color:new T.Vector3(sun.color.r,sun.color.g,sun.color.b)
      }))
      daylight.clear().add(...cache.get(scene))
      daylight.name=scene
    }
    // A small residual fill covers higher-order reflections and the lamp bounce.
    bounce.color.set(day?'#e1efff':on?'#fff2dc':'#8baada')
    bounce.groundColor.set(day?'#ffebd4':on?'#ffd9b6':'#586587')
    bounce.intensity=day ? .75+(on?1:0):on?1.65:.42
    return {toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:day ? (cloudy ? .54 : .28)*(on ? .62 : 1) : .30}
  }
  return {rig,apply,bulbs,sun,daylight}
}

import * as T from 'three'
import {ceiling,rooms} from './apartment.js'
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
  const bulbs=rooms.map(r=>{
    const cap=new T.Mesh(new T.CylinderGeometry(.166,.174,.031,48),mount)
    cap.position.set(r.cx,ceiling-.016,r.cz)
    cap.castShadow=true
    const lens=new T.Mesh(new T.SphereGeometry(.174,48,16,0,Math.PI*2,Math.PI/2,Math.PI/2),cover)
    lens.scale.y=.30
    lens.position.set(r.cx,ceiling-.031,r.cz)
    full.add(cap,lens)
    const light=new T.PointLight(warm,0,0,2)
    light.name=r.id
    light.position.set(r.cx,ceiling-.099,r.cz)
    shadows(light,256,.045,15)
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
      else if(cloudy)glass.color.setRGB(13,14,16)
      else if(side===(morning?'right':'left'))glass.color.setRGB(25,23,20)
      else glass.color.setRGB(11,14,18)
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
    if(day&&daylight.name!==period){
      if(!cache.has(period))cache.set(period,daylightGrids(period,{
        direction:direction.normalize(),intensity:sun.intensity,
        color:new T.Vector3(sun.color.r,sun.color.g,sun.color.b)
      }))
      daylight.clear().add(...cache.get(period))
      daylight.name=period
    }
    // A small residual fill covers higher-order reflections and the lamp bounce.
    bounce.color.set(day?'#e1efff':on?'#fff2dc':'#8baada')
    bounce.groundColor.set(day?'#ffebd4':on?'#ffd9b6':'#586587')
    bounce.intensity=day ? .75+(on?1:0):on?1.65:.42
    return {toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:day ? (cloudy ? .17 : .13) : .245}
  }
  return {rig,apply,bulbs,sun,daylight}
}

import {equipment,surface,onTop,parentOf} from './surfaces.js'
import {roomAt,ceiling,listedArea,roomsForArea} from './apartment.js'
import {addFittings,mountHeights,monitorSize,chairSize,initialLayout} from './layout.js'
import {mounted,constrain} from './placement.js'

// Exports predating the area correction used 54 m² and had no area field.
export function loadLayout(data,catalog){
  if(data?.listedArea===listedArea)return validate(data,catalog)
  const input=Array.isArray(data)?data:data?.items
  if(!Array.isArray(input)||input.length>300||(data.listedArea??54)!==54)throw Error('Invalid layout')
  const oldRooms=roomsForArea(54),ratio=Math.sqrt(listedArea/54)
  const before=initialLayout(id=>oldRooms.find(r=>r.id===id)),after=initialLayout()
  const items=input.map(i=>{
    if(![i.x,i.z,i.w,i.d,i.rotation].every(Number.isFinite))throw Error('Invalid layout')
    // Refit unchanged built-ins by location, including swapped appliances.
    const index=before.findIndex(a=>(a.type===i.type||(['washer','dishwasher'].includes(i.type)&&['washer','dishwasher'].includes(a.type)))&&
      ['x','z','w','d','rotation'].every(k=>Math.abs(a[k]-i[k])<1e-6))
    if(index>=0){
      const {x,z,w}=after[index]
      return {...i,x,z,w}
    }
    // Move custom pieces proportionally, retaining their real dimensions.
    const x=i.x*ratio,z=i.z*ratio,r=roomAt(x,z)
    if(!r)throw Error('Invalid layout')
    const pos=i.wall||i.onSurface||i.stored?null:constrain(i,r,x,z)
    return {...i,x,z,...pos}
  })
  // Keep the original desktop offsets when a support moves.
  for(const [n,i] of items.entries())if(i.onSurface){
    const base=items.findIndex(a=>a.surfaceId===i.onSurface)
    if(base<0)throw Error('Invalid surface')
    i.x=items[base].x+(input[n].x-input[base].x)
    i.z=items[base].z+(input[n].z-input[base].z)
  }
  return validate(Array.isArray(data)?items:{...data,items},catalog)
}

export function validate(data,catalog){
  const legacy=Array.isArray(data)
  const input=legacy?data:[5,6].includes(data?.version)?data.items:null
  if(!Array.isArray(input)||input.length>(legacy?150:300)||!input.every(i=>i&&Object.hasOwn(catalog,i.type)&&[i.w,i.h,i.d].every(n=>Number.isFinite(n)&&n>=.01&&n<=12)&&[i.x,i.z,i.rotation].every(Number.isFinite)&&roomAt(i.x,i.z)))throw Error('Invalid layout')
  for(const i of input){
    const range=catalog[i.type].lift
    if(range&&(i.h<range[0]/100||i.h>range[1]/100))throw Error('Desk outside lift range')
  }
  const ids=new Set()
  const clean=input.map(({type,x,z,w,h,d,rotation,stored,wall,y,surfaceId,onSurface,inches,portrait,gap,aspect,seat,head,extended})=>{
    const i={type,x,z,w,h,d,rotation,stored:stored===true}
    // Older layouts stored the bare frame height. Keep the same footprint and position.
    if(type==='yicensen'&&data.version!==6)i.h=Math.min(12,h+.20)
    if(type==='obn61'){
      if(!Number.isInteger(seat)||seat<45||seat>55||!Number.isInteger(head)||head<0||head>7)throw Error('Invalid chair settings')
      Object.assign(i,chairSize(seat,head,extended===true))
    }
    if(type==='monitor'){
      if(!Number.isFinite(inches)||inches<10||inches>85||![16,21,32].includes(aspect)||
        !Number.isFinite(gap)||gap<0||gap>ceiling)throw Error('Invalid monitor')
      Object.assign(i,monitorSize(inches,portrait===true,gap,aspect))
      if(i.h>ceiling+1e-8)throw Error('Monitor too high')
    }
    if(surface(i)&&surfaceId!==undefined){
      if(!Number.isSafeInteger(surfaceId)||surfaceId<1||surfaceId>1e9||ids.has(surfaceId))throw Error('Invalid surface')
      i.surfaceId=surfaceId;ids.add(surfaceId)
    }
    if(equipment(i)&&onSurface!==undefined)i.onSurface=onSurface
    if(Object.hasOwn(mountHeights,type)){
      if(!wall)throw Error('Missing wall')
      if(!Number.isFinite(y))throw Error('Missing height')
      const pos=mounted({...i,y,wall},roomAt(x,z),x,z)
      if(!pos)throw Error('Invalid mount')
      Object.assign(i,pos)
    }
    return i
  })
  for(const i of clean)if(i.onSurface!==undefined){
    const p=onTop(i,parentOf(i,clean),i.x,i.z)
    if(!p)throw Error('Invalid surface placement')
    Object.assign(i,p)
  }
  return legacy?addFittings(clean):clean
}

import * as T from 'three'
import {mesh} from './shapes.js'
import {tilePitch} from './materials.js'

// One rectangle of wall tiles. The 8 × 8 tile texture stays aligned to origin,
// so neighbouring rectangles continue the same joints.
export function tileField(g,side,plane,start,end,lo,hi,material,origin=start,top=hi){
  if(hi-lo<.01||end-start<.01)return
  const w=end-start,h=hi-lo,mid=(start+end)/2,size=8*tilePitch
  const geometry=new T.PlaneGeometry(w,h),uv=geometry.attributes.uv
  const flip=side==='right'||side==='front'
  for(let i=0;i<uv.count;i++){
    const u=flip?1-uv.getX(i):uv.getX(i)
    uv.setXY(i,(start-origin+u*w)/size,(lo-top+uv.getY(i)*h)/size)
  }
  const gap=.006
  const [x,z,turn]={
    back:[mid,plane+gap,0],front:[mid,plane-gap,Math.PI],
    left:[plane+gap,mid,Math.PI/2],right:[plane-gap,mid,-Math.PI/2]
  }[side]
  const tile=mesh(g,geometry,material,x,(lo+hi)/2,z)
  tile.rotation.y=turn;tile.castShadow=false
  return tile
}

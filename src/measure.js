// Distances between two clicked points. Points stick to nearby edges, so a
// click close to a corner or cabinet measures to the edge itself.
const axes=[['x','X'],['y','Y'],['z','Z']]
export function snapPoint(p,boxes,reach){
  const point={x:p.x,y:p.y,z:p.z},best={x:reach,y:reach,z:reach}
  for(const box of boxes){
    if(!axes.every(([lo,hi])=>p[lo]>=box[lo]-reach&&p[lo]<=box[hi]+reach))continue
    for(const [lo,hi] of axes)for(const edge of [box[lo],box[hi]]){
      const d=Math.abs(p[lo]-edge)
      if(d<best[lo]){best[lo]=d;point[lo]=edge}
    }
  }
  return {point,held:Object.fromEntries(axes.map(([a])=>[a,best[a]<reach]))}
}
// Nearly straight lines become straight unless an edge holds the end point.
export function straighten(from,{point,held},reach){
  for(const [a] of axes)if(!held[a]&&Math.abs(point[a]-from[a])<reach)point[a]=from[a]
  return point
}
export function describe(a,b){
  const parts=[['E–W',b.x-a.x],['N–S',b.z-a.z],['height',b.y-a.y]].map(([name,v])=>[name,Math.abs(v)]).filter(([,v])=>v>=.005)
  return {
    total:Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z).toFixed(2)+' m',
    detail:parts.length>1?parts.map(([name,v])=>name+' '+v.toFixed(2)).join(' · '):''
  }
}

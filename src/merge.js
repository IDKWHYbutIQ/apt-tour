import * as T from 'three'

// Draw everything below root that shares a material in one call. Parts marked
// userData.live keep their own meshes, so a door can still swing.
export function merge(root){
  root.updateMatrixWorld(true)
  const origin=root.matrixWorld.clone().invert(),batches=new Map(),used=[]
  const visit=o=>{
    if(o!==root&&(o.userData.live||!o.visible))return
    if(o.isMesh&&!o.isInstancedMesh&&!o.material.isShaderMaterial){collect(o);used.push(o)}
    o.children.forEach(visit)
  }
  function collect(o){
    const {geometry:g,castShadow,receiveShadow,renderOrder}=o
    const matrix=new T.Matrix4().multiplyMatrices(origin,o.matrixWorld)
    const count=g.index?.count??g.attributes.position.count
    const parts=Array.isArray(o.material)?g.groups:[{start:0,count,materialIndex:0}]
    for(const part of parts){
      const material=[o.material].flat()[part.materialIndex]
      const key=[material.uuid,castShadow,receiveShadow,renderOrder,o.layers.mask].join()
      if(!batches.has(key))batches.set(key,{material,like:o,position:[],normal:[],uv:[],index:[]})
      append(batches.get(key),g,part,matrix)
    }
  }
  visit(root)
  for(const o of used){
    o.geometry.dispose()
    // Named parts and groups stay as empty nodes only if something hangs below.
    const parent=o.parent
    for(const child of [...o.children])parent.attach(child)
    o.removeFromParent()
  }
  for(const b of batches.values()){
    const g=new T.BufferGeometry()
    for(const [name,size] of [['position',3],['normal',3],['uv',2]])g.setAttribute(name,new T.Float32BufferAttribute(b[name],size))
    g.setIndex(b.index)
    const o=new T.Mesh(g,b.material),{castShadow,receiveShadow,renderOrder}=b.like
    Object.assign(o,{castShadow,receiveShadow,renderOrder})
    o.layers.mask=b.like.layers.mask
    root.add(o)
  }
  prune(root)
  return root
}
function append(b,g,{start,count},matrix){
  const {position,normal,uv}=g.attributes
  const normals=new T.Matrix3().getNormalMatrix(matrix),v=new T.Vector3()
  const seen=new Map(),order=matrix.determinant()<0?[0,2,1]:[0,1,2]
  const vertex=i=>{
    if(seen.has(i))return seen.get(i)
    const n=b.position.length/3
    b.position.push(...v.fromBufferAttribute(position,i).applyMatrix4(matrix))
    b.normal.push(...v.fromBufferAttribute(normal,i).applyMatrix3(normals).normalize())
    b.uv.push(uv?uv.getX(i):0,uv?uv.getY(i):0)
    seen.set(i,n)
    return n
  }
  for(let i=start;i<start+count;i+=3)for(const k of order)b.index.push(vertex(g.index?g.index.getX(i+k):i+k))
}
function prune(o){
  for(const child of [...o.children]){
    prune(child)
    if(child.type==='Group'&&!child.children.length&&!child.userData.live)child.removeFromParent()
  }
}

import * as T from 'three'
let seed=416
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
function canvas(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
function grain(ctx,w,h,strength){
  const pixels=ctx.getImageData(0,0,w,h)
  for(let i=0;i<pixels.data.length;i+=4){
    let n=(rnd()-.5)*strength
    for(let k=0;k<3;k++)pixels.data[i+k]+=n
  }
  ctx.putImageData(pixels,0,0)
}
export const oak=canvas(1536,1024,(ctx,w,h)=>{
  ctx.fillStyle='#987251';ctx.fillRect(0,0,w,h)
  const row=64
  for(let y=0;y<h;y+=row){
    let offset=Math.floor(rnd()*656)
    for(let x=-offset;x<w;x+=768){
      ctx.save()
      ctx.beginPath();ctx.rect(x+1,y+1,767,row-1);ctx.clip()
      let tone=rnd()*12
      ctx.fillStyle='hsl('+(31+rnd()*4)+' 46% '+(65+tone)+'%)'
      ctx.fillRect(x,y,768,row)
      for(let j=0;j<125;j++){
        const a=x+rnd()*768-340,b=y+rnd()*row
        ctx.strokeStyle=rnd()>.52?'rgba(255,249,221,.14)':'rgba(107,62,29,.10)'
        ctx.lineWidth=rnd()*1.7
        ctx.beginPath();ctx.moveTo(a,b)
        ctx.bezierCurveTo(a+120,b+(rnd()-.5)*8,a+225,b+(rnd()-.5)*9,a+350+rnd()*230,b+rnd()*3)
        ctx.stroke()
      }
      if(rnd()>.48){
        let X=x+80+rnd()*600,Y=y+10+40*rnd()
        for(let k=0;k<11;k++){
          ctx.strokeStyle='rgba(102,58,26,'+(.24/(k+1))+')'
          ctx.beginPath();ctx.ellipse(X,Y,4+k*5,1.3+k*1.1,0,0,Math.PI*2);ctx.stroke()
        }
      }
      ctx.fillStyle='rgba(255,249,223,.36)';ctx.fillRect(x,y+1,768,1);ctx.restore()
    }
  }
  grain(ctx,w,h,13)
})
function tiled(light,dark){
  return canvas(1024,1024,(c,w,h)=>{
    c.fillStyle=dark;c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=256)for(let x=0;x<w;x+=256){
      c.fillStyle=light;c.fillRect(x+1,y+1,253,253)
      c.fillStyle='rgba(70,50,30,'+(rnd()*.045)+')';c.fillRect(x+1,y+1,253,253)
    }
    grain(c,w,h,10)
  })
}
const tile=tiled('#d9d4c8','#a7a299')
const bath=tiled('#c2c4bd','#888d85')
export const flooring=r=>{
  const isTile=['kitchen','bath'].includes(r.id)
  const map=(isTile?r.id==='bath'?bath:tile:oak).clone()
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(r.w/(isTile?1.8:4.32),r.d/(isTile?1.8:2.88))
  map.needsUpdate=true
  return new T.MeshStandardMaterial({map,roughness:.72})
}
export function gradient(stops){
  return canvas(8,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    for(const [offset,color] of stops)g.addColorStop(offset,color)
    c.fillStyle=g;c.fillRect(0,0,8,256)
  })
}
export const wallFade=gradient([[0,'#fffefa'],[.55,'#f8f6f0'],[.95,'#e1dcd4'],[1,'#c7c0b9']])
export const ao=canvas(256,256,(c,w,h)=>{
  c.filter='blur(19px)';c.fillStyle='#38291d';c.fillRect(39,39,w-78,h-78)
})
export const edge=gradient([[0,'#45321d00'],[.45,'#4933180a'],[.8,'#392c1c2a'],[1,'#38271680']])
// Long, gently warped grain and occasional knots in the direction of each board.
function timber(base,rows,grooves){
  const map=canvas(1024,1024,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h),pixels=data.data,span=h/rows
    for(let b=0;b<rows;b++){
      const knots=Array.from({length:grooves?2:1},()=>[40+rnd()*(w-80),span*(.18+rnd()*.64)])
      const tint=(rnd()-.5)*17,phase=rnd()*45
      for(let x=0;x<w;x++){
        const bend=4*Math.sin(x*.008+phase)+1.2*Math.sin(x*.029)
        for(let y=0;y<span;y++){
          let t=y+bend+.17*Math.sin(x*.14),knot=0
          for(const [a,c] of knots){
            const dx=(x-a)/2.65,dy=y-c
            if(Math.abs(dx)>100||Math.abs(dy)>100)continue
            const d=Math.sqrt(dx*dx+dy*dy)
            t+=dy*1.6*Math.exp(-d/14)
            if(d<5)knot-=48*(1-d/5)
            knot+=Math.sin(d*1.93)*11*Math.exp(-d/15)
          }
          t+=Math.sin(t*.087+x*.005)*2.1
          const ring=Math.sin(t*.51+Math.sin(t*.23)*2)
          let tone=tint+ring*4-12*Math.pow((ring+1)*.5,8)+Math.sin(t*1.27)*3+Math.sin(t*2.7)*3+knot+(rnd()-.5)*15
          if(grooves){
            if(y<2)tone-=66
            if(y===2)tone+=22
            if(y===span-1)tone-=29
          }
          const i=4*((y+b*span)*w+x)
          pixels[i]=base[0]+tone;pixels[i+1]=base[1]+tone*.84;pixels[i+2]=base[2]+tone*.63;pixels[i+3]=255
        }
      }
    }
    ctx.putImageData(data,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
const pine=timber([209,163,112],16,true)
pine.repeat.set(3.2,3.35)
export const ceilingWood=new T.MeshStandardMaterial({map:pine,roughness:.72})
const walnut=timber([158,99,53],4,false)
function joinery(vertical=false,color='#ffffff',ratio=1){
  const map=walnut.clone()
  map.rotation=vertical?Math.PI/2:0
  map.repeat.set(1,ratio);map.needsUpdate=true
  return new T.MeshStandardMaterial({map,color,roughness:.53})
}
export const rail=joinery(false,'#f6e5d4',.1),stile=joinery(true,'#f0e2d3',.1)
export const insetWood=joinery(true,'#fff5ed',.62),sideWood=joinery(true,'#eddaca')
const block=timber([200,150,97],8,true)
export const worktop=new T.MeshStandardMaterial({map:block,roughness:.52})

// A soft indoor reflection map for the glazed ceramic and bathroom fittings.
export const reflection=canvas(1024,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#b7b2a1');grad.addColorStop(.38,'#607e95')
  grad.addColorStop(.65,'#527691');grad.addColorStop(1,'#243b4c')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(const x of [64,340,740]){
    c.fillStyle='#f9ffff'
    c.fillRect(x,141,48,116);c.fillRect(x+54,141,48,116)
    c.fillStyle='#91b6cf';c.fillRect(x-9,270,120,54)
  }
  c.fillStyle='#fff9e2';c.fillRect(0,25,w,15)
})
reflection.mapping=T.EquirectangularReflectionMapping
function glaze(){
  const glazeMap=canvas(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#dae2e3';ctx.fillRect(0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=128*i,y=128*j
      const light=58+rnd()*6
      const hue=204+6*rnd()
      const g=ctx.createLinearGradient(x,y,x+115,y+126)
      for(const [t,v] of [[0,5],[.22,0],[.55,1],[1,-4]])g.addColorStop(t,'hsl('+hue+' 48% '+(light+v)+'%)')
      ctx.fillStyle=g;ctx.fillRect(x+1.5,y+1.5,125,125)
      ctx.fillStyle='#ffffff50';ctx.fillRect(x+2,y+2,123,1.5)
      ctx.fillStyle='#203b5552';ctx.fillRect(x+2,y+124,123,1.5)
      for(let k=0;k<110;k++){
        ctx.fillStyle=k%2?'#ffffff06':'#12346805'
        ctx.fillRect(x+3+rnd()*113,y+3+rnd()*113,9,8)
      }
    }
    grain(ctx,w,h,7)
  })
  const bumpMap=canvas(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#191919';ctx.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128)
      for(let k=1;k<=5;k++){
        ctx.fillStyle='hsl(0 0% '+(k*16)+'%)'
        ctx.fillRect(x+k,y+k,128-2*k,128-2*k)
      }
  })
  for(const tex of [glazeMap,bumpMap])tex.wrapS=tex.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({map:glazeMap,bumpMap,bumpScale:.0018,roughness:.155,envMap:reflection,envMapIntensity:1.55,metalness:.055})
}
export const blueWall=glaze()

const quilting=canvas(128,128,c=>{
  c.fillStyle='#fffcf5'
  c.fillRect(0,0,128,128)
  c.beginPath()
  c.moveTo(0,0);c.lineTo(128,128)
  c.moveTo(128,0);c.lineTo(0,128)
  for(const [width,color] of [[12,'#f8f6ef'],[5,'#efede7'],[1.5,'#dfdfdc']]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
})
quilting.wrapS=quilting.wrapT=T.RepeatWrapping
quilting.repeat.set(6,10)
export const quiltedCotton=new T.MeshStandardMaterial({map:quilting,bumpMap:quilting,bumpScale:.0015,roughness:.95})

import * as T from 'three'
let seed=416
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
// Per-pixel noise, much cheaper than rnd() for millions of calls.
let state=90210
const noise=()=>{
  state^=state<<13;state^=state>>>17;state^=state<<5
  return state*2.3283064365386963e-10
}
// Textures with per-pixel grain stay in main memory instead of the GPU.
function canvas(w,h,draw,pixels=false){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d',{willReadFrequently:pixels}),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
function grain(ctx,w,h,strength){
  const pixels=ctx.getImageData(0,0,w,h),data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const n=noise()*strength
    data[i]+=n;data[i+1]+=n;data[i+2]+=n
  }
  ctx.putImageData(pixels,0,0)
}
const repeat=map=>{map.wrapS=map.wrapT=T.RepeatWrapping;return map}

// Three-strip laminate, 6.5 cm strips running east to west in every wooden room.
const laminate=canvas(2048,1440,(ctx,w,h)=>{
  const strip=48
  for(let row=0;row*strip<h;row++){
    const y=row*strip
    for(let x=0;x<w;){
      const length=Math.min(w-x,170+rnd()*190)
      ctx.save();ctx.beginPath();ctx.rect(x,y,length,strip);ctx.clip()
      ctx.fillStyle='hsl('+(31+rnd()*4)+' '+(31+rnd()*6)+'% '+(57+rnd()*7)+'%)'
      ctx.fillRect(x,y,length,strip)
      for(let j=0;j<34;j++){
        const u=x+rnd()*length-90,v=y+rnd()*strip
        ctx.strokeStyle=rnd()>.5?'rgba(255,240,208,.06)':'rgba(104,64,28,.06)'
        ctx.lineWidth=.5+rnd()*1.6
        ctx.beginPath();ctx.moveTo(u,v);ctx.bezierCurveTo(u+60,v+(rnd()-.5)*5,u+130,v+(rnd()-.5)*5,u+190,v);ctx.stroke()
      }
      ctx.fillStyle='rgba(86,54,24,.15)';ctx.fillRect(x,y,1,strip);ctx.restore()
      x+=length
    }
    // Every third joint is the edge of a plank.
    ctx.fillStyle=row%3?'rgba(86,54,24,.14)':'rgba(66,38,16,.42)';ctx.fillRect(0,y,w,1.4)
  }
  grain(ctx,w,h,9)
},true)
// Square tiles with a joint, n per side. Mottling imitates the glazed stoneware.
function tiled(n,joint,color,mottle=0){
  return canvas(1024,1024,(c,w)=>{
    const s=w/n
    c.fillStyle=joint;c.fillRect(0,0,w,w)
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      c.save();c.beginPath();c.rect(i*s+2,j*s+2,s-4,s-4);c.clip()
      c.fillStyle=color();c.fillRect(i*s,j*s,s,s)
      for(let k=0;k<mottle;k++){
        const x=(i+rnd())*s,y=(j+rnd())*s,r=s*(.1+rnd()*.3)
        const g=c.createRadialGradient(x,y,0,x,y,r)
        const tint=rnd()>.45?'255,248,228':'122,96,66'
        g.addColorStop(0,'rgba('+tint+',.13)');g.addColorStop(1,'rgba('+tint+',0)')
        c.fillStyle=g;c.fillRect(i*s,j*s,s,s)
      }
      c.restore()
    }
    grain(c,w,w,8)
  },true)
}
const stoneware=tiled(4,'#7d7263',()=>'hsl('+(33+rnd()*4)+' 30% '+(73+rnd()*5)+'%)',16)
// Pale mosaic with dark dots at the corners, 4.5 cm apart.
const mosaic=canvas(1024,1024,(c,w)=>{
  const s=64
  c.fillStyle='#8f938f';c.fillRect(0,0,w,w)
  for(let x=0;x<w;x+=s)for(let y=0;y<w;y+=s){
    c.fillStyle='hsl('+(70+rnd()*60)+' 5% '+(61+rnd()*16)+'%)'
    c.beginPath()
    for(const [u,v] of [[17,2],[47,2],[62,17],[62,47],[47,62],[17,62],[2,47],[2,17]])c.lineTo(x+u,y+v)
    c.fill()
  }
  for(let x=0;x<=w;x+=s)for(let y=0;y<=w;y+=s){
    c.fillStyle='hsl('+(200+(x/s*7+y/s*3)%16)+' 17% '+(22+(x/s*5+y/s*11)%12)+'%)'
    c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-11,-11,22,22);c.restore()
  }
  grain(c,w,w,14)
},true)
const floors={kitchen:[stoneware,1,1,.42],bath:[mosaic,.5,.5,.5]}
export const flooring=r=>{
  const [source,w,d,roughness]=floors[r.id]??[laminate,2.77,1.95,.5]
  const map=repeat(source.clone())
  map.repeat.set(r.w/w,r.d/d)
  map.needsUpdate=true
  return new T.MeshStandardMaterial({map,roughness})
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
// The grain needs about ten sine waves per pixel, so read them from a table.
const waves=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048))
const sine=x=>waves[x*651.8986469&4095]
// Long, gently warped grain and occasional knots in the direction of each board.
function timber(base,rows,grooves){
  const map=canvas(1024,1024,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h),pixels=data.data,span=h/rows,[red,green,blue]=base
    for(let b=0;b<rows;b++){
      const knots=Array.from({length:grooves===true?5:1},()=>[40+rnd()*(w-80),span*(.18+rnd()*.64)])
      const tint=(rnd()-.5)*17,phase=rnd()*45
      for(let x=0;x<w;x++){
        const bend=4*sine(x*.008+phase)+1.2*sine(x*.029)+.17*sine(x*.14),stretch=grooves?1.35:2.65
        const close=knots.filter(([a])=>Math.abs(x-a)<100*stretch)
        for(let y=0;y<span;y++){
          let t=y+bend,knot=0
          for(const [a,c] of close){
            const dx=(x-a)/stretch,dy=y-c
            if(Math.abs(dy)>100)continue
            const d=Math.sqrt(dx*dx+dy*dy)
            t+=dy*1.6*Math.exp(-d/14)
            if(d<5)knot-=(grooves?95:48)*(1-d/5)
            knot+=sine(d*1.93)*11*Math.exp(-d/15)
          }
          t+=sine(t*.087+x*.005)*2.1
          const ring=sine(t*.51+sine(t*.23)*2)
          let dark=(ring+1)*.5
          dark*=dark;dark*=dark;dark*=dark
          let tone=tint+ring*4-12*dark+sine(t*1.27)*3+sine(t*2.7)*3+knot+noise()*15
          if(grooves){
            if(y<2)tone-=66
            if(y===2)tone+=22
            if(y===span-1)tone-=29
          }
          const i=4*((y+b*span)*w+x)
          pixels[i]=red+tone;pixels[i+1]=green+tone*.84;pixels[i+2]=blue+tone*.63;pixels[i+3]=255
        }
      }
    }
    ctx.putImageData(data,0,0)
  },true)
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
// Varnished pine boards, 12 cm wide, running north to south like in the footage.
const pine=timber([190,136,86],16,true)
export function panelling(r){
  const map=pine.clone()
  map.rotation=Math.PI/2
  map.repeat.set(r.d/2.6,r.w/1.92);map.needsUpdate=true
  return new T.MeshStandardMaterial({map,roughness:.6})
}
const walnut=timber([178,138,98],4,false)
const casing=timber([124,101,86],4,false)
function joinery(vertical=false,color='#ffffff',ratio=1,source=walnut){
  const map=source.clone()
  map.rotation=vertical?Math.PI/2:0
  map.repeat.set(1,ratio);map.needsUpdate=true
  return new T.MeshStandardMaterial({map,color,roughness:.53})
}
export const rail=joinery(false,'#e9cfae',.1)
export const lightRail=joinery(false,'#fff0d6',.1)
export const fridgeWood=joinery(true,'#ffffff',.5,casing)
export const shelfWood=joinery(true,'#fff4e4',.5)
shelfWood.emissive.set('#5c4a35') // The niche gets hardly any direct light.
const darkOak=timber([116,84,64],8,false)
export const darkWorktop=new T.MeshStandardMaterial({map:darkOak,roughness:.4})
const block=timber([200,150,97],8,true)
export const worktop=new T.MeshStandardMaterial({map:block,roughness:.52})
// Flat fronts of the fitted kitchen, a yellowed cream laminate.
export const cream=new T.MeshStandardMaterial({color:'#ecdcbd',roughness:.5})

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
    ctx.fillStyle='#b4bdbb';ctx.fillRect(0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=128*i,y=128*j
      const light=33+rnd()*4
      const hue=195+5*rnd()
      const g=ctx.createLinearGradient(x,y,x+115,y+126)
      for(const [t,v] of [[0,5],[.22,0],[.55,1],[1,-4]])g.addColorStop(t,'hsl('+hue+' 29% '+(light+v*.6)+'%)')
      ctx.fillStyle=g;ctx.fillRect(x+1.5,y+1.5,125,125)
      ctx.fillStyle='#ffffff2c';ctx.fillRect(x+2,y+2,123,1.5)
      ctx.fillStyle='#203b5552';ctx.fillRect(x+2,y+124,123,1.5)
      for(let k=0;k<110;k++){
        ctx.fillStyle=k%2?'#ffffff03':'#12346804'
        ctx.fillRect(x+3+rnd()*113,y+3+rnd()*113,9,8)
      }
    }
    grain(ctx,w,h,7)
  },true)
  const bumpMap=canvas(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#191919';ctx.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128)
      for(let k=1;k<=5;k++){
        ctx.fillStyle='hsl(0 0% '+(k*16)+'%)'
        ctx.fillRect(x+k,y+k,128-2*k,128-2*k)
      }
  })
  for(const tex of [glazeMap,bumpMap])tex.wrapS=tex.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({map:glazeMap,bumpMap,bumpScale:.0018,roughness:.155,envMap:reflection,envMapIntensity:.55,metalness:.03})
}
export const tilePitch=.152
export const blueWall=glaze()
// Off-white kitchen tiles with aged brown joints.
export const whiteWall=new T.MeshStandardMaterial({map:repeat(tiled(8,'#a08a70',()=>'hsl(45 '+(16+rnd()*6)+'% '+(87+rnd()*2)+'%)')),roughness:.22})

// Reeded glass of the kitchen and Zimmer 1 doors.
const reeds=canvas(256,256,(c,w,h)=>{
  for(let x=0;x<w;x+=2+rnd()*5){
    c.fillStyle='hsl('+(165+rnd()*30)+' '+(8+rnd()*10)+'% '+(62+rnd()*34)+'%)'
    c.fillRect(x,0,1+rnd()*6,h)
  }
  for(let i=0;i<260;i++){
    c.fillStyle=rnd()>.5?'#ffffff38':'#5f777438'
    c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,12+rnd()*50)
  }
})
export const reeded=new T.MeshStandardMaterial({map:repeat(reeds),bumpMap:reeds,bumpScale:.4,roughness:.22,transparent:true,opacity:.80,side:T.DoubleSide})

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

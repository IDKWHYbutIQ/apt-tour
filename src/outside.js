import * as T from 'three'

// Painted street scenes, in metres, one pair of strips per facade. Distances
// and heights were estimated from the parallax in the window shots.
export const ground=-2,facadeDistance={right:19.5,left:32},nearDistance={right:8.7,left:17}
function strip(width,height,seed,paint){
  const c=document.createElement('canvas')
  c.width=width*32;c.height=height*32
  const ctx=c.getContext('2d')
  ctx.scale(32,32)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  paint(ctx,random)
  const map=new T.CanvasTexture(c)
  map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
function sash(c,rand,x,y,w,h){
  rect(c,x-.09,y-.09,w+.18,h+.18,'#f3efe8')
  // The occasional amber pane also masks lit windows at dusk.
  const lit=rand()<.22
  rect(c,x,y,w,h,lit?'#ba7944':rand()<.5?'#71848f':'#8b9aa2')
  if(rand()<.5)rect(c,x,y,w*(.3+rand()*.3),h,'#e4e1d8b0')
  rect(c,x+w/2-.035,y,.07,h,'#f3efe8')
  rect(c,x-.16,y+h+.07,w+.32,.09,'#e9e2d6')
}
// Strips are 64 × 20 m, their lower edge is street level.
function eastSide(c,rand){
  const base=20
  for(let i=0;i<2;i++){
    const x=i*32,w=30.4
    // Apricot render, two full floors below a red mansard with dormers.
    rect(c,x,base-5.1,w,5.1,'#e39a5e')
    rect(c,x,base-.55,w,.55,'#a5907c')
    rect(c,x,base-5.25,w,.17,'#c3483a')
    c.fillStyle='#a5372e';c.beginPath()
    c.moveTo(x-.25,base-5.2);c.lineTo(x+.45,base-8.3);c.lineTo(x+w-.45,base-8.3);c.lineTo(x+w+.25,base-5.2);c.fill()
    for(let k=0;k<15;k++)rect(c,x+.2,base-8.2+k*.2,w-.4,.035,'#7d241f')
    c.fillStyle='#93342c';c.beginPath()
    c.moveTo(x+.4,base-8.3);c.lineTo(x+3.4,base-10.6);c.lineTo(x+w-3.4,base-10.6);c.lineTo(x+w-.4,base-8.3);c.fill()
    for(let j=0;j<4;j++){
      const u=x+.5+j*7.5
      // Balcony bay with a grey post and white railings, then two windows.
      rect(c,u,base-5.1,2.9,4.6,'#cc854e')
      for(let floor=0;floor<3;floor++){
        const v=base-2.5-floor*2.75
        rect(c,u+.25,v,2.3,1.95,'#6f828c');rect(c,u+1.35,v,.09,1.95,'#eeebe4')
        if(floor)rect(c,u-.05,v+1.0,3,.98,'#e7e5df')
        rect(c,u-.1,v+1.95,3.1,.16,'#a9a49a')
      }
      for(const q of [0,2.72])rect(c,u+q,base-7.7,.12,7.7,'#8b9092')
      for(const q of [3.75,5.75]){
        for(const v of [base-2.35,base-5.0+.35])sash(c,rand,u+q,v,.95,1.15)
        rect(c,u+q-.28,base-7.55,1.52,1.62,'#8f2f28')
        sash(c,rand,u+q,base-7.35,.95,1.15)
      }
    }
  }
  rect(c,0,base-.14,64,.14,'#5f7a3b')
  // Bare winter trees in front of the facade.
  for(const x of [5.2,14.4,24.8,37.4,47.1,58.3])branches(c,rand,x,base,2.1,-Math.PI/2,.15,6)
}
function branches(c,rand,x,y,length,angle,width,depth){
  const X=x+Math.cos(angle)*length,Y=y+Math.sin(angle)*length
  c.strokeStyle=depth>2?'#7d6849':'#a08d52'
  c.lineWidth=Math.max(.022,width);c.lineCap='round'
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
  if(depth)for(const s of depth>4?[-1,.1,1]:[-1,1])
    branches(c,rand,X,Y,length*(.56+rand()*.2),angle+s*(.3+rand()*.32),width*.58,depth-1)
}
// Pale blocks on the kitchen side with one bright yellow facade.
function westSide(c,rand){
  const base=20
  for(const [x,w,h,wall,roof] of [[0,13,8.2,'#dcd7c8','#74564c'],[14.5,9,7.3,'#e6bd28','#6e4c42'],[25,17,9.1,'#e3dfd5','#6d6863'],[43.5,8,7.3,'#e6bd28','#6e4c42'],[53,10.4,8.6,'#d6cfbf','#74564c']]){
    rect(c,x,base-h,w,h,wall)
    c.fillStyle=roof;c.beginPath();c.moveTo(x-.3,base-h);c.lineTo(x+1.5,base-h-2.4);c.lineTo(x+w-1.5,base-h-2.4);c.lineTo(x+w+.3,base-h);c.fill()
    for(let v=base-h+.8;v<base-1.6;v+=2.6)for(let u=x+.9;u<x+w-1.2;u+=2.3)sash(c,rand,u,v,1.05,1.3)
  }
  for(const x of [13.6,24.1,42.6])branches(c,rand,x,base,1.9,-Math.PI/2,.13,6)
}
function car(c,x,y,length,color,van){
  const h=van?1.95:1.42
  c.fillStyle=color;c.beginPath()
  if(van){c.moveTo(x,y-.3);c.lineTo(x,y-h);c.lineTo(x+length*.72,y-h);c.lineTo(x+length*.86,y-1.1);c.lineTo(x+length,y-.95);c.lineTo(x+length,y-.3)}
  else{
    c.moveTo(x,y-.32);c.lineTo(x+.05,y-.82);c.quadraticCurveTo(x+length*.14,y-.92,x+length*.24,y-1.0)
    c.quadraticCurveTo(x+length*.34,y-h,x+length*.50,y-h);c.quadraticCurveTo(x+length*.68,y-h,x+length*.80,y-.93)
    c.lineTo(x+length*.98,y-.78);c.lineTo(x+length,y-.32)
  }
  c.fill()
  c.fillStyle='#2c373e';c.beginPath()
  if(van){c.moveTo(x+length*.60,y-1.75);c.lineTo(x+length*.71,y-1.75);c.lineTo(x+length*.81,y-1.14);c.lineTo(x+length*.60,y-1.14)}
  else{c.moveTo(x+length*.28,y-1.0);c.quadraticCurveTo(x+length*.37,y-1.31,x+length*.50,y-1.32);c.quadraticCurveTo(x+length*.65,y-1.31,x+length*.75,y-.97)}
  c.fill()
  for(const q of [.19,.81]){
    c.fillStyle='#17181a';c.beginPath();c.arc(x+length*q,y-.33,.33,0,Math.PI*2);c.fill()
    c.fillStyle='#8f9698';c.beginPath();c.arc(x+length*q,y-.33,.19,0,Math.PI*2);c.fill()
  }
}
// The near strips are 40 × 16 m: parked cars, fence, hedge plants and bins.
function parking(colors){
  return (c,rand)=>{
    const base=16
    for(let x=0;x<40;x+=1.35)rect(c,x,base-2.02,.07,.62,'#8d7a5d')
    rect(c,0,base-1.92,40,.06,'#9b8767');rect(c,0,base-1.62,40,.06,'#9b8767')
    for(let i=0;i<9;i++){
      const x=rand()*40,r=.3+rand()*.3
      for(let k=0;k<50;k++){
        c.fillStyle='hsl('+(70+rand()*30)+' 28% '+(24+rand()*16)+'%)'
        c.beginPath();c.ellipse(x+(rand()-.5)*2*r,base-1.6-rand()*r*1.3,.09,.06,rand()*3,0,7);c.fill()
      }
    }
    for(const [x,color] of [[17.8,'#c9a81c'],[18.5,'#3d6a3a'],[19.2,'#4c4f50']]){
      rect(c,x,base-1.15,.56,1.1,color);rect(c,x-.03,base-1.2,.62,.12,'#00000040')
    }
    colors.forEach((color,i)=>car(c,.6+i*6.7+(i>2?1.5:0),base,color==='#eceeed'&&i===4?5.1:4.35,color,color==='#eceeed'&&i===4))
  }
}

const views=new Map()

// Project the view ray at different depths inside the pane itself. Nothing
// outside the glass can obscure the model, receive clicks or block sunlight.
export function windowView(opening){
  const right=opening.side==='right'
  if(!views.has(right))views.set(right,right
    ?[strip(64,20,781,eastSide),strip(40,16,417,parking(['#23282d','#3a4149','#1e2226','#59646b','#eceeed']))]
    :[strip(64,20,533,westSide),strip(40,16,911,parking(['#eceeed','#51585e','#eceeed','#8b1f22','#2b3238']))])
  const [buildings,trees]=views.get(right)
  const tint=new T.Color()
  const material=new T.ShaderMaterial({
    uniforms:{
      street:{value:buildings},garden:{value:trees},tint:{value:tint},
      east:{value:opening.side==='right'?1:-1},center:{value:opening.cz},
      sunDirection:{value:new T.Vector3()},dusk:{value:false},cloudy:{value:false},plan:{value:false},
      frosted:{value:!!opening.frosted},far:{value:facadeDistance[opening.side]},near:{value:nearDistance[opening.side]}
    },
    vertexShader:`
      varying vec3 pane;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        pane=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 pane;
      uniform sampler2D street,garden;
      uniform vec3 tint,sunDirection;
      uniform float east,center,far,near;
      uniform bool cloudy,dusk,plan,frosted;

      // Obscured bathroom glass only passes a soft, slightly uneven glow.
      vec3 obscured(){
        float grain=fract(sin(dot(floor(pane.zy*260.),vec2(12.99,78.23)))*43758.5);
        vec2 look=pane.zy+(pane.zy-cameraPosition.zy)/max(abs(pane.x-cameraPosition.x),.3)*far;
        vec4 blur=texture2D(street,(look+vec2(4.,2.))/vec2(64.,20.),5.5);
        vec3 glow=mix(vec3(.70,.72,.75),blur.rgb*1.15,isOrthographic ? 0. : blur.a*.94);
        if(dusk)glow=vec3(.30,.33,.40);
        return glow*(.95+.07*grain)*tint*.62;
      }
      vec3 outside(){
        // A fixed interior viewpoint keeps a readable slice of the street
        // in the overhead model, even when looking at the back of a window.
        vec2 slope=isOrthographic ? vec2(pane.z-center+.78,pane.y-1.30)/2.3
          : (pane.zy-cameraPosition.zy)/max(abs(pane.x-cameraPosition.x),.04);
        vec2 ray=vec2(east*slope.x,slope.y);
        vec2 p=vec2(east*pane.z,pane.y);
        vec2 farPt=p+ray*far;
        vec2 nearPt=p+ray*near;
        vec4 houses=texture2D(street,(farPt+vec2(4.,2.))/vec2(64.,20.));
        vec4 leaves=texture2D(garden,(nearPt+vec2(3.,2.))/vec2(40.,16.));

        vec3 dir=normalize(vec3(1.,ray));
        float altitude=smoothstep(-.05,.63,dir.z);
        vec3 sky=mix(vec3(.94,.94,.89),vec3(.18,.48,.86),altitude);
        if(cloudy)sky=mix(vec3(.87,.87,.85),vec3(.48,.54,.60),altitude);
        if(dusk)sky=mix(vec3(.95,.60,.49),vec3(.10,.19,.38),altitude);
        if(!cloudy&&!dusk&&east*sunDirection.x>0.){
          vec3 sun=vec3(east*sunDirection.x,east*sunDirection.z,sunDirection.y);
          float facing=clamp(dot(dir,sun),0.,1.);
          sky+=vec3(1.,.78,.53)*(.65*pow(facing,22.)+5.*pow(facing,1300.));
        }

        // The street lies two metres below the floor. Steep sightlines meet
        // asphalt first, then the pavement and the lawn.
        float distanceToGround=(pane.y+2.)/max(-slope.y,.001);
        vec3 ground=mix(vec3(.17,.175,.18),vec3(.34,.33,.31),smoothstep(near+1.9,near+2.0,distanceToGround));
        ground=mix(ground,vec3(.20,.29,.085),smoothstep(near+3.3,near+3.4,distanceToGround));
        vec3 facade=mix(houses.rgb,vec3(.55,.65,.76),.04);
        vec3 scene=mix(sky,facade*.74,houses.a);
        if(farPt.y < -2.)scene=ground;
        if(dusk&&farPt.y>=-2.&&houses.r>.34&&houses.g>.15&&houses.r>houses.g*2.&&houses.b<.105&&houses.a>.7)
          scene=vec3(24.,7.,1.4);
        if(nearPt.y>=-2.)scene=mix(scene,leaves.rgb*.77+vec3(.012,.017,.024),leaves.a);
        if(cloudy)scene=mix(scene,vec3(dot(scene,vec3(.21,.72,.07))),.28);
        return scene*tint;
      }
      void main(){
        gl_FragColor=vec4(plan ? vec3(.77,.87,.90) : frosted ? obscured() : outside(),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  material.color=tint
  return material
}

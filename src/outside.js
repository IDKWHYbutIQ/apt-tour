import * as T from 'three'

// Two continuous strips, in metres. Both windows on a facade look onto the
// same street. They share the textures even across the walk and cutaway views.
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

function street(c,rand){
  const rect=(x,y,w,h,color)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  // Faded rooftops beyond the gaps between apartment blocks.
  for(let i=0;i<16;i++){
    const y=12+rand()*1.7
    rect(i*4,y,4,8,'#929da1')
    rect(i*4,y,4,.35,'#78858f')
  }
  const walls=['#cfbda3','#d8d6ca','#c9a992','#e1d6b8']
  const roofs=['#805146','#4f5960','#71433b','#545961']
  for(let i=0;i<4;i++){
    const x=i*16+.6,y=[11.6,12.1,10.9,11.9][i],w=i===2?12.6:14.8
    rect(x,y,w,20-y,walls[i])
    rect(x,y,w,.48,'#00000026')
    rect(x,y,w,.14,'#4e4b46')
    rect(x,19.35,w,.65,'#887f73')
    for(let k=0;k<2;k++){
      const chimney=x+2+k*8
      rect(chimney,y-2.95,.56,1.9,'#876e60')
      rect(chimney-.05,y-2.95,.66,.13,'#514842')
    }
    c.fillStyle=roofs[i]
    c.beginPath();c.moveTo(x-.18,y);c.lineTo(x+1.6,y-2.3)
    c.lineTo(x+w-1.6,y-2.3);c.lineTo(x+w+.18,y);c.fill()
    rect(x+1.56,y-2.35,w-3.12,.08,'#554744')
    for(let k=0;k<3;k++){
      const u=x+w*(k+1)/4
      rect(u-.48,y-1.6,.96,1.09,'#928e87')
      rect(u-.41,y-1.54,.82,.92,'#607586')
      rect(u-.41,y-1.54,.82,.16,'#a1b1b8')
    }
    for(let row=0;row<3;row++){
      const v=y+.68+row*2.52
      for(let j=0;j<5;j++){
        const u=x+(j+.5)*w/5-.63
        rect(u-.09,v-.09,1.46,1.6,'#eee9df')
        rect(u,v,1.28,1.42,'#373f45')
        // The occasional amber pane also masks lit windows at dusk.
        const lit=rand()<.22
        rect(u+.055,v+.07,1.22,1.35,lit?'#ba7944':rand()<.5?'#526676':'#6b7981')
        if(rand()<.43)rect(u+.055,v+.07,.38+rand()*.45,1.35,'#d7d1bd8c')
        rect(u+.58,v,.065,1.44,'#e1e2dd')
        rect(u,v+.36,1.28,.055,'#dedcd4')
        rect(u-.15,v+1.47,1.58,.13,'#eeeae1')
        rect(u-.11,v+1.6,1.53,.1,'#00000035')
        if(j===1||j===3){
          rect(u-.43,v+1.68,2.14,.28,'#00000033')
          rect(u-.48,v+1.54,2.24,.15,'#928c80')
          rect(u-.48,v+.84,2.24,.057,'#394345')
          for(let k=0;k<=12;k++)rect(u-.47+k*.182,v+.86,.036,.69,'#434948')
          if(rand()<.6)rect(u-.32,v+.7,.9,.18,'#546043')
        }
      }
    }
    rect(x+w-.29,y,.095,9,'#827f76')
  }
}

function garden(c,rand){
  function tuft(x,y,r,light){
    const green=light+rand()*6
    c.fillStyle='hsl('+(82+rand()*29)+' 31% '+green+'%)'
    c.beginPath()
    if(r<.16)c.ellipse(x,y,r,r*.62,rand()*Math.PI,0,Math.PI*2)
    else for(let i=0;i<28;i++){
      const a=i*Math.PI/14,d=r*(.66+.43*rand())
      c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.84)
    }
    c.fill()
  }
  for(const [x,y,r] of [[3,7.3,2.35],[10,9,2.1],[18,6.6,2.5],[27,8.5,2.3],[36,7.1,2.65]]){
    c.strokeStyle='#534d3f'
    c.lineCap='round'
    for(let j=0;j<13;j++){
      c.lineWidth=j===0?.34:.045+rand()*.092
      c.beginPath();c.moveTo(x,16)
      c.lineTo(x-.06,11+rand()*2)
      c.lineTo(x+(rand()-.5)*r*1.35,y+rand()*1.6)
      c.stroke()
    }
    // Clusters on the underside first, then smaller sunlit leaves above them.
    for(let i=0;i<115;i++){
      const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r*.82
      const u=x+Math.sin(a)*d,v=y+Math.cos(a)*d*1.15
      const shade=26-(v-y)*4+rand()*7
      tuft(u,v,.34+rand()*.32,shade-8)
      for(let k=0;k<40;k++)tuft(u+rand()*.98-.49,v+rand()*.8-.6,.035+rand()*.109,shade+rand()*11)
    }
  }
  c.fillStyle='#445538';c.fillRect(0,14.95,40,1.05)
  for(let i=0;i<410;i++)tuft(rand()*40,14.94+rand()*.47,.15+rand()*.43,24+rand()*14)
}

let buildings,trees

// Project the view ray at different depths inside the pane itself. Nothing
// outside the glass can obscure the model, receive clicks or block sunlight.
export function windowView(opening){
  buildings??=strip(64,20,781,street)
  trees??=strip(40,16,417,garden)
  const tint=new T.Color()
  const material=new T.ShaderMaterial({
    uniforms:{
      street:{value:buildings},garden:{value:trees},tint:{value:tint},
      east:{value:opening.side==='right'?1:-1},center:{value:opening.cz},
      sunDirection:{value:new T.Vector3()},dusk:{value:false},cloudy:{value:false},plan:{value:false}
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
      uniform float east,center;
      uniform bool cloudy,dusk,plan;

      vec3 outside(){
        // A fixed interior viewpoint keeps a readable slice of the street
        // in the overhead model, even when looking at the back of a window.
        vec2 slope=isOrthographic ? vec2(pane.z-center+.78,pane.y-1.30)/2.3
          : (pane.zy-cameraPosition.zy)/max(abs(pane.x-cameraPosition.x),.04);
        vec2 ray=vec2(east*slope.x,slope.y);
        vec2 p=vec2(east*pane.z,pane.y);
        vec2 farPt=p+ray*27.;
        vec2 nearPt=p+ray*9.;
        vec4 houses=texture2D(street,(farPt+vec2(east>0. ? 9. : 46.,6.))/vec2(64.,20.));
        vec4 leaves=texture2D(garden,(nearPt+vec2(east>0. ? 0. : 20.,6.))/vec2(40.,16.));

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

        // Ground starts six metres below the apartment. At steep angles
        // the sightline meets the lawn or the footpath before the buildings.
        float distanceToGround=(pane.y+6.)/max(-slope.y,.001);
        float path=1.-smoothstep(.76,.87,abs(distanceToGround-13.));
        vec3 ground=mix(vec3(.12,.19,.075),vec3(.35,.34,.30),path);
        vec3 facade=mix(houses.rgb,vec3(.55,.65,.76),.10);
        vec3 scene=mix(sky,facade*.54,houses.a);
        if(farPt.y < -6.)scene=ground;
        if(dusk&&farPt.y>=-6.&&houses.r>.34&&houses.r>houses.g*2.&&houses.b<.105&&houses.a>.7)
          scene=vec3(24.,7.,1.4);
        if(nearPt.y>=-6.)scene=mix(scene,leaves.rgb*.77+vec3(.012,.017,.024),leaves.a);
        if(cloudy)scene=mix(scene,vec3(dot(scene,vec3(.21,.72,.07))),.28);
        return scene*tint;
      }
      void main(){
        gl_FragColor=vec4(plan?vec3(.77,.87,.90):outside(),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  material.color=tint
  return material
}

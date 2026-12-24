import {rooms, openings, walls, depth, width, listedArea, roomById} from './apartment.js'

// Project world space into the uploaded plan's original orientation.
export function drawing(){
  const unit=840/width,X=z=>448+(depth/2-z)*unit,Y=x=>182+x*unit
  const lines=[]
  function line(a,b,c,d,stroke='#567a72',w=1.2){
    lines.push(`<path d="M${a} ${b} L${c} ${d}" stroke="${stroke}" stroke-width="${w}"/>`)
  }
  function text(x,y,value,size=14,weight=500,anchor='middle',fill='#243732',angle=0){
    lines.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}" transform="rotate(${angle} ${x} ${y})">${value}</text>`)
  }
  function block(r,color){
    lines.push(`<rect x="${X(r.Z)}" y="${Y(r.x)}" width="${r.d*unit}" height="${r.w*unit}" fill="${color}"/>`)
  }
  function dimension(r,horizontal,position){
    const a=horizontal?X(r.Z):Y(r.x), b=horizontal?X(r.z):Y(r.X)
    const draw=(u,v,i,j)=>horizontal?line(u,v,i,j):line(v,u,j,i)
    draw(a,position,b,position)
    for(const n of [a,b])draw(n,position-6,n,position+6)
    const label=(horizontal?r.d:r.w).toFixed(2)+' m'
    if(horizontal)text((a+b)/2,position-8,label)
    else text(position-8,(a+b)/2,label,14,500,'middle','#243732',-90)
  }
  text(60,55,'My apartment',30,700,'start')
  text(830,55,listedArea+' m²',28,700,'end','#146653')
  text(60,84,'Estimated inside dimensions  /  Based on the supplied floor plan',16,400,'start')
  line(60,105,830,105,'#c7d3ce')
  // East is down on the source plan. The north arrow therefore points right.
  text(739,85,'N',15,700,'middle','#146653')
  line(757,79,821,79,'#146653',2)
  lines.push('<path d="M806 73L825 79L806 85L810 79Z" fill="#146653"/>')
  for(const r of rooms){
    block(r,r.id==='hall'?'#f4f3ef':['one','two'].includes(r.id)?'#e5f1eb':'#f3ede3')
    const cx=X(r.cz),cy=Y(r.cx)
    text(cx,cy-4,r.name,19,700)
    text(cx,cy+21,r.area.toFixed(1)+' m²',16,500)
    const right=r.z===0
    dimension(r,false,right?790:X(r.Z)-48)
    dimension(r,true,['one','kitchen'].includes(r.id)?140:r.id==='hall'?Y(r.x)+92:1076)
  }
  for(const w of walls)block(w,'#344440')
  for(const o of openings){
    const l=X(o.Z),t=Y(o.x),r=X(o.z),b=Y(o.X)
    if(o.type==='window'){
      block(o,'#d7eaf0')
      for(const f of [.35,.65])line(l,t+f*(b-t),r,t+f*(b-t),'#497b89',1.8)
    }else{
      const vertical=o.axis==='x',len=vertical?b-t:r-l
      const upper=o.x<roomById('two').x,entry=o.type==='entry'
      const u=vertical?r:upper?r:l,v=upper?t:b
      const dx=vertical?len:0,dy=vertical?0:(upper?-len:len)
      const x0=vertical?r:upper?l:r,y0=vertical?(upper?b:t):v
      const sweep=vertical&&upper?0:1
      lines.push(`<path d="M${x0} ${y0} A${len} ${len} 0 0 ${sweep} ${u+dx} ${v+dy}" fill="none" stroke="#79988e" stroke-dasharray="4 3"/>`)
      line(u,v,u+dx,v+dy,'#507a6e',2.2)
      if(entry)text(l-44,(t+b)/2+5,'Entry →',13,600,'end')
    }
  }
  line(60,1117,830,1117,'#c7d3ce')
  text(60,1151,`The five room outlines were scaled to ${listedArea} m², excluding walls and shared stairs.`,15,400,'start')
  text(60,1176,'Openings are approximate. Verify critical dimensions before buying furniture.',15,400,'start')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="890" height="1220" viewBox="0 0 890 1220" font-family="Arial, sans-serif"><rect width="100%" height="100%" fill="white"/>${lines.join('\n')}</svg>`
}

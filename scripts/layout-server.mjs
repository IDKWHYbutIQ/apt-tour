import {copyFileSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {listedArea} from '../src/apartment.js'
import {wellFormed,layoutVersion,layoutLimit,layoutName} from '../src/inventory.js'
import {readSurvey} from '../src/survey.js'
import {sizes} from '../src/layout.js'

// The browser checks the layout against its rooms. The file only takes known
// fields, because measured room sizes live in the browser.
const keep=['type','x','z','w','h','d','rotation','stored','wall','y','surfaceId','onSurface','inches','portrait','gap','aspect','seat','head','extended']
function clean(items){
  if(!wellFormed(items,sizes))throw Error('Invalid layout')
  return items.map(i=>Object.fromEntries(keep.filter(k=>['number','boolean','string'].includes(typeof i[k])).map(k=>[k,i[k]])))
}
// Only the local development app can write this one project file.
export function layoutServer(root){
  const dir=join(root,'.forma'),file=join(dir,'layout.json')
  const read=()=>{
    try{return JSON.parse(readFileSync(file,'utf8'))}
    catch(error){if(error.code!=='ENOENT')throw error}
  }
  return async (req,res,next)=>{
    if(req.url!=='/api/layout')return next()
    res.setHeader('Cache-Control','no-store')
    const finish=status=>{res.statusCode=status;res.end()}
    const host=req.headers.host
    if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||
       !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)||
       req.headers['x-forma']!=='layout'||(req.headers.origin&&req.headers.origin!=='http://'+host))return finish(403)
    try{
      if(req.method==='GET'){
        res.setHeader('Content-Type','application/json')
        return res.end(JSON.stringify(read()??null))
      }
      if(req.method!=='PUT')return finish(405)
      let raw=''
      for await(const chunk of req){
        raw+=chunk
        if(raw.length>2*1024*1024)return finish(413)
      }
      let layout
      try{
        const data=JSON.parse(raw)
        if(data.version!==layoutVersion||data.listedArea!==listedArea||!Number.isSafeInteger(data.savedAt))return finish(400)
        const others=data.layouts??[]
        if(!Array.isArray(others)||others.length>=layoutLimit)return finish(400)
        layout={version:layoutVersion,listedArea,savedAt:data.savedAt,survey:readSurvey(data.survey),name:layoutName(data.name,'Layout 1'),
          items:clean(data.items),layouts:others.map(l=>({name:layoutName(l.name),items:clean(l.items)}))}
      }catch{return finish(400)}
      // Rapid edits can arrive out of order. Never replace a newer snapshot.
      const current=read()
      if(current?.savedAt>layout.savedAt)return finish(409)
      mkdirSync(dir,{recursive:true})
      if(current&&current.version!==layoutVersion)copyFileSync(file,join(dir,`layout.v${current.version}.json`))
      writeFileSync(file+'.tmp',JSON.stringify(layout,null,2))
      renameSync(file+'.tmp',file)
      finish(204)
    }catch{finish(500)}
  }
}

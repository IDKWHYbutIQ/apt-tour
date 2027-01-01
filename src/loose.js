import * as T from 'three'
import {box,cyl,mesh,chrome} from './shapes.js'

const white='#f4f2ea',red=new T.MeshStandardMaterial({color:'#a3161d',roughness:.38})
const tubeWhite=new T.MeshStandardMaterial({color:'#efeee9',roughness:.35})
const brown='#8b6440',black='#1d1d1f'
function tube(g,points,r,m){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'catmullrom',.18)
  return mesh(g,new T.TubeGeometry(path,points.length*10,r,10),m,0,0,0)
}
// White top on two red T-legs, the long side runs along X.
export function redTable(g){
  box(g,0,.706,0,1.01,.028,.63,white,.003)
  for(const s of [-1,1]){
    const x=s*.335
    box(g,x,.677,0,.045,.03,.56,red,.004)
    box(g,x,.35,.0,.035,.64,.075,red,.004)
    box(g,x,.03,0,.045,.04,.61,red,.006)
    for(const z of [-.285,.285])cyl(g,x,.006,z,.018,.012,black)
  }
  box(g,0,.615,0,.64,.085,.028,red,.004)
}
// Two white folding chairs, folded flat and leaning on the wall behind them.
export function foldedChairs(g){
  for(const [n,z] of [[0,-.085],[1,.02]]){
    const c=new T.Group()
    c.position.set(n*.022,0,z+.075);c.rotation.x=-.155;g.add(c)
    for(const s of [-1,1]){
      tube(c,[[s*.195,.012,0],[s*.198,.40,0],[s*.19,.80,0],[s*.165,.868,0]],.0095,tubeWhite)
      tube(c,[[s*.165,.012,.032],[s*.168,.36,.030],[s*.168,.47,.026]],.0085,tubeWhite)
    }
    tube(c,[[-.165,.868,0],[0,.876,0],[.165,.868,0]],.0095,tubeWhite)
    for(const y of [.055,.13])cyl(c,0,y,.032,.008,.33,tubeWhite).rotation.z=Math.PI/2
    // Backrest, folded seat and the wooden hinge rail between them.
    box(c,0,.795,.008,.35,.12,.022,white,.018)
    box(c,0,.585,.030,.34,.29,.022,white,.030)
    box(c,0,.395,.034,.395,.075,.030,brown,.006)
    for(const s of [-1,1])cyl(c,s*.180,.395,.051,.008,.006,chrome).rotation.x=Math.PI/2
  }
}
// Coat rack in the hall: shelf, back panel, hooks and rail.
export function coatRack(g){
  const back=-.13,rail=.045
  box(g,0,.1175,back+.009,.98,.235,.018,white,.002)
  box(g,0,.205,.006,.98,.022,.248,white,.002)
  const bar=cyl(g,0,.158,rail,.009,.90,chrome);bar.rotation.z=Math.PI/2
  for(const x of [-.36,.36])box(g,x,.178,rail,.016,.034,.016,chrome,.003)
  for(const x of [-.445,-.15,.15,.445]){
    const o=cyl(g,x,.036,back+.032,.010,.03,chrome);o.rotation.x=Math.PI/2
    const p=cyl(g,x,.036,back+.050,.014,.008,chrome);p.rotation.x=Math.PI/2
  }
}

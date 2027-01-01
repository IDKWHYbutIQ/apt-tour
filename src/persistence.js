import {listedArea} from './apartment.js'
import {initialLayout} from './layout.js'
import {loadLayout,loadOthers,layoutName,layoutVersion} from './inventory.js'
import {survey,readSurvey,sameSurvey} from './survey.js'

// Layouts from before the video survey stay under their old key as a backup.
const key='forma.inventory.v7'
const previous=['forma.inventory.v6','forma.54.inventory.v6','forma.54.inventory.v5','forma.54.inventory.v4',
  'forma.54.layout.v3','forma.54.layout.v2','forma.54.layout.v1']
// The open layout is in items, the other named ones in layouts.
export const snapshot=(items,{name,others=[]}={})=>({version:layoutVersion,listedArea,survey,name,items,layouts:others})
export function openSnapshot(data,catalog){
  return {items:loadLayout(data,catalog),others:loadOthers(data,catalog),name:layoutName(data.name,'Layout 1'),
    survey:readSurvey(data.survey),savedAt:data.savedAt??0}
}

function readBrowser(storage,catalog){
  for(const name of [key,...previous]){
    const raw=storage.getItem(name)
    if(!raw)continue
    const data=JSON.parse(raw)
    const saved=openSnapshot(data,catalog)
    // The first version had no movable desk yet.
    if(name.endsWith('layout.v1'))saved.items.push(initialLayout().find(i=>i.type==='jummico'))
    return saved
  }
}

export async function openInventory(catalog,storage,project,report){
  const headers={'X-Forma':'layout','Content-Type':'application/json'}
  let browser,disk,failed=false
  try{browser=readBrowser(storage,catalog)}catch{failed=true}
  if(project){
    try{
      const response=await fetch(project,{headers,signal:AbortSignal.timeout(3000)})
      if(!response.ok)throw Error()
      const data=await response.json()
      if(data)disk=openSnapshot(data,catalog)
    }catch{project=null;failed=true}
  }
  const latest=disk&&(!browser||disk.savedAt>=browser.savedAt)?disk:browser
  const inventory={items:latest?.items??initialLayout(),others:latest?.others??[],name:latest?.name??'Layout 1',save}
  // Measurements entered elsewhere come along with the layout. The caller
  // stores them and reloads, so nothing is saved for the outdated rooms.
  if(latest&&latest.survey.changedAt>survey.changedAt&&!sameSurvey(latest.survey,survey))inventory.survey=latest.survey
  let savedAt=latest?.savedAt??0
  function cache(raw){
    try{storage.setItem(key,raw);return true}catch{return false}
  }
  async function save(items){
    const stamp=savedAt=Math.max(Date.now(),savedAt+1)
    const body=JSON.stringify({...snapshot(items,inventory),savedAt:stamp})
    const local=cache(body)
    if(project){
      report('Saving…')
      try{
        const response=await fetch(project,{method:'PUT',headers,body,keepalive:body.length<60000})
        if(response.ok){
          if(stamp===savedAt)report('Saved to project')
          return
        }
      }catch{}
    }
    if(stamp===savedAt)report(local?'Saved in this browser':'Save failed · Export to keep changes')
  }
  if(inventory.survey)report('Changes save automatically')
  else if(disk&&latest===disk){
    cache(JSON.stringify({...snapshot(disk.items,inventory),savedAt}))
    report('Saved to project')
  }else if(browser){
    if(!savedAt||project)await save(browser.items)
    else report('Saved in this browser')
  }else report(failed?'Could not load saved furniture':'Changes save automatically')
  return inventory
}

import {listedArea} from './apartment.js'
import {initialLayout} from './layout.js'
import {loadLayout} from './inventory.js'

const key='forma.inventory.v6'
const previous=['forma.54.inventory.v6','forma.54.inventory.v5','forma.54.inventory.v4',
  'forma.54.layout.v3','forma.54.layout.v2','forma.54.layout.v1']
export const snapshot=items=>({version:6,listedArea,items})

function readBrowser(storage,catalog){
  for(const name of [key,...previous]){
    const raw=storage.getItem(name)
    if(!raw)continue
    const data=JSON.parse(raw)
    let items=loadLayout(data,catalog)
    if(name.includes('.layout.')){
      // The earliest versions only retain their loose furniture.
      const loose=i=>!i.wall&&!['hob','sink','fridge','cabinet','hutch','endCabinet','tub','toilet','basin','washer','dishwasher'].includes(i.type)
      items=initialLayout().filter(i=>!loose(i)||name.endsWith('v1')).concat(items.filter(loose))
    }
    return {items,savedAt:data.savedAt??0}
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
      if(data)disk={items:loadLayout(data,catalog),savedAt:data.savedAt}
    }catch{project=null;failed=true}
  }
  const latest=disk&&(!browser||disk.savedAt>=browser.savedAt)?disk:browser
  let savedAt=latest?.savedAt??0
  function cache(raw){
    try{storage.setItem(key,raw);return true}catch{return false}
  }
  async function save(items){
    const stamp=savedAt=Math.max(Date.now(),savedAt+1)
    const body=JSON.stringify({...snapshot(items),savedAt:stamp})
    const local=cache(body)
    if(project){
      report('Saving…')
      try{
        const response=await fetch(project,{method:'PUT',headers,body,keepalive:true})
        if(response.ok){
          if(stamp===savedAt)report('Saved to project')
          return
        }
      }catch{}
    }
    if(stamp===savedAt)report(local?'Saved in this browser':'Save failed · Export to keep changes')
  }
  if(disk&&latest===disk){
    cache(JSON.stringify({...snapshot(disk.items),savedAt}))
    report('Saved to project')
  }else if(browser){
    if(!savedAt||project)await save(browser.items)
    else report('Saved in this browser')
  }else report(failed?'Could not load saved furniture':'Changes save automatically')
  return {items:latest?.items??initialLayout(),save}
}

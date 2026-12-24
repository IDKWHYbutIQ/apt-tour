import {defineConfig} from 'vite'
import {layoutServer} from './scripts/layout-server.mjs'

// Stable engine chunks can stay in the browser cache across furniture edits.
export default defineConfig({
  plugins:[{
    name:'local-apartment',
    apply:'serve',
    configResolved(config){config.server.fs.deny.push('**/.forma/**')},
    configureServer(server){server.middlewares.use(layoutServer(server.config.root))}
  }],
  server:{
    hmr:true,
    // Poll on Windows so saves made by editors that replace files are picked up.
    watch:{ignored:['**/.forma/**'],usePolling:process.platform==='win32',interval:350}
  },
  build:{rolldownOptions:{output:{codeSplitting:{groups:[
    {name:'three-core',test:/three[.]core[.]js$/},
    {name:'three-renderer',test:/three[.]module[.]js$/}
  ]}}}}
})

import {defineConfig} from 'vite'

// Stable engine chunks can stay in the browser cache across furniture edits.
export default defineConfig({
  server:{
    hmr:true,
    // Poll on Windows so saves made by editors that replace files are picked up.
    watch:{usePolling:process.platform==='win32',interval:350}
  },
  build:{rolldownOptions:{output:{codeSplitting:{groups:[
    {name:'three-core',test:/three[.]core[.]js$/},
    {name:'three-renderer',test:/three[.]module[.]js$/}
  ]}}}}
})

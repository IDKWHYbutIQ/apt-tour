import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'vite'
import {drawing} from '../src/drawing.js'
import {listedArea} from '../src/apartment.js'

// Rebundle in memory so the file:// version has no module, font or icon requests.
const {output}=await build({
  configFile:false,logLevel:'error',
  build:{write:false,modulePreload:false,assetsInlineLimit:Infinity,
    rolldownOptions:{output:{codeSplitting:false}}}
})
const data=(path,type)=>'data:'+type+';base64,'+readFileSync('public'+path).toString('base64')
let html=output.find(asset=>asset.fileName==='index.html').source
const script=html.match(/<script [^>]+src="([^"]+)"[^>]*><\/script>/)
const css=html.match(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/)
const style=output.find(asset=>asset.fileName===css[1].slice(1)).source
const js=output.find(asset=>asset.fileName===script[1].slice(1)).code.replace(/<\/script/gi,'<\\/script')
html=html.replace(script[0],'').replace(css[0],()=>'<style>'+style+'</style>').replaceAll('/mark.svg',data('/mark.svg','image/svg+xml')).replace('</body>',()=>'<script type="module">'+js+'</script></body>')
html=html.replace('</body>',()=>'<template id="third-party-notices">'+readFileSync('public/NOTICE.txt','utf8').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
if(/(?:src|href)=["']\/assets\/|url\(["']?\/assets\//.test(html))throw Error('Missing inline asset')
writeFileSync(`dist/Apartment-${listedArea}.html`,html)
writeFileSync(`dist/Apartment-${listedArea}.svg`,drawing())

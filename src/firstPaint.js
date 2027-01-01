// Show the loading message before the heavy work starts. Hidden tabs do not
// get animation frames, so a timer covers them.
await new Promise(resolve=>{
  requestAnimationFrame(()=>setTimeout(resolve))
  setTimeout(resolve,250)
})

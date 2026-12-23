// Decorative illustrations only. A study page owns the interactive controls.
function illustrate(T) {
  const canvas=document.querySelector('canvas')
  const still=document.querySelector('img')
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(22,1,.01,100)
  const room=studio(T,scene,renderer), model=buildModel(T)
  const group=new T.Group(), bounds=new T.Box3()
  group.add(model.root)
  scene.add(group)
  for(let i=0;i<=12;i++){
    model.setTime?.((model.duration||0)*i/12)
    bounds.expandByObject(model.subject||model.root,true)
  }
  const scale=2/Math.max(...bounds.getSize(new T.Vector3()).toArray())
  group.scale.setScalar(scale)
  group.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
  group.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=![].concat(o.material).some(m=>m.transparent)})
  const ground=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.115}))
  ground.rotation.x=-Math.PI/2
  ground.position.y=bounds.min.y*scale+group.position.y-.004
  ground.receiveShadow=true
  scene.add(ground)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let visible=false,elapsed=0,last=0,frame,timer
  function paint(){
    model.setTime?.(elapsed)
    renderer.render(scene,camera)
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.position.set(...model.view).setLength(7.35/Math.min(1,camera.aspect))
    camera.lookAt(0,0,0)
    camera.updateProjectionMatrix()
    paint()
    if(still)still.hidden=true
  }
  function animate(ms){
    if(!last||ms-last>=32){
      if(last)elapsed+=Math.min(.1,(ms-last)/1000)
      last=ms
      if(elapsed>=model.duration){
        elapsed=model.duration
        paint()
        timer=setTimeout(()=>{elapsed=0;sync()},16000)
        return
      }
      paint()
    }
    frame=requestAnimationFrame(animate)
  }
  function sync(){
    cancelAnimationFrame(frame);clearTimeout(timer);last=0
    if(visible&&!document.hidden&&!reduced.matches&&model.duration)frame=requestAnimationFrame(animate)
  }
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()})
  observer.observe(canvas)
  reduced.onchange=sync
  document.onvisibilitychange=sync
  window.onresize=resize
  window.onpageshow=sync
  window.onpagehide=e=>{
    visible=false;sync()
    if(e.persisted){visible=true;return}
    observer.disconnect()
    model.dispose?.()
    scene.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material))m?.dispose?.()})
    room.dispose();renderer.dispose()
  }
  canvas.onwebglcontextlost=()=>{visible=false;sync();if(still)still.hidden=false}
  resize()
}
illustrate(THREE)

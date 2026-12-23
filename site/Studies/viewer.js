function studio(T,scene,renderer){
    const data = new Uint16Array(512 * 256 * 4);
    for (let y = 0; y < 256; y++)
        for (let x = 0; x < 512; x++) {
            const u = x / 512, v = y / 256;
            const card = (a, b, w, h) => Math.exp(-(((u - a) / w) ** 8 + ((v - b) / h) ** 8));
            const floor = .42 * T.MathUtils.smoothstep(1 - v, .49, .74);
            const keyCard = card(.84, .69, .067, .084) * 6;
            const strip = card(.14, .61, .026, .13) * 5.2;
            const top = card(.55, .83, .23, .068) * 2.4;
            const front = card(.655, .56, .015, .12) * 2.1;
            for (let c = 0; c < 3; c++) {
                const light = .023 + floor + top + front + keyCard * [1, .955, .88][c] + strip * [.78, .87, 1][c];
                data[4 * (y * 512 + x) + c] = T.DataUtils.toHalfFloat(light);
            }
            data[4 * (y * 512 + x) + 3] = T.DataUtils.toHalfFloat(1);
        }
    const room = new T.DataTexture(data, 512, 256, T.RGBAFormat, T.HalfFloatType);
    room.mapping = T.EquirectangularReflectionMapping;
    room.needsUpdate = true;
 scene.environment=room;scene.environmentIntensity=1.05
 renderer.toneMapping=T.NeutralToneMapping; renderer.toneMappingExposure=1.08
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap
 function light(color,power,x,y,z){
  let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l
 }
 let key=light(0xfff3e2,2.65,-3.28,6.2,2.86)
 key.castShadow=true; key.shadow.mapSize.set(1024,1024);key.shadow.radius=9;key.shadow.blurSamples=12
 Object.assign(key.shadow.camera,{left:-2,right:2,top:2,bottom:-2,far:14})
 key.shadow.normalBias=.002;key.shadow.bias=-.00012
 light(0xf0f6ff,1.25,5,3,-6);light(0xfff6ee,.58,3,1,5)
 return room
}
function inspect(T){
 const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)return
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,1,.01,100)
 const env=studio(T,scene,renderer),model=window.buildModel(T),root=model.root
 const frame=new T.Group();scene.add(frame);frame.add(root)
 const span=new T.Box3(),duration=model.duration||0
 function fit(){
 frame.position.set(0,0,0);frame.scale.setScalar(1);frame.updateMatrixWorld(true);span.makeEmpty()
 for(let i=0;i<=12;i++){model.setTime?.(duration*i/12);span.expandByObject(model.subject||root,true)}
 const scale=2/Math.max(...span.getSize(new T.Vector3()).toArray())
 frame.scale.setScalar(scale);frame.position.copy(span.getCenter(new T.Vector3())).multiplyScalar(-scale)
 }
 fit()
 root.traverse(o=>{if(o.isMesh){o.castShadow=![].concat(o.material).some(m=>m.transparent);o.receiveShadow=o.castShadow}})
 const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.115}))
 floor.rotation.x=-Math.PI/2;floor.position.y=span.min.y*frame.scale.y+frame.position.y-.004;floor.receiveShadow=true;scene.add(floor)
 const home=new T.Spherical().setFromVector3(new T.Vector3(...model.view)),orbit=home.clone()
 const play=document.querySelector('button'),range=document.querySelector('input'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let time=0,last=0,playing=false,request,zoom=1,drag
 function draw(){
  model.setTime?.(time);range.value=time
  const id=location.pathname.split('/').at(-2)
  const framing={'08':1.19,'10':1.42,'11':1.27,'12':1.15,'13':1.2,'14':1.18,'15':1.52,'16':1.22,'03':1.16,'19':1.52}
  const tight=model.tight||framing[id]||1
  const factor=Math.min(tight,1+Math.max(0,camera.aspect-1)*.7+(['10','15','19'].includes(id)?.12:0))
  orbit.radius=zoom*7.55/(Math.min(1,camera.aspect)*factor)
  camera.position.setFromSpherical(orbit);camera.lookAt(0,0,0)
  renderer.render(scene,camera)
  canvas.dataset.stats=[renderer.info.render.calls,renderer.info.render.triangles].join('/')
 }
 function resize(){
  let w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix();draw()
 }
 function run(ms){
  if(last)time+=Math.min(.1,(ms-last)/1000)
  last=ms
  if(time>=duration){time=duration;pause()}
  draw();if(playing)request=requestAnimationFrame(run)
 }
 function pause(){cancelAnimationFrame(request);playing=false;last=0;play.textContent=time>=duration?'Replay':'Play'}
 play.onclick=()=>{if(playing)return pause();if(time>=duration)time=0;playing=true;play.textContent='Pause';request=requestAnimationFrame(run)}
 range.max=duration;range.oninput=()=>{pause();time=+range.value;draw()}
 if(!duration)play.hidden=range.hidden=true
 function move(x,y){orbit.theta-=x;orbit.phi=T.MathUtils.clamp(orbit.phi-y,.05,1.62);draw()}
 canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){move((e.clientX-drag.clientX)*.009,(e.clientY-drag.clientY)*.009);drag=e}}
 canvas.onlostpointercapture=()=>drag=null
 function reset(){orbit.copy(home);zoom=1;draw()}
 document.querySelector('#reset').onclick=reset
 canvas.onkeydown=e=>{
  let delta={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]}[e.key]
  if(delta)move(...delta);else if(e.key==='Home')reset();else return
  e.preventDefault()
 }
 for(const b of document.querySelectorAll('[data-zoom]'))b.onclick=()=>{zoom=T.MathUtils.clamp(zoom*Number(b.dataset.zoom),.37,1.8);draw()}
 if(model.modes){
  const bar=document.createElement('div');bar.className='modes';bar.setAttribute('role','group');bar.setAttribute('aria-label','Study view')
  document.querySelector('section').after(bar)
  model.modes.forEach((label,i)=>{
   const b=document.createElement('button');bar.append(b);b.textContent=label;b.setAttribute('aria-pressed',String(!i))
   b.onclick=()=>{
    pause();model.select(i)
    if(model.startTimes){time=model.startTimes[i];pause()}
    fit()
    floor.position.y=span.min.y*frame.scale.y+frame.position.y-.004
    home.setFromVector3(new T.Vector3(...model.view))
    for(const el of bar.children)el.setAttribute('aria-pressed',String(el===b))
    reset()
   }
  })
 }
 resize();new ResizeObserver(resize).observe(canvas)
 document.querySelector('img').hidden=true;canvas.hidden=false;document.querySelector('footer').hidden=false
 document.onvisibilitychange=()=>{if(document.hidden)pause()}
 reduce.onchange=pause
 if(!reduce.matches&&duration&&!location.search)play.click()
 window.onpagehide=e=>{pause();if(e.persisted)return;model.dispose?.();scene.traverse(o=>{o.geometry?.dispose();for(let m of [].concat(o.material))m?.dispose?.()});env.dispose();renderer.dispose()}
}
if(!document.body.hasAttribute("data-ambient")){
 const article=location.hash.match(/^#article-([a-z0-9-]+)$/)
 if(article){
  const back=document.querySelector('header a')
  back.href='../../../portfolio/'+article[1]+'.html'
  back.textContent='← Back to project'
 }
 inspect(THREE)
}

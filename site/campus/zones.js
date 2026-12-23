// Screen-space links are attached to the same scene nodes as the click targets.
function zoneView(T,pads,camera,hardware,kayak,waving,reduced,wake){
 const links=$('links'),world=$('world'),svgNS='http://www.w3.org/2000/svg'
 const dim=pads.map(()=>({value:0})),used=new WeakMap()
 // Apply after tone mapping, so neutral metals and printed textures soften too.
 pads.forEach((pad,i)=>{
  const materials=new Map()
  function shade(m){
   if(!m?.isMaterial||typeof m.customProgramCacheKey!=="function")return m
   if(materials.has(m))return materials.get(m)
   const {key,base}=used.get(m)||{key:m.customProgramCacheKey(),base:m.onBeforeCompile}
   const copy=used.has(m)?m.clone():m
   used.set(m,{key,base});materials.set(m,copy)
   copy.customProgramCacheKey=()=>key+'-zone'
   copy.onBeforeCompile=(shader,renderer)=>{
    base.call(copy,shader,renderer)
    shader.uniforms.zoneDim=dim[i]
    shader.fragmentShader='uniform float zoneDim;\n'+shader.fragmentShader.replace(/}\s*$/, `
      float grayTone=dot(gl_FragColor.rgb,vec3(0.2126,0.7152,0.0722));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.62+grayTone*0.38),zoneDim);
    }`)
   }
   return copy
  }
  pad.traverse(o=>{if(o.material)o.material=Array.isArray(o.material)?o.material.map(shade):shade(o.material)})
 })
 const bounds=[null,[-6.65,6.65,-5.52,4.1],[-7.39,7.39,-7.1,4.59],[-20.35,6.65,-12.7,4.15],[-6.43,6.43,-5.1,4],[-6.45,6.45,-5.11,4]]
 // Each side has its own reading order. On narrow screens the links
 // instead sit in two rows, arranged left to right above and below the model.
 const bySide=[null,[['Keysight'],['LLNL','MTR']],
  [['Satellites','Hot fire','Research kayak','Haptics','Line follower'],['FRC 2020','FRC 2019','Swerve']],
  [['Gradient Robotics'],['Matic']],
  [['Speakers','Makebox','Solar'],['Desktop','Planter','Gyroscope']],
  [['About Me'],[]]]
 const byRow=[null,[['Keysight','LLNL'],['MTR']],
  [['Research kayak','Haptics','Line follower','Hot fire','Satellites'],['FRC 2020','Swerve','FRC 2019']],
  [['Gradient Robotics'],['Matic']],
  [['Speakers','Desktop','Planter'],['Solar','Makebox','Gyroscope']],
  [['About Me'],[]]]
 const anchors={
  'Keysight':[-3.39,1.72,1.05],'LLNL':[4.21,1.92,-1.86],'MTR':[2.235,.83,1.36],
  'Hot fire':[-3.55,2.12,-2.11],'Satellites':[0,0,0,hardware.one],
  'Line follower':[.03,.23,4.07],'FRC 2019':[3.51,.81,-1.93],'FRC 2020':[.65,.49,-.355],'Swerve':[3.56,.35,1.18],
  'Gradient Robotics':[0,1.37,0,hardware.crate],'Matic':[0,.72,0,hardware.travel],
  'Speakers':[0,0,0,hardware.speaker],'Desktop':[0,9,.4,hardware.pc],'Planter':[1.62,1.29,-2.42],
  'Makebox':[-1.23,1.34,1.43],'Solar':[-2.02,.71,3.56],'Haptics':[-2.021,1.017,2.849],'Gyroscope':[1.708,.96,3.56],
  'About Me':[0,1.68,-2.66],'Research kayak':[0,.11,0,kayak]
 }
 const position=new T.Vector3(),right=new T.Vector3(1,0,-1).normalize()
 const down=new T.Vector3(1,-2/1.04,1).normalize()
 let active=0,start=0,from=null,goal=null,current=null,items=[],width,height,closing=false
 function parts(tag,attrs){
  const el=document.createElementNS(svgNS,tag)
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  return el
 }
 function fit(w,h,fullWidth){
  width=w;height=h
  const origin=new T.Vector3(0,w<720&&h/w>.77?2.23:3.96,0)
  if(!active){
   items=[]
   return {center:origin,wide:fullWidth}
  }
  const narrow=w<900||w/h<1.24
  const [leftEdge,rightEdge,topEdge,bottomEdge]=bounds[active]
  const inset=Math.max(6,document.querySelector('header').getBoundingClientRect().bottom-world.getBoundingClientRect().top+8)
  const room=(active===2?80:42)
  // The satellites extend above the field. Leave clear space below the top row of links.
  const top=narrow?inset+room+(active===2?36:8):Math.max(30,inset+4)
  const bottom=narrow?room+8:34
  const sideSpace=narrow?8:Math.min(207,w*.167)
  const ppu=Math.min((w-sideSpace*2)/(rightEdge-leftEdge),(h-top-bottom)/(bottomEdge-topEdge))
  const center=pads[active].position.clone().addScaledVector(right,(leftEdge+rightEdge)/2)
    .addScaledVector(down,(topEdge+bottomEdge)/2-(top-bottom)/(2*ppu))
  links.classList.toggle('vertical',narrow)
  links.classList.toggle('teams',active===2)
  links.querySelectorAll('svg,.school').forEach(el=>el.remove())
  const wire=parts('svg',{'aria-hidden':'true',width:w,height:h})
  links.prepend(wire)
  const labels=new Map(Array.from(links.querySelectorAll('a'),a=>[a.dataset.project,a]))
  items=[]
  const groups=(narrow?byRow:bySide)[active]
  groups.forEach((names,side)=>{
   if(!names.length)return
   const color=active===2?(side?'#cb302c':'#d4a214'):zones[active][1]
   const xMargin=Math.min(w*.206,Math.max(active===4&&side||active===2&&!side?185:145,(w-(rightEdge-leftEdge)*ppu)/2-20))
   const baseY=h*(active===3?(side?.703:.47):.525)
   const step=Math.min(91,h*(names.length===5?.138:.164))
   let targetX=active===3?(side?.803:.31)*w:side?w-xMargin:xMargin
   const schoolOffset=active===2?40:0
   const row=side?h-26-schoolOffset:inset+20+schoolOffset
   const widths=names.map(name=>{
    const a=labels.get(name)
    const full={Swerve:'Burlingame · Swerve','FRC 2019':'Aragon · FRC 2019','FRC 2020':'Aragon · FRC 2020','Line follower':'IEEE · Line follower','Hot fire':'APRL · Hot fire','Haptics':'Soltani Lab · Haptics','Research kayak':'Soltani Lab · Kayak','Gyroscope':'Gyroscope & Totem'}[name]
    const short={'Research kayak':'Kayak','Line follower':w<365?'Line bot':name}[name]||name
    a.style.width=''
    labelProject(a,full&&!narrow?full:short)
    a.setAttribute('aria-label',full||name)
    a.style.setProperty('--line',color)
    return a.offsetWidth
   })
   if(!narrow){
    const limit=Math.max(...widths)+14
    targetX=side?Math.min(targetX,w-limit):Math.max(targetX,limit)

   }
   if(active===2){
    // Give each school's links a shared edge and a heading spanning that group.
    const heading=document.createElement('h2')
    heading.className='school'
    heading.textContent=side?'Aragon & Burlingame':'UC Davis'
    const span=narrow?Math.min(w-24,420):Math.max(...widths)
    if(!narrow)widths.fill(span)
    heading.style.setProperty('--rule',color)
    heading.style.color=side?'#18191c':'#112e58'
    heading.style.width=span+'px'
    heading.style.left=(narrow?w/2:targetX+(side?1:-1)*span/2)+'px'
    heading.style.top=(narrow?(side?row+39:row-39):baseY-(names.length-1)*step/2-42)+'px'
    links.insertBefore(heading,labels.get(names[0]))
   }
   const gap=Math.min(18,(w-6-widths.reduce((sum,v)=>sum+v,0))/names.length)
   let cursor=(w-widths.reduce((sum,v)=>sum+v,0)-(names.length-1)*gap)/2
   names.forEach((name,j)=>{
    const a=labels.get(name),labelWidth=widths[j]
    if(active===2&&!narrow)a.style.width=labelWidth+'px'
    const x=narrow?cursor+labelWidth/2:targetX+(side?1:-1)*labelWidth/2
    const y=narrow?row:baseY+(j-(names.length-1)/2)*step
    a.style.left=x+'px';a.style.top=y+'px'
    cursor+=labelWidth+gap
    // A single Makebox link identifies both builds on the white bench.
    const targets=[anchors[name]]
    if(name==='Makebox')targets.push([0,.96/waving.scale.y,0,waving])
    const dir=side?-1:1
    const x1=narrow?x:targetX,y1=narrow?y+dir*15:y
    for(const anchor of targets){
     const leader=parts('path',{stroke:color,'stroke-width':1.65,fill:'none','stroke-linejoin':'round'})
     const dot=parts('circle',{fill:color,r:narrow?3.4:4.3,stroke:'white','stroke-width':1.5})
     wire.append(leader,dot)
     items.push({name,anchor,leader,dot,path:'M'+x1+' '+y1+' l'+(narrow?0:dir*23)+' '+(narrow?dir*10:0)+' L'})
    }
   })
  })
  return {center,wide:w/ppu}
 }
 function locate(){
  for(const item of items){
   const [x,y,z,node=pads[active]]=item.anchor
   node.localToWorld(position.set(x,y,z)).project(camera)
   const dx=(position.x+1)*width*.5,dy=(1-position.y)*height*.5
   item.x=dx;item.y=dy
   item.dot.setAttribute('cx',dx);item.dot.setAttribute('cy',dy)
   item.leader.setAttribute('d',item.path+dx+' '+dy)
  }
 }
 function set(index,w,h,fullWidth,instant=false){
  active=index
  world.classList.toggle("focused",!!active)
  goal=fit(w,h,fullWidth)
  from=current?{center:current.center.clone(),wide:current.wide}:goal
  start=instant||reduced.matches||!current?0:performance.now()
  closing=start!==0&&!active
  dim.forEach((d,j)=>{d.begin=d.value;d.end=active&&active!==j?.86:0})
  links.inert=!!start
  links.style.visibility=start?'hidden':'visible'
  wake()
 }
 function frame(){
  const u=start?Math.min(1,(performance.now()-start)/680):1
  const f=u*u*(3-2*u)
  current={wide:from.wide+(goal.wide-from.wide)*f,center:from.center.clone().lerp(goal.center,f)}
  dim.forEach(d=>{d.value=d.begin+(d.end-d.begin)*f})
  links.inert=u<1
  links.style.visibility=u>.78?'visible':'hidden'
  links.style.opacity=Math.max(0,(u-.78)/.22)
  if(u<1)wake()
  else {start=0;closing=false}
  return current
 }
 // A project dot can sit in a gap in the CAD silhouette, especially at small sizes.
 function atMarker(x,y){
  if(start||!active)return
  let nearest,distance=14
  for(const item of items){
   const d=Math.hypot(item.x-x,item.y-y)
   if(d<distance){distance=d;nearest=item.name}
  }
  return nearest
 }
 return {set,frame,locate,atMarker,get active(){return active},get overview(){return !active&&!closing}}
}

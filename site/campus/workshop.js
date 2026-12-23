// The picker paints first. Yield between model groups so links remain usable.
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
async function start(){
 const T=THREE
 const canvas=document.querySelector('canvas'),scene=new T.Scene(),camera=new T.OrthographicCamera(-20,20,12,-12,.1,140)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 renderer.setClearColor(0xffffff)
 await nextPaint()
 const h=hardware(T,scene,renderer)
 const {box,cyl,rod,ball,mat}=kit(T)
 const navy=0x273745,metal=mat(0xabbac5,.65,.32),white=0xf7f6f2,blue=0x2467b4,red=0xd83921,gold=0xfab831,green=0x257155,oak=0xd4af83
 const callbacks=[],pads=[],ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.11}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.38;ground.receiveShadow=true;scene.add(ground)
 function place(p,o,x=0,y=0,z=0,scale=1,angle=0){
  p.add(o);o.position.set(x,y,z);o.scale.setScalar(scale);o.rotation.y=angle;return o
 }
 function group(p,...args){return place(p,new T.Group(),...args)}
 function lamp(p,x,z){
  cyl(p,.045,1.93,navy,x,.97,z);cyl(p,.108,.32,metal,x,.16,z)
  box(p,.48,.09,.21,navy,x+.17,1.96,z,.025);box(p,.32,.05,.18,white,x+.23,1.9,z)
 }
 function bench(p,x,z,w,d,top=oak,height=.86){
  const base=group(p,x,height,z)
  box(base,w,.105,d,top,0,-.055,0,.028)
  for(const i of [-1,1])for(const j of [-1,1])box(base,.095,height,.095,navy,i*(w/2-.13),-height/2,j*(d/2-.13))
  box(base,w-.26,.08,d-.22,navy,0,-height+.19,0)
  return base
 }
 function linkModel(node,zone,name){
  const route=zones[zone][5][name]
  if(!route)throw Error('Missing project '+name)
  node.userData.project={route,name}
 }
 function study(p,n,x,z,size,angle=0,y=0,mode=0){
  const m=builds[n](T)
  if(mode)m.select(mode)
  const a=group(p,x,y,z,1,angle);a.add(m.root)
  const bb=new T.Box3().setFromObject(m.subject||m.root,true),v=bb.getSize(new T.Vector3()),scale=size/Math.max(v.x,v.y,v.z)
  const c=bb.getCenter(new T.Vector3());m.root.position.sub(new T.Vector3(c.x,bb.min.y,c.z));a.scale.setScalar(scale)
  if(n!=='11'&&m.duration&&m.setTime)callbacks.push(t=>m.setTime((n==='12'||n==='08')?m.duration*(.5-.5*Math.cos(t*1.2)):t%m.duration))
  const project={
   '02':[4,'Makebox'],'07':[2,'FRC 2019'],'08':[2,'Swerve'],'09':[2,'Haptics'],'10':[2,'Research kayak'],
   '11':[1,'LLNL'],'12':[2,'Line follower'],'13':[4,'Gyroscope'],'14':[4,'Solar'],
   '15':[4,'Speakers'],'16':[4,'Planter'],'19':[1,'MTR']
  }[n]
  if(project)linkModel(a,...project)
  if(n==='15'){
   h.pc=m.root.children[1].children[0]
   h.speaker=m.root.children[0].children[0]
   linkModel(h.pc,4,'Desktop')
  }
  return a
 }
 function stripe(p,x,z,w,d,c,y=.007){return box(p,w,.009,d,c,x,y,z)}
 function boundary(p,x,z,w,d,c){
  for(const s of [-1,1]){stripe(p,x+s*w/2,z,.037,d,c);stripe(p,x,z+s*d/2,w,.037,c)}
 }
 function loop(p,x,z,r,c){
  const m=new T.Mesh(new T.RingGeometry(r-.042,r,72),mat(c));m.rotation.x=-Math.PI/2;m.position.set(x,.018,z);p.add(m)
 }
 function pine(p,x,z,height){
  const g=group(p,x,0,z,height)
  cyl(g,.04,.46,oak,0,.23,0)
  for(let j=0;j<3;j++)place(g,new T.Mesh(new T.ConeGeometry(.25-j*.044,.5,36),mat([0x174e40,0x236850,0x368759][j])),0,.4+.18*j,0)
 }
 function person(p,x,z,color,angle=0,hiker=false){
  const g=group(p,x,0,z,avatarHeight/(hiker?1.032:1.067),angle)
  for(let s of [-1,1]){
   cyl(g,.068,.447,navy,s*.079,.269,0)
   box(g,.135,.092,.226,0x202525,s*.079,.055,.028,.035)
   rod(g,[s*.164,.687,0],[s*.223,.478,.102],.049,color);ball(g,.056,0xba7953,s*.223,.478,.102)
  }
  box(g,.323,.299,.218,color,0,.593,0,.078);ball(g,.151,0xb77a54,0,.853,0)
  ball(g,.169,0x302621,0,.895,-.036).scale.y=.81
  if(hiker){box(g,.302,.38,.15,gold,0,.58,-.16,.04);rod(g,[.224,.5,.11],[.276,0,.32],.014,navy)}
  else{cyl(g,.195,.04,gold,0,.928,0);ball(g,.176,gold,0,.94,0).scale.y=.72}
  return g
 }
 const finishes=[0,0xf0f5fa,0xf3f3ee,0xf5f3f5,0xf9f2e3,0xd8e5d5]
 for(let i=1;i<=5;i++){
  const [,,x,z]=zones[i],p=pads[i]=group(scene,x,0,z),size=i===2?10.4:9
  p.userData.zone=i
  function slab(x,z,w,d){
   box(p,w-.038,.31,d-.038,0xc3c9c9,x,-.215,z,.053)
   box(p,w,.12,d,finishes[i],x,-.06,z,.04)
  }
  if(i===3){
   // Exact outline of the office, meeting wing, corridor and perpendicular shop.
   const tile=(x,z,w,d)=>slab(-(x+w/2)*unit,-(z+d/2)*unit,w*unit,d*unit)
   tile(0,-2.45,26.5,9.1)
   tile(0,6.65,18.45,6.75)
   tile(11.67,-24.05,5.36,21.6)
  }else if(i===1)slab(0,0,12.4,6.36)
  else slab(0,0,size,size)

 }
 await nextPaint()
 const [,factory,team,industry,personal,bay]=pads
 // Give the three internship setups separate stretches of floor along the hall.
 const guide=group(factory,2.235,0,1.365,.746)
 const laser=bench(guide,0,0,4.3,4.15,white,.78)
 study(laser,'19',0,0,4.07)
 for(const i of [-1,1])for(const j of [-1,1]){
  box(laser,.054,2.04,.054,metal,i*1.83,1.02,j*1.83)
  box(laser,1.84,.071,.07,metal,i*.94,2.03,j*1.83)
  box(laser,.07,.071,1.84,metal,i*1.83,2.03,j*.94)
 }
 opticsLab(T,group(factory,-1.495,0,-1.726,.898),group,bench,callbacks,linkModel)
 stripe(factory,-.802,0,.044,5.64,gold)
 stripe(factory,2.461,-.446,5.76,.044,gold)
 // LLNL display combines the photographed station and the detector bay
 // in the frame rendering. The external line is illustrative.
 const llnl=group(factory,2.61,0,-1.84,.712)
 linkModel(llnl,1,'LLNL')
 const table=bench(llnl,-1.2,0,5.36,2.35,metal,.69)
 study(table,'11',0,0,5.1)
 const rack=group(llnl,2.5,0,0)
 for(const side of [-1,1])for(const end of [-1,1])
  box(rack,.092,2.52,.092,navy,side*.939,1.26,end*.91)
 for(const y of [.1,.94,2.49])box(rack,1.98,.096,1.91,navy,0,y,0,.02)
 cyl(rack,.303,1.24,0x485057,.21,.506,.12,'z')
 for(let i=0;i<5;i++)cyl(rack,.327,.044,metal,.21,.506,i*.103+.205,'z')
 box(rack,1.69,1.24,1.58,0xc5cbd1,0,1.635,0,.092)
 box(rack,1.57,.49,.072,navy,0,1.93,.806,.032)
 box(rack,.79,.317,.032,0x69b4cb,-.22,1.93,.85,.02)
 for(let i=0;i<3;i++)cyl(rack,.057,.042,i===0?green:metal,.315+i*.14,1.93,.854,'z')
 for(let i=0;i<6;i++)box(rack,.75,.026,.022,navy,.264,1.162+.066*i,.795)
 box(rack,.141,.51,.12,navy,0,2.735,-.52)
 box(rack,1.74,.932,.092,navy,0,3.228,-.52,.046)
 box(rack,1.61,.806,.012,0x284551,0,3.228,-.465)
 for(let j=0;j<4;j++)box(rack,.89-j*.126,.048,.018,0x86d3ce,-.246-j*.063,3.46-j*.139,-.45)
 box(rack,1.133,.062,.432,0x485058,0,2.573,.398,.018)
 const hose=new T.CatmullRomCurve3([[1.15,1.92,.76],[1.4,1.25,1.04],[1.72,1.08,1.1],[1.89,1.36,.79]].map(v=>new T.Vector3(...v)))
 place(llnl,new T.Mesh(new T.TubeGeometry(hose,30,.048,12,false),mat(navy)))
 person(factory,-1.788,1.41,blue,-1.75);person(factory,4.735,1.1,white,-1.55)
 // Competition court and visual hot-fire vignette.
 // Scale the whole shooting sequence together so the ball still meets the goal.
 // The robot is 2.124 model units high at its tallest pose.
 await nextPaint()
 const frcScale=avatarHeight/(2*2.124)
 boundary(team,1.63,-.88,5.856,7.496,white)
 for(const s of [-1,1])stripe(team,1.63+s*2.928,-.88,.065,6.04,s<0?blue:red)
 loop(team,.65,-.355,1.09,white)
 place(team,h.field,.65,0,-.355,frcScale,-.065)
 study(team,'07',3.51,-1.93,1.47,.15)
 study(team,'08',3.56,1.18,1.51)
 const follower=study(team,'12',.03,4.07,1.5,Math.PI/2)
 // Both Soltani Lab builds share a UC Davis station beside the line follower.
 const tank=group(team,-4.021,0,2.671)
 linkModel(tank,2,'Research kayak')
 box(tank,1.874,.29,4.151,navy,0,.15,0,.062)
 box(tank,1.792,.064,4.067,0x8bcad2,0,.314,0,.024)
 for(const s of [-1,1]){
  box(tank,.065,.075,4.133,metal,s*.895,.357,0)
  box(tank,1.854,.075,.065,metal,0,.357,s*2.039)
  for(let i=0;i<3;i++) stripe(tank,s*.727,-1.343+i*1.343,.03,.453,0xc5e9eb,.349)
 }
 const kayak=study(tank,'10',0,0,2.975,Math.PI/2,.348)
 callbacks.push(t=>{kayak.position.z=.341*Math.sin(t*.58);kayak.position.y=.348+.012*Math.sin(2*t)})
 const tactile=bench(team,-2.021,2.849,1.637,1.471,oak,.753)
 linkModel(tactile,2,'Haptics')
 study(tactile,'09',0,0,1.233)
 place(team,h.one,-1.88,5.12,-3.61,1.02)
 place(team,h.two,.68,6.14,-4.04,.99)
 // Visible exterior from APRL IMG_1028 and the side photo. Illustrative firing.
 const stand=group(team,-3.55,0,-2.11,1.05,-.68)
 standModel(T,stand)
 const flame=group(stand,0,1.7,1.195)
 for(let i=0;i<3;i++){
  const len=[2.64,2.21,1.79][i]
  const m=new T.MeshBasicMaterial({color:[0xff982f,0xffcd63,0xfffbea][i],transparent:true,depthWrite:false,opacity:[.23,.51,.99][i]})
  const jet=place(flame,new T.Mesh(new T.CylinderGeometry(.08,.32-i*.085,len,36),m),0,0,len/2)
  jet.rotation.x=-Math.PI/2
 }
 const flash=new T.PointLight(0xffa050,1.8,2.65);flame.add(flash);flash.position.z=.55
 callbacks.push(t=>{
  const phase=(t+5.45)%9
  const burn=T.MathUtils.smoothstep(phase,.45,.72)*(1-T.MathUtils.smoothstep(phase,3.11,3.42))
  flame.visible=burn>.002
  flame.scale.set(1,1,burn*(.98+.045*Math.sin(31*t)+.037*Math.sin(21*t)))
  flash.intensity=burn*1.9
 })
 person(team,1.893,2.342,red,3.7)
 // Scale the entire office, including its people and their paths, as one unit.
 h.fire.intensity=1.25
 await nextPaint()
 const office=group(industry,0,.002,0,unit,Math.PI)
 const {avatar}=makeOffice(T,office,h,group,place,bench,callbacks)
 // The 26.5 m shared hallway runs from z = -2.45 to 0. Leave clearance
 // for the roller at each turnaround and pass on the shop side of the aisle.
 const cleanerScale=.69,run=21.4/cleanerScale,start=-run/2
 place(office,h.cleaner,13.25,.015,-1.40,cleanerScale,-Math.PI/2)
 // The vacuum sweeps along its local +Z axis. Leave the dirt fixed to
 // the floor and remove each speck only when the roller passes over it.
 const specks=Array.from({length:56},(_,j)=>{
  const x=.65*Math.sin(j*91.75), z=start+2.9+(j%7)*(run-4.0)/6+Math.sin(j*53.24)*.63
  return {x,z,r:.055+.071*(.5+.5*Math.cos(j*1.77))}
 })
 const dirt=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat(0xffffff),specks.length)
 const crumb=new T.Object3D()
 specks.forEach((_,j)=>dirt.setColorAt(j,new T.Color([0x724530,0x9a6c3a,0x4e3932,0xc79956][j%4])))
 dirt.frustumCulled=false
 h.cleaner.add(dirt)
 callbacks.push(t=>{
  const cycle=t%36
  const smooth=T.MathUtils.smoothstep
  const forward=smooth(cycle,.5,16.7),back=smooth(cycle,18.3,34.5)
  h.travel.rotation.y=Math.PI*(smooth(cycle,16.7,18.3)+smooth(cycle,34.5,36))
  h.travel.position.z=start+run*(forward-back)
  const edge=start+run*forward+1.46
  let n=0
  for(const {x,z,r} of specks){
   const size=r*Math.max(smooth(z-edge,-.08,.14),smooth(cycle,34.6,35.95))
   if(!size)continue
   crumb.position.set(x,size*.42,z)
   crumb.scale.set(size,size*.58,size*.84)
   crumb.rotation.y=z*10
   crumb.updateMatrix()
   dirt.setMatrixAt(n++,crumb.matrix)
  }
  dirt.count=n
  dirt.instanceMatrix.needsUpdate=true
 })
 await nextPaint()
 function plant(p,x,z){
  cyl(p,.32,.54,0xb96943,x,.3,z)
  for(let j=0;j<8;j++){
   const a=j*2.4
   const leaf=ball(p,.126,j%2?green:0x479659,x+Math.sin(a)*.24,.91+j*.041,z+Math.cos(a)*.24)
   leaf.scale.set(1,3.95,.6);leaf.rotation.set(Math.cos(a)*.55,a,Math.sin(a)*.62)
  }
 }
 plant(office,19.394,5.739)
 // Home builds on a pair of workbenches.
 const electronics=bench(personal,-.12,-2.62,7.5,2.65,oak,.93)
 const speakers=study(electronics,'15',-1.84,0,3.35,0,0,1)
 const planter=study(electronics,'16',1.74,.19,2.86,.12)
 const classroom=bench(personal,.05,1.32,7.67,1.92,white)
 place(classroom,h.cubes,-1.31,.01,.1,.82,.04)
 const waving=study(classroom,'02',2.36,.04,2.04,.41)
 const low=bench(personal,-.11,3.56,7.41,1.25,oak,.56)
 study(low,'14',-1.91,0,1.726)
 study(low,'13',1.818,0,2.041,.18)
 person(personal,-3.37,-.52,green,2.5)
 plant(personal,3.76,-.45)
 // Bay water, hills and the switchback trail.
 box(bay,8.89,.062,3.98,0x80c9ce,0,.02,-2.46,.026)
 place(bay,h.bridge,0,.065,-2.66,.976,0)
 for(let j=0;j<15;j++)stripe(bay,(j%5)*1.67-3.44,-4.22+(j%3)*1.5,.48,.032,0xc2ebe6,.058)
 for(let j=0;j<4;j++){
  const hill=ball(bay,1, [0x81a564,0x7eaa76,0xa8c27e,0x92b96f][j],-3+j*.78,-.03,.22+j*.31)
  hill.scale.set(1.2,1.19-j*.16,.9)
 }
 for(const [x,z,ht] of [[-3.98,2.13,2.2],[-3,2.02,1.72],[-2.66,2.86,1.25],[-1.19,.05,1.53],[-.39,.22,1.17],[3.83,.14,2.31],[3.47,.89,1.62],[3.98,1.64,1.38]])pine(bay,x,z,ht)
 const trail=[[-4.42,0,2.95],[-2.04,0,2.95],[-1.53,0,2.77],[.18,0,2.51],[.25,0,1.72],[1.07,0,.89],[2.71,0,.27]]
 const hikePath=new T.CatmullRomCurve3(trail.map(v=>new T.Vector3(...v)))
 const path=place(bay,new T.Mesh(new T.TubeGeometry(hikePath,100,.265,14,false),mat(0xceaa77)))
 path.scale.y=.12
 const walker=person(bay,0,0,red,0,true)
 callbacks.push(t=>{const u=.5+.48*Math.sin(.32*t);walker.position.copy(hikePath.getPointAt(u));const v=hikePath.getTangentAt(u);walker.rotation.y=Math.atan2(v.x,v.z)+(Math.cos(.32*t)<0?Math.PI:0)})


 // A brief arrival at the overlook. The wheels cover the same distance
 // as the bike, and the bike stays visible after stopping.
 box(bay,8.94,.045,1.32,0x575e63,0,.035,3.78,.02)
 for(const z of [3.22,4.33])stripe(bay,0,z,8.9,.044,white,.061)
 for(let j=-4;j<=4;j++)stripe(bay,j,3.78,.54,.041,gold,.062)
 place(bay,h.bike,2.34,.074,3.84,.66,0)
 // Seated riding posture with both feet on the pegs.
 const rider=group(h.bike,-.48,1.27,0)
 const suit=0xc71f30,leather=0x191e26,trim=0xf2f1e8
 const chest=group(rider,.2,.36,0)
 chest.rotation.z=-.43
 box(chest,.47,.81,.56,suit,0,0,0,.13)
 box(chest,.495,.13,.56,leather,0,-.32,0,.05)
 rod(chest,[-.1,.355,.283],[.07,-.26,.283],.035,leather)
 const helmet=group(rider,.464,.937,0)
 ball(helmet,.352,mat(0x252936,.36,.34),0,0,0)
 ball(helmet,.306,mat(0x52687c,.57,.2),.116,.04,0).scale.set(1,.56,1.06)
 box(helmet,.36,.14,.46,leather,.188,-.126,0,.06)
 for(const sign of [-1,1]){
  const z=.334*sign
  ball(rider,.139,leather,.295,.601,z*.92)
  rod(rider,[.28,.598,z],[.196,.312,z*1.5],.108,leather)
  rod(rider,[.243,.47,z*1.23],[.231,.431,z*1.3],.116,trim)
  rod(rider,[.196,.312,z*1.5],[.91,.341,z*1.45],.095,suit)
  rod(rider,[.71,.33,z*1.47],[.773,.337,z*1.46],.101,trim)
  rod(rider,[.89,.339,z*1.45],[1,.341,z*1.45],.098,leather)
  ball(rider,.1,leather,1,.341,z*1.45)
  rod(chest,[.218,.313,.215*sign],[.244,.14,0],.028,trim)
  ball(helmet,.046,0x9099a1,.054,.024,.34*sign)
  rod(rider,[0,0,z*.67],[.569,-.33,z*1.2],.127,0x373c42)
  rod(rider,[.569,-.33,z*1.2],[.186,-.79,z*1.13],.102,0x373c42)
  box(rider,.33,.135,.173,0x191a1c,.28,-.795,z*1.13,.042)
 }
 const wheels=h.bike.children.filter(o=>o.name==='wheel')
 let arrival=0,previousTime
 callbacks.push(t=>{
  if(!paused&&previousTime!==undefined)arrival=Math.min(1,arrival+Math.max(0,t-previousTime)/3.6)
  previousTime=t
  const distance=4.94*(1-(1-arrival)**2)
  h.bike.position.x=-2.6+distance
  for(const wheel of wheels)wheel.rotation.z=-distance/(.531*h.bike.scale.x)
 })

 const hemi=new T.HemisphereLight(0xfffaff,0xc6cada,.57);scene.add(hemi)
 await nextPaint()
 const opticsTarget=factory.getObjectByName('CNC glass polishing')
 linkModel(laser,1,'MTR')
 linkModel(h.field,2,'FRC 2020')
 for(const sat of [h.one,h.two])linkModel(sat,2,'Satellites')
 linkModel(stand,2,'Hot fire')
 linkModel(office,3,'Gradient Robotics')
 linkModel(h.cleaner,3,'Matic')
 linkModel(classroom,4,'Makebox')
 linkModel(bay,5,'About Me')
 for(const p of pads.slice(1))p.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return
  o.receiveShadow=true
  o.castShadow=o.position.y>0||o.parent!==p
 })
 for(const satellite of [h.one,h.two])satellite.traverse(o=>o.castShadow=false)
 // One shared framing for all five zones.
 let inView=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let paused=reduced.matches,clock=0,last=0,request=0,w=0,height=0,wide=0
 const focus=zoneView(T,pads,camera,h,kayak,waving,reduced,wake)
 const focusedLink=$('links').contains(document.activeElement)?document.activeElement:null
 world.append($('links'))
 $('links').classList.add('annotations')
 const axis=new T.Vector3(1,1.04,1).normalize()
 // Reflow the same five pads into three rows on tall phone screens.
 // The camera angle and scale relationship stay fixed. Picking follows each pad.
 const stacked=[null,[-1.33,-4.42],[15.53,7.2],[-.47,-10.09],[7.5,18.8],[-2.56,5.58]]
 function resize(){
  const width=world.clientWidth,high=world.clientHeight
  const ratio=Math.min(devicePixelRatio,1.7,Math.sqrt(3000000/(width*high)))
  if(w===width&&height===high&&renderer.getPixelRatio()===ratio)return
  w=width;height=high;showTags=undefined
  renderer.setDrawingBufferSize(w,height,ratio)
  const frame=framing(w,height),portrait=frame.portrait
  for(let i=1;i<pads.length;i++){
   const [x,z]=portrait?stacked[i]:zones[i].slice(2,4)
   pads[i].position.set(x,0,z)
  }
  renderer.shadowMap.needsUpdate=true
  wide=frame.wide
  focus.set(focus.active,w,height,wide,true)
 }
 let introDone=!!selected||paused,showTags
 function present(){
  const {wide:view,center}=focus.frame(),half=view*height/w/2
  Object.assign(camera,{left:-view/2,right:view/2,top:half,bottom:-half})
  camera.position.copy(center).addScaledVector(axis,62);camera.lookAt(center);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  focus.locate()
  const intro=$('intro')
  intro.hidden=introDone||clock>=5.8
  if(!intro.hidden){
   const here=avatar.localToWorld(new T.Vector3(0,2.25,0)).project(camera)
   intro.style.left=((here.x+1)*w/2+2)+'px'
   intro.style.top=((1-here.y)*height/2-2)+'px'
   intro.style.opacity=1-T.MathUtils.smoothstep(clock,4.7,5.8)
  }
  if(showTags!==focus.overview){
   showTags=focus.overview
   positionTags(w,height,wide,showTags)
  }

 }
 let shadowTime=0
 function paint(now){
  request=0
  if(document.hidden||!inView)return
  const dt=Math.min((now-last)/1000,.13)
  if(dt<.033&&!paused)return wake()
  last=now
  if(!paused)clock+=dt
  if(now-shadowTime>240){renderer.shadowMap.needsUpdate=true;shadowTime=now}
  h.update(clock);callbacks.forEach(fn=>fn(clock))
  present()
  if(!paused)wake()
 }
 function wake(){if(!request)request=requestAnimationFrame(paint)}
 function motion(){
  $('pause').textContent=paused?'▶':'Ⅱ'
  $('pause').setAttribute('aria-label',paused?'Play motion':'Pause motion')
  wake()
 }
 $('pause').onclick=()=>{paused=!paused;motion()}
 canvas.onkeydown=e=>{
  if(e.key===' '){$('pause').click();e.preventDefault()}
  if(e.key==='Home')select(0)
 }
 // Treat the spaces between suspension cables as part of the bridge too.
 h.bridge.updateWorldMatrix(true,true)
 const bridgeBounds=new T.Box3().setFromObject(h.bridge).translate(bay.position.clone().negate()).expandByScalar(.1)
 function hitAt(e){
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  const marker=focus.atMarker(e.clientX-r.left,e.clientY-r.top)
  if(marker)return {userData:{project:{name:marker,route:zones[focus.active][5][marker]}}}
  // Give small silhouettes a little extra room for a fingertip. The
  // projected point follows the actual robot through movement and reflow.
  function near(node,y,radius){
   const point=node.localToWorld(new T.Vector3(0,y,0)).project(camera)
   const dx=e.clientX-r.left-(point.x+1)*w/2,dy=e.clientY-r.top-(1-point.y)*height/2
   return Math.hypot(dx,dy)<radius
  }
  if(near(h.travel,.65,Math.max(15,w/(camera.right-camera.left)*.76)))return h.cleaner
  if(near(h.crate,1.4,Math.max(14,w/(camera.right-camera.left)*.8)))return office
  if(focus.active===3)return office
  if((!focus.active||focus.active===2)&&near(kayak,.1,Math.max(12,w/(camera.right-camera.left)*.49)))return kayak
  if(w<720&&near(waving,1/waving.scale.y,14))return waving
  ray.setFromCamera({x:(e.clientX-r.left)/w*2-1,y:1-(e.clientY-r.top)/height*2},camera)
  let hit=ray.intersectObjects(pads.slice(1),true).find(({object:o})=>{
   if(!o.isMesh||!o.material.visible||o.material.opacity<.14)return false
   for(let n=o;n;n=n.parent)if(!n.visible)return false
   return true
  })?.object
  while(hit&&hit!==electronics&&!hit.userData.project&&!hit.userData.zone)hit=hit.parent
  if(hit===electronics){
   const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.93),new T.Vector3())
   if(point)return point.x<personal.position.x? speakers:planter
  }
  // Let the floor directly inside the laser frame and the court count as a hit.
  if(hit===factory||hit===team){
   const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
   if(p){
    p.sub(hit.position)
    if(hit===factory&&p.x<-.8)return opticsTarget
    if(hit===factory&&p.z<-.446)return llnl
    if(hit===team&&Math.abs(p.x)<1.1&&p.z>3.2)return follower
    if(hit===team&&p.x< -2&&p.z< -1.05)return stand
    if(hit===factory)return laser
    if(hit===team&&Math.abs(p.x-.55)<2.1&&Math.abs(p.z+.65)<3.85)return h.field
   }
  }
  if(!hit&&(!focus.active||focus.active===5)&&ray.ray.intersectsBox(bridgeBounds.clone().translate(bay.position)))return bay
  return hit
 }
 const tip=$('hover')
 let hoverFrame=0
 canvas.onpointermove=e=>{
  if(e.pointerType==='touch')return
  cancelAnimationFrame(hoverFrame)
  hoverFrame=requestAnimationFrame(()=>{
   const data=hitAt(e)?.userData
   const label=data?.project?.name||(data?.zone===3?'Gradient Robotics':zones[data?.zone]?.[0])
   canvas.style.cursor=label?'pointer':'default'
   tip.hidden=!label
   if(!label)return
   const rect=canvas.getBoundingClientRect()
   tip.textContent=label+(data.project?.route.startsWith('https:')||data.zone===3?' ↗':' →')
   tip.style.left=Math.max(6,Math.min(w-tip.offsetWidth-6,e.clientX-rect.left+12))+'px'
   tip.style.top=Math.max(0,e.clientY-rect.top-44)+'px'
  })
 }
 canvas.onpointerleave=()=>{cancelAnimationFrame(hoverFrame);tip.hidden=true}
 canvas.onclick=e=>{
  const hit=hitAt(e)
  if(hit===industry)return navigate(zones[3][5]["Gradient Robotics"])
  if(hit?.userData.project)navigate(hit.userData.project.route)
  else if(hit)select(hit.userData.zone)
 }
 reduced.onchange=()=>{paused=reduced.matches;motion()}
 document.addEventListener('visibilitychange',wake)
 new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  if(inView){last=performance.now();wake()}
 }).observe(canvas)
 new ResizeObserver(resize).observe(world)

 changeZone=i=>{
  introDone=true
  focus.set(i,w,height,wide)
 }
 resize()
 if(selected)focus.set(selected,w,height,wide,true)
 h.update(clock);callbacks.forEach(fn=>fn(clock));present()
 shadowTime=performance.now()
 if(renderer.getContext().isContextLost())throw Error('WebGL unavailable')
 canvas.dataset.stats=[renderer.info.render.calls,renderer.info.render.triangles].join('/')
 canvas.tabIndex=0
 world.classList.add('live')
 $('pause').hidden=false
 $('still').hidden=true
 $('hint').textContent='Select a project or choose a zone'
 focusedLink?.focus({preventScroll:true})
 motion()
 setTimeout(()=>{introDone=true;$('intro').hidden=true},6200)
 canvas.addEventListener('webglcontextlost',()=>{
  paused=true;inView=false;usePreview(Error('WebGL unavailable'))
 })
}
function usePreview(error){
 document.body.dataset.error=error.stack
 world.classList.remove('live','focused')
 document.querySelector('canvas').hidden=true
 for(const id of ['intro','hover','pause'])$(id).hidden=true
 $('still').hidden=false
 $('hint').textContent='Choose a zone to see projects'
 const links=$('links')
 links.className='';links.removeAttribute('style');links.inert=false
 document.querySelector('.bottom').append(links)
 changeZone=null
 select(selected);preview()
}
async function launch(){
 try{
  await $('still').decode().catch(()=>{})
  await nextPaint()
  await start()
 }catch(error){usePreview(error);console.warn(error)}
}
launch()

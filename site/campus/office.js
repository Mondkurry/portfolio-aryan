// Floor-plan frame in metres. (0,0) is the electrical corner at the hall.
// The whole suite is turned toward the Bay by the map, never mirrored.
function makeOffice(T,shell,hardware,group,place,bench,callbacks){
 const {box,ball,cyl,rod,mat}=kit(T)
 const ink=0x252c34,steel=mat(0x9ea7af,.68,.35),wall=0xf2f1ee,desk=0xc09b76,black=0x151920,gray=0x686e75
 const led=new T.MeshBasicMaterial({color:0xeafafa})
 const lit=(x,y,z,w,h,d,c)=>box(shell,w,h,d,c,x,y,z)
 const strut=(a,b,r=.027,c=ink)=>rod(shell,a,b,r,c)
 const glass=mat(0xaad4ed,.05,.24,.18),navyBlue=0x1e426c
 // Main floor, east wing and the hall spanning the two offset entrances.
 lit(9.225,-.046,6.7,18.45,.09,13.4,0xc7c3bb)
 lit(22.475,-.046,3.325,8.05,.09,6.65,0xd6d4cf)
 lit(13.25,-.046,-1.225,26.5,.09,2.45,0xabafaf)
 for(const [a,b] of [[0,8.18],[10.12,18.4],[20.5,26.5]]){
  const sill=a===0?.19:.62
  lit((a+b)/2,sill/2,.06,b-a,sill,.12,wall)
  lit((a+b)/2,sill+.015,.06,b-a,.034,.13,steel)
 }
 for(const x of [8.18,10.12]){
  lit(x,1.28,0,.107,2.56,.15,ink)
  lit(x,1.16,.52,.08,2.32,1,glass)
  lit(x,1.16,1.03,.052,2.32,.045,gray)
 }
 lit(9.15,2.56,0,2.04,.13,.17,ink)
 for(const [a,b] of [[0,11.67],[17.03,26.5]])lit((a+b)/2,.18,-2.39,b-a,.36,.12,wall)
 fitShop(T,group(shell,11.67,0,-2.45),group,bench,steel,ink,wall,callbacks)
 // High windows, exposed duct, steel frame and suspended linear lights.
 lit(9.225,2.8,13.35,18.45,5.6,.1,wall)
 lit(18.4,1.53,10.02,.1,3.06,6.66,wall)
 for(let i=0;i<5;i++){
  const x=1.87+i*3.67
  lit(x,3.87,13.28,3.41,3.13,.04,0xdaeaf1)
  for(let j=-2;j<=2;j++)lit(x+j*.818,3.87,13.23,.038,3.13,.045,gray)
  for(let j=-2;j<=2;j++)lit(x,3.87+j*.764,13.23,3.41,.04,.052,gray)
 }
 for(let i=0;i<=5;i++){
  const x=.085+3.65*i
  lit(x,2.85,13.19,.183,5.7,.23,ink)
  strut([x,4.89,13.17],[x,5.55,12.53],.093)
 }
 lit(9.225,5.64,13.19,18.45,.16,.24,ink)
 cyl(shell,.177,18.36,steel,9.225,5.23,12.41,'x')
 for(let i=0;i<20;i++)cyl(shell,.187,.033,gray,.51+i*.916,5.23,12.41,'x')
 for(const x of [2.42,7.98,14.88]){
  for(const i of [-1,1])strut([x+i,5.36,13.2],[x+i,5.36,11.77],.021)
  lit(x,5.31,11.77,2.52,.09,.14,steel)
  lit(x,5.28,11.77,2.46,.06,.158,led)
 }
 // Central loft over the desk cluster, with the stair along the rear.
 lit(7.93,2.89,9.555,6.22,.22,3.17,ink)
 lit(7.93,3.01,9.555,6.22,.04,3.17,desk)
 for(const x of [4.944,10.93])for(const z of [8.11,10.986]){
  lit(x,1.425,z,.21,2.85,.207,ink)
  lit(x,2.682,z,.297,.218,.296,steel)
  lit(x,1.43,z-.042,.167,2.66,.16,gray)
 }
 for(let i=0;i<=8;i++)lit(4.944+i*.748,3.52,8.012,.045,1.02,.045,ink)
 for(let j=0;j<9;j++)lit(7.93,3.127+.111*j,8.009,6.11,.023,.025,ink)
 for(const x of [4.906,10.96]){
  lit(x,4.026,9.555,.055,.065,3.1,ink)
  for(let j=0;j<9;j++)lit(x,3.509,8.303+.34*j,.032,1,.032,ink)
 }
 lit(10.325,2.945,11.88,1.42,.17,1.52,ink)
 for(let i=0;i<16;i++)lit(9.53-i*.215,2.92-i*.184,12.03,.232,.095,1.12,gray)
 for(const z of [11.46,12.6]){
  strut([9.65,2.92,z],[6.18,.025,z],.08)
  strut([9.65,3.92,z],[6.18,1.025,z],.042)
  for(let j=0;j<=8;j++)lit(9.65-j*.434,3.42-j*.362,z,.044,1,.044,ink)
 }
 cyl(shell,.155,6.91,steel,7.96,2.65,7.888,'x')
 for(let i=0;i<9;i++)cyl(shell,.168,.028,gray,4.932+i*.751,2.65,7.888,'x')
 for(let i=0;i<13;i++)lit(10.84-i*.086,3.13,7.936,.088,1.839,.028,i%2?wall:0xb5403a)
 lit(10.577,3.643,7.911,.606,.812,.022,0x233a5e)
 for(let j=0;j<5;j++)for(let i=0;i<4;i++)lit(10.36+i*.142,3.34+j*.149,7.895,.031,.031,.012,wall)
 function screen(p,x,y,z,w,h,angle=0){
  const g=group(p,x,y,z,1,angle)
  box(g,w,h,.073,black,0,0,0,.027)
  box(g,w-.056,h-.052,.012,0x243a49,0,0,.042)
  box(g,w*.26,h*.75,.008,0x3f5964,-w*.31,0,.051)
  for(let j=0;j<4;j++)box(g,w*(.21+.075*j),.018,.009,[0x51c0c5,0xf9c54d,wall,0x65afa9][j],w*.089,(1.5-j)*h*.145,.052)
  box(g,.052,.3,.046,gray,0,-.256,-.02)
  box(g,.29,.022,.19,ink,0,-y+.015,0)
 }
 function chair(x,z,y,angle=Math.PI){
  const g=group(shell,x,y,z,1,angle)
  cyl(g,.047,.43,steel,0,.225,0)
  for(let j=0;j<5;j++){
   const a=j*1.2566;rod(g,[0,.13,0],[.29*Math.cos(a),.065,.29*Math.sin(a)],.025,ink)
  }
  box(g,.51,.113,.49,ink,0,.46,0,.054)
  box(g,.49,.56,.092,ink,0,.758,.227,.045).rotation.x=.12
 }
 function computer(x,z,y,angle=Math.PI,mine=false){
  const p=bench(shell,x,z,y?1.85:1.72,y?.91:.79,desk,.77)
  p.position.y+=y
  p.rotation.y=angle
  p.name=y?'Loft desk':'Office desk'
  if(mine){
   screen(p,-.33,.455,-.14,.86,.51,.09)
   screen(p,.424,.496,-.112,.431,.713,-.21)
   box(p,.53,.014,.28,navyBlue,0,.013,.254)
   cyl(p,.077,.197,0x28567f,.738,.1,.227)
  }else screen(p,0,.43,-.158,.91,.506)
  box(p,.44,.029,.152,black,-.08,.036,.238,.012)
  box(p,.092,.038,.133,wall,.287,.029,.238,.012)
  // Desks face their own chairs along their local +Z. Slide the chair
  // at the dual monitors toward the next desk to leave a standing spot.
  const back=y?.753:.644,offset=mine?-.61:0
  chair(x+Math.sin(angle)*back+Math.cos(angle)*offset,
        z+Math.cos(angle)*back-Math.sin(angle)*offset,y,angle)
 }
 for(const x of [5.948,7.89,9.835])computer(x,10.528,3.03)
 // Across the office the seated directions are → → ← ←. The middle
 // monitors are back to back and both aisles run parallel to the doorway.
 const rowX=[5.535,7.506,8.354,10.325],deskZ=[5.48,7.25,9.02]
 const myPlace=[rowX[2]+.796,deskZ[0]]
 rowX.forEach((x,row)=>{
  const angle=row<2?-Math.PI/2:Math.PI/2
  deskZ.forEach((z,column)=>computer(x,z,0,angle,row===2&&column===0))
 })
 // Nine printers and their filament reels at the rear of the assembly area.
 for(const x of [1.47,3.04,4.61]){
  for(let i=0;i<3;i++){
   const y=.5+i*.835
   lit(x,y,11.97,.782,.743,.781,ink)
   lit(x,y,11.571,.703,.619,.041,0x57727a)
   lit(x,y-.214,11.542,.65,.052,.05,steel)
   lit(x,y+.138,11.543,.179,.115,.05,black)
   lit(x-.294,y+.259,11.54,.072,.033,.044,0x54ebbe)
   cyl(shell,.246,.151,[0xc47643,0xd9cdb7,0x458aae][i],x-.472,y,11.879,'x')
  }
 }
 for(let j=0;j<4;j++)lit(3,.078+.837*j,11.975,4.84,.083,1.065,gray)
 // Electrical benches, parts shelves and server racks face the aisle.
 for(const z of [2.41,4.28]){
  const e=bench(shell,1.61,z,2.49,.893,desk,.91)
  e.rotation.y=Math.PI
  screen(e,-.55,.443,-.185,.864,.493)
  box(e,.721,.462,.426,wall,.598,.231,0)
  box(e,.525,.334,.053,0x397385,.535,.241,.223)
  box(e,.468,.034,.244,0x368267,-.31,.023,.246)
 }
 for(const x of [3.57,4.94]){
  for(let j=0;j<4;j++){
   lit(x,.19+j*.61,3.45,.766,.058,3.32,gray)
   for(let k=0;k<4;k++)lit(x,.41+j*.61,2.24+k*.808,.665,.381,.697,(k+j)%3?desk:0x51788d)
  }
  for(const z of [1.79,5.09])lit(x,1.14,z,.81,2.28,.06,ink)
 }
 // Server racks at the back of the demo area, facing the Gradient rug.
 for(const x of [12.007,13.06,14.113,15.166]){
  lit(x,1.227,10.56,.992,2.45,1.149,ink)
  lit(x,2.47,10.56,.958,.057,1.124,gray)
  for(let j=0;j<11;j++){
   lit(x,.211+.193*j,9.962,.846,.166,.042,black)
   lit(x+.103,.224+.193*j,9.932,.47,.027,.014,gray)
   lit(x-.31,.21+.193*j,9.932,.087,.043,.02,j%3?0x39ecac:0xffca43)
  }
 }
 // Assembly benches with blue mats, fixtures, extrusions and hand tools.
 function assembly(x,z,length){
  const p=bench(shell,x,z,length,1.024,desk,.907)
  box(p,length*.615,.025,.769,0x37688a,0,.016,0)
  for(const s of [-1,1]){
   box(p,.087,.677,.086,steel,s*.48,.363,.133)
   box(p,.45,.128,.388,ink,s*(length/2-.33),.079,.039)
   box(p,.346,.076,.121,0xdf5935,s*(length/2-.33),.177,.086)
  }
  box(p,1.043,.092,.085,steel,0,.698,.133)
  cyl(p,.184,.097,steel,.025,.089,-.164)
 }
 for(const z of [6.333,9.353])assembly(2.49,z,3.715)
 // The gantry and sealed case occupy the build bay just inside the doors.
 assembly(6.667,2.51,2.231)
 for(const x of [15.11,17.11]){
  lit(x,1.24,1.14,1.87,2.48,1.62,wall)
  lit(x,1.238,.312,1.71,2.343,.052,ink)
  lit(x,1.27,.273,1.53,2.12,.04,0x658294)
  lit(x-.431,1.17,.239,.063,.421,.028,steel)
 }
 // Meeting wing, with a cutaway wall between lunch and the conference table.
 lit(26.43,1.61,3.31,.14,3.22,6.61,wall)
 lit(23.45,1.61,6.619,5.99,3.22,.117,wall)
 lit(23.52,1.204,3.411,5.89,2.41,.042,glass)
 for(const x of [20.59,23.5,26.37])lit(x,1.229,3.411,.065,2.458,.068,ink)
 lit(23.486,2.452,3.411,5.855,.062,.068,ink)
 lit(23.511,1.796,6.529,2.669,1.423,.081,ink)
 lit(23.511,1.796,6.473,2.55,1.307,.036,0x486e84)
 bench(shell,23.51,4.933,3.462,1.164,desk,.76)
 for(const x of [22.34,23.51,24.68])for(const s of [-1,1])chair(x,4.93+.852*s,0)
 for(const x of [22.3,24.76]){
  cyl(shell,.717,.088,desk,x,.765,1.749)
  cyl(shell,.09,.72,ink,x,.36,1.749)
  for(const s of [-1,1])chair(x+s*.868,1.749,0)
 }
 for(const z of [8.85,11.77]){
  lit(17.48,1.26,z,1.78,2.52,2.746,wall)
  lit(16.575,1.061,z,.061,2.122,1.036,gray)
  lit(16.515,.972,z-.347,.067,.099,.153,steel)
 }
 // Printed woven rug with the same Gradient mark used on the lock.
 const cloth=document.createElement('canvas');cloth.width=1536;cloth.height=768
 const ctx=cloth.getContext('2d')
 ctx.fillStyle='#191922';ctx.fillRect(0,0,1536,768)
 ctx.strokeStyle='#747380';ctx.lineWidth=5;ctx.strokeRect(26,26,1484,716)
 ctx.drawImage(hardware.mark,156,268,232,232)
 ctx.fillStyle='white';ctx.font='bold 212px Arial';ctx.textBaseline='middle';ctx.fillText('Gradient',456,398)
 for(let j=0;j<768;j+=4){ctx.fillStyle='#9997aa24';ctx.fillRect(0,j,1536,1)}
 const print=new T.CanvasTexture(cloth);print.colorSpace=T.SRGBColorSpace;print.anisotropy=8
 const rug=new T.Mesh(new T.PlaneGeometry(5.23,2.615),new T.MeshStandardMaterial({map:print,roughness:1}))
 rug.rotation.x=-Math.PI/2; rug.rotation.z=Math.PI; rug.position.set(13.677,.019,6.923);shell.add(rug)
 // The case and the rolling gantry share the same floor centre and axes.
 // Display scale only. Keep the lock, sparks and link target on the same node.
 const caseScale=1.5, rise=2.8*(caseScale-1)
 const demo=place(shell,hardware.crate,12.478,0,2.545,caseScale,Math.PI+.6)
 demo.userData.gradient=true
 const crane=group(shell,demo.position.x,0,demo.position.z,1,demo.rotation.y)
 const enamel=0xc63824,scarlet=0xe13724
 // Twin chain blocks on a red I-beam. The slack hand chains hang clear of the case.
 box(crane,3.53,.23,.066,enamel,0,4.02+rise,0)
 for(const y of [3.9,4.14])box(crane,3.55,.044,.21,enamel,0,y+rise,0)
 for(const s of [-1,1]){
  const leg=s*1.64
  box(crane,.144,3.67+rise,.135,ink,leg,2.05+rise/2,0)
  box(crane,.2,1.79,.192,black,leg,1.18,0)
  box(crane,.187,.157,1.76,ink,leg,.255,0)
  box(crane,.41,.12,.26,black,leg-s*.09,3.84+rise,0)
  rod(crane,[leg,3.24+rise,0],[s*1.07,3.87+rise,0],.064,ink)
  for(const side of [-1,1]){
   const z=side*.76
   rod(crane,[leg,.3,z],[leg,1.99,0],.035,ink)
   cyl(crane,.097,.085,black,leg,.099,z,'x')
   cyl(crane,.05,.1,steel,leg,.099,z,'x')
   box(crane,.14,.073,.18,steel,leg,.18,z)
  }
  const lift=group(crane,s*1.26,3.9+rise,0)
  box(lift,.29,.215,.285,gray,0,-.027,0,.037)
  box(lift,.092,.17,.09,ink,0,-.194,0)
  cyl(lift,.164,.148,enamel,0,-.377,0,'z')
  cyl(lift,.115,.16,scarlet,0,-.377,0,'z')
  cyl(lift,.046,.17,ink,0,-.377,0,'z')
  rod(lift,[0,-.49,0],[-s*.44,-1.09,0],.024,black)
  const loop=s===1?-2.27:-2.69
  for(const edge of [.045,.147])rod(lift,[s*edge,-.43,0],[s*edge,loop,0],.019,ink)
  rod(lift,[s*.045,loop,0],[s*.147,loop,0],.022,ink)
 }
 // Folding three-step ladder, parked on the outside of the demo aisle.
 const ladder=group(shell,14.944,0,2.754,1,Math.PI+.42)
 for(const s of [-1,1]){
  const x=s*.338
  rod(ladder,[x,.043,.448],[x,1.74,-.217],.039,steel)
  rod(ladder,[x,.043,-.489],[x,1.12,.019],.038,steel)
  for(const z of [.448,-.489])cyl(ladder,.055,.092,black,x,.047,z)
  rod(ladder,[x,.529,-.265],[x,.529,.257],.029,ink)
 }
 rod(ladder,[-.342,1.74,-.217],[.342,1.74,-.217],.05,ink)
 for(let step=1;step<=3;step++)box(ladder,.7,.069,.305,ink,0,step*.35,.437-step*.165,.02)
 // Assembly bench with a tool tote, driver, cutters, hex keys and a reel of tape.
 const tools=bench(shell,16.554,4.061,2.672,.966,desk,.95);tools.rotation.y=Math.PI
 box(tools,1.12,.22,.57,ink,-.4,-.61,0)
 box(tools,.79,.22,.438,enamel,-.788,.116,-.078,.04)
 box(tools,.674,.029,.33,ink,-.788,.221,-.078)
 for(const x of [-1.103,-.473])box(tools,.045,.234,.062,black,x,.309,-.078)
 box(tools,.676,.062,.07,ink,-.788,.425,-.078)
 const driver=group(tools,.854,0,-.05,1,.15)
 box(driver,.292,.095,.216,ink,0,.05,0,.02)
 box(driver,.145,.312,.147,0xf5ad22,0,.239,0,.025)
 cyl(driver,.119,.369,0xf5ad22,0,.395,0,'x')
 cyl(driver,.085,.137,black,-.234,.395,0,'x')
 cyl(driver,.021,.167,steel,-.36,.395,0,'x')
 for(const side of [-1,1]){
  rod(tools,[-.25,.034,-.215+side*.093],[.071,.034,-.188],.04,scarlet)
  rod(tools,[.071,.034,-.188],[.205,.034,-.187-side*.028],.03,steel)
  const z=.15+side*.087
  rod(tools,[-.23,.026,z],[.252,.026,z+.068],.02,0xe57316)
  rod(tools,[.252,.026,z+.068],[.267,.026,z-.036],.02,steel)
 }
 cyl(tools,.12,.084,black,.961,.045,.278)
 cyl(tools,.061,.09,wall,.961,.045,.278)
 for(let s of [-1,1]){
  lit(12.478+s*1.956,.013,2.545,.047,.014,3.28,0xe0b549)
  lit(12.478,.013,2.545+s*1.64,3.967,.014,.047,0xe0b549)
 }
 const moteGeo=new T.BufferGeometry(),count=254
 const position=new T.BufferAttribute(new Float32Array(count*3),3)
 moteGeo.setAttribute('position',position)
 const motes=new T.Points(moteGeo,new T.PointsMaterial({color:0x9940ff,size:1.52,sizeAttenuation:false,depthWrite:false}))
 motes.frustumCulled=false;demo.add(motes)
 // Curly hair, clear safety goggles and the blue shirt in Aryan's illustration.
 const avatar=group(shell,0,0,0),body=group(avatar),skin=0xb86944,hair=0x271c17,shirt=0x235a9d
 function oval(p,c,x,y,z,w,h,d){
  const m=ball(p,1,c,x,y,z);m.scale.set(w,h,d);return m
 }
 box(body,.537,.598,.324,shirt,0,1.012,0,.115)
 oval(body,skin,0,1.594,0,.329,.348,.301)
 oval(body,hair,0,1.77,-.046,.359,.293,.337)
 for(let i=0;i<17;i++){
  const a=i*2.4,l=.31*Math.sqrt(i/17)
  oval(body,hair,l*Math.cos(a),2.006-l*.597,l*Math.sin(a),.123,.131,.133)
 }
 const lens=mat(0xa9e4fc,.03,.22,.34)
 for(const s of [-1,1]){
  oval(body,skin,s*.318,1.561,0,.061,.087,.054)
  oval(body,black,s*.134,1.602,.283,.029,.042,.02)
  box(body,.259,.177,.077,lens,s*.151,1.617,.307,.035)
  for(const k of [-1,1]){
   box(body,.269,.018,.032,navyBlue,s*.151,1.617+k*.09,.334)
   box(body,.018,.192,.032,navyBlue,s*.151+k*.13,1.617,.334)
  }
  box(body,.035,.047,.345,navyBlue,s*.296,1.624,.146)
  rod(body,[0,1.451,.281],[s*.071,1.476,.272],.01,hair)
 }
 box(body,.08,.025,.029,navyBlue,0,1.63,.33)
 for(let j=0;j<3;j++)box(body,.045,.075,.011,0xe8bc5a,(j-1)*.062,1.105,.163)
 const joints=[-1,1].map(s=>{
  const hip=group(body,s*.135,.758,0),arm=group(body,s*.322,1.217,0)
  box(hip,.205,.65,.235,0x51503e,0,-.322,0,.052)
  box(hip,.23,.135,.348,ink,0,-.686,.048,.042)
  cyl(arm,.104,.262,shirt,0,-.113,0)
  cyl(arm,.073,.284,skin,0,-.359,0)
  oval(arm,skin,0,-.518,.02,.081,.094,.078)
  return {hip,arm,s}
 })
 // A continuous walk through the office doors, along the shared hall
 // and down the operator aisle to the Haas, returning to the case by the door.
 const route=[[...myPlace,-Math.PI/2,3.8],[9.15,-.56],
  [14.01,-.56],[14.01,-16.99,Math.PI/2,3.1],[14.01,-.56],[9.15,-.56],
  [9.15,1.711],[10.926,.848],[11.49,1.35,.718,3.8],[10.926,.848],[9.15,1.711]]
 // Each stop is [x, z, facing in radians, seconds at rest]. Travel times
 // follow the distance on the floor so long and short paths share a gait.
 function walk(person,torso,limbs,path,{speed=1.3,offset=0,floor=.025,carrying=false,task}={}){
  let duration=0
  const legs=path.map(([x,z,yaw,hold=0],i)=>{
   const [nx,nz]=path[(i+1)%path.length],distance=Math.hypot(nx-x,nz-z)
   const travel=distance/speed,steps=Math.max(2,Math.round(distance/.49))
   const segment={x,z,yaw,hold,nx,nz,travel,steps,heading:Math.atan2(nx-x,nz-z),begin:duration}
   duration+=hold+travel;return segment
  })
  const mixAngle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u
  const ramp=u=>T.MathUtils.smoothstep(u,0,1)
  callbacks.push(t=>{
   const time=(t+offset)%duration
   const i=legs.findIndex(l=>time<l.begin+l.hold+l.travel)
   const l=legs[i],prior=legs[(i+legs.length-1)%legs.length]
   const local=time-l.begin,move=local-l.hold,u=Math.max(0,move/l.travel)
   const working=ramp(local/.38)*ramp(-move/.34)
   const stride=Math.sin(Math.PI*l.steps*u)
   const facing=move<0?mixAngle(prior.heading,l.yaw,ramp(local/.38)):
    mixAngle(l.hold?l.yaw:prior.heading,l.heading,ramp(move/.27))
   person.position.set(l.x+(l.nx-l.x)*u,floor,l.z+(l.nz-l.z)*u)
   person.rotation.y=facing
   torso.position.y=.04*stride**2+.005*Math.sin(2.9*time)*working
   torso.rotation.y=.052*stride+.07*Math.sin(1.4*time)*working
   for(const {s,arm,hip} of limbs){
    hip.rotation.x=s*.41*stride
    arm.rotation.x=carrying?-1.21:-s*.38*stride-task(i,s,time,working)
   }
  })
 }
 walk(avatar,body,joints,route,{speed:1.46,task:(i,s,t,w)=>w*(i===0?.86+.055*Math.sin(10*t+s):s===1?.92:0)})

 // Small silhouettes from the reference photos. Each person has a separate
 // aisle, so the loops can run at independent speeds without crossing.
 function coworker({path,shirt,pants,hair,skin,style,height,tablet=false,...timing}){
  const person=group(shell,0,0,0,height/2.05),torso=group(person)
  const face=group(torso,0,1.59,0)
  box(torso,.56,.624,.348,shirt,0,1.01,0,.1)
  oval(face,skin,0,0,0,.322,.335,.304)
  oval(face,hair,0,.156,-.052,.356,.269,.333)
  if(style==='curls'){
   for(let j=0;j<10;j++){
    const a=j*.6283
    oval(face,hair,.26*Math.sin(a),.229+.04*Math.sin(3*a),.24*Math.cos(a),.137,.148,.138)
   }
   oval(face,hair,0,.324,0,.264,.164,.265)
   box(torso,.022,.57,.016,gray,0,1,.173)
  }else if(style==='waves'||style==='hood'){
   const length=style==='waves'?.412:.29
   oval(face,hair,0,-.034,-.163,.35,length+.085,.204)
   for(const side of [-1,1]){
    const strand=oval(face,hair,.307*side,-.025,.012,.1,length,.212)
    strand.rotation.z=.105*side
   }
   if(style==='hood')oval(torso,shirt,0,1.217,-.183,.339,.21,.169)
  }else{
   oval(face,hair,.023,.246,.136,.334,.179,.177).rotation.z=-.16
   for(let j=-1;j<=1;j++)box(torso,.022,.501,.014,ink,.145*j,1,.171)
   for(let j=-1;j<=1;j++)box(torso,.513,.024,.015,ink,0,1+.165*j,.172)
  }
  const limbs=[-1,1].map(s=>{
   oval(face,ink,s*.126,.003,.281,.028,.041,.021)
   const hip=group(torso,s*.137,.75,0),arm=group(torso,s*.326,1.21,0)
   box(hip,.215,.64,.235,pants,0,-.318,0,.05)
   box(hip,.236,.132,.335,style==='waves'?wall:ink,0,-.681,.042,.047)
   cyl(arm,.103,.465,shirt,0,-.203,0)
   oval(arm,skin,0,-.479,0,.081,.094,.077)
   return {hip,arm,s}
  })
  if(tablet){
   const pad=group(torso,0,1.035,.46)
   pad.rotation.x=-.58
   box(pad,.589,.387,.038,ink,0,0,0,.016)
   box(pad,.517,.311,.013,0x7198b3,0,0,-.022)
  }
  walk(person,torso,limbs,path,{...timing,carrying:tablet,task:(i,s,t,w)=>{
   if(style==='waves')return s===1?w*(.91+.12*Math.sin(3*t)):0
   return w*(.71+.061*Math.sin(t*5+s))
  }})
 }
 // Gray sweater at the demo, dark fleece carrying a tablet, navy hoodie by
 // the servers, and a checked overshirt upstairs.
 coworker({style:'waves',shirt:0x898574,pants:0x92adbf,hair:0xb27a42,skin:0xefba93,
  height:1.77,speed:1.08,offset:8.3,
  path:[[12.86,3.998,-2.89,4.5],[13.84,4.599],[15.1,5.138],[16.32,5.124,Math.PI,3.4],[15.1,5.138],[13.84,4.599]]})
 coworker({style:'curls',shirt:0x31343c,pants:0x5e624c,hair:0x211c19,skin:0xb9744c,
  height:1.87,speed:1.22,offset:5.8,tablet:true,
  path:[[11.544,6.412,.822,3.8],[13.06,7.29],[15.032,8.34,.14,4.4],[13.06,7.29]]})
 coworker({style:'hood',shirt:0x34496a,pants:0xd7c1a1,hair:0x976039,skin:0xf3c9a3,
  height:1.82,speed:1.29,offset:1.1,
  path:[[12.11,9.017,0,3.6],[13.33,8.779],[14.11,9.009,0,5.1],[13.33,8.779]]})
 coworker({style:'plaid',shirt:0x9e654d,pants:0x323c45,hair:0x744a2f,skin:0xf0bb90,
  height:1.85,speed:1.1,offset:10.4,floor:3.037,
  path:[[5.56,8.656,.26,5.4],[10.216,8.656,-.23,4.1]]})
 callbacks.push(t=>{
  for(let k=0;k<count;k++){
   const f=(k*.618+t*.26)%1,a=k*2.1739+t+f*1.26+Math.sin(k*56.1),r=.12+(.64+.48*Math.cos(k*45.71))*f
   position.setXYZ(k,Math.sin(a)*r,1.42+2.44*f,.76+Math.cos(a)*r*.46)
  }
  position.needsUpdate=true
 })
 return {avatar,demo,shell}
}

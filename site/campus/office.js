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
 // The front rail overlooks the entrance. The stair opens at the rear right.
 const loft=3.03,front=6.7,rear=11.14,depth=rear-front
 lit(7.93,2.89,(rear+front)/2,6.62,.22,depth,ink)
 lit(7.93,3.01,(rear+front)/2,6.62,.04,depth,desk)
 for(const x of [4.754,11.104])for(const z of [front+.135,10.986]){
  lit(x,1.425,z,.19,2.85,.19,ink)
  lit(x,2.682,z,.297,.218,.296,steel)
  lit(x,1.43,z-.042,.145,2.66,.16,gray)
 }
 function railing(x,z,length,angle){
  const rail=group(shell,x,loft,z,1,angle)
  const count=Math.ceil(length/.83)
  for(let j=0;j<=count;j++)box(rail,.046,1.01,.046,ink,j*length/count,.502,0)
  for(let j=1;j<=8;j++)box(rail,length,j===8?.057:.022,.034,ink,length/2,j*.124,0)
 }
 railing(4.69,6.756,6.48,0)
 // Looking in from the entrance, the printer side is on the right.
 // Leave the last metre of that rail open for the stair landing.
 railing(4.69,11.07,.78,0)
 railing(6.61,11.07,4.56,0)
 for(const x of [4.69,11.17])railing(x,6.756,4.314,-Math.PI/2)
 const stairs=group(shell);stairs.name='Switchback stairs'
 const stepRise=loft/18,run=.32
 function flight(start,z,base,direction){
  const end=start+direction*9*run
  for(let j=0;j<9;j++){
   box(stairs,run+.015,.078,.934,gray,start+direction*(j+.5)*run,base+stepRise*(j+1)-.039,z)
  }
  for(const side of [-.448,.448]){
   const line=z+side
   for(const h of [.016,1.01])rod(stairs,[start,base+h,line],[end,base+h+loft/2,line],h<1?.067:.034,ink)
   for(let j=0;j<=9;j+=3)box(stairs,.045,1,.045,ink,start+j*direction*run,base+j*stepRise+.505,line)
  }
 }
 flight(6.61,11.67,0,1)
 flight(9.49,12.705,loft/2,-1)
 function landing(x,width,y){
  box(stairs,width,.165,2.025,ink,x,y-.083,12.168)
  for(const s of [-1,1])box(stairs,.098,y,.098,ink,x,y/2,12.168+s*.89)
 }
 landing(10.04,1.1,loft/2)
 landing(6.04,1.14,loft)
 for(const [x,y] of [[10.55,loft/2],[5.495,loft]]){
  const direction=x>8?-1:1
  for(const z of [11.218,13.15]){
   box(stairs,.049,1,.049,ink,x,y+.5,z)
   if(x>8||z>12)box(stairs,1.09,.055,.055,ink,x+direction*.54,y+1,z)
  }
  box(stairs,.055,.055,1.98,ink,x,y+1,12.175)
 }
 // The front edge of the upper landing is the opening onto the deck.
 cyl(shell,.155,6.91,steel,7.96,2.65,front-.081,'x')
 for(let i=0;i<9;i++)cyl(shell,.168,.028,gray,4.932+i*.751,2.65,front-.081,'x')
 for(let i=0;i<13;i++)lit(10.84-i*.086,3.13,front-.034,.088,1.839,.028,i%2?wall:0xb5403a)
 lit(10.577,3.643,front-.059,.606,.812,.022,0x233a5e)
 for(let j=0;j<5;j++)for(let i=0;i<4;i++)lit(10.36+i*.142,3.34+j*.149,front-.075,.031,.031,.012,wall)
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
  const p=bench(shell,x,z,y?1.535:1.72,y?.714:.79,desk,.77)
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
  const back=y?.68:.644,offset=mine?-.61:0
  chair(x+Math.sin(angle)*back+Math.cos(angle)*offset,
        z+Math.cos(angle)*back-Math.sin(angle)*offset,y,angle)
 }
 // The chair sits on local +Z, so the view from each seat is along -Z.
 computer(7.09,7.20,loft,0)
 computer(8.77,7.20,loft,0)
 computer(5.14,8.62,loft,Math.PI/2)     // printers
 computer(10.72,8.62,loft,-Math.PI/2)   // racks

 const lounge=group(shell,8.085,loft,10.43)
 lounge.name='Loft lounge'
 // A flat woven runner. Keep the stepped diamonds legible at map scale.
 const weave=document.createElement('canvas')
 weave.width=512;weave.height=256
 const pen=weave.getContext('2d')
 for(const [margin,color] of [[0,'#a54b32'],[9,'#f5cd91'],[16,'#944532'],[24,'#d47543']]){
  pen.fillStyle=color;pen.fillRect(margin,margin,512-2*margin,256-2*margin)
 }
 for(const x of [106,256,406])for(const [size,color] of [[74,'#ffe2a9'],[55,'#923d30'],[31,'#e89856']]){
  pen.fillStyle=color
  pen.beginPath();pen.moveTo(x-size,128);pen.lineTo(x,128-size)
  pen.lineTo(x+size,128);pen.lineTo(x,128+size);pen.fill()
 }
 const woven=new T.CanvasTexture(weave)
 woven.colorSpace=T.SRGBColorSpace;woven.anisotropy=4
 const runner=place(lounge,new T.Mesh(new T.PlaneGeometry(3.53,1.765),new T.MeshStandardMaterial({map:woven,roughness:1})),-.15,.012,-1.16)
 runner.rotation.x=-Math.PI/2
 // The sofa backs onto the far railing, facing the center of the balcony.
 const sofa=group(lounge);sofa.name='Window sofa'
 for(const x of [-1.19,1.19])for(const z of [-.33,.31])cyl(sofa,.056,.21,ink,x,.107,z)
 box(sofa,2.78,.294,.97,0x20504c,0,.28,0,.11)
 box(sofa,2.78,.78,.24,0x275a56,0,.595,.394,.106)
 for(const x of [-.819,0,.819]){
  box(sofa,.81,.215,.78,0x458c7a,x,.465,-.108,.09)
  box(sofa,.81,.581,.265,0x387e70,x,.763,.196,.11).rotation.x=.18
 }
 for(const s of [-1,1]){
  box(sofa,.224,.489,.968,0x316f62,s*1.321,.563,0,.098)
  box(sofa,.446,.446,.184,s>0?0xe89a44:0xfee7c1,s*.955,.775,-.104,.089).rotation.set(.26,s*-.42,s*-.18)
 }
 function fern(x,z,size,pot){
  const root=group(shell,x,loft,z,size)
  cyl(root,.244,.414,pot,0,.207,0)
  cyl(root,.261,.072,pot,0,.403,0)
  cyl(root,.211,.023,0x50332b,0,.435,0)
  for(let j=0;j<9;j++){
   const stem=group(root,0,.427,0,1,j*2.4)
   const leaf=ball(stem,1,[0x226b45,0x509050,0x8ab453][j%3],0,.38+j*.038,.25-j*.023)
   leaf.scale.set(.122,.42,.085);leaf.rotation.x=.86-j*.103
  }
 }
 fern(5.015,10.37,.94,0xb56640)
 fern(10.745,10.49,1.16,0xf2d4aa)
 fern(10.81,7.206,.75,0xb56640)
 const lamp=group(shell,9.935,loft,10.38)
 lamp.name='Warm reading light'
 cyl(lamp,.235,.06,ink,0,.036,0)
 cyl(lamp,.031,1.61,0x9f6830,0,.81,0)
 const shade=new T.MeshBasicMaterial({color:0xffdf9c})
 place(lamp,new T.Mesh(new T.CylinderGeometry(.255,.371,.437,18),shade),0,1.652,0)
 cyl(lamp,.265,.026,new T.MeshBasicMaterial({color:0xfff7d9}),0,1.875,0)
 // A warm pool on the deck without a second shadow pass.
 const light=document.createElement('canvas');light.width=light.height=128
 const paint=light.getContext('2d'),pool=paint.createRadialGradient(64,64,0,64,64,64)
 pool.addColorStop(0,'#ffca62d9');pool.addColorStop(1,'#ffc65900')
 paint.fillStyle=pool;paint.fillRect(0,0,128,128)
 const glow=place(lamp,new T.Mesh(new T.PlaneGeometry(1.96,1.96),new T.MeshBasicMaterial({map:new T.CanvasTexture(light),transparent:true,depthWrite:false,blending:T.AdditiveBlending})),.03,.018,-.3)
 glow.rotation.x=-Math.PI/2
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
 avatar.name="Aryan"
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

 // Each route uses its own strip of clear floor. Stagger the half turns so
 // at most one coworker is stopped at an endpoint at any instant.
 const crew=[
  // Blue plaid, tied-back hair and red earbuds at the tool bench.
  {look:'plaid',hair:0x805239,shirt:0x36517b,pants:0x373e47,skin:0xeab68b,
   route:[[14.37,5.18],[16.67,5.17],[18.53,4.81],[18.76,3.05]]},
  // Black jacket, green tee and round frames, carrying a tablet.
  {look:'glasses',hair:0x201b1a,shirt:0x243249,pants:0x484f5d,skin:0xc58658,
   route:[[11.69,5.62],[12.65,6.22],[14.47,7.56],[15.82,8.05]]},
  {look:'hood',hair:0x583421,shirt:0x354d75,pants:0xc39f76,skin:0xd99c6e,
   route:[[11.96,9.1],[13.91,8.99],[16,9.13]]},
  {look:'waves',hair:0xbe884c,shirt:0x869687,pants:0x91afc0,skin:0xf1bf9f,
   route:[[.72,7.64],[2.47,7.93],[4.43,7.73]]},
  {look:'olive',hair:0x201d21,shirt:0x797844,pants:0x6794b4,skin:0xe6a278,
   route:[[.72,10.68],[3.46,10.52],[5.48,10.26]]},
  {look:'cream',hair:0x261c1a,shirt:0xffeed1,pants:0x65704b,skin:0x975333,
   route:[[1.62,.95],[4.22,.97],[6.67,1.24],[7.87,1.11]]},
  {look:'copper',hair:0xa34d29,shirt:0xe4b78b,pants:0x30415a,skin:0xf1b48d,
   route:[[5.91,3.92],[7.97,3.91],[8.32,3.15],[8.32,1.94]]},
  // The two party hats are small silhouettes above the usual hairline.
  {look:'spiral',hair:0x271f20,shirt:0x586c8d,pants:0x243550,skin:0xc17b53,
   route:[[19.12,.75],[22.58,.55],[25.7,.62]]},
  {look:'holly',hair:0xb47a45,shirt:0x966348,pants:0x4a4741,skin:0xf0bfa1,
   route:[[15.33,6.29],[17.96,6.32],[19.84,5.65],[19.94,4.03]]},
  {look:'long',hair:0x36251f,shirt:0xc3ad97,pants:0x47454a,skin:0xb7784e,
   route:[[20.98,5.92],[21.12,3.95],[20.99,2.79],[24.62,2.78]]},
  {look:'swept',hair:0x603b25,shirt:0x854932,pants:0x426788,skin:0xe9b485,
   route:[[12.49,-7.41],[12.56,-9.78],[13.07,-10.93],[13.07,-11.87]]}
 ]
 function coworker({look,shirt,hair,pants,skin,route},index){
  const person=group(shell,0,0,0,.932),torso=group(person)
  person.name='Gradient coworker · '+look
  const leg=look==='cream'?.189:0,back=look==='cream'?.11:0
  const face=group(torso,0,1.58+leg+back,0)
  const beard=['copper','cream','long','spiral','hood'].includes(look)
  const tee=['cream','copper','olive'].includes(look)
  const tablet=look==='glasses',hood=look==='hood',brown=0x45291f
  const top=hood?shirt:hair
  box(torso,.56,.623+back,.35,shirt,0,1.012+leg+back/2,0,.115)
  oval(face,skin,0,0,0,.329,.342,.311)
  oval(face,top,0,.155,-.064,.364,.282,.348)
  for(const s of [-1,1]){
   oval(face,skin,s*.317,-.016,.004,.057,.079,.053)
   oval(face,ink,s*.125,.006,.286,.029,.039,.024)
   rod(face,[s*.068,.086,.297],[s*.165,.093,.273],.014,hair)
   rod(face,[0,-.119,.292],[s*.076,-.091,.288],.012,brown)
   if(beard)oval(face,hair,s*.244,-.101,.078,.072,.147,.111)
   if(tablet||look==='plaid')oval(face,tablet?wall:0xd73529,s*.361,-.006,.053,.034,.046,.034)
  }
  if(beard)oval(face,hair,0,-.201,.059,.272,.15,.215)
  if(look==='spiral'||tablet||look==='waves'){
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5
    oval(face,hair,.256*Math.sin(a),.226+.042*Math.sin(3*a),.231*Math.cos(a),.133,.142,.124)
   }
  }else if(look==='olive'){
   for(const s of [-1,1])oval(face,hair,s*.163,.222,.153,.21,.165,.191).rotation.z=.35*s
  }else if(look!=='cream'){
   oval(face,top,.039,.236,.121,.329,.167,.19).rotation.z=-.2
  }
  if(look==='waves'||look==='long'||look==='spiral'||hood){
   const length=hood||look==='spiral'?.267:.414
   oval(face,top,0,-.035,-.177,.36,length+.055,.221)
   for(const s of [-1,1]){
    oval(face,top,s*.306,-.03,-.018,.103,length,.185).rotation.z=s*.086
    if(look==='waves')for(let j=0;j<4;j++)oval(face,hair,s*(.298+.023*(j%2)),.17-j*.161,.024,.129,.148,.139)
   }
   if(hood||look==='spiral')oval(torso,shirt,0,1.224,-.156,.334,.212,.173)
  }
  if(look==='plaid'||look==='copper'){
   oval(face,hair,0,.084,-.398,.151,.152,.144)
   if(look==='plaid')oval(face,hair,0,-.089,-.454,.125,.218,.098).rotation.x=.32
  }
  if(['plaid','long','holly'].includes(look)){
   for(const side of [-1,1])for(let j=-1;j<=1;j++){
    box(torso,.029,.495,.012,ink,.146*j,1,.174*side)
    box(torso,.506,.022,.014,j?ink:wall,0,1+.165*j,.174*side)
   }
   box(torso,.175,.512,.013,look==='holly'?brown:wall,0,1,.186)
  }
  if(tablet){
   for(const s of [-1,1]){
    place(face,new T.Mesh(new T.TorusGeometry(.102,.014,5,16),mat(ink)),s*.134,.01,.303)
    box(face,.022,.03,.308,ink,s*.239,.017,.155)
   }
   box(face,.078,.021,.025,ink,0,.023,.315)
   box(torso,.208,.55,.021,0x357662,0,1,.174)
   const pad=group(torso,0,1.035,.46)
   pad.rotation.x=-.58
   box(pad,.589,.387,.038,ink,0,0,0,.016)
   box(pad,.517,.311,.013,0x7198b3,0,0,-.022)
  }
  if(look==='spiral'||look==='holly'){
   cyl(face,.368,.146,wall,0,.292,0)
   if(look==='spiral'){
    const points=[]
    for(let j=0;j<=44;j++){
     const f=j/44,a=f*Math.PI*6,r=.288-.211*f
     points.push(new T.Vector3(r*Math.cos(a),.368+.45*f,r*Math.sin(a)))
    }
    place(face,new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),45,.031,5),mat(0xe12f37)))
    ball(face,.089,wall,.073,.823,0)
   }else{
    place(face,new T.Mesh(new T.ConeGeometry(.325,.418,14),mat(0x246e53)),0,.556,0)
    ball(face,.085,wall,0,.761,0)
    for(let j=0;j<8;j++)ball(face,.047,[0xd03828,0xf4be32,0x3696de][j%3],.354*Math.cos(j*.785),.295,.354*Math.sin(j*.785))
   }
  }
  const limbs=[-1,1].map(s=>{
   const hip=group(torso,s*.135,.75+leg,0),arm=group(torso,s*.33,1.21+leg+back,0)
   box(hip,.212,.64+leg,.233,leg?skin:pants,0,-.318-leg/2,0,.05)
   if(look==='cream')box(hip,.233,.432,.266,pants,0,-.18,0,.043)
   box(hip,.234,.137,.329,tee||look==='waves'?wall:ink,0,-.678-leg,.042,.044)
   cyl(arm,.106,tee?.232:.465,shirt,0,tee?-.087:-.203,0)
   if(tee)cyl(arm,.082,.239+back,skin,0,-.317-back/2,0)
   if(look==='spiral')for(let j=-1;j<=1;j++)box(arm,.016,.402,.021,wall,s*.096,-.204,j*.043)
   oval(arm,skin,0,-.477-back,.017,.082,.094,.079)
   return {hip,arm,s}
  })
  // Each run takes 4.65 seconds, followed by a short turn to face back.
  // The distances vary, so strides and speeds stay individual.
  const distance=route.slice(1).reduce((d,[x,z],j)=>d+Math.hypot(x-route[j][0],z-route[j][1]),0)
  const path=route.concat(route.slice(1,-1).reverse())
  for(const j of [0,route.length-1]){
   const [x,z]=path[j],[nx,nz]=path[j+1]||path[0]
   path[j]=[x,z,Math.atan2(nx-x,nz-z),.41]
  }
  walk(person,torso,limbs,path,{speed:distance/4.65,offset:3.2+((index*7+3)%11)*.46+(index%2)*5.06,
   carrying:tablet,task:()=>0})
 }
 crew.forEach(coworker)
 callbacks.push(t=>{
  for(let k=0;k<count;k++){
   const f=(k*.618+t*.26)%1,a=k*2.1739+t+f*1.26+Math.sin(k*56.1),r=.12+(.64+.48*Math.cos(k*45.71))*f
   position.setXYZ(k,Math.sin(a)*r,1.42+2.44*f,.76+Math.cos(a)*r*.46)
  }
  position.needsUpdate=true
 })
 return {avatar,demo,shell}
}

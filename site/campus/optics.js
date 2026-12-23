// Keysight optics miniatures. The guarded round machine follows the supplied
// photo. The smaller CNC machine and both motion cycles are illustrative.
function opticsLab(T,factory,group,bench,callbacks,linkModel){
 const {box,cyl,mat}=kit(T)
 const cream=mat(0xece7d6,.12,.49), navy=0x243953, ink=0x212a32
 const alloy=mat(0xbcc6cb,.67,.32), pane=mat(0x95c9de,.04,.19,.17)
 const glass=mat(0x80c8d8,.36,.14), yellow=0xf8be36
 function station(name,x,z,angle=0){
  const g=group(factory,x,0,z,1,angle)
  g.name=name
  if(linkModel){
   linkModel(g,1,'Keysight')
   g.userData.project.name='Keysight · '+name
  }
  return g
 }
 // Faceted guard footprint with rounded circular lap and three glass carriers.
 const lap=station('Single-sided continuous polishing',-2.11,3.08,.08)
 // Seat the turntable at the standing operator’s waist.
 lap.scale.y=.815
 const disk=(p,r,h,c,x,y,z)=> {
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,72),c.isMaterial?c:mat(c))
  mesh.position.set(x,y,z); p.add(mesh);return mesh
 }
 box(lap,1.95,.77,1.83,cream,0,.475,0,.047)
 for(const s of [-1,1])for(const t of [-1,1])cyl(lap,.099,.096,yellow,s*.848,.052,t*.779)
 for(let i=0;i<4;i++)box(lap,.446,.026,.023,alloy,.46,.36+i*.068,.92)
 const edge=1.22, corner=.478
 const outline=[[-corner,edge],[corner,edge],[edge,corner],[edge,-corner],[corner,-edge],[-corner,-edge],[-edge,-corner],[-edge,corner]]
 const base=new T.Mesh(new T.CylinderGeometry(1.32,1.32,.299,8),cream)
 base.rotation.y=Math.PI/8;base.position.y=.98;lap.add(base)
 disk(lap,1.144,.08,alloy,0,1.16,0)
 const turn=group(lap,0,1.2,0)
 disk(turn,1.078,.062,ink,0,.031,0)
 for(let i=0;i<16;i++){
  const angle=i*Math.PI/8
  box(turn,.194,.007,.019,0x6a747d,.953*Math.cos(angle),.064,.953*Math.sin(angle)).rotation.y=-angle
 }
 const carriers=[]
 for(let i=0;i<3;i++){
  const a=i*2*Math.PI/3+.48
  const head=group(lap,.62*Math.cos(a),1.267,.62*Math.sin(a))
  disk(head,.367,.046,alloy,0,.023,0)
  disk(head,.317,.019,0x536573,0,.05,0)
  box(head,.434,.065,.283,glass,0,.092,0,.025)
  box(head,.317,.005,.024,0xdffaff,.018,.126,.064)
  carriers.push(head)
 }
 for(let i=0;i<8;i++){
  const [x,z]=outline[i],[u,v]=outline[(i+1)%8]
  const side=group(lap,(x+u)/2,0,(z+v)/2,1,Math.atan2(z-v,u-x))
  const span=Math.hypot(u-x,v-z)
  box(side,span,1.641,.016,pane,0,1.953,0)
  box(side,span+.02,.058,.064,alloy,0,2.801,0)
  box(lap,.039,1.69,.039,alloy,x,1.972,z)
 }
 box(lap,.32,1.17,.468,cream,0,1.743,-.944,.035)
 box(lap,.336,.259,1.18,cream,0,2.21,-.464,.035)
 cyl(lap,.105,.623,alloy,0,1.855,0)
 disk(lap,.167,.268,cream,0,1.49,0)
 cyl(lap,.072,.054,yellow,0,.986,1.245,'z')
 cyl(lap,.049,.072,0xb72722,0,.986,1.28,'z')
 // Enclosed CNC glass station, with the top open for the map camera.
 const cnc=station('CNC glass polishing',-3.24,.12,.08)
 box(cnc,2.24,.82,1.81,cream,0,.468,0,.055)
 box(cnc,2.27,.179,1.84,navy,0,.802,0,.021)
 box(cnc,2.14,1.39,.164,cream,0,1.565,-.811,.036)
 box(cnc,1.97,.078,1.41,alloy,0,.923,0)
 box(cnc,1.32,.101,.941,0x916e41,0,1.01,.056,.038)
 box(cnc,1.31,.068,.932,glass,0,1.094,.056,.038)
 for(const side of [-1,1]){
  box(cnc,.158,1.404,.347,cream,side*1.027,1.57,-.664)
  box(cnc,.046,1.34,1.398,pane,side*1.086,1.556,.18)
  box(cnc,.102,.103,1.77,alloy,side*1.022,2.221,0)
  box(cnc,.076,1.4,.076,cream,side*1.054,1.569,.86)
  box(cnc,1.032,1.31,.018,pane,side*.525,1.56,.883)
  box(cnc,.035,.355,.054,ink,side*.058,1.501,.906)
 }
 box(cnc,2.21,.109,.12,cream,0,2.214,.854)
 const rail=group(cnc,0,0,0)
 box(rail,2.074,.151,.162,alloy,0,2.108,0,.019)
 const carriage=group(rail)
 box(carriage,.44,.38,.354,navy,0,1.97,0,.03)
 cyl(carriage,.127,.509,alloy,0,1.543,0)
 disk(carriage,.206,.123,cream,0,1.223,0)
 const pad=group(carriage,0,1.147,0)
 disk(pad,.199,.035,0x374d57,0,0,0)
 box(pad,.087,.015,.025,yellow,.149,.019,0)
 box(cnc,.435,.298,.108,ink,.75,.481,.927,.026)
 box(cnc,.349,.213,.016,0x80cee0,.75,.483,.989)
 cyl(cnc,.023,.201,ink,-.91,2.357,-.683)
 cyl(cnc,.051,.145,0x43bf8b,-.91,2.52,-.683)
 // The monitor is a surface-map illustration, not recorded measurement data.
 const test=station('Optical inspection',-1.29,.055,.25)
 const deck=bench(test,0,0,1.18,1.78,alloy,.95)
 box(deck,.105,.65,.1,ink,0,.337,-.56)
 box(deck,1.198,.746,.082,ink,0,.797,-.56,.032)
 const face=document.createElement('canvas');face.width=256;face.height=144
 const ctx=face.getContext('2d')
 ctx.fillStyle='#edeeee';ctx.fillRect(0,0,256,144)
 const map=ctx.createRadialGradient(105,84,12,105,84,94)
 ;['#ee3220','#ff9d00','#fbec00','#00a969','#184894'].forEach((c,i)=>map.addColorStop(i/4,c))
 ctx.fillStyle=map;ctx.fillRect(14,21,175,109)
 ctx.fillStyle='#2a3945';ctx.fillRect(0,0,256,12)
 for(let j=0;j<6;j++)ctx.fillRect(201,26+15*j,39,4)
 const tex=new T.CanvasTexture(face);tex.colorSpace=T.SRGBColorSpace
 const view=new T.Mesh(new T.PlaneGeometry(1.118,.666),new T.MeshBasicMaterial({map:tex}))
 view.position.set(0,.797,-.514);deck.add(view)
 box(deck,.99,.101,.83,ink,0,.053,.316,.035)
 for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)
  box(deck,.254,.098,.207,j?glass:alloy,i*.307,.146,.149+j*.318,.015)
 callbacks.push(t=>{
  turn.rotation.y=t*.69
  carriers.forEach((g,i)=>g.rotation.y=i*2-t*.43)
  carriage.position.x=.437*Math.sin(t*1.64)
  rail.position.z=.056+.245*Math.sin(t*.41)
  pad.rotation.y=t*6
 })
}

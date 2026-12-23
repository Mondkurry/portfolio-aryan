// Metres in the uploaded floor plan. The entrance is at the bottom of
// the drawing. Depth runs up the drawing toward the glazed robot cell.
function fitShop(T,room,group,bench,steel,ink,wall,callbacks){
 const {box,rod,cyl,mat}=kit(T)
 const red=0xbf3d32,gray=0x687783,blue=0x2a5270, brass=0xf1b43d
 const block=(x,y,d,w,h,l,c)=>box(room,w,h,l,c,x,y,-d,.012)
 const glass=mat(0x92c9e6,.04,.16,.095)
 // The walls nearest the viewer are cut at sill height.
 block(2.68,-.046,10.8,5.36,.09,21.6,0xc6c7c5)
 block(.04,.13,10.8,.08,.26,21.6,wall)
 block(5.31,1.59,10.8,.1,3.18,21.6,wall)
 block(5.31,3.2,10.8,.16,.09,21.6,ink)
 for(const d of [0,2.1,8.6,15.1,21.5]){
  block(5.19,1.65,d,.2,3.3,.2,ink)
  block(.12,.25,d,.2,.5,.2,ink)
 }
 cyl(room,.154,20.97,steel,4.94,2.96,-10.87,'z')
 for(let j=0;j<16;j++)cyl(room,.165,.041,gray,4.94,2.96,-(j*1.34+.86),'z')
 for(const d of [4.6,10.3,16.8]){
  for(const s of [-1,1])rod(room,[5.19,3.16,-d+s*1.41],[3.68,3.16,-d+s*1.41],.025,gray)
  block(3.68,3.16,d,.128,.089,3.2,0xf8faff)
 }
 block(2.68,.222,21.55,5.32,.45,.1,wall)
 block(2.68,1.951,21.55,5.27,3.01,.04,glass)
 for(let i=0;i<=6;i++)block(.068+i*.87,1.952,21.55,.044,3.024,.052,ink)
 for(const y of [.45,2.83,3.46])block(2.68,y,21.55,5.35,.045,.073,ink)
 // One clear aisle from the entrance to the cell. Keep floor markings
 // subtle, leaving the coloured annotations and services off the map.
 block(2.336,.005,8.64,1.26,.012,17.28,0x989c9b)
 for(const x of [1.71,2.96])block(x,.015,8.64,.044,.013,17.28,brass)
 for(const x of [1.65,3.05])block(x,1.25,0,.083,2.5,.13,ink)
 block(2.35,2.53,0,1.5,.095,.13,ink)
 for(const [x,w] of [[.8,1.62],[4.18,2.25]])block(x,.326,0,w,.65,.11,wall)
 block(3.12,1.14,.588,.069,2.28,1.14,0xe2e5e6)
 block(3.045,1.04,1.022,.12,.059,.21,steel)
 // Stock bars, cut-off saws and band saw at the entrance.
 for(const d of [2.91,4.09])block(.85,.47,d,1.39,.94,.084,blue)
 for(let j=0;j<4;j++){
  block(.85,.134+j*.253,3.5,1.34,.059,1.17,gray)
  for(const x of [.37,.633,.891,1.196])cyl(room,.084,1.43,j%2?steel:ink,x,.251+j*.253,-3.5,'z')
 }
 const saw=bench(room,4.86,-1.19,.57,1.23,blue,.53)
 box(saw,.34,.31,1.22,blue,0,.25,0).rotation.x=.19
 for(const z of [-.45,.45])cyl(saw,.146,.36,gray,0,.25-z*.19,z,'x')
 const cuts=bench(room,4.83,-3.47,.74,1.56,0xb9936c,.89)
 for(const z of [-.392,.392]){
  box(cuts,.64,.056,.5,steel,0,.028,z)
  rod(cuts,[.29,.06,z],[-.041,.378,z],.043,gray)
  cyl(cuts,.213,.058,steel,-.041,.339,z,'z')
  box(cuts,.41,.13,.14,red,-.041,.474,z,.04)
 }
 // Service alcove opposite the empty 120 x 60 in parking place.
 block(4.565,1.14,4.39,1.46,2.28,.09,wall)
 block(4.565,1.14,6.765,1.46,2.28,.09,wall)
 for(const d of [4.61,6.26])block(3.84,1.14,d,.096,2.28,d>5?.99:.46,wall)
 for(const x of [.12,1.6])block(x,.018,5.94,.047,.016,3.05,brass)
 for(const d of [4.44,7.44])block(.86,.018,d,1.52,.016,.047,brass)
 // Lathe, KTM mill, then Haas, all reached from the aisle.
 const lathe=bench(room,3.666,-8.1,1.014,2.497,blue,.78)
 for(const x of [-.24,.24])box(lathe,.093,.13,2.38,steel,x,.09,0)
 box(lathe,.96,.63,.47,gray,0,.356,-.93,.05)
 cyl(lathe,.235,.2,steel,0,.42,-.606,'z')
 cyl(lathe,.057,1.44,steel,0,.42,.214,'z')
 box(lathe,.59,.399,.303,gray,0,.3,.977)
 box(lathe,.735,.205,.418,ink,0,.235,.333)
 cyl(lathe,.128,.115,red,-.44,.2,.326,'x')
 const mill=group(room,4.183,0,-10.68)
 box(mill,1.66,.224,2.25,ink,0,.118,0)
 box(mill,.61,2.08,.681,gray,.458,1.12,0,.06)
 box(mill,.937,.794,1.058,blue,-.217,.603,0,.067)
 box(mill,.589,.173,1.947,steel,-.461,1.068,0)
 for(const x of [-.6,-.47,-.34])box(mill,.035,.021,1.91,ink,x,1.156,0)
 box(mill,1.4,.294,.377,gray,-.074,2.072,0,.057)
 cyl(mill,.229,.64,blue,-.486,2.132,0)
 cyl(mill,.092,.48,steel,-.486,1.635,0)
 for(const s of [-1,1])cyl(mill,.154,.081,red,-.47,1.042,s*1.049,'z')
 const cnc=group(room,4.145,0,-13.574,.968,-Math.PI/2)
 const part=(x,y,z,w,h,d,c,r=.012)=>box(cnc,w,h,d,c,x,y,z,r)
 part(0,.34,0,3.15,.68,2.15,ink,.044)
 part(0,1.385,0,3.17,1.77,2.09,wall,.045)
 part(-.22,2.42,-.37,2.03,1.27,1.26,gray,.05)
 part(-.219,2.57,.264,1.83,.85,.034,ink)
 for(const s of [-1,1]){
  part(s*.514,1.406,1.074,1.018,1.68,.087,ink)
  part(s*.514,1.507,1.123,.836,1.12,.013,0x3f5962)
  part(s*.114,1.392,1.224,.042,.66,.056,steel)
  for(let j=0;j<2;j++)part(s*.114,1.103+j*.586,1.167,.04,.046,.131,steel)
 }
 part(-1.291,2,1.064,.46,.23,.042,0xac332c)
 part(1.34,1.383,1.171,.589,1.12,.264,ink)
 part(1.34,1.645,1.31,.46,.397,.041,0x7ab1cd)
 for(let i=0;i<5;i++)part(1.316,1.356-.066*i,1.314,.392,.032,.033,steel)
 cyl(cnc,.059,.05,0xcf311d,1.47,.956,1.321,'z')
 cyl(cnc,.057,.245,0x39cf80,1.298,2.397,.586)
 block(2.34,.028,13.57,1.173,.023,3.01,0x505659)
 for(let i=0;i<7;i++)block(1.84+.163*i,.043,13.57,.026,.01,2.93,gray)
 // Opposite the mills, the router, finishing station and tooling cabinet.
 const router=bench(room,.881,-10.89,1.52,1.5,gray,.82)
 for(let i=-4;i<=4;i++)box(router,.117,.041,1.37,0xcdad85,i*.141,.02,0)
 for(const s of [-1,1]){
  box(router,.103,.136,1.46,steel,s*.704,.099,0)
  box(router,.103,.42,.18,ink,s*.704,.28,-.27)
 }
 box(router,1.54,.164,.184,steel,0,.432,-.27)
 cyl(router,.087,.407,gray,.2,.345,-.19)
 cyl(router,.024,.101,ink,.2,.095,-.19)
 cyl(room,.267,.57,wall,.62,.33,-9.62)
 cyl(room,.279,.167,ink,.62,.646,-9.62)
 const finish=bench(room,.87,-12.74,1.49,1.54,0xc2a284,.89)
 cyl(finish,.052,.89,steel,.35,.445,-.391)
 box(finish,.62,.203,.275,blue,.15,.84,-.391,.04)
 cyl(finish,.059,.264,steel,-.077,.637,-.391)
 box(finish,.376,.039,.35,gray,-.03,.337,-.391)
 box(finish,.427,.37,.41,red,.21,.185,.327,.038)
 box(finish,.168,.396,.44,ink,0,.223,.327,.043)
 const chest=bench(room,.646,-14.65,.84,1.41,steel,.96)
 box(chest,.754,.812,1.39,red,0,-.465,0)
 for(let i=0;i<5;i++)box(chest,.045,.033,1.14,steel,-.385,-.162-i*.135,0)
 for(let i=0;i<5;i++)cyl(chest,.074,.193,gray,0,.095,i*.225-.45)
 // Air compressor, then the brake in the narrow strip by the bay glazing.
 const compressor=group(room,4.394,0,-16.65)
 cyl(compressor,.397,1.223,blue,0,.49,0,'x')
 for(const s of [-1,1])box(compressor,.121,.21,.73,ink,s*.43,.121,0)
 box(compressor,.71,.353,.517,ink,0,1.022,0,.043)
 cyl(compressor,.13,.11,wall,-.291,1.101,.273,'z')
 const brake=group(room,4.73,0,-19.37)
 for(const s of [-1,1])box(brake,.51,1.15,.093,gray,0,.58,s*.95)
 box(brake,.72,.16,2.11,steel,0,1.06,0)
 box(brake,.22,.28,2.07,blue,0,1.28,0)
 for(let i=0;i<12;i++)box(brake,.22,.19,.148,steel,-.16,1.211,i*.161-.88)
 for(const s of [-1,1])rod(brake,[-.25,1,s*.91],[-.44,1.73,s*.91],.03,ink)
 // Yaskawa arm beside the brake. Stylized proportions, no tooling assumed.
 const paint=mat(0x0076c7,.29,.31),dark=mat(0x174172,.34,.38)
 const arm=group(room,2.21,0,-19.31,1,-.35)
 box(room,.98,.12,.92,ink,2.21,.06,-19.31,.035)
 cyl(arm,.374,.36,paint,0,.28,0)
 cyl(arm,.38,.066,dark,0,.467,0)
 box(arm,.54,.45,.46,paint,-.05,.65,0,.076)
 function bearing(x,y,r){
  cyl(arm,r,.49,paint,x,y,0,'z')
  cyl(arm,r*.77,.042,dark,x,y,.25,'z')
  cyl(arm,r*.53,.036,steel,x,y,.275,'z')
 }
 function casting(x,y,u,v,w,d){
  const body=box(arm,Math.hypot(u-x,v-y),w,d,paint,(x+u)/2,(y+v)/2,0,.064)
  body.rotation.z=Math.atan2(v-y,u-x)
 }
 casting(0,.78,-.31,1.98,.355,.352)
 bearing(0,.78,.246)
 const forearmStart=arm.children.length
 casting(-.54,1.98,.58,1.82,.271,.32)
 bearing(-.31,1.98,.207)
 rod(arm,[.5,1.83,0],[.92,1.76,0],.114,paint)
 cyl(arm,.14,.267,paint,.92,1.76,0,'z')
 rod(arm,[.92,1.76,0],[1.02,1.47,0],.093,dark)
 rod(arm,[1.02,1.47,0],[1.04,1.412,0],.103,steel)
 const links=arm.children.slice(forearmStart)
 const elbow=group(arm,-.31,1.98,0)
 links.forEach(part=>elbow.attach(part))
 callbacks.push(t=>{
  // Slow demonstration sweep, with a hold at each end.
  const sweep=Math.cos(t*.68)
  arm.rotation.y=Math.PI-.12+.66*Math.tanh(2*sweep)
  elbow.rotation.z=-.14+.38*Math.sin(t*1.36)
 })
 // Fine wire panels with contrasting corner posts.
 const mesh=new T.LineBasicMaterial({color:ink,transparent:true,opacity:.24})
 function fence(x,z,len,yaw){
  const frame=group(room,x,0,z,1,yaw),points=[]
  for(const y of [.14,1.78])box(frame,len,.036,.038,ink,len/2,y,0)
  for(let x=.09;x<len;x+=.09)points.push(x,.14,0,x,1.78,0)
  for(let y=.23;y<1.78;y+=.09)points.push(0,y,0,len,y,0)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  frame.add(new T.LineSegments(g,mesh))
  box(frame,.069,1.85,.069,0xf3b321,0,.925,0)
 }
 // 4 m square enclosed work cell at the window end.
 block(2.21,.012,19.31,4,.02,4,0xaebac0)
 fence(.21,-17.31,4,0)
 fence(4.21,-17.31,4,Math.PI/2)
 fence(4.21,-21.31,4,Math.PI)
 fence(.21,-21.31,4,-Math.PI/2)
}

// Makebox camp kit. Front is +Z, shoulder axis is Z.
window.buildModel=T=>{
 const {mat,box,ball,cyl}=kit(T),root=new T.Group(),pi=Math.PI
 const shell=mat(0x27292e,.13,.41),edge=mat(0x41454b,.19,.39),black=mat(0x101114),steel=mat(0xbfc3c6,.8,.3),blue=mat(0x30599a,.18,.38)
 const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
 const mesh=(p,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);p.add(o);o.position.set(x,y,z);return o}
 function oval(p,x,y,z,w,h,d,m=shell){const o=ball(p,1,m,x,y,z);o.scale.set(w,h,d);return o}
 function disc(p,x,y,z,r,h,m){return cyl(p,r,h,m,x,y,z,'z',48)}
 function screw(p,x,y,z,r){
  oval(p,x,y,z,r,r,r*.6,steel)
  for(const a of [0,pi/2])box(p,r*1.15,r*.23,r*.16,black,x,y,z+.54*r).rotation.z=a+.22
 }
 function bar(p,x,y,z,w,h,d,m){
  const o=box(p,w,h,d,m,x,y,z,Math.min(h,d)*.32)
  return o
 }
 const legs=group(root),front=group(root),back=group(root),head=group(root)
 cyl(legs,.96,.056,shell,0,.03,0,'y',96).scale.z=.60
 for(const s of [-1,1]){
  box(legs,.39,.102,.47,shell,s*.4,.109,0,.046)
  oval(legs,s*.4,.173,0,.188,.178,.225)
  cyl(legs,.096,.83,shell,s*.4,.647,0)
 }
 // Tapered shell. The front is a removable visualization section.
 const face=shell.clone()
 const W=.834,Y=1.71,Hull=.96,D=.514,taper=.085
 // Backing ribs follow the interior rather than extending past the hull.
 const internals=group(back);internals.name='Enclosed hardware'
 function support(p,w,h,frontZ,x,y){
  const rib=box(p,w,h,.2,shell,x,y,frontZ-.1,.014)
  rib.geometry=rib.geometry.clone()
  const positions=rib.geometry.attributes.position
  rib.updateWorldMatrix(true,false)
  for(let i=0;i<positions.count;i++){
   const pt=new T.Vector3().fromBufferAttribute(positions,i).applyMatrix4(rib.matrixWorld)
   const v=(pt.y-Y)/Hull,u=pt.x/(W*(1+taper*v))
   const rear=-D*Math.sqrt(Math.max(0,1-u*u-v*v))+.012
   const depth=(.1-positions.getZ(i))/.2
   positions.setZ(i,.1-depth*(pt.z+depth*.2-rear))
  }
  rib.geometry.computeVertexNormals()
 }
 function half(p,phi,m){
  const geo=new T.SphereGeometry(1,80,64,phi,pi)
  const a=geo.attributes.position
  for(let i=0;i<a.count;i++){
   const y=a.getY(i)
   a.setXYZ(i,W*a.getX(i)*(1+taper*y),Hull*y,D*a.getZ(i))
  }
  geo.computeVertexNormals();m.side=T.DoubleSide
  mesh(p,geo,m,0,Y,0)
 }
 half(back,pi,shell.clone());half(front,0,face)
 let rim=[]
 for(let i=0;i<112;i++){
  const a=2*pi*i/112
  rim.push(new T.Vector3((W-.015)*Math.cos(a)*(1+taper*Math.sin(a)),Y+(Hull-.015)*Math.sin(a),0))
 }
 mesh(back,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),150,.022,16,true),edge)
 support(internals,1.08,.086,.025,0,1.162)
 cyl(head,.224,.204,shell,0,2.548,0)
 // Flatten the cap and underside of the sensor enclosure.
 const dome=new T.SphereGeometry(1,96,64),v=dome.attributes.position
 for(let i=0;i<v.count;i++){
  const y=v.getY(i),scale=Math.sqrt(1+.55*y*y)*(1-.055*y)
  v.setXYZ(i,.677*v.getX(i)*scale,.471*y,.465*v.getZ(i)*scale)
 }
 dome.computeVertexNormals();mesh(head,dome,shell,0,2.925,0)
 for(const s of [-1,1]){
  let x=s*.221,y=2.948
  disc(head,x,y,.414,.146,.127,black)
  disc(head,x,y,.473,.124,.04,steel)
  disc(head,x,y,.494,.103,.009,black)
  mesh(head,new T.TorusGeometry(.114,.012,14,64),steel,x,y,.495)
  for(let i=-4;i<=4;i++){
   const l=2*Math.sqrt(.096**2-(i*.02)**2)
   box(head,l,.004,.003,edge,x,y+.02*i,.468)
  }
 }
 const led=mat(0xd91219,.05,.26)
 led.emissive.set(0xff0612)
 disc(front,0,1.973,.493,.076,.036,black.clone())
 oval(front,0,1.973,.522,.056,.056,.068,led)
 const glow=new T.PointLight(0xff0a12,0,.39,1.4)
 glow.position.set(0,1.973,.594);front.add(glow)
 // Sloped board shelf, USB port to viewer's left.
 const shelf=group(internals,-.13,2.065,-.069);shelf.rotation.z=-.247
 support(shelf,.83,.337,0,0,0)
 box(shelf,.764,.275,.033,mat(0x14565a),0,0,.018,.008)
 box(shelf,.148,.127,.086,steel,-.329,0,.073,.01)
 box(shelf,.091,.09,.067,black,-.36,0,.073)
 box(shelf,.136,.136,.029,black,-.094,0,.051,.004).rotation.z=.785
 for(const s of [-1,1])for(let i=0;i<15;i++){
  const x=-.343+i*.049
  disc(shelf,x,.115*s,.037,.016,.008,steel)
  disc(shelf,x,.115*s,.042,.01,.006,black)
 }
 for(let i=-1;i<=1;i++){
  box(shelf,.052,.02,.014,steel,.149,.055*i,.048)
  for(let x of [.277,.322])box(shelf,.036,.036,.052,black,x,i*.047,.063)
 }
 box(shelf,.059,.062,.024,steel,.055,0,.051)
 // Two separated seats leave the space below the servo clear.
 const motor=group(internals,.12,1.468,-.109)
 for(let x of [-.301,.145]){
  support(internals,x<0?.184:.154,.267,-.10,.12+x,1.448)
  box(internals,.151,.035,.147,edge,.12+x,1.33,-.084,.008)
 }
 box(motor,.353,.193,.224,blue,-.079,0,.027,.014)
 box(motor,.38,.198,.058,blue,-.079,0,.148,.009)
 box(motor,.105,.17,.026,blue,-.19,0,.183,.007)
 for(let x of [-.301,.145])box(motor,.093,.172,.041,blue,x,0,.031,.007)
 const screws=group(motor)
 for(let x of [-.301,.145])screw(screws,x,0,.061,.031)
 disc(motor,0,0,.184,.09,.066,blue)
 const horn=group(motor,0,0,.225)
 bar(horn,.114,0,0,.253,.058,.035,steel)
 disc(horn,0,0,0,.055,.042,steel)
 screw(horn,0,0,.021,.034)
 for(let i=1;i<=5;i++)disc(horn,.046+i*.031,0,.019,.009,.007,black)
 const coupler=group(internals),arm=group(root,.823,2.06,0)
 const L=.465,H=.23
 bar(coupler,L/2,0,0,L,.079,.047,edge)
 for(const x of [0,L]){disc(coupler,x,0,0,.045,.049,edge);screw(coupler,x,0,.028,.028)}
 const lever=group(arm,0,0,.105)
 bar(lever,-.134,-.13,0,.39,.098,.052,shell).rotation.z=.77
 for(const s of [-1,1]){
  const side=s>0?arm:group(root,-.823,2.06,0)
  disc(root,s*.823,2.06,0,.134,.295,shell)
  disc(side,0,0,.159,.11,.085,edge)
  screw(side,0,0,.204,.064)
  const curve=new T.CubicBezierCurve3(new T.Vector3(),new T.Vector3(.268*s,.09*s,0),new T.Vector3(.461*s,.43*s,0),new T.Vector3(.525*s,.716*s,0))
  mesh(side,new T.TubeGeometry(curve,56,.072,24),shell)
  // Flared palm follows the tangent of the bent arm.
  const hand=group(side,s*.525,s*.716,0);hand.rotation.z=-.218
  if(s<0)hand.rotation.x=pi
  const profile=[[.072,-.059],[.073,0],[.081,.045],[.112,.097],[.153,.126],[.162,.149],[.153,.176],[.113,.2],[.065,.209],[0,.211]]
  mesh(hand,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),shell).scale.z=.78
 }
 // Two-circle solution holds both link lengths constant as the shoulder moves.
 function pose(a){
  arm.rotation.z=a
  const x=.823-.268*Math.cos(a)+.26*Math.sin(a),y=2.06-.268*Math.sin(a)-.26*Math.cos(a)
  const dx=x-.12,dy=y-1.468,d=Math.hypot(dx,dy)
  const b=Math.atan2(dy,dx)-Math.acos((H*H+d*d-L*L)/(2*H*d))
  horn.rotation.z=b
  const px=.12+H*Math.cos(b),py=1.468+H*Math.sin(b)
  coupler.position.set(px,py,.162)
  coupler.rotation.z=Math.atan2(y-py,x-px)
 }
 let mode=0
 const model={root,duration:7,startTimes:[0,1.4],modes:['Kit','Cutaway'],
  view:[.38,.29,1],tight:1.12,
  select(i){mode=i},
  setTime(t){
   const ramp=(a,b)=>T.MathUtils.smootherstep(t,a,b)
   const open=mode===1?ramp(.2,1.35)*(1-ramp(5.9,7)):0
   const active=ramp(1.38,1.82)*(1-ramp(5.41,5.87))
   front.position.z=.29*open;front.visible=open<.999
   front.traverse(o=>{if(o.isMesh){o.material.transparent=open>0;o.material.opacity=1-open;o.material.depthWrite=!open}})
   led.emissiveIntensity=.38+active*1.18;glow.intensity=(1-open)*(.01+.105*active)
   pose(-active*(.25-.25*Math.cos(4.55*(t-1.4))))
  }}
 model.select(0);model.setTime(0);return model
}

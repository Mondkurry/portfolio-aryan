// Competition configuration. X across, Y up, +Z toward intake.
window.buildModel=function(T){
 const {mat,box,cyl,rod}=kit(T),root=new T.Group(),base=new T.Group(),lift=new T.Group(),intake=new T.Group()
 root.add(base,lift);lift.add(intake)
 const aluminum=mat(0xbec4cb,.74,.29), steel=mat(0x75787f,.74,.31),rubber=mat(0x19191c,.05,.61),red=mat(0xb4111d),blue=mat(0x1729a0,.02,.77),milk=mat(0xedece7)
 function beam(p,a,b,w=.096){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a))
   const m=box(p,w,v.length(),w,aluminum,...a,.008)
   m.position.addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 function wire(p,points,r,m){
   const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
   p.add(new T.Mesh(new T.TubeGeometry(curve,60,r,14),m))
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.fillStyle='white';ctx.font='900 265px Arial';ctx.fillText('840',256,222)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const number=new T.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false})
 function decal(x,z,yaw,w){
   const m=new T.Mesh(new T.PlaneGeometry(w,.35),number);m.position.set(x,.354,z);m.rotation.y=yaw;base.add(m)
 }
 box(base,2.38,.13,2.42,steel,0,.242,0,.022)
 for(let s of [-1,1]){
   for(let z of [-.89,0,.89]){
     cyl(base,.198,.128,rubber,s*1.133,.198,z,'x')
     cyl(base,.136,.132,aluminum,s*1.133,.198,z,'x')
   }
   box(base,.202,.381,2.77,blue,s*1.323,.354,0,.045)
   box(base,.812,.381,.248,blue,s*.827,.354,1.294,.046)
   decal(s*1.426,0,s*Math.PI/2,.74);decal(s*.827,1.422,0,.667)
   box(base,.118,.17,2.394,aluminum,s*1.118,.34,0,.011)
   beam(base,[s*.514,.393,-1.14],[s*.514,3.2,.24],.088)
   box(base,.141,2.94,.144,aluminum,s*.516,1.812,.22,.009)
   box(base,.071,2.85,.077,steel,s*.421,1.81,.31,.007)
   for(let i=0;i<21;i++)cyl(base,.017,.01,rubber,s*.526,.595+i*.124,.295,'z',20)
   box(lift,.066,2.706,.09,aluminum,s*.342,1.713,.365,.004)
   cyl(lift,.048,2.642,rubber,s*.414,1.705,.381)
   beam(intake,[s*.227,.36,1.147],[s*.227,1.5,.712],.087)
   beam(intake,[s*.23,.378,1.135],[s*.33,.4,.352])
   beam(intake,[s*.23,1.27,.787],[s*.33,1.27,.352])
   box(base,.089,.932,.751,red,s*.796,.788,-.395,.016)
   cyl(base,.089,.741,rubber,s*.919,1.014,-.317)
   cyl(base,.026,1.23,aluminum,s*.919,.943,-.317)
   wire(base,[[s*.916,1.37,-.317],[s*.916,1.47,-.627],[s*.843,.47,-.85]],.012,milk)
   for(let i=0;i<3;i++)wire(base,[[s*(.08+i*.09),.36,.237],[s*(.098+i*.064),.926+i*.187,.118],[s*.447,.422,-.516]],.013,i%2?red:rubber)
 }
 box(base,2.53,.381,.21,blue,0,.354,-1.285,.04);decal(0,-1.394,Math.PI,.77)
 box(base,1.228,.104,.216,aluminum,0,3.239,.231,.008)
 box(base,2.23,.129,.109,aluminum,0,.301,1.204,.012)
 cyl(base,.025,2.64,rubber,0,1.862,.354)
 box(base,.201,.169,.131,0xef6200,0,2.846,.362,.01)
 // Front annulus is a distinct observed assembly. Its construction is approximate.
 const annulus=new T.Group();intake.add(annulus);annulus.position.set(0,1.49,1.014);annulus.rotation.x=.209
 function ring(r1,r2,d,z,m){
   const shape=new T.Shape();shape.absarc(0,0,r2,0,2*Math.PI,false)
   const hole=new T.Path();hole.absarc(0,0,r1,0,2*Math.PI,true);shape.holes.push(hole)
   const ring=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d,curveSegments:60,bevelThickness:.004,bevelSize:.004,bevelSegments:3}),m)
   ring.position.z=z;annulus.add(ring)
 }
 ring(.39,.424,.424,-.257,aluminum);ring(.424,.691,.041,.117,0xeebf31)
 for(let j=0;j<14;j++){
   const a=j*Math.PI/7
   box(annulus,.218,.248,.016,j%2?milk:aluminum,.551*Math.sin(a),.551*Math.cos(a),.171,.005).rotation.z=-a
 }
 box(annulus,1.403,.084,.053,rubber,0,.071,.21,.01)
 cyl(annulus,.392,.038,0x436fa0,0,0,-.236,'z')
 beam(base,[.51,3.136,.2],[.978,2.231,.411],.103)
 cyl(base,.241,.26,milk,1.001,2.212,.416,'z')
 cyl(base,.103,.326,steel,1.001,2.212,.416,'z')
 wire(base,[[1,2.21,.58],[1,2.151,.83],[1,.984,.62],[.817,1.011,.797],[.632,1.30,1.017]],.061,rubber)
 return {root,dispose(){texture.dispose()},duration:5,view:[3.6,1.64,5.42],setTime(t){root.rotation.y=-.28*Math.sin(Math.PI*t/5)**2}}
}

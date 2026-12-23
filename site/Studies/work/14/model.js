// Distances relative to the short edge of the detachable panel
window.buildModel=T=>{
 const {box,cyl,mat}=kit(T),root=new T.Group(),panel=new T.Group(),pack=new T.Group()
 root.add(panel,pack);panel.position.x=-.54;pack.position.x=.43;pack.rotation.y=-.08
 const black=mat(0x202024,.18,.45),steel=mat(0xbcc0c1,.87,.26),cell=mat(0x141826,.43,.26),wire=mat(0x151619)
 box(panel,1,.033,1.31,black,0,.02,0,.015)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  box(panel,.28,.004,.359,cell,i*.283,.038,j*.363,.001)
  for(let k=-7;k<=7;k++)box(panel,.279,.0004,.0014,0x333341,i*.283,.0402,j*.363+k*.022)
 }
 for(let s of [-1,1]){
  box(panel,.007,.002,1.08,steel,s*.227,.041,0)
  for(let z of [-.605,.605]){
   cyl(panel,.04,.01,steel,s*.45,.041,z);cyl(panel,.023,.011,black,s*.45,.042,z)
  }
 }
 box(pack,.755,.033,.98,black,0,.018,0,.015)
 for(let s of [-1,1]){
  box(pack,.028,.16,.98,black,.364*s,.083,0,.008)
  box(pack,.71,.16,.024,black,0,.083,.475*s,.006)
 }
 box(pack,.752,.038,.41,black,0,.164,.283,.012)
 box(pack,.12,.055,.024,steel,.218,.094,.49,.005)
 box(pack,.099,.035,.026,wire,.218,.094,.492,.004)
 box(pack,.105,.065,.15,0xf4f2e9,.218,.094,.57,.01)
 const cable=(p,points,m,r=.011)=>{
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  p.add(new T.Mesh(new T.TubeGeometry(curve,points.length*5,r,12),m))
 }
 cable(pack,[[.218,.094,.64],[.21,.028,.78],[.428,.013,.855],[.62,.013,.65],[.65,.015,.27],[.6,.013,.2]],mat(0xe6e5dd),.012)
 const coil=[[.14,.085,.14]]
 for(let k=0;k<=112;k++){
  let a=k*Math.PI/14
  coil.push([.281*Math.cos(a),.056+k*.00087,-.18+.218*Math.sin(a)])
 }
 coil.push([.13,.17,-.41],[0,.185,-.49],[-.37,.118,-.5],[-.52,.065,-.22],[-.464,.065,-.09],[-.4,.09,-.09])
 cable(pack,coil,wire)
 return {root,view:[.25,1.52,1],duration:5,setTime(t){root.rotation.y=.22*Math.sin(Math.PI*t/5)**2}}
}

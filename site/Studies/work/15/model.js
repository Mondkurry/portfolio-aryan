// Local X follows the tube from rear cap to driver.
window.buildModel=T=>{
 const {mat,cyl,ball,box}=kit(T),root=new T.Group(),pair=new T.Group(),desktop=new T.Group()
 root.add(pair,desktop)
 const ivory=mat(0xe8e3d6,.07,.39),black=mat(0x191b21,.07,.42),metal=mat(0x939699,.69,.29)
 const cones=[]
 function cable(p,coords,r=.023){
  let path=new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)))
  p.add(new T.Mesh(new T.TubeGeometry(path,72,r,12),black))
 }
 const pc=window.buildComputer(T).root
 desktop.add(pc);pc.scale.setScalar(.222);pc.position.set(0,.01,-2.67)
 for(let s of [-1,1]){
  let speaker=new T.Group();pair.add(speaker)
  speaker.rotation.y=-Math.PI/2-s*.34
  speaker.position.set(s*2.05,.474,.37)
  function rim(x,r,t,m){
   let o=new T.Mesh(new T.TorusGeometry(r,t,16,96),m)
   speaker.add(o);o.position.x=x;o.rotation.y=Math.PI/2
  }
  const diffuser=mat(0xe0e1db,.03,.64,.92)
  diffuser.emissive.set(0x5345ff)
  let shell=cyl(speaker,.452,3.28,diffuser,0,0,0,'x',96)
  shell.castShadow=false
  cones.push(diffuser)
  for(let end of [-1]){
   cyl(speaker,.474,.45,ivory,end*1.83,0,0,'x',96)
   rim(end*1.61,.458,.014,ivory)
   rim(end*2.02,.466,.009,metal)
  }
  for(let i=0;i<2;i++)cable(speaker,[[-1.64,.08*i,0],[-.95,.14*i-.13,.12],[.1,.09-.3*i,-.11],[1.65,0,0]],.013)
  // Press-fit sleeve and the printed transition to an inclined driver face.
  cyl(speaker,.421,.19,ivory,1.54,0,0,'x',96)
  rim(1.64,.452,.017,ivory)
  const tilt=.36,driver=new T.Group()
  driver.rotation.z=tilt
  driver.position.set(2.11-2.05*Math.cos(tilt),.056-2.05*Math.sin(tilt),0)
  speaker.add(driver)
  const verts=[],indices=[]
  for(let k=0;k<=24;k++){
   const u=k/24, a=tilt*u, r=.467+.036*u
   for(let n=0;n<96;n++){
    const b=n*Math.PI/48, y=r*Math.cos(b)
    verts.push(1.634+.48*u-y*Math.sin(a),.056*u*u+y*Math.cos(a),r*Math.sin(b))
    if(k){
     const l=96*k+n,h=k*96+(n+1)%96
     indices.push(l-96,h-96,l,l,h-96,h)
    }
   }
  }
  const collar=new T.BufferGeometry()
  collar.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  collar.setIndex(indices);collar.computeVertexNormals()
  speaker.add(new T.Mesh(collar,ivory))
  cyl(driver,.508,.12,black,2.103,0,0,'x',96)
  rim(2.163,.45,.052,black)
  const shape=[[.01,2.074],[.14,2.061],[.38,2.17],[.406,2.17]].map(([r,x])=>new T.Vector2(r,x))
  const cone=new T.Mesh(new T.LatheGeometry(shape,96),mat(0x43434b,.28,.4))
  cone.material.side=T.DoubleSide;cone.rotation.z=-Math.PI/2;driver.add(cone)
  ball(driver,.147,black,2.054,0,0);rim(2.17,.402,.012,metal)
  cyl(speaker,.059,.18,black,-2.115,0,0,'x')
  const start=speaker.localToWorld(new T.Vector3(-2.194,0,0))
  cable(desktop,[start.toArray(),[s*2.89,.27,-2.1],[s*2.72,.03,-2.53],[s*2.25,.07,-3.15],[s*1.84,.42,-3.33],[s*1.45,.55,-3.29]])
  cyl(desktop,.065,.19,black,s*1.45,.55,-3.31,'z')
 }
 const model={root,subject:pair,duration:6,modes:['Stereo pair','AM desktop'],
  select(i){
   desktop.visible=!!i;model.subject=i?root:pair
   model.view=i?[.32,.47,1]:[.37,.77,1]
   model.tight=i?1:1.19
  },
  setTime(t){
   cones.forEach((m,i)=>{
    let p=.14+.7*Math.sin(Math.PI*t/6)**2*(.68+.32*Math.cos(4.8*t-.34*i))
    m.emissiveIntensity=p
    m.color.set(0xdadbd8).lerp(new T.Color(0x6765da),p*.91)
   })
  }}
 model.select(0);return model
}

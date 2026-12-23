// EME 50 · inches, Y up, the spindle axis goes through the origin of rotor.
window.buildModel=function createModel(T){
  const {mat,box,cyl}=kit(T),root=new T.Group(),pi=Math.PI
  function group(p,name,x=0,y=0,z=0){
    const g=new T.Group(); g.name=name;g.position.set(x,y,z);p.add(g);return g
  }
  const alu=mat(0xc9cdd1,.78,.32),steel=mat(0x95989c,.88,.27),gold=mat(0xc09450,.80,.31)
  function mesh(g,geo,m){let o=new T.Mesh(geo,m);g.add(o);return o}
  function turn(g,points,m){
    if(points[1][1]>points[points.length-2][1])points.reverse()
    // Symmetric rim starts on its top cap.
    if(points[0][1]===.264)points.reverse()
    const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),128)
    if(points.length>12){
      const normals=geo.attributes.normal
      for(let i=0;i<normals.count;i++){
        const theta=2*pi*geo.attributes.uv.getX(i)
        const n=new T.Vector3().fromBufferAttribute(normals,i)
        n.y+=.021*Math.sin(3*theta)+.011*Math.cos(7*theta)
        n.normalize();normals.setXYZ(i,n.x,n.y,n.z)
      }
    }
    return mesh(g,geo,m)
  }
  function mill(g,s,d,r=.009){
    return mesh(g,new T.ExtrudeGeometry(s,{depth:d-2*r,curveSegments:42,bevelSegments:4,bevelSize:r,bevelThickness:r}),alu)
  }
  const gyro=group(root,'Gyroscope',0,2,0),rotor=group(gyro,'Steel spindle and rotor')
  // Open spindle windows continue to the large central rim clearance.
  for(const sign of [1,-1]){
    const frame=group(gyro,'Bearing carrier');frame.rotation.z=sign>0?0:pi
    let s=new T.Shape()
    s.moveTo(-1.94,.01);s.lineTo(-.174,1.733);s.lineTo(.174,1.733);s.lineTo(1.94,.01)
    s.lineTo(1.69,.01);s.quadraticCurveTo(1.68,.293,1.45,.293)
    s.lineTo(.242,.293);s.lineTo(.242,1.255);s.absarc(0,1.255,.242,0,pi,false)
    s.lineTo(-.242,.293);s.lineTo(-1.45,.293);s.quadraticCurveTo(-1.68,.293,-1.69,.01)
    s.closePath()
    for(const side of [-1,1])for(const [x,y] of [[.485,1.088],[.759,.82],[1.037,.55],[.485,.55]]){
      const path=new T.Path();path.absarc(side*x,y,.163,0,pi*2);s.holes.push(path)
    }
    mill(frame,s,.191).position.z=-.0865
    cyl(frame,.066,.60,gold,0,1.70,0)
    cyl(frame,.17,.115,gold,0,1.80,0,'y',6)
    cyl(frame,.089,.046,gold,0,1.43,0)
    cyl(frame,.051,.045,steel,0,1.392,0)
  }
  mesh(gyro,new T.TorusGeometry(1.88,.069,28,160),steel).rotation.x=pi/2
  const half=[[0,.264],[.21,.264],[.25,.253],[.462,.071],[.49,.062],[1.076,.062],[1.1,.078],[1.18,.193],[1.214,.202],[1.412,.202],[1.453,.163]]
  turn(rotor,half.concat(half.slice().reverse().map(([r,y])=>[r,-y])),steel)
  turn(rotor,[[0,-1.39],[.05,-1.39],[.081,-1.334],[.081,1.334],[.05,1.39],[0,1.39]],steel)
  // Fine directional turning marks on rim.
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const mark=mesh(rotor,new T.TorusGeometry(1.23+i*.049,.0022,6,128),steel)
    mark.rotation.x=pi/2;mark.position.y=.202*side
  }

  const totem=group(root,'Totem machined by Aryan',-2.44,0,.91)
  box(totem,.298,.2,1.465,alu,0,.1,0,.006)
  turn(totem,[[0,1.75],[.742,1.75],[.75,1.742],[.75,1.65],[.69,1.65],[.69,1.52],[.75,1.52],[.75,.21],[.741,.2],[0,.2]],alu)
  function step(s,base,h){
    let mesh=mill(totem,s,h,.003);mesh.rotation.x=-pi/2;mesh.position.y=base+.003;return mesh
  }
  // Three quadrants of the turned crown above the opposing keyways.
  for(let i=1;i<4;i++){
    for (const [r,ri,y,h] of [[.75,0,1.75,.05],[.75,.50,1.8,.10],[.65,.50,1.9,.10]]){
      let a=Math.asin(.128/r),s=new T.Shape()
      s.absarc(0,0,r,a,pi/2-a)
      if(ri){let b=Math.asin(.128/ri);s.absarc(0,0,ri,pi/2-b,b,true)}
      else s.lineTo(.128,.128)
      s.closePath();step(s,y,h).rotateZ(i*pi/2)
    }
  }
  for(const sign of [-1,1]){
    let s=new T.Shape(),a=Math.asin(.128/.75),b=pi/4-Math.asin(.153/.75)
    s.absarc(0,0,.75,a,b);s.lineTo(.128+.153*Math.SQRT2,.128);s.closePath()
    const m=step(s,1.75,.05);if(sign===-1){m.scale.y=-1;m.rotateZ(pi/2)}
  }
  // EME50-F22-A03-09, rev. 3. The other student made this part
  // from Aryan's drawing. Keep the turned shoulders and blind bores sharp.
  const rook=group(root,'Rook designed by Aryan',2.44,0,.91)
  const turned=mat(0xbbc4c9,.82,.28)
  const profile=[[0,.25],[.19,.25],[.19,0],[.745,0],[.75,.005],
    [.75,1.22],[.72,1.25],[.565,1.25],[.565,1.5],[.66,1.5],
    [.69,1.53],[.69,1.81],[.125,1.81],[.125,1.75],[0,1.75]]
  for(let i=1;i<profile.length;i++){
    const points=[profile[i-1],profile[i]].map(([r,y])=>new T.Vector2(r,y))
    mesh(rook,new T.LatheGeometry(points,96),turned)
  }
  // The six 0.30-inch radial slots leave straight, parallel walls.
  const sector=new T.Shape(),outer=.69,inner=.5
  const a=Math.asin(.15/outer),b=Math.asin(.15/inner)
  sector.absarc(0,0,outer,a,pi/3-a)
  sector.absarc(0,0,inner,pi/3-b,b,true)
  sector.closePath()
  const tooth=mill(rook,sector,.19,.002)
  tooth.rotation.x=-pi/2
  tooth.position.y=1.812
  for(let i=1;i<6;i++)rook.add(tooth.clone().rotateZ(i*pi/3))
  const ease=x=>.5-.5*Math.cos(pi*Math.max(0,Math.min(1,x)))
  function setTime(t){
    const f=Math.min(1,Math.max(0,(t-.35)/3.1))
    rotor.rotation.y=pi*10*(1-(1-f)**2)
    rook.rotation.y=.24-.96*(ease((t-3.1)/1.5)-ease((t-5.25)/1.7))
    totem.rotation.y=-.43+1.16*(ease((t-3.1)/1.5)-ease((t-5.25)/1.7))
  }
  setTime(0)
  function dispose(){
    const resources=new Set()
    root.traverse(o=>{if(o.isMesh){
      resources.add(o.geometry)
      for(const m of [o.material].flat())resources.add(m)
    }})
    resources.forEach(r=>r.dispose())
  }
  return {root,dispose,rest:0,title:"Gyroscope and totem",note:"The two totems turn beside the spinning gyroscope.",duration:7.5,setTime,view:[.09,.59,1]}
}

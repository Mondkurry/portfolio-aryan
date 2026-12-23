// Self-watering mechanism · inspection only
window.buildModel=function createModel(T){
  const {mat,cyl,box}=kit(T),root=new T.Group(),pi=Math.PI
  const printed=mat(0xe5b994,.015,.61),gold=mat(0xffcb12,.05,.36),gear=mat(0xffd6a6,.02,.52),steel=mat(0xb1b3b4,.8,.25),black=mat(0x242328),clear=mat(0xd3ecf1,.09,.22,.29)
  function part(p,g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
  function wire(points,r,m){
    return part(root,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),75,r,10,false),m,0,0,0)
  }
  function plate(p,s,h,m,x,y,z,b=.015){
    let o=part(p,new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:30}),m,x,y+b,z)
    o.rotation.x=-pi/2;return o
  }
  function cap(x,y,z){
    cyl(root,.107,.032,steel,x,y,z)
    const head=part(root,new T.SphereGeometry(.105,32,14,0,2*pi,0,pi/2),steel,x,y+.013,z)
    head.scale.y=.5
    cyl(root,.04,.009,black,x,y+.065,z,'y',6)
  }
  const body=new T.Shape()
  for(let i=0;i<240;i++){
    let a=i*pi/120, b=(a+pi/8)%(pi/4)-pi/8
    const r=1.31+.195*Math.exp(-Math.pow(b/.119,2))
    body[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
  }
  body.closePath()
  const group=(p=root)=>{let g=new T.Group();p.add(g);return g}
  const cover=group(),chamber=group(),drive=group(),rim=group(),lines=group()
  plate(cover,body,.105,printed,0,0,0)
  const wall=body.clone(),hole=new T.Path()
  hole.absarc(0,0,1.126,0,2*pi,true);wall.holes.push(hole)
  const fullWall=plate(rim,wall,.952,printed,0,.098,0,.012)
  // Open the port end of the section to keep the hose visible to the fittings.
  const cut=new T.Shape(),start=-pi/2+.42,end=1.5*pi-.42
  for(let i=0;i<=220;i++){
   const a=start+(end-start)*i/220,b=(a+pi/8)%(pi/4)-pi/8
   const r=1.31+.195*Math.exp(-Math.pow(b/.119,2))
   cut[i?'lineTo':'moveTo'](r*Math.cos(a),-r*Math.sin(a))
  }
  for(let i=220;i>=0;i--){
   const a=start+(end-start)*i/220
   cut.lineTo(1.126*Math.cos(a),-1.126*Math.sin(a))
  }
  cut.closePath()
  const slicedWall=plate(rim,cut,.952,printed,0,.098,0,.012)
  const carrier=group(chamber),deep=mat(0x38414a,.24,.32),accent=mat(0xc04a33,.05,.41)
  const star=new T.Shape()
  for(let i=0;i<180;i++){
   const a=i*pi/90,r=.737+.135*Math.cos(3*(a-pi/2))
   star[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
  }
  star.closePath()
  plate(carrier,star,.103,deep,0,.527,0)
  const count=3, phase=pi/2
  carrier.name="Three-bearing rotor"
  for(let i=0;i<count;i++){
   const a=2*pi*i/count+phase,x=.769*Math.cos(a),z=-.769*Math.sin(a)
   for(const [r,h,y,m] of [[.219,.31,.37,steel],[.17,.024,.212,black],[.142,.036,.208,steel],[.067,.055,.205,deep],[.048,.067,.205,steel]])
    cyl(carrier,r,h,m,x,y,z)
   cyl(carrier,.064,.24,steel,x,.54,z)
  }
  cyl(carrier,.34,.31,steel,0,.37,0)
  cyl(carrier,.24,.055,deep,0,.21,0)
  cyl(carrier,.115,.071,steel,0,.21,0,'y',6)
  // Flexible tube between the rollers and the fixed circular wall.
  // Both fittings point along -X under the middle motor. Author the
  // symmetrical throat in local -Z and rotate its entire fixed path together.
  const throat=group(chamber)
  throat.rotation.y=lines.rotation.y=rim.rotation.y=pi/2
  const path=[[-.205,.37,-1.54],[-.205,.37,-1.26],[-.246,.37,-1.137],[-.354,.37,-1.01]]
  for(let i=0;i<=100;i++){
   const a=-1.09+i*(pi+2.18)/100
   path.push([-1.025*Math.cos(a),.37,1.025*Math.sin(a)])
  }
  path.push([.354,.37,-1.01],[.246,.37,-1.137],[.205,.37,-1.26],[.205,.37,-1.54])
  const tube=part(throat,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v))),160,.094,20),accent,0,0,0)
  const original=tube.geometry.attributes.position.array.slice()
  function pinch(angle){
   const pos=tube.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const x=original[3*i],z=original[3*i+2],r=Math.hypot(x,z)
    const a=Math.atan2(-z,x)+throat.rotation.y-angle-phase
    // Fold onto the nearest real bearing, then intersect its circular rim.
    const delta=a-Math.round(a*count/(2*pi))*2*pi/count
    const across=.769*Math.sin(delta)
    const contact=.769*Math.cos(delta)+Math.sqrt(Math.max(0,.219**2-across**2))
    const squeeze=Math.max(0,contact-.931)/(.988-.931)
    const k=Math.max(contact+.0005,r+squeeze*Math.max(0,1.119-r)*.31)/r
    pos.setXYZ(i,x*k,original[3*i+1],z*k)
   }
   pos.needsUpdate=true
   tube.geometry.computeVertexNormals()
  }
  function cog(p,n,r,x,z){
   const g=group(p);g.position.set(x,0,z)
   let shape=new T.Shape()
   for(let i=0;i<n;i++)for(const [k,d] of [[0,-.028],[.2,-.028],[.36,.024],[.66,.024],[.8,-.028]]){
    const a=(i+k)*2*pi/n
    shape[i||k?'lineTo':'moveTo']((r+d)*Math.cos(a),(r+d)*Math.sin(a))
   }
   shape.closePath();plate(g,shape,.19,n===20?steel:gear,0,.702,0,.003)
   cyl(g,.097,.04,steel,0,.694,0,'y',6)
   return g
  }
  const backing=group()
  plate(backing,body,.12,printed,0,.914,0)
  const large=cog(drive,80,.904,0,0),small=cog(drive,20,.226,-.799,-.799)
  for(let i=0;i<3;i++){
   const a=2*pi*i/3
   cyl(large,.091,.025,steel,.681*Math.sin(a),.69,-.681*Math.cos(a))
   cyl(large,.044,.032,black,.681*Math.sin(a),.689,-.681*Math.cos(a),'y',6)
  }
  cyl(drive,.18,.19,steel,0,.635,0)
  // Local -Z runs toward the motor end (-X in the assembly).
  // The cut follows the passage axes, leaving the fitting seats in view.
  const holder=group(lines),uncut=group(lines),external=group(lines),collars=group(lines)
  holder.name='Port block'; external.name='Removable tubing'
  function slab(parent,s,start,end,m){
    const geo=new T.ExtrudeGeometry(s,{depth:end-start,bevelEnabled:false,curveSegments:32})
    return part(parent,geo,m,0,0,-end)
  }
  function tunnels(start,end,r){
    const face=new T.Shape()
    face.moveTo(-.69,0)
    for(const x of [-.205,.205]){
      face.lineTo(x-r,0)
      face.absarc(x,0,r,pi,0,true)
    }
    face.lineTo(.69,0);face.lineTo(.69,.23)
    face.quadraticCurveTo(.69,.29,.63,.29);face.lineTo(-.63,.29)
    face.quadraticCurveTo(-.69,.29,-.69,.23);face.closePath()
    const upper=slab(holder,face,start,end,printed)
    upper.position.y=.37
    const lower=upper.clone();lower.rotation.z=pi;uncut.add(lower)
  }
  // Recess for each shoulder, followed by a transverse slot for the keeper.
  tunnels(1.31,1.85,.106)
  tunnels(1.85,2.19,.155)
  tunnels(2.19,2.31,.184)
  tunnels(2.31,2.39,.121)
  tunnels(2.39,2.54,.155)
  tunnels(2.54,2.74,.161)
  const clip=new T.Shape()
  clip.moveTo(-.485,.454)
  for(const x of [-.205,.205]){
    clip.lineTo(x-.119,.454);clip.lineTo(x-.119,.37)
    clip.absarc(x,.37,.119,pi,2*pi,false);clip.lineTo(x+.119,.454)
  }
  clip.lineTo(.485,.454);clip.lineTo(.485,.092)
  clip.quadraticCurveTo(.485,.054,.445,.054);clip.lineTo(-.445,.054)
  clip.quadraticCurveTo(-.485,.054,-.485,.092);clip.closePath()
  slab(lines,clip,2.321,2.379,deep).name='Retaining clip'
  // Complete the block around the transverse slot.
  for(let s of [-1,1])box(lines,.20,.58,.08,printed,s*.59,.37,-2.35)
  box(holder,.98,.2,.08,printed,0,.56,-2.35)
  const hoseMat=mat(0x9bafb1,.08,.33,.76)
  for(const x of [-.205,.205]){
    cyl(lines,.094,.39,accent,x,.37,-1.69,'z')
    // Revolved annular sections keep a real opening when the tube is out.
    function sleeve(p,a,b,r,m){
      const profile=[[.08,a],[r-.008,a],[r,a+.008],[r,b-.008],[r-.008,b],[.08,b],[.08,a]]
      const g=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64)
      part(p,g,m,x,.37,0).rotation.x=-pi/2
    }
    sleeve(lines,1.86,2.19,.15,steel)
    sleeve(lines,2.19,2.31,.18,steel)
    sleeve(lines,2.31,2.39,.109,steel)
    sleeve(lines,2.39,2.68,.149,steel)
    sleeve(lines,2.68,2.76,.154,black)
    sleeve(collars,2.76,2.85,.121,steel)
    sleeve(collars,2.85,2.9,.154,deep)
    cyl(external,.075,.95,hoseMat,x,.37,-3.09,'z')
  }
  lines.name="Middle motor ports"
  external.name="Removable tubing"
  function line(coords){
   part(external,new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v))),52,.075,16),hoseMat,0,0,0)
  }
  line([[-.205,.37,-3.56],[-.28,.37,-3.69],[-.68,.37,-3.88],[-1.66,.37,-3.8]])
  const valve=group(external);valve.position.set(.205,.37,-3.76)
  cyl(valve,.137,.398,whitePlastic(),0,0,0,'z')
  for(let s of [-1,1])cyl(valve,.112,.067,steel,0,0,s*.18,'z')
  cyl(valve,.141,.052,deep,0,0,.04,'z')
  line([[.205,.37,-3.96],[.35,.37,-4.23],[.77,.37,-4.35],[1.16,.37,-4.35]])
  cyl(external,.11,.25,deep,1.28,.37,-4.35,'x')
  cyl(external,.069,.136,steel,1.46,.37,-4.35,'x')
  function whitePlastic(){return mat(0xe7e5d9)}
  cyl(root,1.075,.012,gear,0,1.04,0)
  const lid=plate(root,body,.125,clear,0,1.052,0)
  lid.renderOrder=1
  for(let i=0;i<8;i++){
    let x=1.361*Math.cos(i*pi/4),z=1.361*Math.sin(i*pi/4)
    cyl(root,.051,.17,steel,x,1.109,z);cap(x,1.184,z)
  }
  cyl(root,.428,.15,clear,0,1.203,0)
  cyl(root,.379,.088,steel,0,1.256,0)
  cyl(root,.338,.04,printed,0,1.286,0)
  cyl(root,.185,.008,mat(0x966649),0,1.307,0,'y',6)
  // Open motor cradle
  let s=new T.Shape()
  s.moveTo(-.94,1.05);s.lineTo(-1.87,1.78);s.lineTo(-2.78,1.62);s.lineTo(-2.72,-1.62);s.lineTo(-1.87,-1.78);s.lineTo(-.94,-1.05);s.closePath()
  const cradle=group()
  plate(cradle,s,.27,printed,0,.655,0,.045)

  function spur(x,z,i){
    const shaft=new T.Group();shaft.name='Shaft '+(i+1);shaft.position.set(x,0,z);root.add(shaft)
    const s=new T.Shape()
    for(let tooth=0;tooth<32;tooth++)for(let [offset,r] of [[0,.616],[.19,.616],[.36,.702],[.72,.702],[.89,.616]]){
      let a=(tooth+offset+(i===1?0:(i===0?.21:.79)))*pi/16
      s[tooth||offset?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
    }
    s.closePath();plate(shaft,s,.205,gear,0,1.602,0,.005)
    cyl(shaft,.077,.43,clear,0,1.63,0)
    cyl(shaft,.038,.02,steel,0,1.832,0)
    const motor=new T.Group();shaft.add(motor)
    motor.rotation.y=(i-1)*.64
    box(motor,1.07,.582,.556,gold,-.272,1.224,0,.067)
    box(motor,.55,.52,.49,steel,-1.072,1.224,0,.114)
    box(motor,.133,.47,.46,black,-1.353,1.224,0,.083)
    cyl(motor,.11,.14,steel,0,1.54,0)
    const u=Math.cos(motor.rotation.y),v=Math.sin(motor.rotation.y)
    for(const d of [-1,1]){
      const X=x-u*1.406,Z=z+v*1.406
      wire([[X,1.23+d*.113,Z],[X-.31,1.15+d*.155,Z],[X-.70,1.08+d*.25,Z*.82],[X-.82,.79,Z*.67+d*.18],[X-.67,.48,Z*.60+d*.18]],.022,d===1?mat(0xdf2221):black)
    }
  }
  spur(-2.16,-1.19,0);spur(-1.565,0,1);spur(-2.16,1.19,2)
  for(let d of [-1,1])cap(-1.62,.948,d*1.38)
  const originalChildren=root.children.slice()
  let mode=0
  function setTime(t){
    const u=Math.max(0,Math.min(1,(t-.65)/5.5))
    const angle=2*pi*(u-Math.sin(2*pi*u)/(2*pi))
    carrier.rotation.y=large.rotation.y=angle
    small.rotation.y=-4*angle+pi/20
    pinch(angle)
    root.rotation.x=mode?pi:0
    const ease=x=>.5-.5*Math.cos(pi*Math.min(1,Math.max(0,x)))
    const stroke=(a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
    collars.position.z=mode===3?.063*stroke(.45,1,2.5,3.2):0
    external.position.z=mode===3?-.91*stroke(1.1,2.45,4.4,6.1):0
  }
  function dispose(){
    const resources=new Set()
    root.traverse(o=>{if(o.isMesh){
      resources.add(o.geometry)
      for(const m of [o.material].flat())resources.add(m)
    }})
    resources.forEach(r=>r.dispose())
  }
  const model={root,dispose,duration:7,setTime,modes:['Assembly','Rollers','Gear drive','Fittings'],
   select(i){
    for(const o of originalChildren)o.visible=true
    mode=i;fullWall.visible=!i;slicedWall.visible=i===1;backing.visible=i===2;cradle.visible=i!==2
    cover.visible=!i;chamber.visible=i!==2;rim.visible=i!==2
    lines.visible=i!==2
    uncut.visible=i===0
    if(i===3)for(const o of originalChildren)o.visible=o===lines
    model.subject=i===3?lines:root
    model.view=i===3?[-.38,1,.79]:i?[0,1,.21]:[-1.08,.72,1]
    model.tight=i===3?1.08:i?1.22:1.14
   }}
  model.select(0)
  return model
}

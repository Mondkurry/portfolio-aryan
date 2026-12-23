// Axle at local origin. +Z ahead. Wheel hubs spin about X.
window.buildModel = function (T) {
  const {mat,box,cyl,rod}=kit(T), root=new T.Group(), body=new T.Group()
  root.add(body)
  const b=mat(0x0454bc), pcb=mat(0x069664), silver=mat(0xcdd1d1,.78,.31),
    black=mat(0x181b21,.13,.62), gold=mat(0xd59936,.75), white=mat(0xebebdd)
  const wheels=[]
  function cable(points,m,r=.012) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    body.add(new T.Mesh(new T.TubeGeometry(path,32,r,9),m))
  }
  const outline=new T.Shape([[-1.56,-.22],[1.56,-.22],[1.56,.16],[1,.16],[.63,.43],[-.63,.43],[-1,.16],[-1.56,.16]].map(([x,y])=>new T.Vector2(x,y)))
  const board=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.022,bevelSize:.006,bevelThickness:.006}),pcb)
  board.rotation.x=Math.PI/2;board.position.y=.218;body.add(board)
  for (const s of [-1,1]){
    const hub=new T.Group();wheels.push(hub);body.add(hub);hub.position.set(1.75*s,.323,0)
    cyl(hub,.323,.183,black,0,0,0,'x')
    cyl(hub,.309,.211,b,0,0,0,'x')
    cyl(hub,.086,.238,b,0,0,0,'x')
    cyl(hub,.026,.245,silver,0,0,0,'x')
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      cyl(hub,.018,.008,black,s*.107,.215*Math.cos(a),.215*Math.sin(a),'x')
    }
    cyl(body,.031,.32,silver,1.55*s,.323,0,'x')
    box(body,.146,.168,.166,gold,1.482*s,.323,0,.012)
    cyl(body,.101,.265,silver,1.28*s,.323,0,'x')
    for(let i of [1.22,1.34]) {
      box(body,.048,.147,.228,white,i*s,.29,0,.014)
      cyl(body,.115,.048,white,i*s,.345,0,'x')
    }
    cyl(body,.034,2.82,black,.94*s,.259,.635,'z')
    for(const z of [-.15,.135,1.92]) {
      box(body,.243,.123,.109,b,.94*s,.268,z,.022)
      for(let dx of [-.078,.078])cyl(body,.023,.022,silver,.94*s+dx,.336,z)
    }
    for(let z of [.44,1.47]) cyl(body,.059,.044,white,.94*s,.274,z,'z')
    const colors=[0xffc032,0xc62324,0x1c2327,0xeeeeea,0x146eb4]
    colors.forEach((color,i)=>{
      const off=(i-2)*.021
      cable([[s*.47+off,.46,.33],[s*.65+off,.639,.37],[s*.94+off,.30,.46],[s*.94+off,.31,1.48],[s*.8+off,.302,1.77],[s*(s>0?1.41:.13)+off,.275,1.955]],mat(color),.011)
    })
    cable([[s*1.158,.318,0],[s*1.06,.499,0],[s*.809,.237,0]],mat(0xffd723))
    box(body,.198,.147,.082,black,.47*s,.375,.33,.01)
    for(let j=0;j<4;j++)box(body,.034,.042,.045,silver,s*(.61+j*.063),.242,-.115)
  }
  box(body,.86,.248,.417,silver,0,.352,.015,.027)
  box(body,.153,.25,.418,black,.356,.352,.015,.018)
  box(body,.83,.143,.097,black,0,.284,.332,.013)
  for(let j=-6;j<=6;j++)cyl(body,.011,.04,gold,j*.058,.329,.393,'z')
  // Asymmetric blue cutaway bridge, blue range board and red line array
  function strut(x,y,X,Y,w=.065){
    box(body,Math.hypot(X-x,Y-y)+.021,w,.101,b,(x+X)/2,(y+Y)/2,1.97,.012).rotation.z=Math.atan2(Y-y,X-x)
  }
  strut(-.97,.199,1.92,.199)
  strut(-.97,.199,-.492,.583)
  strut(-.492,.583,.39,.583)
  strut(.39,.583,1.58,.199)
  strut(.39,.583,.89,.199)
  for(const x of [-.5,.4])strut(x,.21,x,.58)
  box(body,.843,.322,.048,0x163557,-.05,.386,1.99,.012)
  for(const x of [-.279,.179]){
    cyl(body,.14,.134,silver,x,.382,2.078,'z')
    cyl(body,.115,.137,black,x,.382,2.08,'z')
  }
  box(body,.95,.026,.223,0xb31d22,1.453,.129,2,.009)
  for(let x of [1.06,1.84])cyl(body,.021,.142,silver,x,.197,2)
  for(let i=0;i<7;i++) {
    const x=1.08+i*.124
    box(body,.076,.047,.078,black,x,.095,2)
    box(body,.045,.011,.052,silver,x,.149,2.06)
  }
  // Constant curvature path, with short straight leads to the floor marking.
  const R=5.8, length=.95
  function edge(d){
    const a=d/R
    return [R+(1.453-R)*Math.cos(a)+2*Math.sin(a),(R-1.453)*Math.sin(a)+2*Math.cos(a)]
  }
  const pts=[]
  for(let i=0;i<=50;i++){
    let [x,z]=edge(-1.84+i*.067);pts.push(new T.Vector3(x,0,z))
  }
  const strip=new T.Shape([...pts,...pts.slice().reverse().map(p=>p.clone().add(new T.Vector3(.255,0,0)))].map(p=>new T.Vector2(p.x,p.z)))
  const tape=new T.Mesh(new T.ShapeGeometry(strip),mat(0x343539));tape.rotation.x=Math.PI/2;tape.material.side=T.DoubleSide;root.add(tape)
  function setTime(t){
    const u=Math.min(1,Math.max(0,(t-.5)/2.1)),d=length*(u*u*(3-2*u)-.5),a=d/R
    body.rotation.y=a;body.position.set(R*(1-Math.cos(a)),.003,R*Math.sin(a))
    wheels.forEach(w=>w.rotation.x=(d-w.position.x*a)/.323)
  }
  setTime(0)
  return {root,duration:3.6,setTime,view:[-2.7,3.7,3.2]}
}

// Dimensions expressed in inches, 1/4 inch polycarbonate stock.
window.buildModel=function createModel(T){
  const {mat,cyl,box}=kit(T),root=new T.Group(),pi=Math.PI
  const dark=mat(0x1d2125,.32,.49),black=mat(0x0d1013,.16,.42),blade=mat(0x404448,.17,.35)
  const metal=mat(0xafb5bb,.85,.24),acrylic=mat(0xe2edf3,.11,.24,.18),rim=mat(0xd2e3ec,.3,.24,.72)
  function extrude(p,s,d,m,x,y,z,r=.028){
    const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:4,curveSegments:32})
    const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z+r);return o
  }
  function polygon(verts){const s=new T.Shape(verts.map(a=>new T.Vector2(...a)));s.closePath();return s}
  box(root,17.35,17.35,.47,dark,0,8.75,-2.65,.15)
  box(root,10.2,10.5,.28,black,-2.95,11.69,-2.32,.1)
  function fan(x,y,r,z){
    let g=new T.Group();g.name='Fan silhouette';root.add(g);g.position.set(x,y,z);g.scale.setScalar(r)
    cyl(g,1,.11,black,0,0,0,'z')
    const hoop=new T.Mesh(new T.TorusGeometry(.988,.04,12,88),dark)
    g.add(hoop);hoop.position.z=.104
    for(let i=0;i<9;i++){
      const s=new T.Shape()
      s.moveTo(.167,0);s.bezierCurveTo(.32,.08,.58,.085,.88,-.31)
      s.bezierCurveTo(.813,-.55,.51,-.51,.185,-.125)
      s.closePath()
      extrude(g,s,.06,blade,0,0,.09,.007).rotation.z=2*pi*i/9
    }
    cyl(g,.322,.153,metal,0,0,.106,'z')
    cyl(g,.296,.14,black,0,0,.122,'z')
  }
  for(let i=0;i<2;i++)fan(5.2,14.38-5.07*i,2.39,-2.09)
  box(root,12.1,4.42,.65,dark,-1.64,7.44,-1.65,.19)
  for(let i=0;i<3;i++)fan(-5.64+4*i,7.44,1.86,-1.27)
  box(root,7.7,3.18,1.52,black,-3.88,2.25,-1.68,.12)
  for(let i=0;i<2;i++)box(root,.37,4.61,.47,blade,-1.9+i*.88,13.2,-1.89,.061)
  cyl(root,1.636,.88,dark,-5.17,13.3,-1.74,'z')
  cyl(root,1.374,.06,black,-5.17,13.3,-1.267,'z')
  for(const x of [-8.15,8.15])for(const y of [.85,16.9]){
    cyl(root,.272,2.47,metal,x,y,-1.23,'z')
    cyl(root,.373,.14,metal,x,y,.33,'z')
    cyl(root,.312,.056,dark,x,y,.417,'z')
  }
  // Letter edges are represented as a relief since the depth is uncertain.
  const panel=polygon([[-8.93,0],[8.93,0],[8.93,17.77],[-8.93,17.77]])
  extrude(root,panel,.25,[acrylic,rim],0,0,0,.035).renderOrder=1
  const A=polygon([[-4.42,5.38],[-3.04,9.11],[-2.29,9.11],[-.78,5.38],[-1.52,5.38],[-2.65,8.23],[-3.75,5.38]])
  const bar=polygon([[-3.06,6.29],[-2.26,6.29],[-2.44,6.77],[-2.88,6.77]])
  const M=polygon([[.17,5.38],[.17,9.11],[1,9.11],[2.18,6.91],[3.47,9.11],[4.31,9.11],[4.31,5.38],[3.61,5.38],[3.61,7.98],[2.49,6.02],[1.89,6.02],[.87,7.98],[.87,5.38]])
  for(const letter of [A,bar,M]){
    extrude(root,letter,.119,[black,metal],0,0,.25,.054)
  }
  function setTime(t){root.rotation.y=.275*(1-Math.cos(2*pi*t/7))}
  function dispose(){
    const resources=new Set()
    root.traverse(o=>{if(o.isMesh){
      resources.add(o.geometry)
      for(const m of [o.material].flat())resources.add(m)
    }})
    resources.forEach(r=>r.dispose())
  }
  return {root,dispose,duration:7,setTime,view:[-.29,.207,1],rest:0,title:'Custom desktop cover',note:'Quarter-inch panel. Lettering shown as a surface study.'}
}

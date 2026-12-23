// Shared stand exterior for the workshop and the APRL title illustration.
function standModel(T,stand){
 const {box,cyl,ball,mat}=kit(T)
 const navy=0x273745,metal=mat(0xabbac5,.65,.32)
 function attach(mesh,x=0,y=0,z=0){
  stand.add(mesh)
  mesh.position.set(x,y,z)
  return mesh
 }
 const timber=0xc6945b,post=0x70402b
 function brace(a,b){
  const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
  const m=box(stand,.115,d.length(),.11,timber,...v.addScaledVector(d,.5).toArray(),.012)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
 }
 box(stand,.25,3.4,.24,post,0,1.7,0,.016)
 box(stand,2.86,.142,.16,timber,0,.077,0)
 box(stand,.153,.14,2.89,post,0,.076,.32)
 for(const side of [-1,1]){
  brace([side*1.26,.12,0],[0,1.26,0])
  brace([side*.127,.14,1.54],[side*.127,1.23,.12])
  const bag=ball(stand,.25,0xe7e5df,side*1.35,.145,0)
  bag.scale.set(.97,.64,1.53)
  box(stand,.045,2.42,.055,metal,.55+side*.645,1.21,-.55)
  box(stand,.081,.084,1.13,metal,side*.26,1.56,.534)
 }
 box(stand,1.34,.91,.072,metal,.55,2.03,-.55,.02)
 cyl(stand,.174,1.28,metal,.753,.65,-.407)
 ball(stand,.174,0x3e735e,.753,1.28,-.407).scale.y=.75
 cyl(stand,.046,.167,metal,.753,1.48,-.407)
 function linework(points,r,c){
  const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)))
  attach(new T.Mesh(new T.TubeGeometry(curve,28,r,8),mat(c)))
 }
 linework([[.75,1.53,-.405],[.75,1.79,-.405],[1.39,1.97,-.412],[1.29,2.44,-.39],[.19,2.52,-.29],[0,1.82,.32]],.028,0x5b666e)
 linework([[-.18,1.62,.4],[-.41,2.22,.33],[-.08,2.43,.27],[.38,2.28,.27],[.18,1.71,.43]],.023,navy)
 box(stand,.83,.465,.151,metal,0,1.675,.161,.022)
 cyl(stand,.178,.74,navy,0,1.7,.604,'z')
 cyl(stand,.194,.083,metal,0,1.7,.927,'z')
 attach(new T.Mesh(new T.CylinderGeometry(.117,.173,.228,40),mat(0x63504a)),0,1.7,1.08).rotation.x=-Math.PI/2
}

// X is travel, +Z is the cable side. Dimensions are visual estimates.
window.buildModel=T=>{
 const {box,cyl,mat}=kit(T),root=new T.Group()
 function group(p,x=0,y=0,z=0){
  const g=new T.Group();p.add(g);g.position.set(x,y,z);return g
 }
 const alu=mat(0xb4bdc4,.78,.31),steel=mat(0xdce2e6,.84,.22),ink=mat(0x27292d,.1,.42)
 const slot=mat(0x30353c,.45,.36),printed=mat(0x536574,.14,.43),brass=mat(0xb38643,.68,.32)
 function shaft(p,r,len,m,x,y,z=0){return cyl(p,r,len,m,x,y,z,'x')}
 // Paired slotted aluminum profiles
 for(const z of [-.23,.23]){
  box(root,8.6,.46,.45,alu,.25,.23,z,.022)
  box(root,8.61,.078,.46,slot,.25,.23,z,.005)
  box(root,8.61,.47,.081,slot,.25,.23,z,.004)
  for(const x of [-4.06,4.56])shaft(root,.069,.016,ink,x,.23,z)
 }
 for(const x of [-3.04,3.36]){
  box(root,.55,.105,.94,printed,x,.51,0,.034)
  box(root,.224,1.17,.83,printed,x,1.09,0,.082)
  for(let y of [.827,1.368]){
   shaft(root,.184,.258,slot,x,y)
   shaft(root,.144,.274,alu,x,y)
  }
  for(let z of [-.295,.295])cyl(root,.049,.023,steel,x,1.675,z)
 }
 const motor=group(root,-3.58,.827)
 box(motor,.755,.788,.788,ink,0,0,0,.077)
 for(const x of [-.38,.38])box(motor,.1,.803,.803,alu,x,0,0,.045)
 for(let y of [-.302,.302])for(let z of [-.302,.302]){
  shaft(motor,.042,.024,slot,-.438,y,z)
  shaft(motor,.019,.028,ink,-.439,y,z)
 }
 shaft(motor,.108,.027,slot,-.44,0)
 shaft(root,.132,6.75,steel,.16,1.368)
 const screw=group(root,0,.827)
 shaft(screw,.073,6.12,slot,.39,0)
 shaft(screw,.146,.51,alu,-2.679,0)
 for(let i=0;i<6;i++)shaft(screw,.148,.015,slot,-2.82+.053*i,0)
 const pitch=.135,points=[]
 for(let i=0;i<=1024;i++){
  const a=i*Math.PI/12
  points.push(new T.Vector3(-2.42+pitch*i/24,.079*Math.cos(a),.079*Math.sin(a)))
 }
 screw.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),1024,.018,8),steel))
 const carriage=group(root)
 box(carriage,1.28,1.11,.778,printed,0,1.129,0,.084)
 for(let side of [-1,1]){
  shaft(carriage,.197,.055,ink,.642*side,1.368)
  shaft(carriage,.217,.06,brass,.644*side,.827)
  for(let z of [-.153,.153])shaft(carriage,.034,.07,steel,.645*side,.827,z)
 }
 box(carriage,.71,.18,.654,printed,.086,1.598,.644,.055)
 box(carriage,.68,.104,.68,printed,-.145,1.731,-.04,.04)
 for(let x of [-.41,.12])for(let z of [-.3,.22])cyl(carriage,.042,.029,steel,x,1.8,z)
 cyl(carriage,.293,.64,printed,-.145,2.094,-.04)
 cyl(carriage,.302,.046,slot,-.145,2.402,-.04)
 cyl(carriage,.275,.039,printed,-.145,2.437,-.04)
 cyl(carriage,.104,.012,ink,-.145,2.459,-.04)
 const cable=new T.CatmullRomCurve3([[0,1.16,.37],[0,1.09,.64],[-.09,1.23,.787],[-.09,1.404,.787]].map(v=>new T.Vector3(...v)))
 carriage.add(new T.Mesh(new T.TubeGeometry(cable,32,.045,16),mat(0xa2271b)))
 const fixed=-3.75,r=.585,low=.23,high=low+2*r,turn=2.16
 for(const [p,x,y] of [[root,fixed,low],[carriage,0,high]]){
  box(p,.4,.2,.34,alu,x,y,.784,.022)
  box(p,.163,.21,.35,slot,x-.079,y,.784,.02)
 }
 box(root,.25,.14,.36,alu,fixed,low,.55,.022)
 // S-shaped travel profile. Equal arc-length samples keep the link count fixed.
 const length=2*turn-fixed+Math.PI*r,count=37,step=length/count
 const links=Array.from({length:count},()=>{
  const link=group(root)
  box(link,step*.95,.19,.28,ink,0,0,0,.018)
  for(let z of [-.149,.149]){
   box(link,step*.94,.21,.038,ink,0,0,z,.016)
   cyl(link,.094,.044,ink,step*.39,0,z,'z',24)
   cyl(link,.053,.05,slot,step*.39,0,z,'z',24)
  }
  return link
 })
 const laser=mat(0xed233d)
 laser.emissive.set(0xff1228);laser.emissiveIntensity=2
 cyl(carriage,.092,.016,laser,-.145,2.47,-.04)
 function move({carriage,screw,links},x){
  carriage.position.x=x;screw.rotation.x=-2*Math.PI*x/pitch
  const bend=turn+x/2
  links.forEach((link,i)=>{
   const d=(i+.5)*step-(bend-fixed),a=Math.min(Math.PI,Math.max(0,d/r))
   link.position.set(bend+r*Math.sin(a)+Math.min(0,d)-Math.max(0,d-Math.PI*r),low+r*(1-Math.cos(a)),.784)
   link.rotation.z=a
  })
 }
 // Instance the same rail assembly in four orientations. The fan plane
 // follows the aperture, and its endpoints meet the adjacent projections.
 const sceneRoot=new T.Group(),rig=group(sceneRoot)
 sceneRoot.add(root)
 const bed=mat(0x657379,.06,.63)
 box(rig,18,.18,16,bed,0,-.09,0,.08)
 const units=[]
 const height=10.4,offset=5.81
 for(let i=0;i<4;i++){
  const station=group(rig);station.rotation.y=i*Math.PI/2
  const unit=root.clone()
  station.add(unit);unit.rotation.x=Math.PI;unit.position.set(offset,height,-.04)
  const copy=o=>unit.children[root.children.indexOf(o)]
  const beam=group(station)
  const projected=new T.MeshBasicMaterial({color:0xff2637,toneMapped:false})
  const core=box(beam,.074,.009,2,projected,0,.019,0)
  const aura=[]
  for(let k=1;k<=4;k++){
   const m=new T.MeshBasicMaterial({color:0xff1729,transparent:true,opacity:.22/k,depthWrite:false,toneMapped:false})
   aura.push(box(beam,.083+k*k*.03,.005,2,m,0,.012,0))
  }
  const fan=new T.BufferGeometry()
  fan.setAttribute('position',new T.Float32BufferAttribute([0,height-2.478,0,0,.022,-1,0,.022,1],3))
  const sheet=new T.Mesh(fan,new T.MeshBasicMaterial({side:T.DoubleSide,color:0xff3445,transparent:true,opacity:.096,depthWrite:false,toneMapped:false}))
  beam.add(sheet)
  const chain=links.map(copy)
  const drive=copy(screw),head=copy(carriage)
  // Share repeated links across the moving chain in the wide view.
  const pieces=chain[0].children.map((part,j)=>{
   const geometry=[0,1,4].includes(j)?new T.BoxGeometry(...['width','height','depth'].map(k=>part.geometry.parameters[k])):part.geometry
   const batch=new T.InstancedMesh(geometry,part.material,chain.length)
   batch.frustumCulled=false;unit.add(batch);part.updateMatrix()
   return {batch,local:part.matrix.clone()}
  })
  for(const link of chain)unit.remove(link)
  units.push({carriage:head,screw:drive,links:chain,beam,pieces})
 }
 let single=false
 function setTime(t){
  const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
  if(single){
   move({carriage,screw,links},-.98+2.08*(ease((t-.5)/3)-ease((t-4.45)/3)))
   return
  }
  const u=ease((t-.6)/2.5)-ease((t-5)/2.5)
  const half=[6.32-1.75*u,4.37+1.1*u]
  units.forEach((unit,i)=>{
   const reach=half[i%2]
   move(unit,reach-offset+.145)
   const matrix=new T.Matrix4()
   unit.links.forEach((link,j)=>{
    link.updateMatrix()
    for(const {batch,local} of unit.pieces)batch.setMatrixAt(j,matrix.multiplyMatrices(link.matrix,local))
   })
   for(const {batch} of unit.pieces)batch.instanceMatrix.needsUpdate=true
   unit.beam.position.x=reach
   unit.beam.scale.z=half[1-i%2]
  })
 }
 const model={root:sceneRoot,setTime,duration:8,modes:['Glue guide','Single module'],
  select(i){
   single=!!i;root.visible=single;rig.visible=!single
   model.subject=single?root:rig
   model.view=single?[-.84,.67,1]:[-.53,.91,1]
   model.tight=single?1.52:1.07
  }}
 model.select(0);setTime(0)
 return model
}

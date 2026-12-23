// Tactile prototype • local +Z faces the five round openings.
window.buildModel = function (T) {
  const {mat,box,cyl,ball}=kit(T), root=new T.Group(), pins=[]
  root.name='Tactile display'
  const shell=mat(0x292e34,.12,.39), cap=mat(0xeeeae2,.04,.34),
        steel=mat(0x929ba2,.73,.29), rim=mat(0x464d56,.28,.38),
        black=mat(0x0e1114,.12,.53), slot=mat(0x181b20,.22,.36)

  function rect(x,z,w,d,r){
    const p=new T.Shape(), a=x-w/2,b=-z-d/2,c=a+w,e=b+d
    p.moveTo(a+r,b); p.lineTo(c-r,b); p.absarc(c-r,b+r,r,-Math.PI/2,0)
    p.lineTo(c,e-r); p.absarc(c-r,e-r,r,0,Math.PI/2)
    p.lineTo(a+r,e); p.absarc(a+r,e-r,r,Math.PI/2,Math.PI)
    p.lineTo(a,b+r); p.absarc(a+r,b+r,r,Math.PI,Math.PI*1.5)
    return p
  }
  function hole(p,x,z,r){
    const h=new T.Path(); h.absarc(x,-z,r,0,2*Math.PI,true); p.holes.push(h)
  }
  function plate(p,y,d,m,b=.012){
    const g=new T.ExtrudeGeometry(p,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:18})
    g.rotateX(-Math.PI/2)
    const mesh=new T.Mesh(g,m); mesh.position.y=y+b; root.add(mesh)
    return mesh
  }
  plate(rect(0,0,3.98,2.71,.282),0,.655,shell,.025).name='Lower housing'
  plate(rect(0,0,3.95,2.68,.276),.65,.041,black)
  const top=rect(0,0,4,2.73,.29)
  top.holes.push(rect(0,.13,1.54,1.54,.063))
  for(const s of [-1,1]){
    top.holes.push(rect(1.346*s,0,.83,1.58,.125))
    box(root,.85,.44,1.61,slot,s*1.346,.89,0,.042)
    for(let i=0;i<5;i++){
      const x=(1.34+.16*(i%2?1:-1))*s,z=(i-2)*.285
      cyl(root,.21,.34,black,x,1.257,z)
      cyl(root,.183,.035,steel,x,1.433,z)
      cyl(root,.162,.007,rim,x,1.452,z)
    }
    for(const side of [-1,1]){
      const x=1.71*s,z=1.086*side
      hole(top,x,z,.204)
      cyl(root,.19,.76,black,x,1.064,z)
      cyl(root,.162,.049,steel,x,1.46,z)
      cyl(root,.081,.006,black,x,1.486,z,'y',6)
    }
    hole(top,s*.82,-1.12,.086)
    cyl(root,.074,.824,black,s*.82,1.09,-1.12)
    box(root,.116,.624,2.57,shell,s*1.922,.997,0,.023)
    box(root,.021,.458,1.657,black,s*1.988,.989,0,.009)
    for(let i=-2;i<=2;i++){
      box(root,.025,.42,.17,rim,s*2,.99,i*.302,.01)
      box(root,.03,.218,.098,steel,s*2.014,.971,i*.302,.009)
    }
    box(root,.47,.624,2.73,shell,s*.99,.997,0,.02)
    for(const z of [-1,1])box(root,.65,.624,.324,shell,s*1.55,.997,z*1.19,.025)
  }
  box(root,2,.626,2.73,shell,0,1,0,.018)
  plate(top,1.296,.292,shell).name='Recessed lid'
  const plate5=rect(0,.13,1.475,1.475,.047)
  box(root,1.51,.11,1.51,black,0,1.37,.13)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const x=.275*i,z=.13+.275*j
    hole(plate5,x,z,.11)
    const pin=new T.Group()
    pin.name='Lifter '+(i+3)+' / '+(j+3); root.add(pin)
    pin.position.set(x,1.585,z)
    cyl(pin,.075,.485,steel,0,-.208,0)
    cyl(pin,.096,.094,cap,0,.035,0)
    ball(pin,.096,cap,0,.082,0).scale.y=.69
    pins.push({pin,i,j})
  }
  plate(plate5,1.427,.132,rim,.004)
  box(root,1.28,.313,.08,black,0,1.214,1.394,.037)
  for(let i=-2;i<=2;i++){
    cyl(root,.094,.019,rim,i*.237,1.218,1.436,'z')
    cyl(root,.072,.012,steel,i*.237,1.218,1.446,'z')
  }
  function ramp(t){let a=Math.min(1,Math.max(0,t)); return a*a*(3-2*a)}
  function setTime(t){
    for (const {pin,i,j} of pins) {
      const height=j===0||Math.abs(j)===2-i&&i>=0?.229:0
      pin.position.y=1.585+height*ramp((t-.62-.13*(i+2))/.65)*(1-ramp((t-3.4-.1*i)/.81))
    }
  }
  return {root,setTime,duration:5.2,view:[3,4.6,6]}
}

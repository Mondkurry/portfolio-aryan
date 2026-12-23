// Four independently steered rolling groups. +Z is the silver electronics end.
window.buildModel=function(T){
 const {mat,box,cyl}=kit(T), root=new T.Group(),frame=new T.Group()
 root.add(frame)
 const alu=mat(0xb7bfc9,.72,.32),dark=mat(0x232730,.41,.36),rubber=mat(0x151619,.01,.67),red=mat(0xc42128,.1,.41)
 const pivots=[],R=3.5,r=.215
 function cable(path,m,rad=.02){
  let curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)))
  frame.add(new T.Mesh(new T.TubeGeometry(curve,35,rad,8),m))
 }
 for(let s of [-1,1]){
   box(frame,4,.235,.122,alu,0,.293,s*1.933,.012)
   box(frame,.122,.235,3.73,alu,1.933*s,.293,0,.012)
   box(frame,.105,.225,3.73,alu,.855*s,.289,0,.009)
   for(let i=-11;i<=11;i++){
     cyl(frame,.024,.008,dark,i*.156,.412,s*1.933,'y',18)
     cyl(frame,.024,.008,dark,s*1.933,.412,i*.156,'y',18)
   }
   for(let e of [-1,1]){
     const x=s*1.403,z=e*1.372,p=new T.Group(),w=new T.Group()
     frame.add(p);p.add(w);p.position.set(x,r,z)
     pivots.push({p,w,angle:Math.atan2(z,R-x),distance:Math.hypot(z,R-x)})
     cyl(w,r,.138,rubber,0,0,0,'x')
     cyl(w,.188,.151,alu,0,0,0,'x')
     cyl(w,.109,.17,dark,0,0,0,'x')
     for(let j of [-1,1])box(p,.051,.271,.143,dark,j*.128,.126,0,.009)
     cyl(p,.039,.344,alu,0,0,0,'x')
     box(frame,1.06,.072,1.06,dark,x,.562,z,.039)
     cyl(frame,.424,.105,dark,x,.493,z)
     cyl(frame,.346,.027,alu,x,.611,z)
     cyl(frame,.32,.057,rubber,x,.651,z)
     box(frame,.96,.075,.971,dark,x,.751,z,.031)
     for(let dx of [-.411,.411])for(let dz of [-.42,.42]){
       cyl(frame,.039,.257,alu,x+dx,.679,z+dz)
       cyl(frame,.052,.023,alu,x+dx,.805,z+dz,'y',6)
     }
     const mx=x+s*.108,mz=z-e*.097
     cyl(frame,.192,.398,dark,mx,.996,mz)
     cyl(frame,.196,.084,alu,mx,1.199,mz)
     cyl(frame,.128,.025,e<0?0x245baa:dark,mx,1.253,mz)
     cyl(frame,.191,.196,rubber,x-s*.201,.893,z+e*.192)
     for(let j=0;j<6;j++)cyl(frame,.035,.009,alu,x-s*.201+.119*Math.sin(j*1.047),.995,z+e*.192+.119*Math.cos(j*1.047),'y',20)
     for(let j=0;j<3;j++){
       const d=(j-1)*.039
       cable([[mx+d,1.242,mz],[x-s*.207+d,1.303,z],[x-s*.38+d,.857,z-e*.308],[s*.777+d,.758,e*.606],[s*.508+d,.653,-.408]],mat([0xecc736,0x37975e,0x242529][j]),.013)
     }
   }
 }
 box(frame,1.69,.057,3.71,dark,0,.226,0,.009)
 box(frame,1.377,.255,1.056,alu,0,.42,1.287,.047)
 for(let j=-3;j<=3;j++)box(frame,.028,.01,.374,dark,j*.081,.548,1.331)
 box(frame,1.25,.21,.813,rubber,0,.396,-.923,.036)
 box(frame,.726,.277,.73,0x832429,0,.43,.022,.031)
 for(let s of [-1,1]){
  for(let i=0;i<7;i++){
   box(frame,.108,.101,.168,dark,s*(.071+i*.082),.539,-.633)
   cyl(frame,.029,.02,alu,s*(.071+i*.082),.596,-.633)
  }
  for(let i=0;i<4;i++)cable([[s*(.212+.093*i),.587,-.615],[s*(.306+.136*i),.85,-.219],[s*(.51+.058*i),.807,.411],[s*(.231+.065*i),.46,.859]],i===0?rubber:i===3?mat(0xf57d22):red,.021)
 }
 const smooth=t=>{const q=Math.min(1,Math.max(0,t));return q*q*(3-2*q)}
 function setTime(t){
   const a=.234*(smooth((t-.94)/1.95)-.5)
   frame.position.set(R*(1-Math.cos(a)),0,R*Math.sin(a))
   frame.rotation.y=a
   for(const {p,w,angle,distance} of pivots){
     p.rotation.y=angle*smooth((t-.18)/.48)
     w.rotation.x=distance*a/r
   }
 }
 setTime(0)
 return {root,duration:3.6,setTime,view:[-2.6,3.84,5]}
}

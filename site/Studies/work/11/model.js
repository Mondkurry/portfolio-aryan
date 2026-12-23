// Exhibit-scale tabletop configuration. +Z faces the open frame.
window.buildModel=function(T){
  const {mat,box,cyl,rod}=kit(T), root=new T.Group()
  const alu=mat(0xc6c9cc,.67,.33),bright=mat(0xbac0c5,.84,.26),
        black=mat(0x212328,.13,.45),ink=mat(0x101216,.21,.49),
        dark=mat(0x666a71,.67,.35),ivory=mat(0xfff6dc,.13,.63),blue=mat(0x154999,.14,.42)
  const frame=new T.Group(), jig=new T.Group()
  root.add(frame,jig)
  frame.name='Exhibit enclosure';jig.name='External fixture'
  frame.position.x=.84
  const w=1.48,h=2.91,d=.788,r=.149
  for(const s of [-1,1]){
    for(const y of [r/2,h-r/2]){
      box(frame,2*w+r,r,r,alu,0,y,s*d,.01)
      box(frame,r,r,d*2-r,alu,s*w,y,0,.009)
      cyl(frame,.035,.012,dark,s*w,y,d+.076,'z')
      cyl(frame,.016,.015,black,s*w,y,d+.077,'z',6)
    }
    for(const k of [-1,1]){
      box(frame,r,h-2*r,r,alu,s*w,h/2,k*d,.009)
      box(frame,.005,h-2*r,.018,dark,s*(w-.074),h/2,k*d)
    }
  }
  box(frame,2.817,.042,1.435,black,0,h-.023,0)
  box(frame,2.81,h-2*r,.06,black,0,h/2,-.744)
  box(frame,2.81,.061,1.44,alu,0,r*.75,0)
  box(frame,2.37,.009,1.12,dark,0,r-.004,0)
  // Abstract exterior lines and fitting rhythm. No process connectivity.
  const z=-.575
  for(const [y,left,right] of [[2.39,-1.03,.62],[1.796,-.21,.62],[1.216,-.821,.963],[.639,-.868,1.042]]){
    rod(frame,[left,y,z],[right,y,z],.018,bright)
    for(let x of [-.564,.16,.595])if(x>left){
      box(frame,.136,.143,.12,alu,x,y,z,.012)
      cyl(frame,.071,.098,dark,x,y,z-.096,'z')
      cyl(frame,.049,.074,bright,x,y,z+.078,'z',8)
      for(const k of [-1,1])cyl(frame,.043,.07,bright,x+.117*k,y,z,'x',6)
    }
  }
  for(const [x,y1,y2] of [[-1.03,1.531,2.39],[-.21,1.216,2.39],[.963,.39,1.216]]){
    rod(frame,[x,y1,z],[x,y2,z],.018,bright)
    cyl(frame,.051,.085,bright,x,y1+.106,z,'y',6)
  }
  for(const y of [2.12,.99])box(frame,.348,.146,.012,ivory,y>2?-.573:.793,y,-.71,.005)
  function hose(p,data,r,m){
    const path=new T.CatmullRomCurve3(data.map(v=>new T.Vector3(...v)))
    p.add(new T.Mesh(new T.TubeGeometry(path,60,r,12,false),m))
  }
  hose(frame,[[.73,.19,.36],[.98,.34,.248],[.794,.517,-.16],[.321,.274,-.24],[.52,.173,.162],[.946,.193,.48],[1.255,.207,.32],[1.28,.642,-.568],[1.042,.639,z]],.019,dark)
  // DAQ on the roof as displayed at the capstone presentation
  box(frame,.47,.142,.41,ivory,1.062,h+.071,.217,.023)
  box(frame,.479,.049,.415,blue,1.062,h+.12,.217,.01)
  box(frame,.34,.072,.018,black,1.062,h+.052,.427,.006)
  box(frame,.229,.006,.069,ivory,1.062,h+.146,.134)
  for(let i=0;i<5;i++)box(frame,.043,.033,.012,dark,.93+i*.065,h+.057,.438)
  // Exterior cylinder and slotted mounting base
  jig.position.set(-1.995,0,.01);jig.rotation.y=.51
  box(jig,2.438,.076,.946,alu,0,.038,0,.014)
  for(let k of [-1,1]){
    box(jig,2.266,.11,.155,alu,0,.128,.287*k,.008)
    box(jig,2.22,.009,.04,dark,0,.187,.287*k)
    box(jig,.178,.48,.486,alu,.536*k,.31,-.112,.019)
    box(jig,.13,.114,.636,bright,.536*k,.221,-.057,.01)
  }
  cyl(jig,.253,1.611,alu,.172,.641,-.113,'x')
  for(const x of [-.619,-.573,.899,.964])cyl(jig,.263,.027,bright,x,.641,-.113,'x')
  cyl(jig,.209,.018,dark,-.64,.641,-.113,'x')
  cyl(jig,.182,.019,bright,-.65,.641,-.113,'x')
  for(let x of [-1.082,.802])box(jig,.081,.251,.176,alu,x,.279,.292,.01)
  cyl(jig,.033,1.914,bright,-.14,.345,.291,'x')
  cyl(jig,.052,.058,0xb89854,.102,.345,.291,'x',6)
  const ramp=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
  return {root,duration:6,view:[-3.25,3.1,8],setTime(t){
    root.rotation.y=.236*(ramp((t-.5)/1.9)-ramp((t-3.71)/1.82))
  }}
}

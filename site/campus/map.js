const $=id=>document.getElementById(id)
// Keep the office in metres. All freestanding figures share a height.
const unit=.7,avatarHeight=1.82
const zones=[
 ['My workshop','#ffce19',0,0,'',{}],
 ['Internships','#2162cf',-2.36,2.85,'Glass polishing, laser guides and helium leak testing.',{'MTR':'portfolio/mtr-internship','Keysight':'portfolio/keysight','LLNL':'portfolio/llnl'}],
 ['Student teams','#e54836',6.84,-10.32,'From a high school robotics field to orbit.',{'Hot fire':'campus/aprl#stand','Satellites':'portfolio/sss','FRC 2019':'portfolio/aragon-robotics','FRC 2020':'840','Swerve':'portfolio/burlingame-robotics-swerve-chassis','Line follower':'portfolio/ieee-line','Research kayak':'portfolio/lara#kayak','Haptics':'portfolio/lara#haptics'}],
 ['Work','#8869c6',-1.5,-2.82,'Gradient at AIC · My desk, the demo area and the machine shop across the hall.',{'Gradient Robotics':'https://gradientrobotics.ai/','Matic':'https://maticrobots.com/'}],
 ['Personal projects','#e69012',9.23,1.56,'From my workbench to the summer camp classroom.',{'Makebox':'portfolio/themakebox','Speakers':'portfolio/light-up-speaker','Desktop':'portfolio/custom-desktop-cover','Planter':'portfolio/self-watering-flower-pot','Solar':'portfolio/solar-powered-battery-pack','Gyroscope':'portfolio/gyroscope-and-totem'}],
 ['About Me','#198967',-3.68,11.58,'Trail days by the Bay.',{'About Me':'about'}]
]
function destination(route){
 const [path,hash]=route.split('#')
 return route.startsWith('https://')?route:new URL('../'+path+'.html'+(hash?'#'+hash:''),$('map-script').src).href
}
function navigate(route){
 if(route.startsWith('https://'))window.open(route,'_blank','noopener,noreferrer')
 else location.href=destination(route)
}
// Use the same source marks as About. Reserve their space before measuring leaders.
const marks={Planter:'icons/ucd.png',Gyroscope:'icons/ucd.png',Swerve:'icons/burlingame.png','Line follower':'icons/ieee.png',Haptics:'icons/lara.png','Research kayak':'icons/lara.png','Hot fire':'icons/aprl.png',Keysight:'keysight.png',LLNL:'icons/llnl.jpg',MTR:'icons/mtr.png',
 'Gradient Robotics':'icons/gradient.jpg',Matic:'icons/matic.png',Satellites:'sss.png',
 'FRC 2019':'aragon.webp','FRC 2020':'aragon.webp',Makebox:'icons/makebox.png'}
function labelProject(link,title,showMark=true){
 const src=marks[link.dataset.project]
 link.textContent=title
 if(!src||!showMark)return
 const mark=new Image()
 mark.className='team-mark'
 mark.alt=''
 mark.src=new URL('../portfolio/media/teams/'+src,$('map-script').src).href
 link.prepend(mark)
}
let changeZone=null, selected=0
function select(i,keyboard=false){
 selected=i
 $('hint').hidden=!!i
 $('hover').hidden=true
 const links=zones[i][5]
 $('links').replaceChildren()
 for(const [title,url] of Object.entries(links)){
  const a=document.createElement('a');a.href=destination(url);a.target='_top'
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  a.dataset.project=title;labelProject(a,title);$('links').append(a)
 }
 for(const b of $('zones').children)b.setAttribute('aria-pressed',Number(b.dataset.zone)===i)
 changeZone?.(i)
 // The labels live before the controls in the visual overlay. Move keyboard
 // users to the first project when the camera settles, unless they tab away.
 if(keyboard&&i){
  const entry=$('links').querySelector('a'),source=document.activeElement
  function focusEntry(){
   if(!entry.isConnected||![source,document.body].includes(document.activeElement))return
   if($('links').inert)requestAnimationFrame(focusEntry)
   else entry.focus({preventScroll:true})
  }
  focusEntry()
 }
}
// Navigation order is independent of scene indices and picking.
for(const i of [0,3,1,2,4,5]){
 const [label,color]=zones[i]
 const b=document.createElement('button');b.dataset.zone=i;b.textContent=i?label:'All';b.style.setProperty('--accent',color);b.onclick=e=>select(i,e.detail===0);$('zones').append(b)
}
select(0)

// The preview and its buttons work independently of the renderer.
const tags=[],world=$('world')
const tagAnchor=[[0,0],[1.5,-3.3],[-1.6,-20.17],[-20.77,-.08],[16.75,1.64],[-4.95,18.56]]
const overviewScale=.975
world.style.setProperty('--overview-scale',overviewScale)
function framing(w,h){
 const portrait=w<720&&h/w>.77
 return {portrait,wide:(portrait?Math.max(31.8,35.9*w/h):Math.max(45.2,24.6*w/h))/overviewScale}
}
for(let i=1;i<=5;i++){
 const [title,color]=zones[i],b=document.createElement('button')
 b.className='tag'
 b.innerHTML='<i style="background:'+color+'"></i>'+title
 b.setAttribute('aria-label','Explore '+title)
 b.onclick=e=>select(i,e.detail===0)
 world.append(b);tags[i]=b
}
function positionTags(w,h,wide,visible){
 // Project the fixed overview anchors using the same axes as the map camera.
 const length=Math.hypot(1,1.04,1)
 tags.forEach((b,i)=>{
  b.hidden=w<720||!visible
  if(b.hidden)return
  const [x,z]=tagAnchor[i],y=i===2?1.4:i===1?1.82:.26
  b.style.left=(w/2+(x-z)/Math.SQRT2*w/wide)+'px'
  b.style.top=(h/2+((x+z)*1.04-2*(y-3.96))/(Math.SQRT2*length)*w/wide)+'px'
 })
}
function preview(){
 if($('still').hidden)return
 const w=world.clientWidth,h=world.clientHeight,{portrait,wide}=framing(w,h)
 $('stacked').media=portrait?'all':'not all'
 positionTags(w,h,wide,true)
}
preview()
new ResizeObserver(preview).observe(world)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&selected){select(0);$('zones').firstElementChild.focus()}
})
if(location.hash==='#aic')select(3)

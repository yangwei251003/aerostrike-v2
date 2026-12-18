// The west end of the gym. All cameras stay on this side of the axis.
const art={}
window.ready=Promise.all(['hall','focus','wind','sprint','friends'].map(async name=>{
 const im=new Image();im.src='../../scripts/sky/'+name+'.png';await im.decode();art[name]=im
}))
function camera(x,y,zoom=1,a=0){
 layer(W/2,H/2,a*R,zoom);g.translate(-x,-y)
}
function cel(name){g.drawImage(art[name],0,0,W,H)}
function gym(m,dx,dy=0){
 layer(835+dx,dy+710*(1-m),0,m);g.translate(-835,0);cel('hall');pop()
}
function shade(alpha){
 rect(-300,-200,2300,1400,linear(0,-60,0,940,'#1313361c','#ff9e4300','#160d3125'))
 const v=g.createRadialGradient(846,438,260,828,476,955)
 v.addColorStop(0,'#16092a00');v.addColorStop(1,'rgba(18,9,43,'+alpha+')')
 rect(0,0,W,H,v)
}
function pollen(f,n,dx=0){
 for(let i=0;i<n;i++){
  const x=((rnd(i*7+1)*2072+dx+f*(.47+rnd(i)*.88)+410)%2072)-196
  const y=rnd(53+i)*938-32*sin(f*.033+i)
  const a=.08+.46*pow(sin(i+f*.033),4)
  layer(x,y);g.globalAlpha*=a
  const q=.49+pow(rnd(i+8),4)*3
  oval(0,0,q,.8*q,'#fff7b5')
  if(q>2.3)glow(0,0,9,9,'#ffedac',.44)
  pop()
 }
}
function sweat(f,n,x,y,speed,spread,seed=0){
 for(let i=0;i<n;i++){
  const k=rnd(i+441+seed),l=rnd(i+149+seed)
  const u=f-12*rnd(i+331)
  if(u<0||u>24)continue
  layer()
  g.globalAlpha*=E(0,4,u)*E(24,15,u)
  const v=speed*(.35+.66*k)
  drop(x+u*v+speed*6*l,y+(l-.6)*spread-12*k*u+.64*u*u,1.6+5*k,-atan2(v,1.28*u-12*k));pop()
 }
}
function scrape(x,y,z){
 for(let i=0;i<16;i++){
  const k=rnd(i+8)
  if(z<0||z>11)continue
  const u=z+2*k
  layer(x+(4+23*k)*u,y-u*max(0,10*k-.83*u),k*3)
  g.globalAlpha*=.75*E(10,0,z)
  poly([[-4,1],[6,-1],[1,2]],paper);pop()
 }
}
function rushLines(f,n,sgn=1,a=0,amp=.56){
 layer(834,470,a*R)
 for(let i=1;i<n;i++){
  const y=(rnd(i+.34)-.5)*1370
  const x=(rnd(i+25)*2777+sgn*f*123*(1+rnd(i)) +300000)%2777-1377
  const w=80+320*rnd(i+23)
  const h=.57+2.2*rnd(78+i)
  const a=.16+abs(y)/700
  layer();g.globalAlpha*=sat(a*amp)
  poly([[x-w, y],[x,y-h],[x+w*.72,y]],i%4?paper:deep);pop()
 }
 pop()
}
function netPost(x,y,bottom=906){
 layer(x,y)
 const h=bottom-y
 for(let i=0;i<8;i++){
  const x0=(i-3)*7
  poly([[x0,i*.36],[x0,72],[i*11-34,112]],null,'#15152bc2',1.25)
 }
 for(let i=1;i<13;i++)poly([[-28,i*8],[33,i*8+1]],null,'#3a223188',.96)
 rect(-22,-2,50,7,'#ffefc6')
 rect(-8,0,16,h,linear(-8,0,8,0,'#0e1733','#424867','#1d2340','#ffcb80'))
 rect(-10,-11,20,12,'#25253d')
 rect(-10,-11,20,2,'#ffe68e')
 path('M-8 '+(h-61)+'l-12 49l-21 9v8h81v-8l-19 -9l-14 -49Z','#1f203b',black,2)
 ink('M9 '+(h-59)+'l13 48l18 9',rim,2)
 pop()
}
function establish(f){
 camera(843,537,1.167+.0024*(f-32))
 cel('hall')
 // End view down the net, far clamp and near post.
 glow(830,849,129,11,'#441641',.62)
 const p=stroke(lob,true,38,.36,false)
 stroke(lob,true,f,.36);stroke(gather,false,f,.36)
 layer(767,603)
 // Far clamp and the front standard project to slightly different positions.
 for(let j=0;j<=16;j++)poly([[j*6,1+j*.82],[j*6,92+j*1.49]],null,'#211934d8',1.53)
 for(let j=0;j<=15;j++)poly([[0,j*6],[96,13+j*6.76]],null,'#201c30f0',1.45)
 poly([[0,0],[96,13]],null,paper,6)
 rect(-4,-4,7,173,'#2a2540')
 rect(-4,-4,2,172,'#ffc765')
 pop()
 layer(861,616,0,.76,.99)
 netPost(0,0,232)
 pop()
 flight(f,[[31,959,579,35,.33],[38,...p,44,.35],[39,p[0]-11,p[1]-36,253,.36],[46,1013,438,228,.34],[54,805,280,201,.33],[62,605,249,164,.33],[66,524,289,145,.32]])
 layer(...p,0,.38);hit(f-38,[0,0],-120);pop()
 glow(1478,197,315,299,'#ffd163',.25)
 pollen(f,28);pop()
}
function action(f,track,t,blue,rows){
 const [x,y,z,a,m,dx]=keys(f,rows,.57)
 const [cx,cy]=stroke(track,blue,t,1,false)
 const dt=f-t,j=exp(-abs(dt)*.65)*(track===leap?11:2)
 camera(x+j*sin(f*5),y+j*cos(f*4.6),z,a)
 gym(m,dx)
 if(track===leap){
  glow(1104,122,462,580,'#ffbb54',.48)
  if(abs(dt)<5)rushLines(f,25,1,26,E(5,0,abs(dt))*.6)
  stroke(track,blue,f)
  sweat(f-94,13,601,328,-17,110)
  flight(f,[[85,1050,-21,153,.94],[95,925,42,144,1],[99,cx,cy,123,1],[100,cx+38,cy+16,26,1],[103,1195,313,26,1.18],[111,2328,942,28,1.9]])
  if(dt>=0&&dt<4)glow(cx+dt*48,cy+dt*22,77,22,'#fff1a0',.22)
 }else if(track===guard){
  stroke(track,blue,f)
  sweat(f-167,15,981,384,19,96)
  flight(f,[[159,-504,-68,26,1.54],[169,304,298,25,1.17],[174,cx,cy,25,1],[175,cx-1,cy+4,68,1],[177,cx-79,cy-46,224,1],[184,311,171,207,.97],[195,-182,56,166,.88]])
  scrape(954,805,f-169)
 }else if(track===slice){
  stroke(track,blue,f)
  flight(f,[[195,1628,-75,164,.86],[204,1352,65,149,.92],[216,cx,cy,129,1],[217,cx+30,cy-9,1,.99],[224,1564,cy+69,17,1]])
  scrape(839,812,f-208)
 }else{
  rushLines(f,18,1,-5,.43*E(266,250,f))
  stroke(track,blue,f);sweat(f-253,22,1041,618,21,156)
  scrape(1112,815,f-259)
  flight(f,[[246,141,331,14,1],[255,378,440,34,1],[263,531,602,52,1],[267,cx,cy,61,1],[268,cx-15,cy-12,173,1],[270,cx-50,cy-72,233,1],[279,396,404,225,1],[287,270,303,206,.97]])
  netPost(192,314,925)
 }
 hit(dt,[cx,cy],blue?195:21)
 glow(1345,216,409,557,'#ffae4d',.17)
 pollen(f,26);pop()
}
function face(f){
 const t=E(0,32,f)
 camera(856+64*t,466-55*t,1.06+.315*t,-1.2*t)
 cel('focus')
 // Window glints and a small tracking highlight move across each pupil.
 for(const [x,y,k] of [[1168,343,1],[866,369,.75]]){
  layer(x,y,0,k)
  g.globalAlpha*=.75*E(3,8,f)*E(23,17,f)
  const d=-22+48*s(6,23,f)
  glow(d,-6,23,16,'#fffdaa',.78)
  bird(d,-7,.24,.39,f*.1)
  spark(d+4,-9,8,.83);pop()
 }
 drop(1078+sin(f*.15)*3,517+.067*f*f,5.5)
 for(let i=0;i<4;i++){
  const v=sin(f*.23+i)*12
  ink('M'+(1068+i*26)+' 1Q'+(928+v+i*19)+' 87 '+(961+i*11+v)+' '+(249-i*18),'#211736b5',1.58)
 }
 glow(259,352,382,435,'#ffac53',.17+sin(f*.17)*.06)
 pollen(f,26)
 if(f>=23){
  const q=pow(s(23,32,f),1.38)
  bird(-90+1844*q,-85+1138*q,2.31+3.96*q,.5+.19*q,f*.16)
 }
 pop()
}
function windup(f){
 const u=(f-66)/20
 camera(862-77*u,458-96*u,1.13+.39*u,-2.7+3.6*u)
 cel('wind')
 sweat(f-65,17,711,368,-15,102)
 for(let i=0;i<3;i++){
  const q=sin(i+f*.2)*25
  ink('M478 319C325 185 '+(173+q)+' '+(92+i*38)+' 42 '+(202+q+17*i),'#ffac5290',1.61)
 }
 glow(275,254,331,384,'#ffad44',.2+.09*u)
 pollen(f,25);pop()
}
function running(f){
 const t=s(224,246,f)
 camera(749+121*t,455+44*sin(6*t),1.32-.17*t,-2+t*3.3)
 cel('sprint');sweat(f-222,31,854,417,39,329)
 rushLines(f,23,1,-5,.6);glow(63,619,335,542,'#ffba52',.27)
 pop()
}
function end(f){
 const t=E(388,435,f)
 camera(798+37*t,481-11*t,1.186-.172*t,.83-.68*t)
 cel('friends');pollen(f,73)
 for(let i=0;i<4;i++){
  const u=sin(f*.17+i)*18
  ink('M390 147Q277 '+(42+u)+' 245 '+(i*23+39)+'Q170 110 '+(167+u)+' '+(223-i*18),'#ffaf6191',1.52)
  ink('M1275 135Q'+(1426+u)+' '+(38+i*9)+' '+(1566+u)+' '+(166+i*37),'#ffc568af',1.64)
 }
 if(f<408)sweat(f-388,6,417,419,11,121,44)
 drop(493,578+23*t*t,4.8);drop(1224,568+36*t,4)
 glow(846,518,405+sin(f*.21)*69,374,'#ffb855',.28+sin(t*4)*.11)
 glow(841,521,132,53,'#ffffc3',.54)
 pop()
}


const shots={
 focus:face,hall:establish,wind:windup,
 jump:f=>action(f,leap,99,false,[[86,656,456,1.19,-5,1.43,192],[97,753,374,1.24,-3,1.48,91],[100,766,358,1.22,-3,1.53,47],[111,904,462,1.16,3,1.51,-71]]),
 rush:streak,read:eye,pivot,
 block:f=>action(f,guard,174,true,[[160,989,483,1.32,4,1.5,-295],[174,878,504,1.54,6,1.58,-183],[195,849,476,1.29,1,1.59,-82]]),
 cut:f=>action(f,slice,216,false,[[195,702,488,1.35,-3,1.53,270],[211,818,479,1.47,-4,1.5,117],[224,994,442,1.51,-6,1.63,-57]]),
 sprint:running,reach:f=>action(f,chase,267,true,[[247,1052,526,1.5,-3,1.77,-230],[261,976,549,1.46,-4,1.66,-70],[267,838,566,1.52,-2,1.61,-25],[287,719,494,1.2,1,1.53,106]]),
 tape,fall,salute,friends:end
}
function draw(f,width=1920){
 if(canvas.width!==width){canvas.width=width;canvas.height=width*9/16}
 g.setTransform(width/W,0,0,width/W,0,0)
 g.lineCap='round';g.lineJoin='round';g.imageSmoothingQuality='high'
 rect(0,0,W,H,'#161435')
 const name=Object.keys(cutlist).filter(n=>f>=cutlist[n]).pop()
 layer()
 shots[name](f);pop()
 shade(.27)
 // A match of the gold window flare joins the laugh to the first close-up.
 if(f<5||f>=426){
  const q=f<5?E(5,0,f):E(425,432,f)
  glow(418,452,2040,1338,'#ffce77',q*.72)
  rect(0,0,W,H,'rgba(255,234,176,'+(.81*q)+')')
 }
 return canvas.toDataURL('image/jpeg',.985).split(',')[1]
}
window.draw=draw
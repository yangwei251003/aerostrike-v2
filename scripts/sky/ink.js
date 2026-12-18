// 1672 x 941 is the field guide for the original cels. All ink is rasterised at output size.
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false})
const W=1672,H=W*9/16,{PI,sin,cos,exp,abs,min,max,hypot,pow,atan2,sqrt}=Math
const R=PI/180,black='#151328',rim='#ffdc88',paper='#fffbe7',night='#172345'
const sat=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t
const s=(a,b,v)=>sat((v-a)/(b-a)),ease=t=>t*t*(3-2*t),E=(a,b,v)=>ease(s(a,b,v))
const rnd=n=>{const x=sin(n*763.73+154.2)*7396.268;return x-Math.floor(x)}
const V=(x,y)=>[x,y],polar=(d,a)=>[d*cos(a),d*sin(a)]
const add=([x,y],[a,b])=>[x+a,y+b],diff=([x,y],[a,b])=>[x-a,y-b]
const between=([x,y],[a,b],t)=>[lerp(x,a,t),lerp(y,b,t)]
const lineAngle=(p,q)=>atan2(q[1]-p[1],q[0]-p[0])
function keys(f,rows,smooth=.5){
 let n=1;while(n<rows.length-1&&rows[n][0]<f)n++
 const a=rows[n-1],b=rows[n],k=s(a[0],b[0],f)
 return a.slice(1).map((x,i)=>lerp(x,b[i+1],lerp(k,ease(k),smooth)))
}
function layer(x=0,y=0,a=0,mag=1,h=mag){
 g.save();g.translate(x,y);g.rotate(a);g.scale(mag,h)
}
function pop(){g.restore()}
function path(d,col,stroke='',w=1){
 const p=typeof d==='string'?new Path2D(d):d
 if(col){g.fillStyle=col;g.fill(p)}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 return p
}
function ink(d,col=black,w=1.6){path(d,null,col,w)}
function poly(pts,c,k,w){
 const p=new Path2D();p.moveTo(...pts[0]);for(const a of pts.slice(1))p.lineTo(...a)
 if(c)p.closePath()
 return path(p,c,k,w)
}
function oval(x,y,a,b,c,k,w,t=0){const p=new Path2D();p.ellipse(x,y,a,b,t,0,2*PI);return path(p,c,k,w)}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function grad(o,colors){colors.forEach((v,i)=>o.addColorStop(i/(colors.length-1),v));return o}
const linear=(x,y,q,z,...colors)=>grad(g.createLinearGradient(x,y,q,z),colors)
function glow(x,y,a,b,c,alpha=.3){
 layer(x,y,0,a,b);g.globalAlpha*=alpha
 rect(-1,-1,2,2,grad(g.createRadialGradient(0,0,0,0,0,1),[c,c+'40',c+'00']));pop()
}
function spark(x,y,r,a=.8){
 layer(x,y,-.21,r);g.globalAlpha*=a
 path('M0 -1 Q.02 -.09 1.65 0 Q.05 .04 0 1 Q-.03 .08 -1.65 0 Q-.03 -.05 0 -1',paper)
 pop()
}
function drop(x,y,r,ang=0){
 layer(x,y,ang,r)
 path('M0 -2 Q.12 -1 .66 -.3 C2 2 -2 2 -.73 -.22 Q-.3 -.8 0 -2','#ffcf9331','#fff4b5a0',.092)
 path('M-.76 -.1 Q-.34 1.5 .77 .2 Q.17 1.7 -.66 .74Z','#fffada')
 oval(.51,-.02,.13,.22,'#fff');pop()
}
// An actual netted hoop. Local +X runs along the shaft from the grip to the string bed.
function racket(blue,angle=0,flatten=.82){
 layer(0,0,angle)
 const color=blue?'#34dbca':'#ff7444'
 path('M-28 -5L35 -4L46 -1.6L127 -1.5L127 1.6L46 1.5L35 4L-28 5Z','#34324a',black,1.3)
 rect(-30,-5,65,10,'#fff1d5')
 for(let i=-27;i<=32;i+=6)ink('M'+i+' -4 l3 8','#bc8770',.87)
 rect(46,-1.3,68,1,'#eafffd')
 rect(98,-2,24,3.6,color)
 rect(-32,-6,5,12,black)
 g.translate(161,0);g.scale(1,flatten)
 layer();g.clip(oval(0,0,40,32,'#fff7cb13'))
 for(let k=-38;k<=38;k+=4.3){
  poly([[k,-40],[k,40]],null,'#fbf4daea',.58)
  poly([[-46,k],[46,k]],null,'#fff9ddf0',.56)
 }
 pop()
 oval(0,0,40,32,null,black,4.6)
 oval(0,0,40.4,32.1,null,color,1.9)
 ink('M-31 -20 Q-12 -38 14 -30M31 -21Q50 0 31 21',paper,1.25)
 ink('M-24 26Q-12 34 3 32M27 -24L30 -22',black,2.7)
 for(let i=0;i<22;i++){
  const a=i*PI/11;oval(cos(a)*38,sin(a)*30,.63,.68,'#172236')
 }
 pop()
}
// The cork tip faces +X. Every visible flight is keyed by the centre of its cork.
function bird(x,y,z,a,roll=0){
 layer(x,y,a,z)
 const tone=['#ffebbd','#fffde8','#fffaec','#daedf3','#b5cadf','#7988ad']
 for(const side of [1,-1]){
  for(let i=0;i<8;i++){
   let v=sin(PI*((i+roll%1)/8-.5)),u=26*v
   if(side<0)u=-u
   const q=side<0?i%3+3:min(4,Math.floor(2+1.9*v))
   const D=-63+6*abs(v)
   const par='M-11 '+(u*.35)+' Q-33 '+(u*.83-6)+' '+D+' '+(u-5)+' q-11 4 -1 10 Q-44 '+(u*.99+6)+' -11 '+(u*.35)
   path(par,tone[q],'#595075',.4)
   poly([[-8,u*.34],[D-1,u]],null,'#fffbe8',.83)
   poly([[-12,u*.34+1],[D,u+1]],null,'#77749876',.48)
   for(let k=0;k<4;k++){
    const off=lerp(u*.35,u,.7+.075*k)
    poly([[-45-4*k,off],[-48-4*k,off+3.6]],null,'#74749688',.47)
   }
  }
 }
 for(const q of [18,22,29]){
  const h=6.5+q*.375
  path('M-'+q+' '+-h+' q2 '+h+' 0 '+(2*h)+'h-1.8 q2 '+-h+' 0 '+(-2*h)+'Z','#fffee0','#7d667a',.55)
 }
 path('M-16 -10L0 -10C13 -10 14 10 0 10L-16 10Q-12 0 -16 -10',linear(1,-10,-3,11,'#fff2ab','#fffee4','#e5c4a1','#877593'),black,.86)
 path('M-15 -10L-9 -10Q-6 0 -9 10H-15Q-12 0 -15 -10','#153633')
 ink('M-13 -9Q-10 0 -13 10','#25b495',1.13);ink('M2 -8 Q7 -7 8 -3','#fff',1.26)
 pop()
}

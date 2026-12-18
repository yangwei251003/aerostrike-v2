import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const V=(...p)=>new T.Vector3(...p)
export const mix=T.MathUtils.lerp
export const ease=(f,a,b)=>T.MathUtils.smoothstep(f,a,b)
export const ice=0x28efff, fire=0xff5b1a
export function rng(seed=81){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const rand=rng()
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx
}
export const soft=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [u,a] of [[0,1],[.14,.69],[.35,.27],[.63,.07],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function halo(scene,color,x,y,z,w,h,opacity){
 const q=new T.Sprite(new T.SpriteMaterial({color,map:soft,transparent:true,blending:T.AdditiveBlending,opacity,depthWrite:false}))
 scene.add(q);q.position.set(x,y,z);q.scale.set(w,h,1);return q
}
function courtTexture(){
 return texture(1280,2048,(c,w,h)=>{
  c.fillStyle='#09202e';c.fillRect(0,0,w,h)
  c.translate(w/2,h/2);c.scale(112,112)
  const g=c.createLinearGradient(0,-7,0,7)
  for(const [p,col] of [[0,'#236c80'],[.33,'#007181'],[.69,'#176175'],[1,'#335171']])g.addColorStop(p,col)
  c.fillStyle=g;c.fillRect(-3.05,-6.7,6.1,13.4)
  for(let i=0;i<6300;i++){
    c.fillStyle=rand()<.5?'#faffff07':'#00051008'
    c.fillRect(rand()*12-6,rand()*18.4-9.2,rand()*.013,rand()*.31)
  }
  c.strokeStyle='#bde8eb';c.lineWidth=.04
  for(const x of [3.03,2.57])c.strokeRect(-x,-6.68,x*2,13.36)
  c.beginPath()
  for(const s of [-1,1]){
   for(const z of [1.98,5.94]){c.moveTo(-3.03,s*z);c.lineTo(3.03,s*z)}
   c.moveTo(0,s*1.98);c.lineTo(0,s*6.68)
  }
  c.stroke()
  // Lacquered side lanes, slashes without advertising or lettering.
  for(const d of [-1,1]){
   c.fillStyle=d>0?'#ff6337':'#1de4ff'
   for(let i=0;i<58;i++){
    c.beginPath();c.moveTo(3.57*d,i*.29-8);c.lineTo(3.91*d,i*.29-8.16)
    c.lineTo(3.91*d,i*.29-8.09);c.lineTo(3.57*d,i*.29-7.93);c.fill()
   }
  }
 })
}
export function mat(color,opts={}){return new T.MeshBasicMaterial({color,...opts})}
export function obj(scene,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);scene.add(m);return m
}
export function hall(scene){
 scene.background=new T.Color(0x021020)
 scene.fog=new T.FogExp2(0x071935,.058)
 const batches=new Map()
 function box(color,x,y,z,a,b,d,rot=0){
  if(!batches.has(color))batches.set(color,[])
  batches.get(color).push(new T.BoxGeometry(a,b,d).rotateZ(rot).translate(x,y,z))
 }
 const floor=obj(scene,new T.PlaneGeometry(11.43,18.29),new T.MeshStandardMaterial({map:courtTexture(),roughness:.67,metalness:.19}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
 box(0x0a1927,0,-.036,0,45,.06,45)
 for(const s of [-1,1]){
  box(0x1e3447,s*3.06,.74,0,.092,1.48,.092)
  box(0xffc54a,s*3.06,1.35,0,.089,.49,.105)
  box(0x102338,s*3.22,.043,0,.55,.086,.33)
 }
 box(0xe5fcff,0,1.524,0,6.16,.042,.022)
 box(0x79a5b9,0,.772,0,6.1,.012,.012)
 const net=texture(32,32,c=>{c.fillStyle='#07111e';c.fillRect(0,0,2,32);c.fillRect(0,0,32,2)})
 net.wrapS=net.wrapT=T.RepeatWrapping;net.repeat.set(149,18)
 obj(scene,new T.PlaneGeometry(6.09,.755),mat(0xffffff,{side:T.DoubleSide,transparent:true,map:net,depthWrite:false}),0,1.15)
 const dots=[],colors=[]
 for(let i=0;i<4;i++){
  const s=i%2?1:-1,side=i<2,d=side?6.3:9.7,span=side?11:7
  const wall=(col,x,y,w,h,z=0)=>box(col,side?s*(d+z):x,y,side?x:s*(d+z),side?.07:w,h,side?w:.07)
  const light=(x,y,sz,opacity,col)=>halo(scene,col,side?s*(d-.07):x,y,side?x:s*(d-.07),sz,sz*.72,opacity)
  const blue=side?0x297fc5:s<0?ice:fire
  wall(0x071323,0,.53,2*span,1.05)
  for(const y of [.1,.19,.89,1.02,3.45,3.55,6.7,7.15])wall(blue,0,y,2*span,y===.89?.065:.021,y>3?3:-.1)
  for(let j=-span;j<span;j++){
   const tone=side?j<0?ice:fire:blue
   for(let h=0;h<4;h++)wall(tone,j+h*.19,.53,.11,.21+.16*Math.sin(j*2+h),-.11)
   if(j%3===0){
    light(j,.55,2.55,.22,tone)
    for(let h=0;h<4;h++)wall(0xf1fbff,j+.18*h,5.73,.13,.135,-.09)
    light(j+.28,5.73,3.95,.89,0x6bc9ff)
    light(j+.28,5.73,.93,1.2,0xffffff)
    wall(0x3a6178,j,6.4,.024,4)
   }
  }
  for(let r=0;r<18;r++){
   const y=1.12+r*.27+(r>7?.59:0),dist=d+.35+r*.35
   wall(0x0b1a2f,0,y-.19,2*span,.29,.58+r*.35)
   for(let j=-span;j<span;j+=.31){
    const x=j+rand()*.18,dy=y+.11*rand(),base=new T.Color([0x4476a1,0x296e95,0x654359,0x2c5476,0x6e91b5][Math.floor(rand()*5)])
    for(let k=0;k<4;k++){
     dots.push(side?s*dist:x,dy-k*.045,side?x:s*dist)
     const c=k===0?new T.Color(0xdaab9c).multiplyScalar(.32):base
     colors.push(c.r,c.g,c.b)
    }
    if(rand()<.18){
     dots.push(side?s*(dist-.18):x,dy+.115,side?x:s*(dist-.18))
     const a=new T.Color(rand()<.68?0x97eaff:0xff9872).multiplyScalar(1.4)
     colors.push(a.r,a.g,a.b)
    }
   }
  }
 }
 const fans=new T.BufferGeometry()
 fans.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 fans.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 scene.add(new T.Points(fans,new T.PointsMaterial({vertexColors:true,size:.261,map:soft,alphaTest:.08})))
 for(let i=-12;i<14;i++)box(0x244866,0,8.09,i,28,.08,.08)
 for(let s of [-1,1])for(let i=0;i<4;i++){
  const x=s*(1.9+i*.96)
  box(i===1?0xddfbff:0x37718e,x,8,0,.067,.04,28)
 }
 for(const [color,geos] of batches)obj(scene,mergeGeometries(geos),mat(color))
 scene.add(new T.HemisphereLight(0xe2f6ff,0xc4adc2,1.4))
 for(const [x,y,z,color,intensity] of [[3,6,2,0xffefe4,2.15],[-4,3,-5,0x25daff,3.4],[-5,2,6,0xff713e,2.5]]){
  const k=new T.DirectionalLight(color,intensity)
  k.position.set(x,y,z);scene.add(k)
 }
 const atmosphere=[]
 for(let i=0;i<390;i++){
   const r=rand()*.045+.009
   const b=new T.PlaneGeometry(r,r*1.4).translate(rand()*11-5.5,rand()*6.3,rand()*16-8)
   atmosphere.push(b)
 }
 obj(scene,mergeGeometries(atmosphere),mat(0x99e9ff,{map:soft,transparent:true,opacity:.63,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}))
}

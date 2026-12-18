// Offline game cinematic. Frames are advanced sequentially, including warm-up on seek.
import * as T from 'three'
import {createRival} from '../../src/rival.js'
import {makeBird} from '../../src/view.js'
import {divePose} from '../../src/rules.js'
import {hall,V,mix,ease,mat,obj,halo,soft,rng,fire,ice} from './hall.js'
import score from './score.json'
const {sin,cos,PI,exp,abs}=Math,{fps,cuts,rally}=score
const canvas=document.querySelector('canvas')
const gfx=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,16/9,.025,55)
hall(scene)
const shuttle=makeBird(scene).obj
const radiant=halo(scene,0xfff6c4,0,0,0,.39,.39,.74)
const light=new T.PointLight(0xffb240,0,4)
scene.add(light)
const bodies=Array.from({length:2},(_,id)=>{
 const group=new T.Group();group.rotation.y=id?PI:0;scene.add(group)
 const body=createRival(group);body.setKit(id?0:5)
 const shadow=obj(scene,new T.PlaneGeometry(2.55,1.3),mat(0x001021,{transparent:true,opacity:.93,map:soft,depthWrite:false}))
 shadow.rotation.x=-PI/2
 const shoes=group.children[0].skeleton.bones.filter(o=>o.name.startsWith('shoe')).map(bone=>{
   const spot=obj(scene,new T.PlaneGeometry(.62,.83),mat(0x000517,{map:soft,depthWrite:false,transparent:true}))
   spot.rotation.x=-PI/2;return {spot,bone}
 })
 return {group,body,shadow,shoes}
})
const events=rally.slice(1).map(([frame,id,kind,x,y,z])=>({frame,id,kind,c:V(x,y,z)}))
function pos(f,track){
 let i=1;while(i<track.length-1&&track[i][0]<f)i++
 const [a,x,z]=track[i-1],[b,X,Z]=track[i],w=ease(f,a,b)
 return V(mix(x,X,w),0,mix(z,Z,w))
}
function bird(f){
 let i=1;while(i<rally.length-1&&rally[i][0]<f)i++
 const [a,,kind,x,y,z,h]=rally[i-1],[b,,,X,Y,Z]=rally[i]
 // Dilation at the key touches. The arc is evaluated in court coordinates.
 const u=Math.max(0,Math.min(1,(f-a)/(b-a)))
 const w=mix(u,u*u*(3-2*u),kind==='jump'?.54:.35)
 const bounce=Math.max(0,(f-b)/fps)
 return V(mix(x,X,w)-.30*bounce,mix(y,Y,w)+4*w*(1-w)*h+abs(sin(18*bounce))*.11*exp(-7*bounce),mix(z,Z,w)+.29*bounce)
}
const actorTime=(frames,kind)=>{
 const k=abs(frames)/fps
 return Math.sign(frames)*k*((kind==='jump'?.32:kind==='dive'?.54:.48)+.33*ease(k,.13,.77))
}
const mirror=(vec,s)=>V(vec.x*s,vec.y,vec.z*s)
function athletes(f,q){
 const gaps=[]
 for(let id=0;id<2;id++){
  const {body,group,shadow,shoes}=bodies[id],s=id?-1:1
  const track=id?score.near:score.far
  const p=pos(f,track),v=pos(f+.5,track).sub(pos(f-.5,track)).multiplyScalar(fps)
  const action=events.filter(e=>e.id===id&&e.kind!=='land').sort((a,b)=>abs(a.frame-f)-abs(b.frame-f))[0]
  const {c,kind,frame}=action
  const time=actorTime(f-frame,kind)
  const jump=kind==='jump'?.38*Math.max(0,1-((time-.015)/.195)**2):0
  const fall=kind==='dive'?divePose(time).fall:0
  const shot=time>=-.4&&time<(kind==='dive'?1.02:.54)?{kind,time,back:(c.x-pos(frame,track).x)*s>.11,manual:true,contact:mirror(c,s)}:null
  const split=events.find(e=>e.id!==id&&e.frame>f&&e.frame-f<8)
  body.update({t:f/fps,dt:1/fps,x:s*p.x,z:s*p.z,vx:v.x*s,vz:v.z*s,reset:f===0,jump,fall,shot,ball:mirror(q,s),split:split?(split.frame-f)*.018:0,energy:1})
  const center=mirror(group.children[0].userData.racketCenter,s)
  if(f===frame)gaps.push(+center.distanceTo(q).toFixed(6))
  shadow.position.set(p.x,.008,p.z-.38*fall*s);shadow.material.opacity=.93-jump
  for(const {spot,bone} of shoes){
   const at=bone.position
   spot.position.set(at.x*s,.011,at.z*s);spot.material.opacity=.88*exp(-7*(at.y-.1))
  }
 }
 return gaps
}
// Tapered ribbons and impact arcs occupy the same 3-D scene as the string bed.
function ribbon(n,alpha){
 const g=new T.BufferGeometry(),verts=new T.BufferAttribute(new Float32Array((n+1)*6),3)
 const col=[],idx=[]
 for(let i=0;i<=n;i++){
  const w=(1-i/n)**.52;col.push(w,w,w,w,w,w)
  const j=i*2;if(i)idx.push(j-2,j-1,j,j-1,j,j+1)
 }
 g.setAttribute('position',verts);g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
 const m=obj(scene,g,mat(ice,{side:T.DoubleSide,vertexColors:true,transparent:true,opacity:alpha,blending:T.AdditiveBlending,depthWrite:false}))
 m.frustumCulled=false
 return (tone,path)=>{
  m.visible=!!tone;if(!tone)return
  m.material.color.setHex(tone)
  for(let i=0;i<=n;i++){
   const [p,r]=path(i/n),q=i<n?path((i+1)/n)[0]:path((i-1)/n)[0]
   const axis=q.sub(p).cross(cam.position.clone().sub(p)).normalize().multiplyScalar(i<n?r:-r)
   verts.setXYZ(i*2,p.x-axis.x,p.y-axis.y,p.z-axis.z)
   verts.setXYZ(i*2+1,p.x+axis.x,p.y+axis.y,p.z+axis.z)
  }
  verts.needsUpdate=true
 }
}
const tails=Array.from({length:7},(_,i)=>ribbon(44,i<2?.88:i===2?.23:.59))
const arcs=Array.from({length:7},()=>ribbon(53,.8))
// Fan-shaped energy feathers open from the racket on a power stroke.
const wings=Array.from({length:28},(_,i)=>ribbon(21,i%2?.91:.59))
const sparks=obj(scene,new T.ConeGeometry(.009,.19,4),mat(0xffffff))
scene.remove(sparks)
const embers=new T.InstancedMesh(sparks.geometry,sparks.material,144)
embers.frustumCulled=false;scene.add(embers)
const glow=halo(scene,0xff9700,0,0,0,1,1,1),glint=halo(scene,0xffffff,0,0,0,2,.16,1)
const dummy=new T.Object3D(),up=V(0,1,0)
const colorOf=e=>e.id&&e.kind!=='land'?fire:ice
function effects(f,q){
 const strike=events.filter(e=>e.frame<=f).at(-1)||{frame:-26,id:0}
 const age=f-strike.frame,tone=colorOf(strike)
 const e=events.reduce((a,b)=>abs(a.frame-f)<abs(b.frame-f)?a:b)
 const d=f-e.frame,amp=e.kind==='jump'?1.4:e.kind==='dive'?1.08:.72
 const t=Math.max(0,d)/fps,tint=colorOf(e),origin=e.c
 tails.forEach((draw,i)=>draw(age>0&&strike.kind!=='land'?(i===0?0xfffbe3:tone):null,u=>{
  const size=(1-u)*.045*(strike.kind==='jump'?1.5:1)
  const b=bird(f-u*Math.min(age,9+i*.53))
  if(i>2){
   const a=i*1.57+u*11+f*.39,k=(.091+.22*u)*sin(PI*u**.72)
   b.x+=cos(a)*k;b.y+=sin(a)*k
  }
  return [b,size*[.52,1.3,3.6,.225,.16,.115,.13][i]]
 }))
 const intensity=exp(-abs(d)*(d<0?.29:.19))
 glow.position.copy(origin);glow.material.color.setHex(tint);glow.scale.setScalar(amp*2.4)
 glow.material.opacity=amp*intensity
 glint.position.copy(origin);glint.scale.set(4*amp,.19,1);glint.material.opacity=1.8*intensity
 light.position.copy(origin).add(V(.08,.12,.06));light.color.setHex(tint);light.intensity=intensity*10
 const flat=e.kind==='land'||e.kind==='dive'
 arcs.forEach((draw,i)=>{
  const a=d-i*.8
  const ring=i<4,wind=-d
  const show=ring?a>=0&&a<20:wind<15&&wind>-9&&e.kind!=='land'
  const col=i===1||i===5?0xfff6da:tint
  draw(show?col:null,u=>{
   const theta=u*(ring?4.7:2.25)+i*2.49+f*.161
   const r=ring?(.07+.074*a)*(1+.017*sin(27*theta+f))*amp:(.52+u*.62)*amp
   const off=ring?0:-.056*wind-.51*u
   const v=flat?V(cos(theta)*r,.022+off*.13,sin(theta)*r):
     V(cos(theta)*r,sin(theta)*r+off,sin(theta+.42*i)*r*.78)
   const width=ring?.019*(1-a/20):.026*ease(15-wind,0,6)*(1-ease(-wind,1,9))
   return [v.add(origin),width*sin(PI*u)**.7]
  })
 })
 const power=e.kind==='jump'||e.kind==='clear'||e.kind==='dive'
 wings.forEach((draw,j)=>{
   const age=d+4-j%3*.54,s=j%2?1:-1,r=j>>1
   const reach=ease(age,0,9)*(1-ease(age,12,23))
   draw(power&&reach>0?(r%3?tint:0xffebbf):null,u=>{
     const a=(.036*r+.075*age)*.78
     const len=(.46+reach*.86)*(1.54-.061*r)*u
     const p=origin.clone()
     p.x+=s*(len+.15*u*u);p.z+=s*sin(a)*len*.49
     p.y+=len*((flat?1.36:.42)-r*.092-.046*age)+.38*u*u
     return [p,reach*(.027+.012*cos(r))*sin(u*PI)]
   })
 })
 const random=rng(e.frame+11)
 embers.visible=d>=0&&d<21
 if(embers.visible){
  for(let i=0;i<embers.count;i++){
    const n=V(random()-.5,random()-(flat?.18:.46),random()-.5).normalize()
    const k=random()**2
    dummy.position.copy(origin).addScaledVector(n,(t*(3+8*k)/(1+2*t)+.034)*amp)
    dummy.position.y-=2.5*t*t
    dummy.quaternion.setFromUnitVectors(up,n)
    dummy.scale.set(.45+k,.21+1.14*k,.45+k).multiplyScalar(Math.max(.001,1-d/21))
    dummy.updateMatrix();embers.setMatrixAt(i,dummy.matrix)
    embers.setColorAt(i,new T.Color(i%4===0?0xfffeed:tint).multiplyScalar(1.66))
  }
  embers.instanceMatrix.needsUpdate=true;embers.instanceColor.needsUpdate=true
 }
}
function lens(f,q){
 const id=cuts.findLastIndex(a=>a<=f),u=(f-cuts[id])/((cuts[id+1]??480)-cuts[id])
 let at,roll=0
 function shot(p,b,look,target,fov,end,r=0,follow=0){
   cam.position.copy(V(...p)).lerp(V(...b),u)
   at=V(...look).lerp(V(...target),u).lerp(q,follow)
   cam.fov=mix(fov,end,u);roll=r
 }
 switch(id){
  case 0:shot([3.83,.95,1.25],[.37,.65,.79],[2.18,1.15,4.11],[1.91,1.78,4.63],45,48,-.08,.048);break
  case 1:shot([2.25,1.67,-.25],[.14,.65,-1.64],[-.74,1,-3.54],[-.89,1.09,-3.84],39,44,.055,.16);break
  case 2:shot([4.91,2.3,4.91],[4.18,3.87,5.65],[-1.36,1.04,.72],[-.19,1.54,-1.19],37,47,-.038,.13);break
  case 3:shot([4.75,2.61,-1.1],[3.25,.77,-2.66],[1.08,1.45,-5],[1.91,1.32,-5.07],48,49,.065,.09);break
  case 4:shot([-3.23,.74,1.12],[.52,1.21,1.33],[-.58,1.32,4.75],[-.42,1.65,4.38],49,54,.098,.04);break
  case 5:shot([2.21,1.35,-2.01],[.92,.41,-.74],[-1.13,.92,-2.48],[-1.15,.67,-2.68],40,41,-.074,.028);break
  case 6:shot([4.8,3.33,-1.5],[3.31,1.25,2.32],[.57,1.65,3.43],[1.95,1.57,5.09],42,45,-.049,.117);break
  case 7:shot([3.78,1.83,-.44],[4.79,1.25,-1.96],[1.57,1.27,-1.73],[1.86,1.05,-1.06],48,44,.055,.14);break
  case 8:shot([-.62,5.89,4.19],[-3.48,.59,2.81],[.31,.14,.98],[-2.37,.33,1.39],56,44,-.035,.22);break
  case 9:shot([1.08,1.21,-1.24],[.42,1.46,-1.79],[-.01,1.34,-3.07],[-.21,1.43,-3.13],38,37,-.043);break
 }
 const d=f-216,p=ease(d,-7,0)*(1-ease(d,1,13))
 cam.fov-=p*6;cam.lookAt(at);cam.rotateZ(roll+p*.024*sin(d*2.1));cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function advance(f,show){
 const q=bird(f),gaps=athletes(f,q)
 if(!show)return
 lens(f,q)
 const dir=bird(f-.35).sub(bird(f+.35)).normalize()
 shuttle.position.copy(q);shuttle.quaternion.setFromUnitVectors(up,dir);shuttle.rotateY(f*.49);shuttle.scale.setScalar(1.46)
 radiant.position.copy(q);effects(f,q)
 gfx.render(scene,cam)
 return {gaps,screen:q.project(cam).toArray().slice(0,2)}
}
let last=-1
window.draw=(f,width=1280)=>{
 if(f<=last)last=-1
 if(canvas.width!==width)gfx.setSize(width,width*9/16)
 for(let i=last+1;i<f;i++)advance(i,false)
 last=f
 const data=advance(f,true)
 // A single moving streak links the last camera to the opening jump.
 const delta=f>240?f-480:f
 if(abs(delta)<9){
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height
  const g=c.getContext('2d');g.drawImage(canvas,0,0)
  g.scale(c.width,c.height);g.transform(1,0,-.19,1,.09+delta*.127,0)
  const beam=g.createLinearGradient(-.24,0,1.24,0)
  for(const [u,col] of [[0,'#ffe15b00'],[.21,'#fc6122fa'],[.46,'#ffdfa2'],[.52,'#eefeff'],[.71,'#36cbee'],[.87,'#0eb3f4ab'],[1,'#0eb3f400']])beam.addColorStop(u,col)
  g.fillStyle=beam;g.fillRect(-.25,0,1.5,1)
  for(let i=0;i<21;i++){
   g.fillStyle=i%2?'#fff7':'#fff3';g.fillRect(.12+i*.041,0,.002+i%4*.003,1)
  }
  return {...data,jpg:c.toDataURL('image/jpeg',.961).split(',')[1]}
 }
 return {...data,jpg:canvas.toDataURL('image/jpeg',.961).split(',')[1]}
}

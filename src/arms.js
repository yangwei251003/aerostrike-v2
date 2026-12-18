import {handReach} from './rules.js'
import * as T from 'three';
import {cuffs} from './atelier.js'
import {makePlayer} from './arms/skin.js';
import {makeRacket,HEAD} from './arms/racket.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();
const {sin,cos,min,max,abs}=Math;
const {smoothstep:step,clamp,lerp}=T.MathUtils;
const reach=HEAD*.001;
const UP=V(0,1,0);
function orientation(shaft,hint){
  const Y=shaft.clone().normalize();
  const X=V().crossVectors(Y,hint);
  if(X.lengthSq()<.00005)X.crossVectors(Y,V(.65,.2,.75));
  X.normalize();
  const Z=V().crossVectors(X,Y);
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));
}
function pose(p,axis,normal,anatomy=V(.25,-.12,1)){
  return {p,q:orientation(axis,normal),h:orientation(axis,anatomy)};
}
function blend(a,b,t){
  return {p:a.p.clone().lerp(b.p,t),q:a.q.clone().slerp(b.q,t),h:a.h.clone().slerp(b.h,t)};
}
// Hermite centreline with unwrapped wrist roll. Wrist and head share a shaft.
function sample(keys,t){
  let j=keys.findIndex(k=>t<k[0]);
  if(j===-1)return keys[keys.length-1][1];
  if(j===0)return keys[0][1];
  const [ta,a]=keys[j-1],[tb,b]=keys[j];
  const [t0,before]=keys[max(0,j-2)], [t3,after]=keys[min(keys.length-1,j+1)];
  const span=tb-ta,u=(t-ta)/span,v=1-u;
  const m0=b.p.clone().sub(before.p).multiplyScalar(span/(tb-t0));
  const m1=after.p.clone().sub(a.p).multiplyScalar(span/(t3-ta));
  const p=a.p.clone().lerp(b.p,u*u*(3-2*u)).addScaledVector(m0,u*v*v).addScaledVector(m1,-u*u*v);
  const q=a.q.clone().slerp(b.q,u);
  const h=a.h.clone().slerp(b.h,u);
  // Project the grip back onto the shaft if the hand and the face rolled at different rates.
  h.premultiply(Q().setFromUnitVectors(UP.clone().applyQuaternion(h),UP.clone().applyQuaternion(q)));
  return {p,q,h};
}
export function createArms(scene,camera){
  const racket=makeRacket(), body=makePlayer(scene);
  scene.add(racket);
  const origin=new T.Vector3(),view=Q();
  const fromEye=(x,y,z)=>V(x,y,z).applyQuaternion(view);
  const rel=(p)=>V(p.x,p.y,p.z).sub(origin);
  const prep=(ready,t,energy,vx,vz,power,aim)=>{
    const bounce=.008*sin(2.75*t)+.0028*sin(t*8.5)+(1-energy)*(.013*sin(t*5.1)-.046);
    const travel=clamp(.16*Math.hypot(vx,vz),0,1);
    const shift=.008*sin(1.65*t)+.011*sin(t*10)*travel-.004*vx;
    const aspect=clamp(camera.aspect/1.5,.58,1);
    if(ready){
      const grip=fromEye(.293*aspect+shift+.036*power,-.211+bounce+.033*power,-.513+.064*power);
      return pose(grip,fromEye(.103+.18*power,.546+.28*power,-.61),fromEye(-.47+.12*aim,.18,1));
    }
    const grip=fromEye(.281*aspect+shift+.071*power,-.204+bounce-.023*travel+.074*power,-.494+.048*power);
    return pose(grip,
      fromEye(.21+.25*power+.052*sin(t*1.95)+.09*aim,.567+.064*cos(t*1.8)+.21*power,-.603+.15*power),
      fromEye(-.38,.19,.91));
  };
  function motion(shot,idle,serve,power,aim,style,lean=0){
    const t=shot.time,kind=shot.kind==='jump'?'smash':shot.kind;
    const contact=rel(shot.contact);
    const {high,low,back}=style;
    // The match may reject an unreachable return after the wind-up begins.
    // Preserve the swing on a miss without ever extending it across the court.
    const limit=kind==='dive'?1.78:shot.manual?handReach(shot.contact.y):shot.contact.y>2.60?.91:shot.contact.y>2.10?1.060:1.33;
    contact.z+=lean;
    const d=Math.hypot(contact.x,contact.z);
    if(d>limit){contact.x*=limit/d;contact.z*=limit/d;}
    if(contact.z>(shot.manual?.30:.134))contact.z=.134-.61*step(contact.z,.134,.68);
    contact.z-=lean;
    contact.y=clamp(contact.y,-1.30,1.31);
    const serveShot=kind==='serve';

    const touch=kind==='net'||kind==='drop'||kind==='block'||kind==='dive';
    const speed=kind==='smash'?1.15:touch?.81:1;
    if(kind==='miss'||shot.missed)contact.x+=back?.23:-.23;
    // Once the strings have met the shuttle, follow the player through the
    // recovery. Camera recoil or a lateral step must not rotate the wrist back.
    if(t>0){
      if(!style.follow)style.follow={offset:contact.clone(),aim};
      else {contact.copy(style.follow.offset);aim=style.follow.aim;}
    }
    const sign=back?-1:1;
    // Contact is a constraint, not an approximate endpoint.  Rotate around the hand,
    // then offset the grip by exactly the distance to the centre of the frame.
    let axis;
    if(high){
      axis=V(clamp(contact.x*.73-.17,-.62,.47),.89,clamp(contact.z*.38+.04,-.47,.13));
    } else if(serveShot){
      axis=V(-.65,-.35,-.67);
    }else{
      const slope=clamp(contact.y+.18,-.65,.6);
      axis=V(back?clamp(contact.x-.26,-.82,-.42):clamp(contact.x-.17+.21*step(contact.x,.18,.43),-.33,.83),
        slope*1.26+(low?-.11:.09),-.29);
      const turn=step(abs(axis.y),.07,.24);
      if(!back)axis.x=lerp(max(axis.x,.235),axis.x,turn);
    }
    axis.normalize();
    const face=V(-aim*.22,high?(kind==='smash'?.36:kind==='clear'?-.32:.06):low?-.56:-.13,1);
    const elbow=high?V(.35,-.52,1):low?V(.33,.02,.95):V(.27,-.35,1);
    const grip=contact.clone().addScaledVector(axis,-reach);
    const hit=pose(grip,axis,face,elbow);
    let keys;
    if(kind==='kill'||kind==='drive'||kind==='block'||kind==='dive'){
      const tap=kind==='kill',block=kind==='block'||kind==='dive'
      const ready=pose(grip.clone().add(V(.07*sign,tap?.044:-.025,.14)),axis.clone().add(V(.19*sign,.18,.72)),V(-sign*.34,-.18,1))
      const send=pose(grip.clone().add(V(-.095*sign,tap?-.13:.032,block?.074:-.068)),axis.clone().add(V(-sign*.25,tap?-.61:.13,block?.09:-.5)),V(-sign*.12,tap?.51:-.27,1))
      const close=kind==='dive'?.81:block?.31:tap?.24:.19
      keys=[[-.27,idle],[-.084,ready],[0,hit],[block?.088:.046,send],[close,idle]]
    }else if(high){
      const take=pose(V(.45,.035,-.131), V(.31,.75,.62),V(-.75,-.45,.24));
      const load=pose(V(.37,.255,.034),V(.38,.14,.96),V(-.52,-.81,.24),V(.18,-.98,.55));
      const snap=pose(grip.clone().add(V(.098,-.093,.19)),V(.25,.92,.36),V(-.58,-.4,.95),V(.1,-.6,1));
      const follow=pose(grip.clone().add(V(-.119,-.19,-.092)),V(-.39,.12,-.96),V(-.1,.88,.37),V(.68,-.42,1));
      const cross=pose(V(-.044,-.143,-.47),V(-.81,-.66,-.31),V(.15,.65,.68),V(.74,.1,.63));
      const finish=pose(V(.079,-.34,-.398),V(-.36,-.7,-.52),V(.7,.25,.83));
      if(back){take.p.x=-.08;load.p.x=-.15;snap.p.x-=.11;cross.p.x=.37;finish.p.x=.33;}
      keys=[[-.35,idle],[-.21,take],[-.099,load],[-.022/speed,snap],[0,hit],
        [.024/speed,follow],[.102/speed,cross],[.205,finish],[.415,idle],[.6,idle]];
    } else {
      const standby=serveShot?serve:idle;
      const wind=serveShot?
        pose(V(.42,-.275,-.255),V(.405,-.52,.23),V(.39,-.3,.83)):
        pose(V(.296+.168*sign,-.14+(low?-.098:.05),-.382),V(sign*.93,low?-.46:.55,-.15),V(-.49*sign,-.48,.89));
      const hook=pose(
        grip.clone().add(V(serveShot?.13:sign*.046,low?.02:-.03,.117)),
        axis.clone().add(V(serveShot?.59:sign*.23,low?-.18:.165,.58)),
        V(-.32*sign,-.4,1));
      const turn=serveShot?V(-.14,.46,-.78):V(axis.x*.69-.095,axis.y+.40,-.59);
      const forward=pose(grip.clone().add(V(-.058*sign,low?.089:.025,-.049)),turn,V(-.15*sign,-.31,1));
      const end=serveShot?
        pose(V(.114,-.102,-.555),V(-.25,.77,-.55),V(-.1,-.4,1)):
        pose(V(.216-.074*sign,-.147,-.553),V(-.31*sign,.62,-.71),V(-.3*sign,-.12,1));
      keys=[[-.35,standby],[-.213,standby],[-.105,wind],[-.035/speed,hook],[0,hit],
        [.042/speed,forward],[.132,end],[.34,idle],[.54,idle]];
    }
    const path=sample(keys,t)
    // In a fast net exchange recover to the outside guard, keeping central vision open.
    if(t>.058&&kind!=='dive'){
      const room=step(t,.058,.18)*(1-step(t,.24,.39))
      const follow=pose(fromEye(.303,-.245,-.49),fromEye(.31,.31,-.64),fromEye(-.38,.05,.93))
      return blend(path,follow,room*(high?.46:.93))
    }
    return path;
  }
  let tint=-1
  function surface(skin=0,main=0,suit=0){
    const k=skin*4+main+suit*32;if(tint===k)return;tint=k
    for(const part of [body.right.bone.children[1],body.left.bone.children[1],...racket.children.slice(0,2)]){
      const col=part.geometry.attributes.color,src=part.userData.orig||=col.array.slice()
      const dye=new T.Color([0xd4ff17,0x31ddeb,0xff8041][skin]||0xd4ff17),edge=new T.Color([0x152136,0x117594,0x7e3029,0x69598e][main]||0x152136)
      const cuff=suit&&part.name==='Woven compression cuff'?new T.Color(cuffs[suit]):null
      for(let j=0;j<col.count;j++){
        const [r,g,b]=src.subarray(j*3,j*3+3)
        if(cuff&&g<.15){const v=.27+.53*Math.min(1,g*16);col.setXYZ(j,cuff.r*v,cuff.g*v,cuff.b*v)}
        else if(g>.44&&b<.18)col.setXYZ(j,dye.r*g,dye.g*g,dye.b*g)
        else if(part.name==='Carbon frame'&&b>r&&r<.05&&main)col.setXYZ(j,edge.r*.57+r,edge.g*.57+g,edge.b*.57+b)
        else col.setXYZ(j,r,g,b)
      }
      col.needsUpdate=true
    }
  }
  let last=null,start=null,clock=-1,previousKind='',first=0,style;
  function update(s){
    const {shot,ball,ready,t=0,power=0,energy=1,vx=0,vz=0,aimX=0}=s;
    surface(s.skin,s.main,s.suit)
    camera.getWorldPosition(origin);camera.getWorldQuaternion(view);
    if(s.reset){last=start=null;previousKind='';clock=-1;}
    const idle=prep(false,t,energy,vx,vz,power,aimX);
    const serve=prep(true,t,energy,vx,vz,power,aimX);
    let grip=ready?serve:idle,load=.30-.20*power;
    const h=shot?shot.time:1;
    if(shot&&shot.contact){
      if(shot.kind!==previousKind||h<clock-.006){
        first=h;start=last;
        const c=rel(shot.contact),kind=shot.kind;
        style={
          high:kind==='jump'||kind==='smash'||kind==='clear'||(kind==='drop'&&c.y>.27),
          low:kind==='lift'||kind==='net'||kind==='serve'||c.y<-.22,
          back:shot.back??(c.x+vx*clamp(h,-.13,0)<-.1)
        };
      }
      if(shot.back!==undefined)style.back=shot.back
      grip=motion(shot,idle,serve,power,aimX,style,s.lean);
      if(start&&h<0&&first<-.01&&first>-.32){
        grip=blend(start,grip,step(h,first,min(first+.075,0)));
      }
      load*=1-step(h,-.19,-.026)*(1-step(h,.06,.25));
    }
    previousKind=shot?shot.kind:'';clock=h;last=grip;
    racket.position.copy(grip.p).add(origin);
    racket.quaternion.copy(grip.q);
    // Keep the elbow below the sightline during cross-body follow-through.
    // With an overhead backhand a world-fixed elbow could pass through the eye.
    // Only the elbow guide moves here. The grip and racket stay on the strike.
    const height=step(grip.p.y,-.25,.32)
    const across=style?.back&&shot?step(h,-.27,-.055)*(1-step(h,.06,.23)):0
    const rightElbow=fromEye(.32+.009*vx+.066*height-.19*across,
      -.46+.153*height-.08*across-.15*(s.fall||0),-.096-.12*height).add(origin)
    const knuckles=grip.h.clone().multiply(Q().setFromAxisAngle(UP,-.26));
    body.right.update(racket.position,knuckles,rightElbow,load);
    // The free hand releases the shuttle, tracks high incoming shots, then clears the hitting arc.
    const release=shot?.kind==='serve';
    const overhead=shot&&shot.contact&&style.high;
    const leadIn=step(h,first,first+.068)*(1-step(first,-.16,-.086));
    const point=overhead?leadIn*step(h,-.34,-.21)*(1-step(h,-.139,-.021)):0;
    const hold=ready&&!shot?1:release?1-step(h,-.21,-.06):0;
    const support=s.fall||0
    const active=hold>.001||point>.001||support>.01;
    body.left.hand.visible=body.left.bone.visible=active;
    if(active){
      const home=fromEye(-.37,-.62,-.345);
      let target=hold?(ready&&ball?rel(ball):V(.02,-.25,-.62)):fromEye(-.227,.103,-.505);
      if(hold)target.add(V(.006,.058,.018));
      if(support>0)target=V(-.32,-.58,-.34)
      const pos=home.lerp(target,max(support,hold,point)).add(origin);
      const axis=point?fromEye(.29,.87,-.48):V(.68,.5,-.6);
      const hand=orientation(axis,point?fromEye(.23,.05,1):V(0,.11,1));
      const elbow=V(-.319,-.535,.005).add(origin);
      if(point)elbow.y+=point*.33;
      body.left.update(pos,hand,elbow,.63*(1-hold));
    }
  }
  return {update};
}

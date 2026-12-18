import {fly,clamp} from './flight.js'
import {players,side,hand,stroke,lateWindow,inReach,contactNow} from './rules.js'
import {target,rate,specialAction,armed} from './tactics.js'
export const protocol=4
function vec(v,s){
 if(!v)return null
 const p={x:s*v.x,y:v.y,z:s*v.z}
 if(v.vx!==undefined)Object.assign(p,{vx:v.vx*s,vy:v.vy,vz:v.vz*s})
 if(v.t!==undefined)p.t=v.t
 return p
}
const approx=v=>Math.round(v*10)/10
function ownRecovery(p,i){
 return p.recovered?{recovered:[p.recovered[i],approx(p.recovered[1-i])]}:{}
}
export function perspective(m,i,full=false){
 const s=side(i),pair=a=>[a[i],a[1-i]]
 const actors=pair(m.actors).map(b=>({...b,...vec(b,s),shot:b.shot?{...b.shot,contact:vec(b.shot.contact,s)}:null}))
 const {state,round,elapsed,frame,attempt,time,air,rally,side:parity,ends,need,failed}=m
 const {guess,answer,left,stars,tiles,transfers,chain,change,attacks,last}=m.fmt
 const own=m.state==='serve'?m.server===i:m.turn===i,coop=m.opts.mode==='coop'
 for(const a of actors){delete a.coast;delete a.heading}
 delete actors[1].work
 actors[1].energy=approx(actors[1].energy)
 const response={
   time,frame,state,round,attempt,elapsed,air,rally,side:parity,ends:ends^i,feeding:m.feeding,need,failed,server:m.server^i,hitter:m.hitter^i,
   slow:m.slow,special:m.special,defense:m.defense,fault:m.fault,lastKind:m.lastKind,miss:m.miss?.i===i?{i:0,text:m.miss.text}:null,
   opts:{mode:m.opts.mode,assist:false,online:true,goal:m.opts.goal,level:0},
   ball:vec(m.ball,s),actors,score:coop?m.score.slice():pair(m.score),games:pair(m.games),history:m.history.map(pair),stats:m.totals[i],
   pointTime:m.pointTime,lockout:m.lockout,switches:[m.switches[i]],confirm:pair(m.confirm),
   fmt:{left:pair(left),stars:pair(stars),tiles:tiles.map(v=>v<0?v:v^i),guess:m.server!==i?guess:0,transfers:pair(transfers),chain,change,attacks,last},
   plan:m.plan?{c:vec(m.plan.c,s),x:s*m.plan.x,z:s*m.plan.z}:null,
   result:m.result?{...m.result,...ownRecovery(m.result,i),pointWinner:coop?m.result.pointWinner:m.result.pointWinner^i,w:coop?m.result.w:m.result.w^i,win:coop?m.result.win:m.result.w===i}:null,
   decision:own?m.decision:null,flipped:m.flips[i],power:own?m.power:0,window:own?m.window:.4
 }
 if(m.state==='over')response.log=review(m,i)
 if(full&&m.flight){
  // JSON turns Infinity into null, which a velocity clamp interprets as zero.
  // Omit the unbounded serve cap so both clients use fly's default.
  const [c,t,kind,power,risk,cap]=m.params
  response.path=[vec(c,s),vec(t,s),kind,power,risk]
  if(Number.isFinite(cap))response.path.push(cap)
 }
 return response
}
export function review(m,i){
 const pair=a=>[a[i],a[1-i]]
 return m.log.map(x=>({set:x.set,round:x.round,w:x.w^i,reason:i?x.reason.replace(/你猜|对手猜/,t=>t==='你猜'?'对手猜':'你猜'):x.reason,score:pair(x.score),rackets:pair(x.rackets),energy:[x.energy[i],approx(x.energy[1-i])],work:x.work?[x.work[i]]:null,late:!i&&x.late}))
}
export function eventFor([name,p],i,coop=false){
 const s=side(i)
 if(name==='hit')return [name,{...p,side:p.side^i,c:vec(p.c,s),fatigue:p.side!==i&&p.fatigue!=null?approx(p.fatigue):p.fatigue}]
 if(name==='ready')return [name,p^i]
 if(coop&&name==='point')return [name,{...p,...ownRecovery(p,i)}]
 if(name==='point'||name==='over')return [name,{...p,...ownRecovery(p,i),pointWinner:p.pointWinner^i,w:p.w^i,win:p.w===i}]
 if(name==='land'||name==='net')return [name,vec(p,s)]
 if(name==='step')return [name,{...p,i:p.i^i,b:{x:p.b.x*s}}]
 if(name==='pass')return [name,{...p,i:p.i^i,x:p.x*s}]
 if(name==='swing')return [name,{...p,i:p.i^i}]
 return [name,p]
}
export class Remote {
 constructor(send){this.send=send;this.keys={};this.aim={x:0,y:0};this.charge=0;this.speed=1;this.frame=-1;this.log=[]}
 apply(data){
   if(data.frame<this.frame)return false
   if(data.attempt!==this.attempt&&data.state==='ready'&&data.server===0)this.aim={x:-data.side*.37,y:0}
   const v=this.predicted
   if(v&&(v.attempt!==data.attempt||v.rally!==data.rally||data.ack>=v.seq||data.decision||data.failed||data.state==='point'))this.predicted=null
   if(this.predicted)data.actors[0].shot={...v.shot,time:Math.min(-.024,v.shot.time+data.time-v.at)}
   const old=this.actors
   if(data.path){
     const [from,to,kind,power,risk,cap]=data.path
     this.flight=fly(from,to,kind,power,risk,cap??Infinity)
   }
   if(data.state==='ready'||data.state==='serve')this.flight=null
   if(old&&this.attempt===data.attempt&&this.state==='flight'&&data.state==='flight'){
     for(let j=0;j<2;j++){
       const b=data.actors[j],a=old[j]
       if(Math.hypot(a.x-b.x,a.z-b.z)<.35){b.x=a.x*.24+b.x*.76;b.z=a.z*.24+b.z*.76}
     }
   }
   Object.assign(this,data)
   ;[this.p,this.a]=this.actors;this.ai=players[this.a.player];this.age=0
   return true
 }
 advance(dt){
   if(this.age>.06)return
   this.age+=dt;dt/=rate(this)
   this.time+=dt;this.elapsed+=dt
   if(this.predicted&&this.p.shot)this.p.shot.time=Math.min(-.024,this.p.shot.time+dt)
   // Interpolate service hands and the falling cork on the same clock.
   // Only the launch packet can advance the stroke past impact.
   if(this.state==='serve'){
     const shot=this.actors[this.server].shot
     if(shot?.kind==='serve')shot.time=Math.min(0,this.elapsed-.236)
     return
   }
   if(this.state!=='flight'||!this.flight)return
   this.air=Math.min(this.flight.end,this.air+dt)
   this.ball=this.flight.at(this.air)
   for(const a of this.actors){a.x+=a.vx*dt;a.z+=a.vz*dt;if(a.shot&&!(a===this.p&&this.predicted))a.shot.time+=dt}
 }
 get incoming(){return this.state==='flight'&&this.hitter===1&&!this.fault}
 get eta(){return this.plan?this.plan.c.t-this.air:10}
 aimFor(action,serve){return target(this.decision?.special||action,this.decision?.aim||this.aim,0,serve,this.side,this.decision?.kind)}
 press(action){
   if(this.predicted||this.decision)return
   const serve=this.state==='ready'&&!this.server&&!this.lockout
   if(!serve&&(!this.incoming||this.failed||this.p.cool>0))return
   if(serve&&!['long','touch','attack'].includes(action))return
   const c=serve?{x:this.p.x+.08,y:1.1,z:this.p.z-.73}:action==='dive'?this.plan.c:contactNow(this)
   if(!c||!serve&&(this.eta>this.window+.1||this.eta < -lateWindow)){this.send('hit',{action,aim:this.aim});return false}
   const dx=c.x-this.p.x,dz=this.p.z-c.z,d=Math.hypot(dx,dz)
   const normal=['rush','veil'].includes(action)?armed(this.p)?specialAction(this.p.player,action):action==='veil'?'touch':'long':action
   const kind=serve?'serve':stroke(normal,c,{eta:this.eta,energy:this.p.energy*100,d,depth:this.p.z,forward:dz>0,fit:inReach(this.p,c,0)})
   const seq=this.send('hit',{action,aim:this.aim})
   if(!kind||!seq||this.p.cool>0)return
   // Visual wind-up only. No speculative impact, scoring, stamina or audio.
   const shot={kind,manual:true,contact:c,time:serve?-.236:-Math.max(.06,this.eta),back:serve?action==='touch':hand(dx,c.y,this.flipped)}
   this.p.shot={...shot};this.predicted={seq,at:this.time,rally:this.rally,attempt:this.attempt,shot}
 }
 flip(){this.send('flip')}
 swap(){this.send('swap')}
 confirmBreak(){this.send('confirm')}
 call(_,v){this.send('call',{v})}
}

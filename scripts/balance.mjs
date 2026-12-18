// Run with node scripts/balance.mjs. No changes to saved games or ratings.
import {Match,kit,contactNow,inReach,players} from '../src/game.js'
import {footwork} from '../tests/footwork.js'
for(const ms of [0,165,255]){
 const results=[[0,0],[0,0],[0,0]],times=[]
 for(const h of [1.98,2.25,2.53])for(const z of [3,4,5.8])for(const d of [3.2,4.2,5.65,6.5])for(const x of [-2,0,2]){
  const m=new Match({online:true,first:1,kits:[kit(3),kit(2)],seed:89})
  m.p.x=0;m.p.z=3.6
  m.launch(1,{x:0,y:h,z:-z},'smash',{x,y:0,z:d},.98)
  const group=x===0?0:d<5.4?1:2
  times.push(m.eta+2*m.defense/432)
  let fired=false
  for(let n=0;n<500&&m.state==='flight'&&m.hitter===1;n++){
    if(n>=Math.ceil(.144*ms)){
      m.keys=footwork(m)
      const c=contactNow(m)
      if(!fired&&m.eta<=.185&&c&&inReach(m.p,c,0)){
        m.request('touch');fired=true
      }
    }
    m.tick()
  }
  results[group][0]+=+(m.hitter===0&&!m.flight.net)
  results[group][1]++
 }
 console.log({delayMs:ms,shortestMs:Math.round(Math.min(...times)*1000),returns:results})
}
const data=players.map(v=>({name:v.name,games:0,wins:0,points:0,conceded:0,special:0,answered:0}))
for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)for(let seed=72;seed<72+Number(process.argv[2]||12);seed++)for(const ids of [[a,b],[b,a]]){
 const m=new Match({seed,level:1,bots:true,first:0,goal:5,kits:ids.map(i=>kit(i))})
 for(let n=0;n<220000&&m.state!=='over';n++)m.tick()
 if(m.state!=='over')throw Error('Match timeout')
 ids.forEach((id,i)=>{
   const d=data[id]
   d.games++;d.wins+=+(m.result.w===i);d.points+=m.score[i];d.conceded+=m.score[1-i]
   m.events.forEach((v,j)=>{
     if(!v.special||v.i!==i)return
     d.special++
     if(m.events[j+1]?.attempt===v.attempt)d.answered++
   })
 })
}
console.table(data)

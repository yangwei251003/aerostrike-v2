import {Match,kit} from './src/game.js'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {readFileSync,writeFileSync} from 'node:fs'
import {cpus} from 'node:os'
const pairs=[]
for(let a=0;a<16;a++)for(let b=a;b<16;b++)pairs.push([a,b])
const focus=workerData?.focus||process.argv.includes('--recheck')
const confirm=workerData?.confirm||process.argv.includes('--confirm')
const extended=workerData?.extended||process.argv.includes('--audit-outliers')
if(extended){
 const data=JSON.parse(readFileSync('docs/balance.json','utf8'))
 const list=data.out.filter(r=>r.a!==r.b&&Math.abs(r.wins/(2*data.rounds)-.5)>.050001)
 pairs.splice(0,pairs.length,...list.map(({a,b})=>[a,b]))
}
if(confirm)pairs.splice(0,pairs.length,...Array.from({length:3},()=>[[3,4],[13,14]]).flat())
if(focus)pairs.splice(0,pairs.length,[1,15],[2,15])
if(isMainThread){
 const count=Math.min(6,cpus().length),rounds=Number(process.argv[2]||50)
 const rows=await Promise.all(Array.from({length:count},(_,idx)=>new Promise((res,rej)=>{
   const w=new Worker(new URL(import.meta.url),{workerData:{idx,count,rounds,focus,extended,confirm}})
   w.on('message',res);w.on('error',rej)
 })))
 const out=rows.flat().sort((a,b)=>a.a-b.a||a.b-b.b)
 const sum=k=>out.reduce((s,x)=>s+x[k],0)
 const n=out.length*rounds*2
 console.log({pairs:out.length,n,stalled:sum('stalled'),seat:sum('seat')/n,rally:sum('shots')/sum('points')})
 writeFileSync(confirm?'docs/confirm.json':extended?'docs/outliers.json':focus?'docs/recheck.json':'docs/balance.json',JSON.stringify({n,rounds,out},null,2))
}else{
 const {idx,count,rounds}=workerData,rows=[]
 for(let j=idx;j<pairs.length;j+=count){
   const [a,b]=pairs[j],row={a,b,wins:0,seat:0,shots:0,points:0,stalled:0}
   const build=n=>kit(n>>2,n%4,(n+1)%4)
   for(let t=0;t<rounds;t++)for(let swap=0;swap<2;swap++){
     const kits=swap?[build(b),build(a)]:[build(a),build(b)]
     const m=new Match({kits,mode:'standard',bots:true,level:1+(t%2),fixed:true,first:t%2,seed:(confirm?224581:extended?8127891:focus?1083417:23571)+t*101+j})
     while(m.state!=='over'&&m.time<3000){
       if(m.state==='point')m.next();else m.tick()
     }
     if(m.state!=='over'){row.stalled++;continue}
     row.wins+=+(m.result.w===swap);row.seat+=+m.result.win
     row.shots+=m.events.length;row.points+=m.round
   }
   rows.push(row)
 }
 parentPort.postMessage(rows)
}

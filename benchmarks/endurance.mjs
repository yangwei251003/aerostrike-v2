import {Match,kit} from '../src/game.js'
for(const goal of [5,15]){
 const runs=[],by=[]
 for(let s=0;s<48;s++){
   const m=new Match({level:1,seed:s*785+5,bots:true,goal,mode:'single',fixed:true,kits:[kit(s%4),kit((s+1)%4)]})
   const rows=[]
   while(m.state!=='over'&&m.time<1500){
     m.tick()
     if(m.state==='point'){
        rows.push([m.rally,...m.actors.map(b=>+((b.work?.before??b.energy)*100).toFixed(1)),...m.actors.map(b=>+(b.energy*100).toFixed(1)),+(m.p.work?.metres||0).toFixed(2)])
        m.next()
     }
   }
   if(s===1)console.log('sample',JSON.stringify(rows.slice(0,9)))
   runs.push([rows.length,rows.reduce((a,b)=>a+b[0],0)/rows.length,rows.at(-1)[3],rows.at(-1)[4],Math.min(...rows.map(x=>x[1])),rows.reduce((a,v)=>a+(v[3]<=10),0)])
 }
 console.log('games, rally, player last, ai last, p min, empty',goal,runs[0].map((x,i)=>+(runs.reduce((a,v)=>a+v[i],0)/runs.length).toFixed(2)))
}

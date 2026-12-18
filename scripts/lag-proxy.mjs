// Two loopback-only test clients. Forward to a local server with ordered
// queuing, bounded jitter and occasional 100 ms stalls, just like TCP.
import {createServer, get} from 'node:http'
import {WebSocketServer,WebSocket} from 'ws'
const host='127.0.0.1',port=Number(process.env.TARGET_PORT||8243)
const delays=[Number(process.argv[2]||20),Number(process.argv[3]||85)]
for(const [i,base] of delays.entries()){
 if(!Number.isFinite(base)||base<0||base>500)throw Error('Choose a one-way delay in 0..500 ms')
 const http=createServer((req,res)=>{
   if(req.method!=='GET'||!['/','/index.html'].includes(req.url)){res.writeHead(404).end();return}
   get({host,port,path:'/'},src=>{
     res.writeHead(src.statusCode,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
     src.pipe(res)
   }).on('error',()=>res.writeHead(503).end())
 })
 const localPort=8245+i
 const sockets=new WebSocketServer({server:http,path:'/play',maxPayload:4096,perMessageDeflate:false})
 sockets.on('connection',(down,req)=>{
   if(req.headers.origin!=='http://'+host+':'+localPort){down.close(1008);return}
   const up=new WebSocket('ws://'+host+':'+port+'/play',{origin:'http://'+host+':'+port})
   const close=()=>{down.terminate();up.terminate()}
   for(const [from,to] of [[down,up],[up,down]]){
     let previous=0,n=0,timer
     const queue=[]
     function flush(){
       timer=null
       while(queue.length&&queue[0].due<=performance.now()){
         const {bytes}=queue.shift()
         const forward=()=>{if(to.readyState===1)to.send(bytes,{binary:false})}
         if(to.readyState===0)to.once('open',forward)
         else forward()
       }
       if(queue.length)timer=setTimeout(flush,Math.max(1,Math.ceil(queue[0].due-performance.now())))
     }
     from.on('message',bytes=>{
       const now=performance.now(),jitter=Math.sin(++n*3.74)*Math.min(16,base*.25)
       const stall=i&&n%113===0?100:0
       previous=Math.max(previous,now+base+jitter+stall)
       queue.push({due:previous,bytes})
       if(!timer)timer=setTimeout(flush,Math.ceil(previous-now))
     })
     from.on('close',close);from.on('error',close)
   }
 })
 http.listen(localPort,host,()=>console.log('http://'+host+':'+localPort,'delay',base,'ms each way'))
}

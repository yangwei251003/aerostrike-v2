import {connect,defaultServer} from './online.js'
import {Remote} from './sync.js'
import {weekly,challenge,lessons,guidance,bestOf} from './formats.js'
import {extra,names,keys,validSkin,acquire,safe} from './interface.js'
import {Match,players,shots,rackets,kit,caps,modes} from './game.js'
import {Replay} from './replay.js'
import {step,clamp} from './flight.js'
import {createView} from './view.js'
import {createAudio} from './audio.js'
import cover from './art/intercept.png'
import still from './art/shuttle.png'
import {mount,detach,command} from './studio.js'
import {catalog} from './atelier.js'
import {squad,workshop,afterAction,pointWork,staminaHud,breakdown} from './presentation.js'
import {tired} from './endurance.js'
import title from './title.ttf'

const $=s=>document.querySelector(s),el=id=>document.getElementById(id)
const text=(id,v)=>{const a=el(id);if(a.textContent!==String(v))a.textContent=v}
const html=(id,v)=>{const a=el(id);if(a.dataset.content!==v){a.innerHTML=v;a.dataset.content=v}}
const show=(id,v)=>el(id).hidden=!v
const ui=el('overlay'),section=$('section'),court=el('court'),audio=createAudio()
const face=new FontFace('Barlow','url('+title+')')
document.fonts.add(face);face.load()
el('poster').style.backgroundImage='url('+cover+')'

const dataKey='aerostrike-v2'
let old={}
try{old=JSON.parse(localStorage.getItem(dataKey))||{}}catch{}
const opt={level:0,goal:5,player:0,rival:1,main:0,reserve:1,skin:0,bird:0,suit:0,fx:0,binds:{},feint:false,crowd:.64,cue:.78,motion:matchMedia('(prefers-reduced-motion:reduce)').matches?0:.74,assist:true,
  help:true,sfx:.9,music:.5,trail:true,quality:2,fov:64,sens:1,...old.opt}
const rec={items:[],book:{},stamps:[],quick:0,online:0,games:0,wins:0,speed:0,best:0,tours:0,perfect:0,...old.rec}
for(const [k,list] of Object.entries(catalog))if(!Number.isInteger(opt[k])||!list.names[opt[k]])opt[k]=0
if(!validSkin(opt.skin,rec))opt.skin=0
let tab='suit',draft={},wearFrom='',lastBreath=-5
const rendered=()=>tryOn?{...opt,...draft,plain:false}:opt
const save=()=>{try{localStorage.setItem(dataKey,JSON.stringify({opt,rec}))}catch{}}
const sync=()=>{
  const b=players[opt.rival]
  text('level',b.name+' · '+names[opt.level]);text('goal',opt.goal+' 分局')
  audio.volumes(opt.sfx,opt.music,opt.crowd,opt.cue)
}
sync()
let game=null,view=null,pane='',scene='menu',stage=0,prev='',last=performance.now(),debt=0,slow=0,transit=false
let pageIndex=0
let hideTime=0,flash=0,pressed='',heldSince=0,source=''
let net,room,seat=0,serverError='',netStatus=0,controlsAt=0,preview=0,week=weekly(),bind='',tryOn=false
const invited=new URLSearchParams(location.hash.slice(1))
let code=invited.get('room')||'',endpoint=invited.get('server')||defaultServer
if(code)setTimeout(()=>modal('online'),5)
addEventListener('hashchange',()=>{
 const p=new URLSearchParams(location.hash.slice(1)),id=p.get('room')
 if(scene==='menu'&&!room&&id){
    code=id;endpoint=p.get('server')||defaultServer;serverError='';modal('online')
 }
})
const myKit=()=>kit(opt.player,opt.main,opt.reserve,tryOn?draft.skin:validSkin(opt.skin,rec)?opt.skin:0,tryOn?draft.suit:opt.suit)
let freeze=false,film,restore

const icon=s=>'<svg><use href="#'+s+'"/></svg>'
const btn=(op,label,style='soft')=>'<button class="'+style+'" data-op="'+op+'">'+label+'</button>'
const row=(a,b)=>'<div class="row"><span>'+a+'</span>'+b+'</div>'
const choose=(op,a,b,active=false)=>btn(op,a+'<small>'+b+'</small>','option'+(active?' active':''))
const grid=items=>'<div class="records">'+items.map(([v,k])=>'<div><b>'+v+'</b><small>'+k+'</small></div>').join('')+'</div>'
const unit=(k,n)=>n+(k==='fov'?'°':'%')
const range=(s,k,a=0,b=100,v=100)=>row(s,'<output>'+unit(k,Math.round(opt[k]*v))+'</output><input aria-label="'+s+'" type="range" data-k="'+k+'" data-v="'+v+'" min="'+a+'" max="'+b+'" value="'+Math.round(opt[k]*v)+'">')
const toggle=(s,k)=>row(s,btn(k,opt[k]?'开启':'关闭',''))
const primary=(o,s)=>btn(o,s,'primary')
const closeButton='<button class="exit" aria-label="返回" data-op="back">'+icon('close')+'</button>'
function modal(p){
   const same=pane===p,scroll=same?section.scrollTop:0,focused=same?document.activeElement?.dataset?.op:null
   if(!pane)prev=document.activeElement
   if(p!=='wear'&&p!=='kit')detach()
   section.dataset.page=p
   section.classList.toggle('hasBay',p==='kit'||p==='wear')
   pane=p;show('overlay',true)
   let h='',tag='',body=''
   section.classList.toggle('wide',['kit','more','rules','analysis'].includes(p))
   const custom=p==='kit'?squad(opt):p==='wear'?workshop(opt,draft,tab,rec,room):extra(p,{opt,rec,game,btn,row,choose,primary,toggle,range,room,i:seat,preview,week,endpoint,code,bind,net,err:serverError})
   if(custom){[tag,h,body]=custom}
   else if(p==='level'){
    tag='SELECT RIVAL';h='选择对手'
    body=players.map((v,i)=>choose('rival'+i,v.name,v.style,i===opt.rival)).join('')+'<h3>AI 反应与判断</h3>'+names.map((n,i)=>choose('level'+i,n,['偏向过渡','主动调动','预判反击'][i],opt.level===i)).join('')+primary('back','确认')
   }else if(p==='goal'){
    tag='MATCH FORMAT';h='单局赛制'
    body=[5,11,15,21].map(v=>choose('goal'+v,v+' 分制','净胜两分 · '+caps[v]+' 分封顶',v===opt.goal)).join('')
   }else if(p==='help'){
    tag='CONTROLS';h='打好第一拍'
    body='<p>左键发长球。来球白圈收成绿色时点按回球。想加力，可在显示「等待来球」时按住，绿圈时松开。</p>'+
      '<div class="callout">稳住回合能省体力。急转、冲刺与极限伸展额外扣点，杀球 −9、跳杀 −14、鱼跃 −18。低于 25 点不跳杀，低于 30 点不能鱼跃。每分按球员恢复，低体力时额外回气。</div>'+row('<kbd>鼠标</kbd> 或 <kbd>方向键</kbd>','指定左右落点，上深下浅')+
      row('<kbd>左键</kbd> / <kbd>J</kbd>','长发球 · 高远 · 挑后场')+
      row('<kbd>右键</kbd> / <kbd>K</kbd>','短发球 · 吊球 · 搓网前')+
      row('<kbd>空格</kbd> / <kbd>L</kbd>','高球扣杀 · 中球平抽 · 低球救起')+
      row('<kbd>Q</kbd> / <kbd>X</kbd>','追身换握 / 快捷平抽')+
      row('<kbd>E</kbd> / <kbd>C</kbd>','提前跳杀 / 低位救球')+
      row('<kbd>B</kbd> / <kbd>Enter</kbd>','间歇换拍 / 确认下一局')+
      row('<kbd>W A S D</kbd> + <kbd>Shift</kbd>','手动移动 · 加速追球')+
      row('<kbd>Tab</kbd> / <kbd>H</kbd> / <kbd>V</kbd>','跑位辅助 / 操作 / 提示')+
      row('<kbd>Esc</kbd> / <kbd>F</kbd> / <kbd>R</kbd>','暂停 / 全屏 / 慢放')+
      '<p>小地图上，黄框是当前目标，白点是你，橙点是对手，蓝圈是接球站位。可在击球前继续调整方向。辅助开启时也能用 WASD 抢位，松开即恢复。</p>'+primary('back','明白了')
   }else if(p==='tour'){
    tag='OPEN SERIES';h='巡回挑战'
    body='<p>依次击败四位对手，拿下巡回赛奖杯。每场 15 分三局两胜，落败后可以重试当前场。</p>'+
      players.map((v,i)=>row('0'+(i+1)+'　'+v.name,'<small>'+names[Math.min(i,2)]+'　/　'+v.style+'</small>')).join('')+primary('t0','挑战林澈')
   }else if(p==='drill'){
    tag='TRAINING';h='专项训练'
    body=primary('learn','新手课堂 · 三键入门')+btn('week','每周战术题')+'<p>无局分限制，自动补球。先练击球时机，再控制方向。陪练尽量按选定线路回球，遇到死球或低球会调整。</p>'+
    choose('d0','01　高远与扣杀','后场高球')+choose('d1','02　网前手感','前场短球')+choose('d2','03　接杀防守','先挑球，再接杀')
   }else if(p==='stats'){
    tag='PERSONAL BEST';h='我的战绩'
    body=grid([[rec.games,'标准赛完赛'],[rec.quick,'快速对战'],[rec.online,'好友赛完赛'],[rec.wins,'标准赛胜场'],[rec.onlineWins||0,'好友赛胜场'],[rec.tours,'巡回赛冠军'],[rec.speed,'最高球速 km/h'],[rec.best,'最长回合 · 拍'],[rec.perfect,'精准击球']])+(rec.recent||[]).slice(0,4).map(x=>row(x.void?'无结果':x.win?'胜':'负',x.score.join(' – ')+'　'+safe(x.reason))).join('')+'<p>战绩保存在当前浏览器。专项训练不计入比赛记录。</p>'+primary('back','返回')
   }else if(p==='options'){
    tag='SETTINGS';h='比赛设置'
    body='<div class="settings"><div><h3>音量与镜头</h3>'+
      range('击球','sfx')+range('场馆','crowd')+range('提示','cue')+range('音乐','music')+range('镜头动感','motion')+range('垂直视角','fov',55,82,1)+range('瞄准灵敏度','sens',60,155)+
      row('画质',btn('quality',['流畅','均衡','精细'][opt.quality],''))+
      '</div><div><h3>操控与辅助</h3>'+
      toggle('临场变线 · 跨区消耗 2 点','feint')+toggle('两次点按蓄力','twoTap')+toggle('单按冲刺 · 松开方向键结束','sticky')+toggle('辅助跑位','assist')+row('球路提示与小地图',btn('helpToggle',opt.help?'开启':'关闭',''))+toggle('球速拖影','trail')+toggle('统一默认外观','plain')+btn('keys','自定义击球按键')+'</div></div>'+primary('back','完成')
   }else if(p==='pause'){
    tag='TIME OUT';h='暂停'
    body=game?.opts.online?primary('resume','继续 · 比赛仍在进行')+btn('retire','退出比赛'):primary('resume','继续比赛')+(film?.available?btn('playback','回看最近几拍　R'):'')+btn('help','操作指南')+btn('options','比赛设置')+btn('reset','重新开始本场')+btn('home','返回主菜单')
   }else if(p==='analysis'){
    tag='RALLY REVIEW   /   2.1';h='逐分复盘'
    const rows=game.log.slice().reverse().slice(pageIndex*8,pageIndex*8+8)
    const [advice]=guidance(game)
    body='<p>'+advice+'　右侧体力已计入恢复。</p>'+rows.map(z=>row(
       '第 '+z.set+' 局　'+z.score.join('–')+'　'+(z.w?'失':'得'),
       '<small>'+safe(z.reason)+'　'+rackets[z.rackets[0]]+'　'+Math.round(z.energy[0]*100)+'%</small>')+breakdown(z)).join('')+
      (pageIndex?btn('newer','较新八分'):'')+((pageIndex+1)*8<game.log.length?btn('older','更早八分'):'')+
      (!game.opts.online?btn('retryLesson','练同类喂球'):'')+primary('summary','回到结算')
   }else if(p==='summary'){
    const win=game.result.win,tour=game.opts.mode==='tour',s=game.stats,online=game.opts.online
    tag=tour?'OPEN SERIES   /   0'+(stage+1):'FULL TIME'
    const coop=game.opts.mode==='coop'
    h=game.result.void?'无结果':coop?win?'配合成功':'配合失败':win?(tour&&stage===3?'巡回赛冠军':'赢下比赛'):'惜败'
    const [advice]=guidance(game)
    body='<div class="final">'+(coop?'成功':'你')+'<b>'+game.score[0]+'</b><b>:</b><b>'+game.score[1]+'</b>'+(coop?'未达成':game.ai.name)+'</div>'+
     (game.history.length?row('各局比分',game.history.map(z=>z.join('–')).join('　')):'')+
     (game.opts.mode==='predict'?row('预测星数',game.fmt.stars.join('　:　')):'')+
     grid([[s.best,'最长相持'],[s.speed,'最高 km/h'],[s.smash,'杀球'],[s.hits,'回球'],[Math.round(s.perfect/Math.max(1,s.hits)*100)+'%','精准率'],[s.errors,'失误']])+
     afterAction(game)+'<p>'+safe(game.result.reason)+'　'+advice+'</p>'+
     (online?(room?primary('again',room.again[seat]?'等待对方同意…':room.again[1-seat]?'同意再战':'邀请再战')+(room.again.some(Boolean)?btn('decline','取消再战'):''):btn('online','重新连接')):
      tour&&win&&stage<3?primary('advance','下一站 · '+players[stage+1].name):tour&&win?primary('t0','再战巡回赛'):primary('reset','再来一场'))+
     (game.log.length&&game.opts.mode!=='coop'?btn('analysis','逐分复盘'):'')+(film?.available?btn('playback','慢放最近几拍'):'')+(!online?btn('retryLesson','练这一拍')+btn('reselect','换人再战'):'')+btn('home','返回主菜单')
   }else{
    tag='GRAPHICS';h='无法进入球场';body='<p>请使用支持 WebGL 2 的桌面浏览器，并开启硬件加速。</p>'+btn('home','返回')
   }
   const art=['drill','week','learn','tour','more','online','lobby','help','stats','level','goal','trainingEnd'].includes(p)
   section.innerHTML=(p==='summary'?'':closeButton)+'<div class="heading'+(art?' still':'')+'"><div class="tag">'+tag+'</div><h2 id="dialogTitle">'+h+'</h2></div>'+body
   if(art){const img=new Image();img.src=still;img.alt="";section.querySelector(".heading").prepend(img)}
   section.scrollTop=scroll
   if(p==='wear'||p==='kit')mount(el('turntable'),p==='kit'?'suit':tab,p==='kit'?opt:{...opt,...draft},()=>audio.hit('drive',.94,'player',0,false,opt.main,0,true))
   section.querySelectorAll('button').forEach(b=>{if(b.classList.contains('selected')||b.classList.contains('active'))b.setAttribute('aria-pressed','true')})
   const aim=focused&&[...section.querySelectorAll('button')].find(v=>v.dataset.op===focused)
   ;(aim||section.querySelector('.tabs .selected,.pro.selected,.primary,.option,.exit'))?.focus({preventScroll:true})
}
function close(){
  detach();pane='';show('overlay',false);section.innerHTML=''
  if(scene==='menu'&&prev?.focus)prev.focus({preventScroll:true})
}
function back(){
  bind=''
  if(pane==='analysis')return modal('summary')
  if(pane==='kit'||pane==='rules'||pane==='wear'||pane==='acquire'){
    if(pane==='acquire')return modal('wear')
    if(pane==='wear')return wearFrom?modal(wearFrom):close()
    if(room)return modal('lobby')
  }
  if(pane==='lobby')return cmd('leave')
  if(pane==='online'&&net&&!room){net.close();net=null;banner('')}
  if(pane==='keys')return modal('options')
  if(game?.opts.online&&scene==='play')return close()
  if(scene==='over')return home()
  if(scene==='pause'&&pane!=='pause')return modal('pause')
  if(scene==='pause')return resume()
  close()
}
function home(){
  if(net){net.send('leave');net.close();net=room=null}
  if(location.hash.includes('room='))try{history.replaceState(null,'',location.href.split('#')[0])}catch{};show('connect',false);tryOn=false
  game=null;scene='menu';show('menu',true);show('hud',false);show('replay',false);court.style.display='none'
  close();audio.mode('menu');sync()
}
function release(){
 pressed='';source='';if(game)game.charge=0
 if(game)game.keys={}
}
function pause(p='pause'){
  if(scene!=='play')return
  if(game.opts.online){release();game.send('release');modal(p);return}
  scene='pause';release();audio.mode('pause');modal(p)
}
function resume(){
  if(game?.opts.online){close();return}
  scene='play';last=performance.now();debt=0;close();audio.mode('play')
}
function finish(d){
  scene='over';release();audio.mode('end')
  const m=game.opts.mode
  if(m==='week'||m==='learn'){
   const t=game.fmt
   if(m==='week'){
    const id=[game.opts.week,game.opts.feed].join('-')
    bestOf(rec.book,id+'-'+(+game.opts.assist),t,game.opts.feed)
    if(d.win&&!rec.stamps.includes(id))rec.stamps.push(id)
    if(rec.stamps.length>=3)acquire(1,rec)
    if(rec.stamps.length>=6)acquire(2,rec)
   }
   save();modal('trainingEnd');return
  }
  if(game.opts.online){
    rec.recent??=[]
    if(d.void&&serverError){modal('summary');return}
    if(!rec.recent.some(x=>x.id===game.id)){
      rec.recent.unshift({id:game.id,reason:d.reason,win:d.win,void:d.void,score:game.score.slice()})
      rec.recent.length=Math.min(20,rec.recent.length)
      if(!d.void){rec.online++;rec.onlineWins=(rec.onlineWins||0)+(+d.win)}else{save();modal('summary');return}
    }else{modal('summary');return}
  }else if(!d.void){
   if(m==='single')rec.quick++

   else if(game.need===2){rec.games++;rec.wins+=+d.win}
  }
  rec.best=Math.max(rec.best,game.stats.best)
  rec.tours+=+(d.win&&game.opts.mode==='tour'&&stage===3)
  rec.speed=Math.max(rec.speed,game.stats.speed);rec.perfect+=game.stats.perfect
  save();modal('summary')
}
async function start(mode='single',level=opt.level,feed=0){
  if(transit)return
  transit=true;close();show('loading',true);scene='enter';stage=level;lastBreath=-5
  await face.loaded.catch(()=>{})
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  try{
    if(!view)view=await createView(court)
    court.style.display='block'
    view.resize(opt.quality);slow=0
    film=new Replay()
    const opponent=mode==='tour'?stage:opt.rival
    game=new Match({level:Math.min(level,2),goal:opt.goal,mode,assist:opt.assist,feed,week,feint:opt.feint,kits:[myKit(),kit(opponent,opponent,opponent?0:1)]},events)
    release();hideTime=flash=0;last=performance.now();debt=0
    audio.mode('play');show('hud',true)
    identify()
    view.draw(game,rendered(),.016,true)
    updateHud(null);show('menu',false);scene='play';last=performance.now()
    document.activeElement?.blur()
  }catch(e){
    console.error(e);scene='menu';show('hud',false);show('menu',true);modal('error')
  }finally{transit=false;show('loading',false)}
}
function toast(v,d=.75){
  hideTime=game.time+d;html('message',v)
}
function playback(){
 if(!film?.available||!game||scene==='replay'||game.opts.online&&scene!=='over')return
 restore=scene;release();close();scene='replay'
 film.play();show('hud',false);show('replay',true);audio.mode('play')
 view.draw(film.list[0],opt,.016,true)
 last=performance.now()
}
function replayTick(dt){
 const f=film.step(dt,(ev,d,s)=>{
   if(ev==='hit'){audio.hit(d.kind,d.q,d.side?'ai':'player',clamp((d.c.x-s.p.x)/4,-1,1),d.back, (d.side?s.a:s.p).main,d.fatigue);view.impact(d)}
   if(ev==='swing'&&!d.i)audio.swing(d.s.kind,.72)
   if(ev==='net')audio.net()
   if(ev==='land')audio.land()
 })
 view.draw(f,rendered(),dt*.52)
 $('#replay div').style.transform='scaleX('+film.fraction+')'
 if(film.ended)endReplay()
}
function endReplay(){
 if(scene!=='replay')return
 show('replay',false);show('hud',true);scene=restore
 view.draw(game,rendered(),.016,true);last=performance.now()
 if(scene==='pause'){audio.mode('pause');modal('pause')}
 if(scene==='over'){audio.mode('end');modal(['learn','week'].includes(game.opts.mode)?'trainingEnd':'summary')}
}
function events(ev,d){
 if(ev==='ready'){film.reset();audio.score(...(game?.score||[0,0]))}
 if(['swing','hit','net','land'].includes(ev))film.sound(ev,d)
 const side=i=>i?'ai':'player',pan=x=>clamp((x-(game?.p.x||0))/4,-1,1)
 if(ev==='ready'){
   hideTime=0;audio.ui('ready');heldSince=0;pressed='';flash=0
   html('pace','')
 }else if(ev==='hit'){
   if(!d.side){pressed='';game.charge=0}
   audio.hit(d.kind,d.q,side(d.side),view.pan(d.c),d.back,game.actors[d.side].main,d.fatigue);view.impact(d)
   if(Number.isFinite(d.speed)&&d.speed)html('pace',Number(d.speed)+'<small>KM/H</small>')
   if(!d.side&&!d.feeding){
     if(d.kind!=='serve')toast((d.back?'反手':'正手')+shots[d.kind]+'<small>'+(d.changed?'变线命中':d.boost>.62?'蓄力命中':d.q>.89?'精准':Math.abs(d.diff)>.064?d.early?'偏早':'偏晚':'伸展回球')+'</small>')
     flash=opt.motion*(d.kind==='smash'?.65:.13)
     if(!game.opts.online&&opt.motion>0&&d.kind==='jump')slow=.019
   }
 }else if(ev==='pass'&&!d.i)audio.pass(d.speed,pan(d.x))
 else if(ev==='swing')audio.swing(d.s.kind==='jump'?'smash':d.s.kind,d.i?.55:game.power*.46+.54,d.i?pan(game.a.x):.26,!!d.i)
 else if(ev==='step'){audio.step(clamp(d.mag*.18,.27,1),side(d.i),pan(d.b.x));if(d.fall)audio.slide(pan(d.b.x),d.i)}
 else if(ev==='point'){
   pressed='';game.charge=0
   audio.score(...game.score);audio.point(d.win,d.final,game.rally)
   if(game.rally>9||game.p.energy<.58)audio.breath(.43+.53*tired(game.p.energy))
   text('verdict',d.win?'你得分':'对手得分')
   text('reason',d.reason+'　/　'+game.rally+' 拍')
   el('win').style.borderColor=d.win?'var(--lime)':'#fd755a'
 }else if(ev==='over')finish(d)
 else if(ev==='net')audio.net()
 else if(ev==='land')audio.land(pan(d.x))
 else if(ev==='hint')toast(d,.52)
}
const ctx=$('#map canvas').getContext('2d')
const toX=x=>128+x*44,toZ=z=>211+z*30.5
function map(){
 const {a,p,ball,flight:f}=game,c=ctx
 c.clearRect(0,0,256,422)
 c.fillStyle='#237465ac';c.fillRect(14,7,228,408)
 c.strokeStyle='#c2d9dc99';c.lineWidth=3;c.strokeRect(14,7,228,408);c.beginPath()
 for(const s of [-1,1]){
   c.moveTo(14,toZ(1.98*s));c.lineTo(242,toZ(1.98*s));c.moveTo(128,toZ(s*1.98));c.lineTo(128,toZ(s*6.7))
 }
 c.stroke();c.fillStyle='#f2faff';c.fillRect(4,209,248,4)
 function dot(v,r,color){
   c.fillStyle=color;c.beginPath();c.arc(toX(v.x),toZ(v.z),r,0,Math.PI*2);c.fill()
 }
 const target=game.aimFor(game.decision?.action||pressed||(!f?'long':'attack'),!game.server&&!f)
 c.strokeStyle='#cfff31';c.lineWidth=5
 c.strokeRect(toX(target.x)-13,toZ(target.z)-13,26,26)
 if(game.incoming){
   c.strokeStyle='#88eeff';c.beginPath();c.arc(toX(game.plan.x),toZ(game.plan.z),15,0,Math.PI*2);c.stroke()
 }
 dot(p,11,'#fff');dot(a,11,'#ff713e');dot(ball,6,'#daff36')
}
function updateHud(q){
 const m=game,serve=m.state==='ready',point=m.state==='point',guide=opt.help
 const eta=m.eta
 const can=m.incoming&&!m.decision&&!m.failed&&eta>-.1
 const sweet=Math.abs(eta-Math.min(.165,(m.plan?.c.t||1)*.59))<=.064
 hudInfo(m)
 text('pScore',m.score[0]);text('aScore',m.score[1])
 el('pl').classList.toggle('serving',!m.server);el('op').classList.toggle('serving',!!m.server)
 const tied=m.score[0]===m.score[1],high=Math.max(...m.score),leader=+(m.score[1]>m.score[0])
 text('status',m.drill?'训练累计　'+m.stats.hits+' 次回球':!m.training&&['standard','tour','single','zones'].includes(m.opts.mode)&&high>=m.opts.goal-1&&!m.result?.gameOver?(tied?(high===caps[m.opts.goal]-1?'下一分决胜':'平分'):(leader?'对方':'我方')+(m.games[leader]===m.need-1&&m.need===2?'赛点':'局点')):'')
 html('count',m.rally+'<small>RALLY</small>')
 show('win',point);show('energy',!point&&guide);show('map',guide&&!point)
 staminaHud(m)
 if(!point&&m.state==='flight'&&m.p.energy<.46&&m.time-lastBreath>2.6+m.p.energy*2&&!m.decision&&m.eta>.28){
    audio.breath(.36+.36*tired(m.p.energy));lastBreath=m.time
 }
 if(guide&&!point)map()
 show('guide',!point&&guide)
 if(guide)html('guide',serve&&!m.server&&!m.feeding?'<b>你发球</b><kbd>左键</kbd> 长球 <kbd>右键</kbd> 短球　·　移动鼠标瞄准':
  '<kbd>左键</kbd> 高远 <kbd>右键</kbd> 吊球 <kbd>空格</kbd> 进攻 <kbd>H</kbd> 操作')
 show('timing',(!point&&(serve||can&&guide||m.decision&&guide)))
 if(serve)text('tip',m.feeding?m.server?'准备接球':'准备防守':m.server?'准备接发':m.round?'点击发球':'点击发球 · 绿圈时回击')
 else if(m.decision)text('tip',m.state==='serve'?'发球':shots[m.decision.kind]+' · 已准备')
 else if(can&&guide)text('tip',pressed?(eta<=m.window?'松开击球！':'蓄力 '+Math.round(m.charge*100)+'%'):eta>m.window?'等待来球':eta<-.01?'救球！':sweet?'现在击球！':m.plan.c.y>=1.94?'可扣杀':'可以回球')
 el('tip').style.color=can&&eta<=m.window?'var(--lime)':'white'
 const max=.76
 el('meter').style.display=can&&eta<max?'block':'none'
 $('#meter i').style.left=clamp(1-eta/max)*100+'%'
 if(can&&guide&&m.round<2&&m.eta>m.window&&m.eta<1.27&&!pressed){
   text('tip','等绿圈点按 · 也可提前按住')
 }
 const visible=guide&&can&&q?.visible&&eta<1.2
 show('ret',visible)
 if(visible){
   const r=clamp(eta/.64)*42+15
   const e=el('ret').style
   e.left=q.x+'px';e.top=q.y+'px';e.width=e.height=r*2+'px'
   e.borderColor=sweet?'#ddff31':eta<m.window?'#daff77':'#ffffffab'
   e.borderWidth=sweet?'3px':'1.6px'
 }
 show('message',!point&&m.time<hideTime)
 el('flash').style.opacity=flash
}
function aim(dx,dy){game.aim={x:clamp(dx,-1,1),y:clamp(dy,-1,1)}}
function begin(action,code){
 if(!game||scene!=='play')return
 if(pane||game.opts.online&&netFrozen)return
 if(opt.twoTap&&pressed&&pressed===action){end(source,true);return}
 if(['long','touch','attack'].includes(action)&&game.incoming&&game.eta>game.window&&!game.decision){
   if(pressed)return
   game.send?.('hold',{action})
   pressed=action;heldSince=game.time;source=code;return
 }
 input(action)
}
function end(code,force=false){
 if(opt.twoTap&&!force)return
 if(source!==code)return
 if(pressed&&game?.incoming&&scene==='play'){
    if(game.eta>game.window)game.send?.('release')
    else submit(pressed,game.charge)
 }
 if(game)game.charge=0
 pressed='';source=''
}
function submit(action,charge=0){if(game.opts.online)game.press(action);else game.request(action,charge)}
function input(action){
 if(!game||scene!=='play')return
 if(game.state==='point')return
 submit(action)
}
function cmd(o){
 audio.ui(o==='back'?'back':'click')
 if(o==='swap')game.swap(0)
 else if(o==='ok')game.confirmBreak(0)
 else if(o==='guess1'||o==='guess2')game.call(0,+o.at(-1))
 else if(o==='kit'&&room){net.send('kitChange');modal('kit')}
 else if(o==='standard')start('standard')
 else if(o==='reselect'){home();modal('kit')}
 else if(o==='retryLesson'){const [,mode,id]=guidance(game);start(mode,0,id)}
 else if(o==='blind'){opt.help=false;save();start(game.opts.mode,stage,game.opts.feed)}
 else if(o.startsWith('mode-'))start(o.slice(5))
 else if(/^(learn|week)-/.test(o)){const [k,n]=o.split('-');start(k,0,+n)}
 else if(o==='lastweek'||o==='thisweek'){week=o==='lastweek'?week-1:weekly();modal('week')}
 else if(/^(player|main|reserve)-/.test(o)){
    const [k,n]=o.split('-'),other=k==='main'?'reserve':'main'
    if(k!=='player'&&opt[other]===+n)opt[other]=opt[k]
    opt[k]=+n;save();modal('kit')
 }
 else if(o==='wear'){
   wearFrom=pane==='kit'||pane==='week'?pane:''
   draft=Object.fromEntries(Object.keys(catalog).map(k=>[k,opt[k]]));preview=draft.skin;tab='suit';modal('wear')
 }
 else if(o.startsWith('scene-'))command(o.slice(6))
 else if(o.startsWith('tab-')){tab=o.slice(4);modal('wear')}
 else if(o.startsWith('look-')){draft[tab]=+o.slice(5);preview=draft.skin;modal('wear')}
 else if(o==='equip'){
   if(validSkin(draft.skin,rec)){
     Object.assign(opt,draft,{plain:false});save()
     if(wearFrom)modal(wearFrom);else close()
     banner('已应用整套搭配');setTimeout(()=>{if(!room)banner('')},1400)
   }
 }
 else if(o==='try'){if(!room){tryOn=true;start('drill',0,0)}else modal('kit')}
 else if(o==='acceptSkin'){acquire(preview,rec);save();modal('wear')}
 else if(o.startsWith('bind-')){bind=o.slice(5);modal('keys')}
 else if(o==='defaults'){opt.binds={};save();modal('keys')}
 else if(o==='create'||o==='join')enterRoom(o)
 else if(o==='leave'){home()}
 else if(o==='copy'){
    const path=location.href.split('#')[0]+'#room='+room.code+(net.url!==defaultServer?'&server='+encodeURIComponent(net.url):'')
    navigator.clipboard?.writeText(path).then(()=>text('connect','邀请链接已复制')).catch(()=>{})
    banner('房码 '+room.code+' · '+path);setTimeout(()=>banner(''),4200)
 }
 else if(o==='ready')net.send('ready',{revision:room.revision,feint:opt.feint,ready:!room.seats[seat].ready,kit:myKit()})
 else if(o==='quit'){close();net.send('leave')}
 else if(o==='again'||o==='decline')net.send('again',{yes:o==='again'})
 else if(o.startsWith('type-'))net.send('mode',{mode:o.slice(5)})
 else if(o==='analysis'||o==='older'||o==='newer'){pageIndex=o==='analysis'?0:Math.max(0,pageIndex+(o==='older'?1:-1));modal('analysis')}
 else if(o==='playback')playback()
 else if(o==='endReplay')endReplay()
 else if(o==='back')back()
 else if(o==='single')start()
 else if(o==='pause')pause()
 else if(o==='home')home()
 else if(o==='resume')resume()
 else if(o==='reset')start(game.opts.mode,stage,game.opts.feed)
 else if(o==='advance')start('tour',stage+1)
 else if(o==='t0')start('tour',0)
 else if(/^d[012]$/.test(o))start('drill',0,+o[1])
 else if(/^(level|goal|rival)\d/.test(o)){
   const k=o.slice(0,-1)
   opt[k]=Number(o.slice(k.length));sync();save();if(k==='goal')back();else modal('level')
 }else if(o==='expand'){
   const request=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
   request?.catch(()=>{})
 }else if(['quality','assist','trail','helpToggle','twoTap','sticky','feint','plain'].includes(o)){
   if(o==='quality'){
     opt.quality=(opt.quality+1)%3;view?.resize(opt.quality)
   }else{
     const k=o==='helpToggle'?'help':o
     opt[k]=!opt[k]
     if(game&&!game.opts.online){game.opts.assist=opt.assist;game.opts.feint=opt.feint}
   }
   save();modal('options')
 }else modal(o)
}
document.addEventListener('input',e=>{
 const {k,v}=e.target.dataset
 if(k){opt[k]=e.target.value/v;e.target.previousElementSibling.textContent=unit(k,e.target.value);sync();save()}
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b&&b.dataset.op)cmd(b.dataset.op)
 else if(e.target===ui&&pane!=='summary')back()
})
document.addEventListener('pointerover',e=>{if(e.target.matches('button'))audio.ui('hover')})
document.addEventListener('pointerdown',()=>audio.unlock(),{capture:true})
court.addEventListener('contextmenu',e=>e.preventDefault())
function pointer(e){
 if(scene==='play'&&e.pointerType!=='touch')aim((e.clientX/innerWidth-.5)*2.62*opt.sens,(e.clientY/innerHeight-.5)*2.5*opt.sens)
}
court.addEventListener('pointermove',pointer)
court.addEventListener('pointerdown',e=>{
 if(scene!=='play')return
 e.preventDefault();pointer(e)
 begin(e.button===2?'touch':e.button===1?'attack':'long','button'+e.button)
})
window.addEventListener('pointerup',e=>end('button'+e.button))

window.addEventListener('keydown',e=>{
 const k=e.code
 if(e.altKey||e.metaKey||e.ctrlKey)return
 if(bind){
   e.preventDefault()
   if(/^Key[A-Z]$/.test(k)&&!['KeyR','KeyH','KeyV','KeyF','KeyA','KeyW','KeyS','KeyD'].includes(k)){
     const taken=Object.keys(keys).find(v=>(opt.binds[v]||v)===k)
     if(taken)opt.binds[taken]=opt.binds[bind]||bind
     opt.binds[bind]=k;save()
   }
   bind='';modal('keys');return
 }
 if(e.target.tagName==='INPUT'&&k!=='Escape')return
 if(k==='Tab'&&pane){
    const list=[...section.querySelectorAll('button:not([disabled]),input,canvas[tabindex]')]
    if(list.length){e.preventDefault();list[(list.indexOf(document.activeElement)+(e.shiftKey?-1:1)+list.length)%list.length].focus()}
    return
 }
 if(scene==='play'&&!pane&&(/^(Arrow|Space|Tab)/.test(k)))e.preventDefault()
 if(e.repeat||transit)return
 audio.unlock()
 if(scene==='replay'){if(k==='Escape'||k==='KeyR')endReplay();return}
 if(k==='KeyR'&&['play','pause','over'].includes(scene)){playback();return}
 if(k==='Escape'){if(pane)back();else if(scene==='play')pause();return}
 if(k==='KeyF'){cmd('expand');return}
 if(pane)return
 if(k==='KeyH'){if(scene==='play')pause('help');else modal('help');return}
 if(scene==='menu'&&k==='Enter'&&!document.activeElement.matches('button')){start();return}
 if(scene!=='play')return
 game.keys[k]=true
 if(k==='KeyV'){
    opt.help=!opt.help;save()
    toast(opt.help?'已开启提示':'已隐藏提示 · V 恢复')
 }
 if(k==='Tab'&&!game.opts.online){
    opt.assist=!opt.assist;game.opts.assist=opt.assist;save()
    toast(opt.assist?'辅助跑位已开启':'手动跑位 · WASD')
 }
 if(k==='Enter'&&game.state==='point'){game.confirmBreak(0);return}
 const action=keys[Object.keys(keys).find(a=>(opt.binds[a]||a)===k)]
 if(action==='flip')game.flip(0)
 else if(action==='swap')game.swap(0)
 else if(action)begin(action,k)
})
window.addEventListener('keyup',e=>{
 end(e.code)
 if(!game)return
 const k=game.keys
 if(opt.sticky&&e.code.startsWith('Shift')&&(k.KeyW||k.KeyA||k.KeyS||k.KeyD))return
 k[e.code]=false
 if(opt.sticky&&!k.KeyW&&!k.KeyS&&!k.KeyA&&!k.KeyD)k.ShiftLeft=k.ShiftRight=false
})
window.addEventListener('resize',()=>view?.resize(opt.quality))
window.addEventListener('blur',()=>{if(scene==='replay')endReplay();if(scene==='play'&&!__TEST__){if(game.opts.online){release();game.send('release')}else pause()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='play'&&!__TEST__&&!game.opts.online)pause()})
court.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
function advance(dt){
 const m=game,k=m.keys
 const dx=+!!k.ArrowRight-+!!k.ArrowLeft,dy=+!!k.ArrowDown-+!!k.ArrowUp
 if(dx||dy)aim(m.aim.x+dx*dt*2.8,m.aim.y+dy*dt*2.8)
 if(pressed&&m.incoming){
   m.charge=clamp((m.time-heldSince)/.38)
   if(m.eta<.061){m.request(pressed,0);pressed='';m.charge=0}
 }
 const tempo=m.state==='point'||m.state==='ready'?1:m.speed
 debt+=dt*tempo*(slow>0?.31:1)
 slow=Math.max(0,slow-dt)
 flash*=Math.exp(-dt*23)
 while(debt>=step&&scene==='play'){m.tick();film.capture(m);debt-=step}
 m.aimTarget=opt.help&&!m.feeding&&(!m.server&&!m.flight||m.incoming)&&m.state!=='point'?m.aimFor(m.decision?.action||pressed||(!m.flight?'long':'attack'),!m.flight):null
 const q=view.draw(m,rendered(),dt,m.state==='ready'&&m.elapsed<dt+.001)
 updateHud(q)
}
function loop(now){
 const dt=clamp((now-last)/1000,0,.073);last=now
 onlineClock(now)
 if(scene==='play'&&!freeze){if(game?.opts.online)networkTick(dt);else advance(dt)}
 else if(scene==='replay'&&!freeze)replayTick(dt)
 requestAnimationFrame(loop)
}
if(__TEST__)window.qa={get m(){return game},get v(){return view},get scene(){return scene},
 advance,opt,start,audio,events,rec,get pane(){return pane},get net(){return net},get room(){return room},film:()=>film,replayTick,set freeze(v){freeze=v},input}
requestAnimationFrame(loop)


function identify(){
 const o=game.opts
 text('mode',o.mode==='single'?'快打　/　'+o.goal+' 分局':modes[o.mode]+(o.mode==='tour'?'　'+(stage+1)+'/4':game.need===2?'　15 分':''))
 text('rival',game.training?'陪练':game.ai.name)
 text('myname',players[game.p.player].name+' · 你')
 el('op').style.borderColor=players[game.a.player].color
}
function hudInfo(m){
 const point=m.state==='point',between=m.result?.gameOver&&!m.result.final
 const f=m.fmt,o=m.opts,n=m.round
 let t=''
 const names=['左','右']
 if(m.need===2)t='局数 '+m.games.join(' : ')+'　'+(m.ends?'乙区':'甲区')+'\n'
 t+='我方 '+rackets[m.p.main]+'　/　对手 '+rackets[m.a.main]
 text('equip',t)
 let task=''
 if(o.mode==='zones'){
   task=f.tiles.map((v,k)=>'<b class="t'+v+'">'+names[k%2]+(k<2?'前':'后')+'</b>'+(k===1?'<br>':'')).join('')
 }else if(o.mode==='predict'){
   task='★ '+f.stars.join(' : ')+'　预测余 '+f.left[0]+' 次'
   if(m.state==='ready'&&m.lockout)task+='<br>第二拍 · '+Math.ceil(3-m.elapsed)+' 秒'+(m.server&&f.left[0]?'<br>'+btn('guess1',f.guess===1?'✓前场':'前场','')+btn('guess2',f.guess===2?'✓后场':'后场',''):'')
 }else if(o.mode==='duel')task=(m.server?'你进攻':'你防守')+' · 第 '+(n+!point)+' 球　'+f.attacks+'/3 拍'
 else if(o.mode==='coop')task='接力 '+f.transfers.join(' / ')+'　'+(f.change?'✓ 已变线':'请长短交替')
 else if(o.mode==='week')task=challenge[o.feed]+' · '+f.completed+' 次成功'
 else if(o.mode==='learn')task=lessons[o.feed]+' · '+(o.feed?'':['左键打深','左键打深','右键轻放','右键轻放','空格进攻','空格进攻'][n]||'')+(o.feed?['','　Q 后轻挡','　X 平抽','　E 跳杀','　C 低位救球','　分间按 B'][o.feed]:'')
 if(m.state==='ready'&&m.opts.online&&!m.lockout&&!m.feeding)task+='　发球 '+Math.max(0,Math.ceil(12+(o.mode==='predict'&&n<6?3:0)-m.elapsed))+'s'
 html('task',task)
 if(point){
   const left=Math.max(0,m.pointTime-m.elapsed)
   html('work',pointWork(m.p))
   const swapping=o.mode==='learn'&&o.feed===5
   const may=left>0&&(swapping||!m.result.final&&!m.training)
   const swap=m.switches?.[0]
   const button=may&&(m.p.swaps||between)?btn('swap',swap?'取消换拍 · B':'换 '+rackets[m.p.reserve]+' · B',''):''
   html('interval',m.result.final&&!swapping?'':(between?'交换场区　'+m.games.join(' : ')+'<br>':'')+
      (m.confirm?.[0]?'已确认':button+(between?btn('ok','下一局 ↵',''):''))+
      (may?'<span id="timer"></span><div class="bar"></div>':''))
   if(el('timer')){text('timer',' '+left.toFixed(1)+'s');$('#interval .bar').style.transform='scaleX('+left/m.pointTime+')'}
   text('verdict',o.mode==='coop'?m.result.reason:m.training?'练习反馈':(m.result.win?'你':'对手')+(m.result.final?'赢下比赛':between?'赢下本局':'得分'))
   text('reason',m.result.reason+'　/　'+m.rally+' 拍')
 }
}
let netFrozen=false,finishedId='',pending=false
function banner(t){text('connect',t);show('connect',!!t)}
function networkEvent(p){
 if(p.op==='lost'&&game?.opts.online){
  net?.close();net=room=null;banner('');serverError=p.error
  if(scene!=='over'){game.result={void:true,final:true,win:false,reason:'连接中断 · 本地无有效结果，请重新加入查询'};finish(game.result)}
  return
 }
 if(p.op==='error'||p.op==='lost'||p.op==='left'||p.op==='revoked'){
  serverError=p.error||(p.op==='revoked'?'已由新连接接管原席位':p.op==='left'?'房间已解散或你已离开':'');net?.close();room=net=null;home();if(serverError)modal('online');return
 }
 if(p.op==='seat'){seat=p.i;code=p.code;serverError='';try{history.replaceState(null,'','#room='+code+(net.url!==defaultServer?'&server='+encodeURIComponent(net.url):''))}catch{};return}
 if(p.op==='retry'){banner('正在重连 · 保留原席位');netFrozen=true;return}
 if(p.op==='room'){
   room=p;netStatus=performance.now();netFrozen=p.stage!=='play'
   if(p.stage==='lobby'||p.stage==='countdown'){
     audio.mode('menu');banner('');game=null;scene='menu';show('menu',true);show('hud',false);show('replay',false);court.style.display='none'
     if(!['kit','wear','acquire'].includes(pane))modal('lobby')
   }else if(p.stage==='play'){banner('');release();close()}
   else if(p.stage==='ended'&&game){
     banner('')
     if(finishedId===p.game&&scene==='over'){modal('summary');return}
     finishedId=p.game
     const v=p.final,win=v.w===seat||v.w==='both'
     const reason=['主动退赛','掉线判负'].includes(v.reason)?(win?'对手':'我方')+v.reason:v.reason
     game.result={...game.result,final:true,win,void:v.w===-1,reason}
     finish(game.result)
   }
   return
 }
 if(p.op==='frame'){
   if(!game?.opts.online||game.id!==p.game){
     const m=game=new Remote((op,a)=>net?.send(op,{rally:m.rally,...a}))
     m.id=p.game;film=new Replay();hideTime=flash=slow=0
     view.resize(opt.quality);court.style.display='block';show('menu',false);show('hud',true)
     close();scene='play';last=performance.now();audio.mode('play')
   }
   const first=game.frame<0||p.state.attempt!==game.attempt
   if(!game.apply(p.state))return
   if(first){identify();view.draw(game,rendered(),.016,true);updateHud(null)}
   for(let [e,d] of p.events)events(e,d)
   if(game.state!=='over')film.capture(game)

 }
}
async function enterRoom(op){
 code=el('code').value.toUpperCase().trim();endpoint=el('server').value.trim()
 if(op==='join'&&!/^[A-Z0-9]{6}$/.test(code)){text('hint2','请输入六位房码');return}
 if(pending)return
 pending=true;show('loading',true)
 try{
  if(!view)view=await createView(court)
  net?.close();net=connect('standard',code,op,endpoint,networkEvent)
  if(net)banner('正在连接球馆…')
 }catch(e){console.error(e);modal('error')}finally{show('loading',false);pending=false}
}
function onlineClock(now){
 if(!room)return
 const left=Math.ceil((room.left-now+netStatus)/1000)
 if(room.stage==='countdown')banner((room.first===seat?'你':'对手')+'先发球　·　'+Math.max(1,left))
 if(room.stage==='frozen')banner('连接中断　·　等待重连 '+Math.max(0,left)+'s')
 if(room.stage==='resume')banner('比赛恢复　·　'+Math.max(1,left))
}
function networkTick(dt){
 const m=game
 if(!m||netFrozen)return
 const now=performance.now()
 const dx=+!!m.keys.ArrowRight-+!!m.keys.ArrowLeft,dy=+!!m.keys.ArrowDown-+!!m.keys.ArrowUp
 if(dx||dy)aim(m.aim.x+dx*dt*2.8,m.aim.y+dy*dt*2.8)
 if(now-controlsAt>30){m.send('control',{keys:m.keys,aim:m.aim});controlsAt=now}
 if(pressed&&m.incoming)m.charge=clamp((m.time-heldSince)/.38)
 m.advance(dt);flash*=Math.exp(-dt*23)
 m.aimTarget=opt.help&&!m.feeding&&(m.incoming||m.state==='ready'&&!m.server)?m.aimFor(m.decision?.action||pressed||(!m.flight?'long':'attack'),!m.flight):null
 const q=view.draw(m,rendered(),dt)
 updateHud(q)
}

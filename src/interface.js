import {players,rackets,specs,legalKit,modes,caps} from './rules.js'
import {challenge,lessons,weekly,guidance} from './formats.js'
import {defaultServer} from './online.js'
export const names=['入门','进阶','大师']
export const desc={standard:'15 分 · 三局两胜，20 平下一分决胜',zones:'在同一行或列打出两个直接落地得分，可夺取格子',duel:'六球攻守互换，进攻者须在三拍内得分',predict:'六次发球，预测发球方第二拍的落点，星多者胜',coop:'各传三拍并完成一次长短变化，三轮赢两轮'}
export const paint=['夜航','退潮','赤砂'],swatch=['#cfff36','#45eaed','#fa9461']
export const keys={KeyJ:'long',KeyK:'touch',Space:'attack',KeyL:'attack',KeyQ:'flip',KeyE:'jump',KeyX:'drive',KeyC:'dive',KeyB:'swap'}
export const safe=v=>String(v??'').replace(/[<>"'&]/g,'')
export function validSkin(n,rec){return n===0||[1,2].includes(n)&&rec.items.includes(n)}
export function acquire(n,rec){
 if(!Number.isInteger(n)||n<1||n>2)return false
 if(!rec.items.includes(n))rec.items.push(n)
 return true
}
const ico=(p)=>'<i class="chip" style="background:'+p+'"></i>'
export function extra(p,ctx){
 const {opt,rec,game:m,btn,row,choose,primary,toggle,range,room,i,preview,week,endpoint,code,bind,net,err}=ctx
 const all=Object.keys(desc)
 const columns=a=>'<div class="cols">'+a.join('')+'</div>'
 const stages=()=>all.map(k=>choose('type-'+k,modes[k],desc[k],k===room.mode)).join('')
 if(p==='kit'){
   return ['EQUIPMENT','球员与双拍',
    '<p>选手与拍型全部免费。每局可换一次拍，局间可重选首拍。</p>'+columns(players.map((v,j)=>choose('player-'+j,ico(v.color)+v.name+'　'+v.style,v.info,opt.player===j)))+
    ['main','reserve'].map((k,h)=>'<h3>'+(h?'备用拍':'首发拍')+'</h3>'+columns(rackets.map((s,j)=>choose(k+'-'+j,s,specs[j],opt[k]===j)))).join('')+
    btn('wear','试穿与收藏　·　'+paint[opt.skin])+primary('back','确认阵容　'+players[opt.player].name+' / '+rackets[opt.main]+' + '+rackets[opt.reserve])]
 }
 if(p==='wear'){
   const own=validSkin(preview,rec)
   return ['STUDIO','球拍工坊','<div class="color" style="--paint:'+swatch[preview]+'">'+rackets[opt.main]+'　/　'+paint[preview]+'</div>'+
     paint.map((s,j)=>choose('skin-'+j,ico(swatch[j])+s,validSkin(j,rec)?opt.skin===j?'已装备':'已入库':j===1?'首通三题免费领取':'首通六题免费领取',preview===j)).join('')+
     '<p>涂装、护腕与球衣饰边仅改变配色。速度、触及、体力和提示均不变。模拟入库不收费，记录只在本机保存。</p>'+
     btn('try','进入球馆试穿')+(own?primary('equip','装备此款'):primary('acquire','模拟领取　·　不扣费'))+btn('back','取消')]
 }
 if(p==='acquire')return ['PREVIEW','确认模拟入库','<p>'+paint[preview]+'　永久写入本机试用收藏，无实际交易。</p>'+primary('acceptSkin','确认入库')+btn('wear','取消')]
 if(p==='more')return ['COMPETITION','更多比赛',choose('tour','巡回挑战','四站 · 每站三局两胜')+all.slice(1).map(k=>choose('mode-'+k,modes[k],desc[k])).join('')+'<p>特殊玩法独立计分。也可在好友房选择同一规则。</p>']
 if(p==='week')return ['WEEKLY','每周战术题',
  row('第 '+week+' 周　·　V2',btn('lastweek','上一周','')+btn('thisweek','本周',''))+
  challenge.map((n,j)=>{
    const v=rec.book[[week,j,+opt.assist].join('-')]
    return choose('week-'+j,n,['五组，压一侧再打另一侧，赢三组','挡杀后两拍内得分，五组三胜','八球六次在理想带合法回球'][j]+(v?'　最佳 '+v.n:''))
  }).join('')+'<p>已首通 '+rec.stamps.length+' 题　·　完成三题、六题分别获得专属涂装。辅助与手动成绩分别记录。</p>'+btn('wear','去试穿')]
 if(p==='learn')return ['GET STARTED','分步上手',lessons.map((s,j)=>choose('learn-'+j,s,['练六球，四球成功就可以实战','追身球先按 Q，再轻挡','中路球按 X','提前 180 毫秒以上按 E','低球按 C，先判断距离','死球按 B 申请换拍'][j])).join('')+primary('standard','跳过教学 · 标准赛')]
 if(p==='keys')return ['KEY BINDINGS','自定义击球键',Object.keys(keys).map((key,j)=>row(['打深','打短','进攻','进攻备选','切握','跳杀','平抽','鱼跃','换拍'][j],btn('bind-'+key,bind===key?'按新键':(opt.binds[key]||key).replace('Key',''),''))).join('')+btn('defaults','恢复默认')+btn('options','完成')]
 if(p==='online'){
  const notice=location.protocol==='file:'||!defaultServer?'<p>单机版可连接独立房间服。局域网请从联机启动器给出的同一地址进入。公网请填部署后的 WSS 地址。</p>':''
  return ['ONLINE SINGLES','好友对战',notice+
    '<h3>房间服务</h3><input id="server" maxlength="255" placeholder="wss://你的域名/play" value="'+safe(endpoint)+'">'+
    '<div id="hint2">'+safe(err)+'</div>'+primary('create','创建双人房间')+
    '<div class="join"><input id="code" maxlength="6" aria-label="六位房码" placeholder="输入六位房码" value="'+safe(code)+'">'+primary('join','加入房间')+'</div>'+btn('kit','选择球员与装备')]
 }
 if(p==='lobby'&&room){
   const both=room.seats.every(b=>b.live),ready=room.seats[i].ready
   return ['FRIEND MATCH','双人房间',
    '<div class="code">'+room.code+'</div>'+btn('copy','复制邀请链接')+
    room.seats.map((s,j)=>row((j===i?'你':'对手')+(j?' · 来宾':' · 房主'),s.live?s.ready?'✓ 已准备':'在线':'等待加入')).join('')+
    '<p>'+modes[room.mode]+'　'+desc[room.mode]+'<br>辅助跑位 · 退赛判负 · 每局可重连一次，限 30 秒</p>'+
    (i===0?btn('rules','更换赛制'):'')+(!ready?btn('kit',players[opt.player].name+' · '+rackets[opt.main]+' / '+rackets[opt.reserve]):'')+
    (both?primary('ready',ready?'取消准备':'准备'):'')+btn('leave','离开房间')]
 }
 if(p==='rules'&&room)return ['RULES','房间赛制',stages()+btn('lobby','返回房间')]
 if(p==='retire')return ['MATCH LIVE','确认退出本场？','<p>比赛不会暂停。确认后判整场负。</p>'+primary('resume','继续对局')+btn('quit','确认退赛')]
 if(p==='trainingEnd'){
   const t=m.fmt,o=m.opts
   return ['PRACTICE',m.result.win?'练习达成':'再来一次',row(o.mode==='week'?challenge[o.feed]:lessons[o.feed],t.completed+' / '+t.tries)+
    t.detail.map((d,j)=>row('第 '+(j+1)+' 球　'+(d.ok?'达成':'未达成'),d.kind?('时差 '+d.diff+' ms　落点 '+d.x.toFixed(1)+' / '+Math.abs(d.z).toFixed(1)):'未触球')).join('')+
    primary('reset','原题重试')+btn('blind','关提示再练')+btn('home','返回主菜单')]
 }
 return null
}

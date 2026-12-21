import test from 'node:test'
import assert from 'node:assert/strict'
import {restoreFootwork} from '../src/controls.js'
import {Match,contactNow,inReach} from '../src/game.js'

test('Desktop defaults to auto, migrates the previous default once and remembers choices',()=>{
 for(const opt of [{},{footwork:'fine'},{footwork:'auto'},{footwork:'bogus',footworkVersion:1}]){
   assert.equal(restoreFootwork(opt),'auto')
 }
 assert.equal(restoreFootwork({footwork:'manual'}),'manual')
 for(const footwork of ['auto','manual','fine']){
   assert.equal(restoreFootwork({footwork,footworkVersion:1}),footwork)
 }
})

for(const mode of ['single','doubles']){
 test(mode+' · default footwork reaches the serve and returns it with only a shot input',()=>{
   const m=new Match({mode,seed:53,first:1,online:true})
   const start={x:m.p.x,z:m.p.z}
   m.keys={auto:restoreFootwork({})==='auto'}
   m.press('long',0,1)
   for(let n=0;n<1500&&!(m.incoming&&m.eta<.15);n++)m.tick()
   assert.ok(m.incoming&&inReach(m.p,contactNow(m),0))
   assert.ok(Math.hypot(m.p.x-start.x,m.p.z-start.z)>.5)
   assert.equal(m.stats.hits,0)
   m.press('long')
   for(let n=0;n<120&&m.rally<2;n++)m.tick()
   assert.equal(m.rally,2)
 })
}

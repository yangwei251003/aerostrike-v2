import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

out = Path(".cache/v24")
out.mkdir(parents=True, exist_ok=True)
url = "http://127.0.0.1:" + os.getenv("QA_PORT", "8240") + "/"


def run(pg, w, h, mode):
    pg.set_viewport_size({"width": w, "height": h})
    pg.goto(url + "?touch=0")
    pg.wait_for_function("!!window.qa")
    pg.evaluate(
        "()=>{let seed=12736;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);qa.freeze=true}"
    )
    if mode == "single":
        pg.locator("[data-op=single]").click()
    else:
        pg.locator("[data-op=doubles]").click()
        pg.locator("[data-op=mode-doubles]").click()
    pg.wait_for_selector("#hud", state="visible", timeout=20000)
    print(
        "in",
        pg.evaluate("()=>[qa.scene,qa.m.opts.mode,qa.opt.touch,qa.m.actors.length]"),
        flush=True,
    )
    data = pg.evaluate("""()=>{
 const {v,m}=qa
 // Exercise actual drawing code and projection, without issuing thousands of GPU draws.
 const render=v.renderer.render
 v.renderer.render=()=>{}
 const measure={n:0,visible:0,middle:0,recv:0,near:0,worstX:0,worstY:0,hits:0},kinds={}
 try{
   const drive=(m)=>{
      const keys=m.keys={}
      if(m.state==='ready'&&!m.server){m.request('long');return}
      if(m.state!=='flight')return
      if(!m.incoming)return
      const d=m.plan.x-m.p.x-.05*m.p.vx, z=m.plan.z-m.p.z-.05*m.p.vz
      if(m.air>.24)Object.assign(keys,{KeyW:z<-.14,KeyS:z>.14,KeyA:d<-.14,KeyD:d>.14,ShiftLeft:Math.hypot(d,z)>1.45})
      if(!m.decision&&!m.failed&&m.eta<.19&&m.eta>0){
        m.aim={x:m.round%2?-.57:.57,y:0}
        m.request(m.rally%4?'long':'attack')
      }
   }
   for(let i=0;i<6000&&m.state!=='over';i++){
     drive(m)
     for(let j=0;j<4;j++)m.tick()
     if(m.state==='ready')v.draw(m,qa.opt,1/36,true)
     if(m.state!=='flight'||m.slow||m.flight.net||m.fault)continue
     const q=v.draw(m,qa.opt,1/36),x=Math.abs(q.x/innerWidth-.5),y=Math.abs(q.y/innerHeight-.5)
     const vis=q.visible&&x<.5&&y<.5,center=q.visible&&x<.2&&y<.2
     measure.n++;measure.visible+=+vis;measure.middle+=+center
     if(m.incoming){measure.recv++;measure.near+=+center}
     const ty=kinds[m.lastKind]??=[0,0,0]
     ty[0]++;ty[1]+=+vis;ty[2]+=+center
     measure.worstX=Math.max(measure.worstX,x);measure.worstY=Math.max(measure.worstY,y)
   }
   measure.hits=m.stats.hits
   return {measure,kinds,score:m.score,best:m.stats.best}
 }finally{v.renderer.render=render}
}""")
    print(w, h, mode, data, flush=True)
    return data


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(
        viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True
    )
    err = []
    pg.on("pageerror", lambda e: err.append(str(e)))
    runs = [
        run(pg, w, h, mode)
        for w, h in [(1280, 720), (390, 844), (844, 390)]
        for mode in ("single", "doubles")
    ]
    (out / "tracking.json").write_text(json.dumps(runs), encoding="utf8")
    totals = {
        k: sum(r["measure"][k] for r in runs)
        for k in ("n", "visible", "middle", "recv", "near")
    }
    print(totals)
    assert not err, err
    assert totals["n"] > 5000 and totals["recv"] > 1000
    assert totals["middle"] == totals["n"] and totals["near"] == totals["recv"]
    b.close()

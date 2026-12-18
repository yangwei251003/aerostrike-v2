import json
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

# Only play against the packaged local server and the optional loopback proxy.
# WebSocket observation is for assertions only. Input decisions use visible HUD pixels.
d = Path(".cache/edge-tests")
d.mkdir(parents=True, exist_ok=True)
url = "http://127.0.0.1:8243/"
pings = [[], []]
played = [{}, {}]
shots = [[], []]
err = []
seen = [{}, {}]


def receiver(j, raw):
    p = json.loads(raw)
    if p.get("op") != "frame":
        return
    o = p["state"]
    f = (o["attempt"], o["sequence"], o["frame"], o["slow"])
    pings[j].append(o["rtt"])
    a, b = o["actors"]
    played[j][f] = (
        o["score"],
        o["rally"],
        o["hitter"],
        o["server"],
        o["ball"],
        a,
        b,
        o["special"],
    )


def setup(pg, j):
    pg.on("pageerror", lambda err0: err.append(str(err0.stack)[:800]))
    pg.on("websocket", lambda ws: ws.on("framereceived", lambda raw: receiver(j, raw)))
    pg.goto("http://127.0.0.1:" + str(8245 + j) + "/" if "lag" in sys.argv else url)
    if j:
        pg.locator("[data-op=kit]").first.click()
        pg.locator("[data-op=player-2]").click()
        pg.get_by_role("button", name="确认阵容").click()
    pg.locator("[data-op=online]").click()


def boot(a, b):
    a.locator("[data-op=create]").click()
    code = a.locator(".code").inner_text(timeout=15000)
    b.locator("#code").fill(code)
    b.locator("[data-op=join]").click()
    for pg in (a, b):
        pg.locator("[data-op=ready]").click(timeout=18000)
    for pg in (a, b):
        pg.wait_for_selector("#hud", state="visible", timeout=16000)
        print(
            "seat",
            pg.locator("#myname").inner_text(),
            pg.locator("#rival").inner_text(),
            pg.evaluate("typeof window.qa"),
            flush=True,
        )


def check(faults=False):
    shared = sorted(played[0].keys() & played[1].keys())
    maxdiff = 0
    mistakes = 0
    for key in shared:
        a, b = [d1[key] for d1 in played]
        if (
            a[0] != b[0][::-1]
            or a[1] != b[1]
            or a[2] == b[2]
            or a[3] == b[3]
            or a[7] != b[7]
        ):
            mistakes += 1
        for u, v in ((4, 4), (5, 6), (6, 5)):
            for k in ("x", "z", "y"):
                if k in a[u]:
                    maxdiff = max(
                        maxdiff, abs(a[u][k] + (1 if k != "y" else -1) * b[v][k])
                    )
            if u > 4 and a[u]["focus"] != b[v]["focus"]:
                mistakes += 1
    print(
        "packet pairs",
        len(shared),
        "disagreements",
        mistakes,
        "largest xyz delta",
        maxdiff,
        "client errors",
        err,
        flush=True,
    )
    print(
        "score",
        played[0][shared[-1]][0],
        played[1][shared[-1]][0],
        "high",
        max(v[1] for v in played[0].values()),
        "shot events",
        [len(x) for x in shots],
        flush=True,
    )
    print("on screen", seen, flush=True)
    print("rtt range", [(min(t), max(t), sum(t) / len(t)) for t in pings], flush=True)
    print("cut clock", [pg.evaluate("()=>cutTimes") for pg in pages], flush=True)
    print(
        "after cut",
        [
            [
                (k, any(kk[0] == k[0] and s[1] > k[1] for kk, s in played[j].items()))
                for k in seen[j]
            ]
            for j in (0, 1)
        ],
        flush=True,
    )
    assert len(shared) > 100 and not mistakes and maxdiff < 1e-6 and not err
    if not faults:
        assert seen[0] == seen[1] and seen[0], (
            "both players must see the same signature"
        )
        assert all(
            any(kk[0] == k[0] and s[1] > k[1] for kk, s in played[j].items())
            for j in (0, 1)
            for k in seen[j]
        ), "missing counter"
        for pg in pages:
            assert pg.evaluate("cutTimes.every(t=>t.length===3)"), "camera did not exit"


driver = """()=>{
 const $=s=>document.querySelector(s),txt=s=>$(s)?.textContent||''
 let tag='',pressed=new Set(),i=0
 const key=(v,on)=>{
  if(pressed.has(v)===on)return
  window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:v,bubbles:true,cancelable:true}))
  if(on)pressed.add(v);else pressed.delete(v)
 }
 window.cutTimes=[];window.logHits=[];window.cuts=[];window.pausePair=false
 function tick(){
   if($('#hud').hidden||window.pausePair)return
   const tip=txt('#tip'),r=parseInt(txt('#count')),score=txt('#pScore')+'-'+txt('#aScore'),id=score+'/'+r
   if(!$('#cinema').hidden&&!cuts.find(x=>x[0]===id)){cuts.push([id,txt('#cinema strong')]);cutTimes.push([id,Date.now()])}
   if($('#cinema').hidden&&cutTimes.at(-1)?.length===2)cutTimes.at(-1).push(Date.now())
   if(!$('#win').hidden){for(const v of pressed)key(v,false);return}
   const c=$('#map canvas').getContext('2d').getImageData(0,218,256,204).data
   let px=0,pz=0,n=0,tx=0,tz=0,m=0
   for(let j=0;j<c.length;j+=8){
    const x=(j>>2)%256,z=(j>>10)+218
    if(c[j]===255&&c[j+1]===255&&c[j+2]===255){px+=x;pz+=z;n++}
    if(Math.abs(c[j]-136)<4&&Math.abs(c[j+1]-238)<5&&c[j+2]===255){tx+=x;tz+=z;m++}
   }
   const dx=((m>8?tx/m:128)-px/n)/34,dz=((m>8?tz/m:211+26*3.96)-pz/n)/26
   const active=r>0&&!tip.includes('已引拍')
   key('KeyW',active&&dz<-.32);key('KeyA',active&&dx<-.32);key('KeyS',active&&dz>.32);key('KeyD',active&&dx>.32)
   key('ShiftLeft',active&&m>8&&dx*dx+dz*dz>2.95)
   const serve=tip.includes('点击发球')
   if(tag===id||!serve&&!(/可进攻|接杀|现在击球|快救球|可以回球/.test(tip)&&parseFloat($('#meter i').style.left)>60))return
   tag=id
   const full=!serve&&txt('#focusTip').includes('G +')
   if(full)key('KeyG',true)
   const a=serve?(txt('#lineCall').includes('右区')?.66:.34):.50
   for(const type of ['mousemove','mousedown','mouseup'])$('#court').dispatchEvent(new MouseEvent(type,{button:0,clientX:innerWidth*a,clientY:innerHeight*.415,bubbles:true,cancelable:true}))
   key('KeyG',false)
   logHits.push([id,tip,full])
 }
 window.pulse=setInterval(tick,18)
 window.observer=new MutationObserver(tick);observer.observe($('#cinema'),{attributes:true,attributeFilter:['hidden']})
}"""
with sync_playwright() as p:
    engine = p.chromium.launch(channel="msedge", headless=True)
    width, height = (1120, 680) if "faults" in sys.argv else (960, 600)
    pages = [
        engine.new_context(viewport={"width": width, "height": height}).new_page()
        for i in range(2)
    ]
    for j, pg in enumerate(pages):
        setup(pg, j)
    boot(*pages)
    if "faults" in sys.argv:
        for turn in range(4):
            for pg in pages:
                pg.wait_for_function(
                    "()=>/点击发球|准备接发/.test(document.querySelector('#tip').textContent)",
                    timeout=8500,
                )
            j = next(
                i
                for i, pg in enumerate(pages)
                if "点击发球" in pg.locator("#tip").inner_text()
            )
            a = pages[j]
            other = pages[1 - j]
            txt = a.locator("#lineCall").inner_text()
            right = "右区" in txt
            x = (0.67 if right else 0.33) * width
            y = height * 0.472
            if turn == 0:
                x = width - 8
            if turn == 1:
                x = width - x
            if turn == 2:
                y = height * 0.696
            a.mouse.move(x, y)
            if turn == 3:
                a.screenshot(path=str(d / "edge-leftcourt.png"))
            a.mouse.click(x, y, button="right" if turn != 1 else "left")
            if turn == 3:
                other.wait_for_function(
                    "()=>parseInt(document.querySelector('#count').textContent)===1"
                )
                for _ in range(5):
                    other.mouse.click(width / 2, height * 0.47)
            for pg in pages:
                pg.wait_for_selector("#win", state="visible", timeout=6000)
            result = [
                pg.evaluate(
                    "()=>['pScore','aScore','reason','verdict','grade'].map(k=>document.getElementById(k).textContent)"
                )
                for pg in pages
            ]
            print(turn, j, result, flush=True)
            assert (
                result[0][:2] == result[1][:2][::-1]
                and sum(map(int, result[0][:2])) == turn + 1
            )
            if turn < 3:
                assert ["出界", "错区", "过短"][turn] in result[j][2]
            if turn == 0:
                a.screenshot(path=str(d / "edge-fault.png"))
        for pg in pages:
            pg.evaluate("window.cutTimes=[]")
        check(True)
    else:
        for j, pg in enumerate(pages):
            pg.evaluate(driver)
        start = time.monotonic()
        last = None
        captured = False
        while time.monotonic() - start < 80:
            for j, pg in enumerate(pages):
                shots[j], cuts, r, s = pg.evaluate(
                    "()=>[logHits,cuts,parseInt(document.querySelector('#count').textContent),[+document.querySelector('#pScore').textContent,+document.querySelector('#aScore').textContent]]"
                )
                for tag, title in cuts:
                    score, rally = tag.split("/")
                    seen[j][(sum(int(v) for v in score.split("-")) + 1, int(rally))] = (
                        title
                    )
            if last != (r, s):
                print(
                    round(time.monotonic() - start, 1),
                    r,
                    s,
                    [len(x) for x in seen],
                    flush=True,
                )
                last = (r, s)
            if r >= 3 and not captured:
                captured = True
                for j, pg in enumerate(pages):
                    pg.screenshot(path=str(d / ("lan23-" + str(j) + ".png")))
            if (
                all(len(t) > 0 for t in seen)
                and r >= max(k[1] for k in seen[0]) + 1
                and r >= 14
            ):
                break
            pages[0].wait_for_timeout(150)
        for j, pg in enumerate(pages):
            pg.evaluate(
                "()=>{clearInterval(pulse);observer.disconnect();window.pausePair=true}"
            )
        pages[0].wait_for_timeout(2300)
        check()
    engine.close()

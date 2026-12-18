import json
import os
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

out = Path(".cache/v24")
out.mkdir(parents=True, exist_ok=True)
url = "http://127.0.0.1:" + os.getenv("QA_PORT", "8240") + "/"
err = []
saved = set()


def tap(pg, sel):
    pg.locator(sel).first.tap(timeout=12000)


def screenshot(pg, title):
    if title not in saved:
        saved.add(title)
        pg.screenshot(path=out / (title + ".png"), timeout=9000)


def game(b, mode, screen, seed):
    w, h = screen
    page = b.new_page(
        viewport={"width": w, "height": h},
        has_touch=True,
        is_mobile=True,
        device_scale_factor=1.5,
    )
    page.on("pageerror", lambda e: err.append(str(e.stack)))
    page.goto(url)
    page.wait_for_function("!!window.qa")
    page.evaluate(
        """s=>{let seed=s;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);qa.freeze=true}""",
        seed,
    )
    screenshot(page, f"home{w}")
    tap(page, "[data-op=" + mode + "]")
    if mode == "doubles":
        tap(page, "[data-op=mode-doubles]")
    page.wait_for_selector("#hud", state="visible", timeout=20000)
    assert page.evaluate("qa.opt.touch&&qa.m.actors.length") == (
        4 if mode == "doubles" else 2
    )
    screenshot(page, f"ready{w}")
    page.evaluate("""()=>{
       window.playTick=(how)=>{
         const {m}=qa
         for(let i=0;i<how;i++){
           if(qa.scene!=='play')break
           qa.advance(.055)
           const q=m.incoming?qa.v.project(m.ball):null
           if(q&&!(m.slow||m.fault||m.flight.net)){
             if(!q.visible||q.x<0||q.x>=innerWidth||q.y<0||q.y>=innerHeight)throw Error('offscreen '+JSON.stringify(q))
           }
           if(m.state==='ready'&&!m.server||m.incoming&&!m.decision&&m.p.cool<=0&&m.eta<.78&&m.eta>.01&&!m.flight.net||m.slow>30)break
         }
         return [qa.scene,m.state,m.attempt,m.rally,m.server,m.incoming,m.eta,m.p.focus,m.score,m.stats.hits,m.slow,m.receiver,m.lastKind,m.p.energy,m.decision?.kind,m.p.work?.metres]
       }
    }""")
    c = page.context.new_cdp_session(page)

    def pt(sel, n, dx=0, dy=0):
        z = page.locator(sel).bounding_box()
        assert z, sel
        return {
            "id": n,
            "x": z["x"] + z["width"] * (0.5 + 0.34 * dx),
            "y": z["y"] + z["height"] * (0.5 + 0.34 * dy),
        }

    def gesture(phase, *pts):
        c.send(
            "Input.dispatchTouchEvent",
            {"type": "touch" + phase, "touchPoints": list(pts)},
        )

    if mode == "doubles":
        move, aim, attack = (
            pt("#movePad", 11),
            pt("#aimPad", 22),
            pt("[data-hit=attack]", 33),
        )
        gesture("Start", move)
        gesture("Start", move, aim)
        m2, a2 = pt("#movePad", 11, -1, 0), pt("#aimPad", 22, 0.5, -0.66)
        gesture("Move", m2, a2)
        time.sleep(0.1)
        print("Axes", page.evaluate("[qa.m.aim,qa.m.keys,qa.m.p.x]"), flush=True)
        assert page.evaluate("qa.m.aim.x>.2&&qa.m.aim.y<-.3&&qa.m.keys.mx<-.8")
        gesture("Start", m2, a2, attack)
        page.evaluate("playTick(14)")
        print(
            "triple input",
            page.evaluate("[qa.m.state,qa.m.rally,qa.m.aim,qa.m.keys,qa.m.p.x]"),
            flush=True,
        )
        assert page.evaluate("qa.m.rally>=1 && qa.m.p.x<.5")
        gesture("Cancel")
        assert page.evaluate("!qa.m.keys.mx && !qa.m.keys.mz&&qa.m.aim.spot")
        tap(page, "#autoRun")
        assert not page.evaluate("qa.opt.autoRun")
        tap(page, "#autoRun")
        assert page.evaluate("qa.opt.autoRun")
        tap(page, "button[data-op=pause]")
        assert page.evaluate("qa.scene==='pause'")
        tap(page, "button[data-op=resume]")
        assert page.evaluate("qa.scene==='play'")
    last = None
    labels = []
    replayed = False
    for k in range(560):
        state = page.evaluate("playTick(14)")
        (
            scene,
            s,
            at,
            r,
            server,
            inc,
            eta,
            focus,
            _score,
            hits,
            slow,
            receiver,
            _kind,
            energy,
            dec,
            _metres,
        ) = state
        if k % 25 == 0:
            print(mode, k, state, flush=True)
        if scene == "over":
            screenshot(page, f"over{w}")
            break
        if slow and slow > 30:
            screenshot(page, f"cut{w}")
            page.evaluate("()=>{for(let i=0;i<7&&qa.m.slow;i++)qa.advance(.055)}")
            continue
        if inc and 0.2 < eta < 0.8:
            screenshot(page, f"in{w}")
        if receiver == 2 and r and s == "flight":
            screenshot(page, f"mate{w}")
        if hits > 1 and not replayed and s == "point":
            tap(page, "button[data-op=pause]")
            if page.locator("button[data-op=playback]").count():
                tap(page, "button[data-op=playback]")
                page.evaluate("qa.replayTick(.12)")
                screenshot(page, f"replay{w}")
                tap(page, "button[data-op=endReplay]")
                replayed = True
            tap(page, "button[data-op=resume]")
        if (at, r) == last:
            continue
        if s == "ready" and not server:
            last = at, r
            tap(page, "[data-hit=long]")
        if inc and not dec and -0.05 < eta < 0.8 and s == "flight":
            last = at, r
            a = (
                "rush"
                if focus == 100 and energy > 0.27
                else ["long", "attack", "long", "touch", "attack", "long", "attack"][
                    len(labels) % 7
                ]
            )
            sign = 1 if len(labels) % 2 == 0 else -1
            e = pt(
                "#aimPad",
                41,
                sign * (0.47 if a == "long" else 0.82),
                0.79 if a == "touch" else (-0.78 if a == "long" else -0.22),
            )
            gesture("Start", e)
            gesture("End")
            tap(page, "[data-hit=" + a + "]")
            labels.append(a)
            if not page.evaluate("qa.m.incoming"):
                continue
            page.evaluate(
                "()=>{for(let i=0;i<16&&qa.m.incoming&&qa.m.eta>.10;i++)qa.advance(.045)}"
            )
            screenshot(page, f"impact{w}-{a}")
    result = page.evaluate(
        "()=>({state:qa.scene,score:qa.m.score,stats:qa.m.stats,best:qa.m.stats.best,log:qa.m.log.map(v=>[v.w,v.reason]),events:qa.m.events.map(v=>[v.i,v.kind,v.special,v.quality?.total])})"
    )
    print("RESULT", w, mode, labels, replayed, result, err, flush=True)
    (out / f"match{w}.json").write_text(
        json.dumps(result, ensure_ascii=False), encoding="utf-8"
    )
    assert scene == "over" and hits >= 1 and not err
    tap(page, "[data-op=analysis]")
    tap(page, "[data-op=summary]")
    tap(page, "[data-op=reset]")
    page.wait_for_function("qa.scene==='play'&&qa.m.score[0]===0&&qa.m.score[1]===0")
    tap(page, "button[data-op=pause]")
    tap(page, "button[data-op=home]")
    page.wait_for_function("qa.scene==='menu'&&qa.m===null")
    page.close()


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    if "single" not in sys.argv:
        game(b, "doubles", (844, 390), 471)
    if "doubles" not in sys.argv:
        game(b, "single", (390, 844), 713)
    b.close()

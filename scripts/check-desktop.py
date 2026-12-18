import os
from pathlib import Path

from playwright.sync_api import sync_playwright

out = Path(".cache/v24")
out.mkdir(parents=True, exist_ok=True)
url = "http://127.0.0.1:" + os.getenv("QA_PORT", "8240") + "/"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(url)
    pg.wait_for_function("!!window.qa")
    pg.evaluate(
        "()=>{let seed=12736;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);qa.freeze=true}"
    )
    pg.locator("[data-op=single]").click()
    pg.wait_for_selector("#hud", state="visible", timeout=25000)
    assert pg.evaluate("!qa.opt.touch&&qa.opt.footwork==='fine'")
    pg.screenshot(path=out / "desk-ready.png")
    pg.evaluate("""()=>{
  window.drive=(n)=>{
    const m=qa.m
    for(let i=0;i<n&&qa.scene==='play';i++){
      qa.advance(.055)
      if(m.incoming&&!m.decision&&!m.failed||m.state==='ready'&&!m.server)break
    }
    const f=m.incoming
    return [qa.scene,m.state,m.attempt,m.rally,m.server,f,m.air,m.eta,m.p.cool,m.score,m.stats.hits,m.decision?.kind,m.failed,
      (f?m.plan.x:0)-m.p.x-.055*m.p.vx,(f?m.plan.z:3.6)-m.p.z-.055*m.p.vz,m.side,m.slow,m.flight?.net,m.p.x,m.p.z]
  }
 }""")
    held = set()

    def move(keys):
        global held
        for k in held - keys:
            pg.keyboard.up(k)
        for k in keys - held:
            pg.keyboard.down(k)
        held = keys

    auto = False
    last = None
    cap = False
    ct = 0
    switched = False
    released = None
    captured = False
    for i in range(1400):
        t = pg.evaluate("drive(" + str(2 if held else 12) + ")")
        (
            scene,
            s,
            at,
            r,
            sv,
            inc,
            air,
            eta,
            cool,
            sc,
            hits,
            dec,
            failed,
            x,
            z,
            side,
            slow,
            net,
            px,
            pz,
        ) = t
        if i % 100 == 0:
            print(i, t, flush=True)
        if scene == "over":
            break
        if not auto and at >= 4 and not slow and s != "point":
            move(set())
            pg.locator("#assist").click(timeout=3000)
            assert pg.evaluate("qa.opt.footwork==='auto'")
            for mode in ("manual", "fine", "auto"):
                pg.locator("#assist").click(timeout=3000)
                assert pg.evaluate("qa.opt.footwork") == mode
            print("auto toggle", i, hits, ct, sc, flush=True)
            auto = True
        if not auto and s == "flight" and (not inc or air > 0.24):
            keys = set()
            if inc and pg.evaluate(
                "Math.hypot(qa.m.p.x-qa.m.plan.x,qa.m.p.z-qa.m.plan.z)<1.1"
            ):
                released = (at, r)
            if abs(x) > 0.16:
                keys.add("d" if x > 0 else "a")
            if abs(z) > 0.16:
                keys.add("s" if z > 0 else "w")
            if inc and (x * x + z * z) > 1.69 and eta < 0.78:
                keys.add("Shift")
            move(set() if inc and released == (at, r) else keys)
            if inc and not captured and pg.locator("#assist").inner_text() == "微调中":
                pg.screenshot(path=out / "desk-nudge.png")
                captured = True
                print("adjusting", t, flush=True)
        else:
            move(set())
        if s == "ready" and not sv and (at, r) != last:
            pg.mouse.click(683 - side * 211, 355)
            last = (at, r)
        if (
            inc
            and not dec
            and not failed
            and not net
            and eta > 0.01
            and not slow
            and cool <= 0
            and (at, r) != last
        ):
            if not cap and 0.19 < eta < 0.4 and abs(x) + abs(z) > 1:
                pg.screenshot(path=out / "desk-in.png")
                cap = True
            if eta < (0.56 if auto else 0.19):
                last = (at, r)
                ct += 1
                xx = 683 + (370 if ct % 2 else -370)
                pg.mouse.move(xx, 315)
                if ct % 3 == 0:
                    pg.keyboard.press("Space")
                elif ct % 4 == 0:
                    pg.mouse.click(xx, 440, button="right")
                else:
                    pg.mouse.click(xx, 315)
                if auto and not switched:
                    print("early tap", eta, flush=True)
                    switched = True
    move(set())
    print(
        "finished",
        i,
        ct,
        pg.evaluate("[qa.scene,qa.m.score,qa.m.stats]"),
        errors,
        flush=True,
    )
    assert scene == "over" and hits > 0 and auto and captured and not errors
    pg.wait_for_timeout(800)
    pg.screenshot(path=out / "desk-final.png")
    b.close()

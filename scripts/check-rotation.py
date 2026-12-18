"""Run after node build.mjs --test. Use real touch events and real resizes."""

from pathlib import Path

from playwright.sync_api import sync_playwright

out = Path(".cache/v25")
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        device_scale_factor=3,
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""localStorage.setItem('aerostrike-v2-manual',
        JSON.stringify({opt:{quality:0,touch:true}}))""")
    page.goto(Path(".cache/test.html").resolve().as_uri())
    page.wait_for_function("!!window.qa")
    page.evaluate("()=>{qa.freeze=true;Math.random=()=>5/4294967296}")
    page.locator("[data-op=doubles]").tap()
    page.locator("[data-op=mode-doubles]").tap()
    page.wait_for_selector("#hud", state="visible")
    c = page.context.new_cdp_session(page)

    def touch(kind, *points):
        c.send(
            "Input.dispatchTouchEvent",
            {"type": "touch" + kind, "touchPoints": list(points)},
        )

    def pt(sel, pointer, x, y):
        rect = page.locator(sel).bounding_box()
        rot = page.evaluate("qa.viewport.turn")
        x, y = (-y, x) if rot == 1 else (y, -x) if rot == -1 else (x, y)
        return {
            "id": pointer,
            "x": rect["x"] + rect["width"] * (0.5 + x * 0.33),
            "y": rect["y"] + rect["height"] * (0.5 + y * 0.33),
        }

    def check(w, h, name=None):
        page.wait_for_function(
            "([x,y])=>qa.viewport.width===x&&qa.viewport.height===y&&Math.abs(qa.v.camera.aspect-x/y)<.001",
            arg=[w, h],
            timeout=6000,
        )
        page.wait_for_timeout(230)
        data = page.evaluate("""()=>{
            const ids=['#movePad','#aimPad','#autoRun','#map','#rotate','#top','#board','[data-hit=attack]','[data-hit=long]','[data-hit=touch]','[data-hit=rush]']
            let issues=[],all=ids.map(id=>document.querySelector(id).getBoundingClientRect())
            for(let i=0;i<ids.length;i++){
              const a=all[i]
              if(a.width<1||a.left<-.1||a.right>innerWidth+.1||a.top<-.1||a.bottom>innerHeight+.1)issues.push([ids[i],'bounds'])
              for(let j=i+1;j<ids.length;j++){
               const b=all[j]
               if(i>=7&&j>=7)continue
               if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)issues.push([ids[i],ids[j]])
              }
            }
            if(document.querySelector('#movePad').offsetTop>=document.querySelector('#aimPad').offsetTop)issues.push('swapped')
            return [issues,qa.m.attempt,qa.m.rally,qa.m.frame,qa.m.aim,qa.touch.queued]
        }""")
        print(w, h, name, data, flush=True)
        if name:
            page.screenshot(path=out / (name + ".png"))
        assert not data[0], data[0]
        return data[1:]

    def rotate(w, h, name):
        page.locator("#rotate").tap()
        return check(w, h, name)

    def resize(w, h, name=None):
        page.set_viewport_size({"width": w, "height": h})
        return check(w, h, name)

    # Migration of 2.4's mobile default, then slow and fast rendering windows.
    assert page.evaluate("qa.opt.quality===1")
    width = "qa.v.renderer.domElement.width"
    base = page.evaluate(width)
    assert base == 936
    page.evaluate("()=>{for(let i=0;i<36;i++)qa.v.adjust(33)}")
    assert page.evaluate(width) < base
    page.evaluate("()=>{for(let i=0;i<432;i++)qa.v.adjust(16);qa.advance(0)}")
    assert page.evaluate(width) == base
    check(390, 844, "portrait")
    rotate(844, 390, "turned")
    aim = pt("#aimPad", 1, 0.54, -0.67)
    touch("Start", aim)
    touch("Start", aim, pt("#movePad", 2, -1, 0))
    assert page.evaluate("qa.m.aim.x>.3&&qa.m.aim.y<-.4&&qa.m.keys.mx<-.8")
    touch("End")
    page.locator("[data-hit=attack]").tap()
    page.evaluate("""()=>{for(let i=0;i<200;i++){
        qa.advance(1/30)
        if(qa.m.incoming&&qa.m.eta>.35)break
    }}""")
    print(
        page.evaluate(
            "()=>[qa.m.state,qa.m.receiver,qa.m.rally,qa.m.fault,qa.m.events.map(e=>[e.i,e.kind])]"
        )
    )
    assert page.evaluate("qa.m.incoming")
    page.locator("[data-hit=long]").tap()
    assert page.evaluate('qa.touch.queued==="long"')
    before = check(844, 390)
    touch("Start", pt("#movePad", 4, 1, 0))
    assert page.evaluate("qa.m.keys.mx>.8")
    # A native rotation wins over a manual rotation, even with a captured stick.
    assert before == resize(844, 390, "landscape")
    touch("Cancel")
    assert page.evaluate("!qa.m.keys.mx&&!qa.m.keys.mz")
    assert before == rotate(390, 844, "turned-back")
    touch("Start", pt("#movePad", 5, 0, -1))
    assert page.evaluate("qa.m.keys.mz<-.8")
    touch("End")
    assert before == rotate(844, 390, "returned")
    for size in [
        (320, 568),
        (568, 320),
        (667, 375),
        (412, 915),
        (915, 412),
        (1024, 768),
        (768, 1024),
        (390, 844),
    ]:
        assert before == resize(*size)
    page.evaluate("()=>{for(let i=0;i<150&&qa.m.incoming;i++)qa.advance(1/30)}")
    assert page.evaluate("qa.m.stats.hits===1&&!qa.touch.queued")
    rotate(844, 390, None)
    page.locator("[data-op=pause]").tap()
    page.locator("section [data-op=options]").tap()
    page.locator("section [data-op=autoRun]").tap()
    assert page.evaluate("qa.viewport.turn===1&&!qa.opt.autoRun")
    page.locator("section [data-op=autoRun]").tap()
    page.locator("section [data-op=back]").last.tap()
    resize(844, 390)
    page.locator("[data-op=resume]").tap()
    assert page.evaluate("qa.scene==='play'&&qa.opt.autoRun")
    # Also exercise actual requestAnimationFrame timing during input changes.
    prior_frame = page.evaluate("qa.m.frame")
    page.evaluate("qa.freeze=false")
    page.wait_for_function("frame=>qa.m.frame>frame", arg=prior_frame)
    for size in [(390, 844), (844, 390), (390, 844)]:
        resize(*size)
        assert page.evaluate("qa.scene==='play'")
    page.wait_for_function("frame=>qa.m.frame>frame+25", arg=prior_frame)
    assert page.evaluate("!qa.m.keys.mx&&!qa.m.keys.mz")
    assert not errors, errors
    print("rotation, aiming, queued return and pause passed")
    browser.close()

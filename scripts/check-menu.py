from pathlib import Path

from playwright.sync_api import sync_playwright

d = Path(".cache/edge-tests")
d.mkdir(parents=True, exist_ok=True)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1440, "height": 810})
    pg.on("pageerror", lambda err: errors.append(str(err)[:250]))
    pg.goto(Path("index.html").resolve().as_uri())
    pg.wait_for_function("poster.currentTime>.45")
    pg.locator("#movieMotion").click()
    pg.evaluate("poster.currentTime=.8")
    pg.wait_for_function("!poster.seeking")
    pg.screenshot(path=str(d / "menu.png"))
    pg.locator("#watch").click()
    pg.wait_for_function("!poster.paused && poster.currentTime>.25")
    assert pg.evaluate("!poster.muted && poster.loop && quick.clientWidth===0")
    pg.keyboard.press("Escape")
    pg.locator("#menu [data-op=options]").click()
    pg.wait_for_timeout(310)
    print(
        "settings",
        pg.evaluate(
            "()=>{const el=document.querySelector('[data-page=options]');return [el.scrollHeight,el.clientHeight]}"
        ),
    )
    pg.screenshot(path=str(d / "options.png"))
    for k, num in [("mapScale", 175), ("mapOpacity", 76)]:
        pg.locator("[data-k=" + k + "]").evaluate(
            '(el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))}',
            num,
        )
    pg.keyboard.press("Escape")
    pg.reload()
    pg.locator("[data-op=single]").click()
    pg.wait_for_selector("#hud", state="visible")
    pg.wait_for_timeout(500)
    pg.mouse.move(461, 325)
    pg.screenshot(path=str(d / "serve.png"))
    pg.mouse.click(461, 325)
    pg.wait_for_function("document.getElementById('count').textContent.startsWith('1')")
    for w, h in [(1440, 810), (1024, 640), (820, 480), (390, 760), (1920, 1080)]:
        pg.set_viewport_size({"width": w, "height": h})
        pg.wait_for_timeout(190)
        paused, alpha, width, issues = pg.evaluate("""()=>{
    const list=['map','board','guide','grade','stats','top','energy','timing','lineCall'].map(id=>document.getElementById(id)).filter(e=>e.clientWidth)
    const issues=[]
    for (const [i,x] of list.entries()){
     const a=x.getBoundingClientRect()
     for(const y of list.slice(i+1)){
      const b=y.getBoundingClientRect()
      if(!(a.bottom<b.top||b.bottom<a.top||a.right<b.left||b.right<a.left))issues.push(x.id+' '+y.id)
     }
    }
    return [poster.paused,getComputedStyle(map).opacity,map.clientWidth,issues]
  }""")
        print(w, h, paused, alpha, width, issues)
        assert paused and alpha == "0.76" and width > 0 and not issues
        if w in (1440, 820, 390):
            pg.screenshot(path=str(d / ("match" + str(w) + ".png")))
    assert not errors, errors
    b.close()

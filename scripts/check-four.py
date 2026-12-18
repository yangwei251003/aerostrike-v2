import json
import os
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

dest = Path(".cache/v24")
dest.mkdir(parents=True, exist_ok=True)
url = "http://127.0.0.1:" + os.getenv("PORT", "8243") + "/"
frames = [{} for j in range(4)]
players = []
errors = []


def recv(i, raw):
    p = json.loads(raw)
    if p["op"] == "frame":
        st = p["state"]
        frames[i][st["sequence"]] = [
            st["frame"],
            st["hitter"],
            st["receiver"],
            st["ball"],
            st["score"],
            st["actors"],
            st["attempt"],
            st["rally"],
        ]


def tap(pg, s):
    pg.locator(s).first.tap(timeout=15000)


with sync_playwright() as pw:
    b = pw.chromium.launch(
        channel="msedge",
        headless=True,
        args=[
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            "--disable-backgrounding-occluded-windows",
        ],
    )
    for i in range(4):
        pg = b.new_page(
            viewport={"width": 760, "height": 360},
            has_touch=True,
            is_mobile=True,
            device_scale_factor=1,
        )
        players.append(pg)
        pg.on("pageerror", lambda e: errors.append(str(e.stack)))
        pg.on(
            "websocket",
            lambda ws, i=i: ws.on("framereceived", lambda raw: recv(i, raw)),
        )
        pg.goto(url)
        assert pg.evaluate("typeof window.qa") == "undefined"
        if i:
            tap(pg, "[data-op=kit]")
            tap(pg, "[data-op=player-" + str(i) + "]")
            pg.get_by_role("button", name="确认阵容").tap()
        tap(pg, "[data-op=online]")
        if i == 0:
            tap(pg, "[data-op=createPairs]")
            code = pg.locator(".code").inner_text(timeout=20000)
        else:
            pg.locator("#code").fill(code)
            tap(pg, "[data-op=join]")
        pg.locator(".code").wait_for(timeout=18000)
        assert pg.locator(".code").inner_text() == code
    players[0].screenshot(path=dest / "lobby4.png")
    for pg in players:
        tap(pg, "[data-op=ready]")
    for pg in players:
        pg.wait_for_selector("#hud", state="visible", timeout=22000)
    pos = players[0].evaluate(
        """()=>Object.fromEntries([...document.querySelectorAll('[data-hit]')].map(e=>{const r=e.getBoundingClientRect();return [e.dataset.hit,[r.x+r.width/2,r.y+r.height/2]]}))"""
    )
    print(pos, flush=True)
    last = [-1] * 4
    track = [set() for i in range(4)]
    first = False
    deadline = time.monotonic() + 155
    while time.monotonic() < deadline:
        for i, pg in enumerate(players):
            visible = pg.evaluate(
                """()=>[document.getElementById('mapLabel').textContent,document.getElementById('tip').innerText,document.getElementById('pScore').textContent,document.getElementById('aScore').textContent,document.querySelector('#count').textContent,document.querySelector('section').dataset.page,document.querySelector('#overlay').hidden,document.querySelector('#touchPad').getBoundingClientRect().width]"""
            )
            label, tip, my, other, rally, page, closed, w = visible
            if page == "summary" and not closed:
                break
            if not first and len(frames[3]) > 20:
                players[0].screenshot(path=dest / "4clients.png")
                first = True
            tag = (my, other, rally)
            if (
                closed
                and w
                and last[i] != tag
                and (label == "发球目标" or label == "你接球")
            ):
                last[i] = tag
                shot = (
                    "long"
                    if label == "发球目标"
                    else ("attack" if int(rally.split("R")[0]) % 4 else "touch")
                )
                if (
                    label == "你接球"
                    and i % 2 == 1
                    and (int(rally.split("R")[0]) > 8 or int(other) + int(my) > 7)
                ):
                    continue
                pg.touchscreen.tap(*pos[shot])
                track[i].add(tag)
                print("play", i, tag, shot, flush=True)
        else:
            players[0].wait_for_timeout(20)
            continue
        break
    for i, pg in enumerate(players):
        pg.wait_for_selector(
            "section[data-page=summary]", state="visible", timeout=12000
        )
        print(
            i,
            pg.locator(".final").inner_text(),
            pg.locator("h2").inner_text(),
            flush=True,
        )
    common = set.intersection(*(set(f) for f in frames))
    mismatches = []
    seen = set()
    for n in common:
        tm, h, r, q, s, actors, at, rally = frames[0][n]
        if rally:
            seen.add(h)
        for j in range(1, 4):
            x, h1, r1, q1, s1, actors1, at1, rally1 = frames[j][n]
            sign = -1 if j & 1 else 1
            checks = [
                tm == x,
                h1 == h ^ j,
                r1 == r ^ j,
                s1 == (s[::-1] if j & 1 else s),
                at == at1,
                rally == rally1,
                q["x"] == q1["x"] * sign,
                q["y"] == q1["y"],
                q["z"] == q1["z"] * sign,
            ]
            for a in range(4):
                for coord in ("x", "z", "vx", "vz"):
                    checks.append(actors[a][coord] == sign * actors1[a ^ j][coord])
            if not all(checks):
                mismatches.append([n, j, checks])
    data = {
        "common": len(common),
        "mismatches": len(mismatches),
        "hitters": list(seen),
        "errors": errors,
        "taps": [len(s) for s in track],
    }
    print("RESULT", data, flush=True)
    (dest / "network.json").write_text(json.dumps(data), encoding="utf-8")
    assert not mismatches and not errors and len(common) > 200 and len(seen) == 4
    for pg in players:
        tap(pg, "[data-op=again]")
    for pg in players:
        pg.wait_for_selector("section[data-page=lobby]", state="visible")
    tap(players[0], "[data-op=leave]")
    print("rematch and close ok", flush=True)
    b.close()

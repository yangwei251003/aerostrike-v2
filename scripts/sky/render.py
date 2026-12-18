"""Render the ink drawings on the browser's 2D canvas. Run from the repository root."""
import json, argparse, base64, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
cache=Path('.cache/sky').resolve()
timing=json.loads((here/'timing.json').read_text(encoding='utf8'))
def render(width,folder,frames,channel):
    out=cache/folder
    out.mkdir(parents=True,exist_ok=True)
    page=cache/'screen.html'
    src='<!doctype html><meta charset="utf-8"><canvas width=2 height=2></canvas>'
    src+='<script>const cutlist='+json.dumps(timing['cuts'])+'</script>'
    for name in ('ink','actors','rally','close','scene'):
        src+='<script src="../../scripts/sky/'+name+'.js"></script>'
    page.write_text(src,encoding='utf8')
    with sync_playwright() as p:
        browser=p.chromium.launch(channel=channel,headless=True,args=['--disable-gpu','--allow-file-access-from-files'])
        pg=browser.new_page()
        pg.on("pageerror", lambda e:print(e,flush=True))
        pg.goto(page.as_uri())
        pg.evaluate('window.ready')
        print('Contacts',pg.evaluate('[[lob,true,38,.36],[leap,false,99],[guard,true,174],[slice,false,216],[chase,true,267]].map(([a,b,f,m])=>stroke(a,b,f,m||1,false).map(Math.round))'),flush=True)
        start=time.monotonic()
        for index,f in enumerate(frames):
            data=pg.evaluate('([f,w])=>draw(f,w)',[f,width])
            (out/('%03d.jpg'%f)).write_bytes(base64.b64decode(data))
            if index%48==47:print(index+1,round(time.monotonic()-start,2),flush=True)
        browser.close()
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--width',type=int,default=2304)
    ap.add_argument('--channel',default='msedge')
    ap.add_argument('--folder',default='frames')
    ap.add_argument('--frames',nargs='*',type=int)
    args=ap.parse_args()
    assert args.width%16==0
    render(args.width,args.folder,args.frames or range(timing['frames']),args.channel)

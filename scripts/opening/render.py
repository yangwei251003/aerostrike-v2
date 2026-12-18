"""Offline renderer. Run in the repository root after npm ci."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,time,base64,subprocess
folder=Path('.cache/opening')
folder.mkdir(parents=True,exist_ok=True)
score=json.loads(Path('scripts/opening/score.json').read_text())
subprocess.run(['node','node_modules/esbuild/bin/esbuild','scripts/opening/scene.js','--bundle','--loader:.png=empty','--outfile=.cache/opening/scene.js'],check=True)
page=folder/'render.html'
page.write_text('<!DOCTYPE html><body style="margin:0"><canvas></canvas><script src="scene.js"></script>',encoding='utf8')
indices=[0,13,24,31,46,63,77,100,136,160,191,216,225,249,252,260,272,286,309,328,366,378,397,410,431,439,452,479]
proof='--proof' in sys.argv
if not proof: indices=list(range(score['frames']))
size=640 if proof else 1600
if '--only' in sys.argv: indices=[int(i) for i in sys.argv[sys.argv.index('--only')+1:]]
frames=folder/('samples' if proof else 'frames')
frames.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu'])
 pg=b.new_page()
 pg.on('pageerror',lambda e: print('page error',str(e)[:250],flush=True))
 pg.on('console',lambda e: print(e.type,e.text[:280],flush=True) if e.type=='error' else None)
 pg.goto(page.resolve().as_uri())
 start=time.monotonic()
 details={}
 for j,i in enumerate(indices):
  data=pg.evaluate('([f,w])=>draw(f,w)',[i,size])
  content=base64.b64decode(data.pop('jpg'))
  (frames/('%03d.jpg'%i)).write_bytes(content)
  details[i]=data
  if data['gaps'] or j%30==0:print(i,round(time.monotonic()-start,1),data,flush=True)
 (frames/'trace.json').write_text(json.dumps(details,indent=2))
 b.close()

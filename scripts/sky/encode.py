"""Full HD delivery from a supersampled sequence. Both outputs share a frame clock."""
from pathlib import Path
from subprocess import run
import sys,json
root=Path('.cache/sky')
script=json.loads(Path(__file__).with_name('timing.json').read_text(encoding='utf8'))
ff=['ffmpeg','-y','-v','error']
silent=root/'silent.mp4'
art=Path('src/art')
if '--mux-only' not in sys.argv:
    assert all((root/'frames'/('%03d.jpg'%f)).exists() for f in range(script['frames']))
    run(ff+['-framerate',str(script['fps']),'-i',root/'frames/%03d.jpg',
            '-vf','scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p',
            '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264',
            '-crf','13','-preset','fast','-g','48','-threads','6','-an',silent],check=True)
base=ff+['-i',silent,'-i',root/'mix.wav','-map','0:v:0','-map','1:a:0']
run(base+['-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',root/'film.mp4'],check=True)
run(ff+['-ss','0.54166','-i',silent,'-frames:v','1','-q:v','1',art/'cover.jpg'],check=True)
run(base+['-c:v','libx264','-crf','19','-preset','medium','-profile:v','high','-level','4.1',
          '-g','48','-threads','6','-pix_fmt','yuv420p','-movflags','+faststart',
          '-c:a','aac','-b:a','224k',root/'menu.mp4'],check=True)
(art/'sea-breeze.mp4').write_bytes((root/'menu.mp4').read_bytes())
for file in [root/'film.mp4',art/'sea-breeze.mp4',art/'cover.jpg']:
    print(file,file.stat().st_size)

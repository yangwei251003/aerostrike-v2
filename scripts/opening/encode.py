"""Encode the standalone film and a smaller self-contained, loopable background."""
from pathlib import Path
import subprocess,json
root=Path('.cache/opening')
score=json.loads(Path('scripts/opening/score.json').read_text())
assert all((root/'frames'/('%03d.jpg'%i)).is_file() for i in range(score['frames']))
ff=['ffmpeg','-y','-hide_banner','-loglevel','error']
inputs=['-framerate',str(score['fps']),'-i',str(root/'frames/%03d.jpg'),'-i',str(root/'mix.wav')]
base=ff+inputs+['-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
def vf(w):
 return ['-vf',f'scale={w}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,eq=contrast=1.032:saturation=1.1:gamma=1.045']
subprocess.run(base+vf(1600)+['-c:v','libx264','-preset','fast','-crf','16','-c:a','aac','-b:a','224k','-movflags','+faststart',str(root/'opening.mp4')],check=True)
subprocess.run(base+vf(1280)+['-c:v','libvpx-vp9','-deadline','good','-cpu-used','3','-threads','6','-row-mt','1','-tile-columns','2','-g','120','-b:v','1580k','-crf','26','-c:a','libopus','-b:a','112k','src/art/singles.webm'],check=True)
subprocess.run(ff+['-ss','0.8','-i',str(root/'opening.mp4'),'-frames:v','1','-q:v','2','src/art/cover.jpg'],check=True)
for file in [root/'opening.mp4',Path('src/art/singles.webm'),Path('src/art/cover.jpg')]:
 print(file,file.stat().st_size)

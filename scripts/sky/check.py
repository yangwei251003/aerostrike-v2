"""Exercise both codecs, mix and time scale, then let the menu play through a real loop."""
import json
from pathlib import Path
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import correlate
from playwright.sync_api import sync_playwright

folder=Path('.cache/sky')
t=json.loads(Path(__file__).with_name('timing.json').read_text(encoding='utf8'))
rate,mix=wavfile.read(folder/'mix.wav')
step=rate//t['fps']
assert rate==48000 and mix.shape==(t['frames']*step,2)
for stem in ('music','effects'):
    sr,pcm=wavfile.read(folder/(stem+'.wav'))
    assert sr==rate and pcm.shape==mix.shape
    assert np.max(np.abs(pcm.astype(float)))<32767
env=np.max(np.abs(pcm.astype(float)),axis=1)
for tag,f,_ in t['events']:
    k=f*step
    peak=int(np.argmax(env[k-step:k+step]))-step
    assert env[k+peak]>480 and abs(peak)<.95*step,(tag,peak)
    print(tag,'local peak ms',round(peak/48,2))
for file in (folder/'film.mp4',Path('src/art/sea-breeze.mp4')):
    def get(*args):
        return subprocess.check_output(args)
    probe=json.loads(get('ffprobe','-loglevel','error','-count_frames','-show_streams','-of','json',file))
    movie=next(s for s in probe['streams'] if s['codec_type']=='video')
    assert [movie['width'],movie['height'],int(movie['nb_read_frames']),movie['avg_frame_rate']]==[1920,1080,432,'24/1']
    sound=np.frombuffer(get('ffmpeg','-loglevel','error','-i',file,'-ac','2','-ar','48000',
                            '-f','f32le','-'),dtype='float32').reshape(-1,2)
    assert abs(len(sound)-len(mix))<1024 and np.max(abs(sound))<1
    errors=[]
    for name,f,_ in t['events']:
        k=f*step
        ref=mix[k-4800:k+4800].astype(float).mean(1)
        wave=sound[k-6800:k+6800].mean(1)
        errors.append(abs(int(np.argmax(correlate(wave,ref,mode='valid')))-2000))
    print(file,'worst audio lag in samples',max(errors),flush=True)
    assert max(errors)<100
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True)
    page=b.new_page(viewport={'width':1920,'height':1080})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function('poster.currentTime>.6 && poster.muted && !poster.paused')
    page.locator('#movieMotion').click()
    page.wait_for_function('poster.paused')
    page.locator('#watch').click()
    page.wait_for_function('!poster.paused && poster.currentTime>.05 && !poster.muted')
    info=page.evaluate("""async () => {
      const v=document.getElementById('poster'), start=v.getVideoPlaybackQuality()
      let last=v.currentTime, high=0, low=19, count=0
      if(v.videoWidth!==1920 || v.videoHeight!==1080 || !v.loop || !v.volume ||
         Math.abs(v.duration-18)>.05 || document.getElementById('watch').clientWidth)throw Error('menu')
      return await new Promise((res,rej)=>{
        const timeout=setTimeout(()=>rej(Error('loop timeout')),26000)
        function sample(){
           const now=v.currentTime
           high=Math.max(high,now);low=Math.min(low,now);count++
           if(last>16 && now<.8){
             clearTimeout(timeout)
             const stats=v.getVideoPlaybackQuality()
             res({high,low,count,frames:stats.totalVideoFrames-start.totalVideoFrames,
                  dropped:stats.droppedVideoFrames-start.droppedVideoFrames})
           } else { last=now;requestAnimationFrame(sample) }
        }
        requestAnimationFrame(sample)
      })
    }""")
    print('loop',info,flush=True)
    assert info['high']>17.7
    page.mouse.click(1023,490)
    page.wait_for_function('poster.muted && poster.paused && !menu.classList.contains("screening")')
    page.locator('#movieMotion').click()
    page.wait_for_function('poster.muted && !poster.paused')
    assert not errors,errors
    b.close()

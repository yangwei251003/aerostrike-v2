"""Sea Breeze, 12 bars in D major. Tick zero is the first film frame."""
import csv, json, math, warnings
from pathlib import Path
from functools import lru_cache
from scipy import signal
from scipy.io import wavfile
import numpy as np
from scipy.io.wavfile import WavFileWarning

warnings.simplefilter('ignore',category=WavFileWarning)
root=Path('.cache/sky')
timing=json.loads(Path(__file__).with_name('timing.json').read_text(encoding='utf8'))
rate=48000
fps=timing['fps']
N=timing['frames']*rate//fps
clock=np.arange(N)/rate
rng=np.random.default_rng(1642)
beat=9/fps
music=np.zeros((N,2))
foley=np.zeros_like(music)
markers={n:k for n,k,_ in timing['events']}
def load(path):
    sr,data=wavfile.read(path)
    v=data.astype(float)
    if v.ndim>1:v=v.mean(axis=1)
    return sr,v
def smooth(x):
    v=np.minimum(1,np.maximum(0,x))
    return v*v*(3-2*v)
def put(out,sec,data,pan):
    k=round(sec*rate)
    a=max(0,k)
    b=min(N,k+len(data))
    if a>=b:return
    angle=(pan+1)*np.pi/4
    out[a:b]+=data[a-k:b-k,None]*np.array([[np.cos(angle),np.sin(angle)]])
def transpose(data,sr,factor,limit=None):
    step=sr*factor/rate
    t=np.arange(min(int(len(data)/step),int(rate*limit) if limit else N))
    x=t*step
    i=x.astype(int).clip(0,len(data)-2)
    return data[i]+(data[i+1]-data[i])*(x-i)
@lru_cache(None)
def instrument(name):
    sr,x=load(root/'vsco'/(name+'.wav'))
    peak=np.max(abs(x))
    start=np.argmax(abs(x)>peak*.041)
    x=x[max(0,start-round(sr*.007)):]
    l=min(len(x),sr//2)
    P=np.sqrt(np.mean(x[:l]**2))
    return sr,x/max(P,peak/12)
library={}
for path in (root/'vsco').glob('*.wav'):
    key=path.stem
    if len(key)==3 and key[2].isnumeric():
        midi=12*int(key[2])+(12 if key[0]=='p' else 24)+'C D EF G A B'.index(key[1])
        library.setdefault(key[0],{})[midi]=key
def play(inst,b,n,len_b,vol,pan=0,detune=0):
    if n is None:return
    sample=min(library[inst],key=lambda k:abs(k-n))
    sr,data=instrument(library[inst][sample])
    tail={'v':.19,'c':.25,'p':.46,'s':.16,'l':.18}[inst]
    duration=beat*len_b
    signal1=transpose(data,sr,2**((n-sample+detune)/12),duration+tail)
    t=np.arange(len(signal1))/rate
    if inst in 'vc':
        gain=.8+.28*np.sin(np.pi*np.minimum(t/duration,1))
        gain*=smooth(t/.084)
    else:gain=smooth(t/.003)
    gain*=smooth((t[-1]-t)/tail)
    ahead={'v':.055,'c':.046,'p':0,'s':.032,'l':.038}[inst]
    put(music,b*beat-ahead,signal1*gain*vol*.038,pan)
def piano(b,n,l,d,p=-.12):
    play('p',b,n,l,d,p)
def bow(b,n,l,d):
    play('v',b,n,l,d*.65,.17)
    play('v',b+.041,n,l,d*.37,-.43,-.067)
def low(b,n,l,d):
    play('c',b,n,l,d,.22,-.02)
def drum(name,b,vol,pan=0,pitch=1,dur=.86):
    sr,x=instrument(name)
    x=transpose(x,sr,pitch,dur)
    fade=smooth(np.arange(len(x))[::-1]/(rate*.19))
    put(music,b*beat-.006,x*fade*vol*.045,pan)
# Piano pickup, bowed response, syncopated strings and tutti.
harm=[
 (43,[50,54,59,62,69]),(45,[52,57,62,64,69]),
 (47,[54,59,62,66,73]),(42,[49,57,61,64,69]),
 (43,[50,55,59,62,69]),(50,[57,62,66,69,73]),
 (40,[47,52,55,62,66]),(45,[52,57,61,64,71]),
 (47,[54,59,62,66,71]),(43,[50,54,59,62,69]),
 (45,[52,57,62,64,69]),(38,[45,50,57,62,66])
]
for i,(bass,chord) in enumerate(harm):
    b=4*i
    if i not in (8,9):
        piano(b,bass,2.75,.87,-.04)
        piano(b+.035,chord[0],1.5,.56,.11)
    if i<2:
        for j,k in enumerate([1,2,3,2,1,3,4]):
            piano(b+.5+j*.5,chord[k],1.12,.44+.15*(j%2),-.18+.06*j)
        low(b+.25,bass,3.75,.46)
    if 1<=i<=6:
        for j,k in enumerate([0,1,0,2,0,1,2,1]):
            amp=[.73,.39,.29,.58,.34,.42,.61,.36][j]
            play('l',b+.5*j,bass if k==0 else chord[k-1],.51,amp,.18 if j%2 else -.28)
            if i>=2 and j in (0,2,3,5,6,7):
                play('s',b+.5*j,chord[2 if j%3 else 3],.35,amp*.72,-.51)
                play('s',b+.5*j+.013,chord[1],.37,amp*.46,.47,-.03)
        low(b,bass,3.88,.61)
        for k in (1,2,3):piano(b+.012*k,chord[k],1.63,.48)
    if 2<=i<=6:
        drum('bd',b,1.21,pitch=1.23)
        drum('bd',b+1.5,.64,pitch=1.34)
        drum('sd',b+2,.83,.12,1.05)
        drum('bd',b+3,.57,pitch=1.15)
        for j in range(8):
            drum('ch',b+j*.5,.085 if j%2 else .135,-.31,1+j*.02,.29)
        drum('tamb',b+1,.16,.41,1,.45)
        drum('tamb',b+3,.21,.41,.96,.4)
for b,n,l in [(0,74,1.38),(1.5,73,.46),(2,69,1.05),(3,66,.48),(3.5,69,.54),
              (4,76,1.27),(5.5,74,.5),(6,73,.87),(7,69,.46),(7.5,73,.57)]:
    piano(b,n,l+.21,1.09,.09)
for b,n,l in [(7.51,69,.46),(8,74,1.29),(9.5,73,.49),(10,69,.91),(11,66,.52),
              (11.5,69,.46),(12,73,1.39),(13.5,71,.51),(14,69,1.41),(15.5,66,.5),
              (16,67,.91),(17,69,.5),(17.5,71,1.42),(19,74,.95),(20,76,1.36),
              (21.5,74,.47),(22,73,.97),(23,69,.48),(23.5,66,.49),(24,67,1.22),
              (25.5,69,.48),(26,71,.81),(27,74,.63),(27.75,76,1.27)]:
    bow(b,n,l,1.17)
    piano(b+.012,n,.82,.74,.23)
    if b in (8,12,16,20,24):piano(b,n+12,.74,.38,.36)
for i,b in enumerate([6,7,7.5,7.75,15.5,15.75,23.5,23.75,27,27.25,27.5,27.75]):
    drum('sd',b,.4+.16*(i%4),-.12,1.11+.04*(i%3),.37)
for b in [8,16,24]:drum('cr',b,.265,-.32,1.02,1.68)
drum('rise',4.02,.285,.32,1,1.89)
# The final touch hangs over a suspended A. Only the net and the floor are close.
for i,n in enumerate((45,52,57,62,69,76,81)):
    piano(28+i*.231,n,2.26,.8-.055*i,.13-i*.041)
low(28,45,2.52,.58)
for b,n,d in [(32,78,.58),(33.5,76,.35),(35.5,74,.48),(36.5,69,.39)]:
    piano(b,n,1.6,d,.21)
for b,n,l,d in [(39.13,69,.47,.48),(39.64,73,.53,.58),(40,74,1.43,.91),(41.5,73,.48,.78),
                (42,69,1.04,.75),(43,66,.52,.67),(43.5,69,.5,.72),(44,74,3.14,.94)]:
    piano(b,n,l,d,.16)
for b,chord in [(40,[52,57,62,64]),(44,[45,50,54,61,66,69,76])]:
    for j,n in enumerate(chord):piano(b+.082*j,n,3.5,.42,-.32+j*.061)
low(40,45,3.93,.49)
low(44,50,3.65,.57)
bow(40.08,62,1.59,.53);bow(41.73,61,2.17,.55);bow(44,62,3.41,.63)
bow(44.13,69,3.15,.29)


cues=json.loads(Path('src/audio/cues.js').read_text(encoding='utf8').split('=')[1].strip().strip(';'))
sr,court=load('src/audio/court.wav')
def fx(frame,kind,idx,level,pan=0,pitch=1):
    if isinstance(frame,str):frame=markers[frame]
    a,d=cues[kind][idx]
    orig=court[round(a*sr):round((a+d)*sr)]
    x=transpose(orig/np.max(abs(orig)),sr,pitch)
    offset=np.argmax(np.abs(x))
    t=np.arange(len(x))/rate
    put(foley,frame/fps-offset/rate,x*level*smooth(t/.002)*smooth((t[-1]-t)/.022),pan)
def air(frame,span,level,hz,pan=0):
    if isinstance(frame,str):frame=markers[frame]
    t=np.arange(round(span*rate))/rate
    y=signal.sosfilt(signal.butter(2,[hz,hz*3],fs=rate,btype='bandpass',output='sos'),rng.normal(size=len(t)))
    shape=np.sin(np.pi*t/span)**3
    put(foley,frame/fps-span*.49,y/np.std(y)*shape*level,pan)
for args in [
 ('ready','swipe',0,.081,.08,.58),(29,'pass',1,.225,-.27,1.21),
 (35,'foot',2,.32,.4),('lift','lift',0,.63,.39),(45,'foot',5,.32,-.36),
 (50,'foot',7,.19,-.37),('hop','brake',4,.34,-.28,.91),(61,'foot',3,.43,-.27),
 (83,'swipe',2,.17,-.31,.57),(97,'swipe',3,.65,-.25,.85),
 ('power','smash',1,1.25,-.02,.94),(101,'pass',2,.34,.18,.95),
 ('air','pass',0,.37,.34,.69),('see','swipe',2,.1,-.02,.54),
 (149,'foot',6,.32,.41),('plant','brake',0,.64,.13,.81),(155,'foot',4,.61,.14,.83),
 (169,'foot',1,.28,.1),(172,'swipe',1,.25,.08,1.12),('stop','drive',1,.79,-.14,1.1),
 (185,'pass',2,.25,-.45,1.2),(194,'foot',8,.24,-.29),(201,'foot',7,.33,-.11),
 ('land','brake',1,.49,-.04,1.11),(209,'foot',3,.5), (214,'swipe',0,.25,.17),
 ('slice','drop',0,.67,.31),(222,'pass',1,.28,.33,1.04),('step','foot',0,.47,.3),
 (239,'foot',3,.36,.35,1.1),(248,'foot',2,.44,.29,.93),
 ('stretch','brake',5,.69,.2),(260,'foot',9,.51,.02,.93),
 (265,'swipe',2,.22,-.21,.84),('touch','net',0,.78,-.24,1.06),
 (280,'pass',0,.18,-.47,.58),('brush','cord',1,.154,.03,1.36),
 ('miss','swipe',1,.264,-.19,.73),('floor','land',2,.49,.22,1.02),('bounce','land',0,.17,.12,1.29),
 (361,'land',1,.105,.1,1.53),('thanks','cord',0,.207,-.05,1.24),('thanks','net',2,.23,.03,.82)
]:fx(*args)
for args in [
 (17,1.44,.012,560,-.36),(57,.57,.016,218),(79,1.66,.025,224,-.14),
 (96,.51,.048,124),(101,.46,.05,71),(109,.66,.034,306,-.43),
 (119,.71,.06,756,.34),(126,.37,.02,1104,.53),
 (146,.41,.013,224),(183,.81,.021,366,-.32),(235,1.02,.026,326,.32),
 (256,.47,.032,213,.2),(278,.88,.011,420,-.36),(304,.184,.008,2351,-.02),(332,.72,.013,310,.14),
 ('release',1.75,.009,786,.02)
]:air(*args)
def ring(frame,hz,sec,level,pan=0):
    t=np.arange(round(rate*sec))/rate
    x=np.sin(2*np.pi*(hz*t+1.3*(1-np.exp(-t*46))))*np.exp(-t*6/sec)*smooth(t/.001)
    put(foley,markers[frame]/fps,x*level,pan)
ring('power',89,.48,.22)
ring('brush',704,.41,.027,-.1)
ring('thanks',1174.66,.73,.052)
ring('thanks',1760,1.12,.039)
ring('floor',188,.23,.084,.1)
# Early reflections and diffuse tails use separate rooms for court and score.
def room(bus,delay,decay,vol,hz):
    wet=np.zeros_like(bus)
    for ch in range(2):
        t=np.arange(round(rate*decay))/rate
        ir=rng.normal(size=len(t))*np.exp(-6*t/decay)*smooth(t/.032)
        ir=signal.sosfilt(signal.butter(2,hz,btype='lowpass',fs=rate,output='sos'),ir)
        ir/=np.linalg.norm(ir)
        ir[:round(rate*delay)]=0.
        for sec,a in [(.035,.34),(.054,-.31),(.069,.23),(.107,.22)]:
            ir[round(rate*(sec+.003*(-1)**ch))]+=a
        wet[:,ch]=signal.fftconvolve(bus[:,ch]*.67+bus[:,1-ch]*.33,ir)[:N]
    return bus+wet*vol
music=room(music,.019,1.57,.33,7100)
foley=room(foley,.012,.92,.28,8200)
for bus,hz in [(music,41),(foley,46)]:
    bus[:]=signal.sosfilt(signal.butter(2,hz,btype='highpass',fs=rate,output='sos'),bus,axis=0)
    bus*=smooth(clock/.012)[:,None]*smooth((clock[-1]-clock)/.54)[:,None]
duck=np.ones(N)
for name,k,_ in timing['events']:
    tau=clock-k/fps
    duck*=1-(.49 if name in ['power','brush','floor'] else .22)*np.exp(-np.square((tau-.036)/.083))
music*=duck[:,None]
def save(name,x):
    print(name,'peak',round(abs(x).max(),3),'dBFS',round(10*np.log10((x*x).mean()),1))
    wavfile.write(root/(name+'.wav'),rate,(np.clip(x,-.999,.999)*32767).astype('<i2'))
save('effects',foley*.91/abs(foley).max())
save('music',music*.89/abs(music).max())
master=music*1.44+foley*.72
save('mix',np.tanh(master*1.5)*.92)
with (root/'markers.csv').open('w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['画面事件','帧（起点为 0）','时间（秒）','时码（24 帧）','音轨采样点（48 kHz）'])
    for name,k,title in timing['events']:
        w.writerow([title,k,round(k/fps,4),'00:00:%02d:%02d'%(k//fps,k%fps),k*rate//fps])
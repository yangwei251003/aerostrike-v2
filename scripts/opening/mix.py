"""Original synthesized arena score and action stem. The court and sounds share score.json."""
from pathlib import Path
import json
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
score=json.loads(Path('scripts/opening/score.json').read_text())
root=Path('.cache/opening')
root.mkdir(exist_ok=True,parents=True)
S=48000
N=score['frames']*S//score['fps']
rng=np.random.default_rng(7701)
music=np.zeros((N,2))
sfx=music.copy()
def time(n):return np.arange(round(n*S))/S
def noise(t,low,high):
 w=sosfilt(butter(2,[low,high],btype='bandpass',fs=S,output='sos'),rng.normal(size=len(t)))
 return w/max(.001,np.std(w))
def tone(t,hz):return np.sin(2*np.pi*t*hz)
def put(track,frame,a,pan=0):
 start=round(frame*S/score['fps'])
 sample=a[:,None]*np.sqrt([[1-pan,1+pan]])
 frame_ids=(np.arange(len(a))+start)%N
 track[frame_ids]+=sample
def env(t,att,dec):return (1-np.exp(-t/att))*np.exp(-t/dec)
def kick(beat):
 t=time(.39)
 put(music,beat,(tone(t,49+83*np.exp(-t*33))+.07*noise(t,800,4400)*np.exp(-t*123))*env(t,.0008,.103)*.246)
def snare(beat):
 t=time(.27)
 put(music,beat,(.44*tone(t,196+124*np.exp(-32*t))+.7*noise(t,1360,8700))*env(t,.001,.063)*.135)
# 150 BPM, ten bars. Pull drums away for the deception at the tape.
roots=[48,48,44,46,41,41,44,43,46,48]
for j in range(40):
 f=j*12
 hz=440*2**((roots[j//4]-69)/12)
 if j not in [20,26,27,30,31,32,33,34,35,37,39]:kick(f)
 if j%2 and j not in [27,31,33,35,39]:snare(f)
 if j in [5,10,16,23,28,36]:kick(f+7.5)
 for k in range(4):
  t=time(.106)
  if j<31 or j>=36:put(music,f+k*3,noise(t,5700,12800)*env(t,.001,.015+.016*(k==2))*(.027 if k%2==0 else .012),.36*(-1)**k)
 t=time(.38)
 w=(tone(t,hz/2)+.34*tone(t,hz)+.19*tone(t,hz*1.5))
 put(music,f,np.tanh(w*1.5)*env(t,.009,.225)*(.13 if j<31 or j>35 else .04))
 # Dotted octave line with short stereo echoes.
 for k in [0,1]:
  note=hz*2**(([12,19,24,15,19,12,7,15][j%4*2+k])/12)
  t=time(.29)
  w=(tone(t,note)+.38*tone(t,note*1.005)+.18*tone(t,note*2))*env(t,.004,.086)
  level=.051 if j not in [30,31,32,33,34] else .016
  put(music,f+6*k,w*level,.38*(-1)**k)
  put(music,f+6*k+9,w*level*.29,-.44*(-1)**k)
 if not j%4:
  t=time(2.6)
  for s in [-1,1]:
   pad=sum(tone(t,hz*h*(1+.0031*s)) for h in [1,1.5,2,3])
   put(music,f,pad*env(t,.223,.69)*.033,s*.73)
for f,id,kind,x,y,z,_ in score['rally'][1:]:
 weight={'jump':1.18,'clear':.91,'block':.57,'dive':.94,'drop':.47,'lift':.7,'net':.42,'land':.54}[kind]
 pan=x/6
 t=time(.44)
 if kind!='land':
  put(sfx,f-7,noise(t,440,3400)*np.exp(-((t-.192)/.056)**2)*weight*.056,pan)
  put(sfx,f+1,noise(t,1440,7750)*env(t,.05,.133)*weight*.045,-pan)
 t=time(.34)
 crack=noise(t,1150,10800)*np.exp(-t*116)+noise(t,450,3400)*np.exp(-t*45)*.41
 body=tone(t,384+135*np.exp(-31*t))*np.exp(-t*43)+.45*tone(t,966)*np.exp(-t*52)
 wire=tone(t,1477 if id else 1760)*np.exp(-t*29)
 wave=(crack*.31+body*.27+wire*.076)*(1-np.exp(-t*2300))*weight
 put(sfx,f,wave,pan)
 for echo in [1.45,2.26,4.19,5.78,7.49]:put(sfx,f+echo,wave*.26*np.exp(-echo*.28),-pan)
 if kind in ['jump','clear','dive','land']:
  t=time(.84)
  put(sfx,f,(tone(t,57+118*np.exp(-28*t))+.19*noise(t,100,546))*env(t,.004,.19)*.29*weight)
  put(sfx,f-11,noise(t,380,4900)*np.exp(-((t-.322)/.16)**2)*.05*weight,.4-pan)
  for k in [0,1,2]:
   put(sfx,f+k*.86,tone(t,[880,1320,1760][k]*2**(-t*.37))*env(t,.009,.123)*.033*weight,pan)
for j,f in enumerate([14,39,54,78,94,121,135,166,185,203,230,257,275,304,344,363,388,401,414,427]):
 t=time(.23)
 step=noise(t,142,870)*env(t,.002,.031)*.103+tone(t,111)*env(t,.004,.042)*.091
 if j%3!=1:step+=tone(t,1270+331*t+46*tone(t,12))*env(t,.009,.04)*.054
 put(sfx,f,step,.21*(-1)**j)
t=time(2.27)
for p in [-.9,.9]:
 put(sfx,426,noise(t,420,2300)*env(t,.27,.63)*.065,p)
 put(sfx,-8,noise(t,510,8100)*np.exp(-((t-.263)/.087)**2)*.081,p)
for name,w in [('impact',sfx*.73),('mix',.89*np.tanh((music+sfx)*1.23))]:
 print(name,'peak / RMS dBFS',20*np.log10([abs(w).max(),np.sqrt(np.mean(w*w))]))
 write(root/(name+'.wav'),S,(np.clip(w,-.997,.997)*32767).astype('<i2'))

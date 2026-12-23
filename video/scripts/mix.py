"""Builds the film's whole soundtrack (45s, 48k stereo) from the music bed and recorded effects, locked to the picture."""
import json,sys,os,numpy as np,librosa,soundfile as sf
from scipy.signal import butter,sosfilt,sosfiltfilt
from scipy.interpolate import PchipInterpolator
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../remotion/');SR=48000;N=45*SR;mix=np.zeros((2,N));T=np.arange(N)/SR
def load(f,trim=True):
    y,_=librosa.load(P+'public/'+f,sr=SR,mono=False);y=np.atleast_2d(y);y=np.repeat(y,2,0) if len(y)==1 else y;y=y/np.abs(y).max()
    if trim:
        i=int(np.argmax(np.abs(y).max(0)>.3));y=y[:,max(0,i-96):]
    return y
def put(y,t,db,pan=0,rate=1):
    if rate!=1:
        n=int(y.shape[1]/rate);x=np.arange(n)*rate;y=np.stack([np.interp(x,np.arange(y.shape[1]),c) for c in y])
    i=int(t*SR);y=y[:,max(0,-i):];i=max(0,i);y=y[:,:N-i]*10**(db/20);mix[0,i:i+y.shape[1]]+=y[0]*np.cos((pan+1)*np.pi/4)*1.414;mix[1,i:i+y.shape[1]]+=y[1]*np.sin((pan+1)*np.pi/4)*1.414
def lp(y,f):return sosfiltfilt(butter(2,f,'low',fs=SR,output='sos'),y)
def hp(y,f):return sosfiltfilt(butter(2,f,'high',fs=SR,output='sos'),y)
env=lambda xs,ys:np.interp(T,xs,ys)
# --- music bed: tuned to exactly 120 BPM, mono-safe width, lighter bass
b=load('music/bed.wav',False);BPM,T0=120.15,.178;r=120/BPM;n=int(b.shape[1]/r);b=np.stack([np.interp(np.arange(n)*r,np.arange(b.shape[1]),c) for c in b]);T0/=r
low=lp(b.mean(0),150);ph=[sum(np.sqrt(np.mean(low[int((T0+(k+4*j)*.5-.03)*SR)+1500:][:4800]**2)) for j in range(12)) for k in range(4)];T0+=.5*int(np.argmax(ph));print('downbeat phase',np.round(ph,3))
m,s=b.mean(0),(b[0]-b[1])/2*.45;b=np.stack([m+s,m-s]);b=b-.5*lp(b,140)+.7*hp(b,2500);b=np.tanh(b/b.std()*.3);b*=.2/b.std()  # squeezed to a steady -14 dB
full=np.zeros((2,N))
def lay(t,bar,dur):
    i,j,n=int(t*SR),int((T0+bar*2)*SR),int(dur*SR);y=b[:,j:j+n].copy();f=240;y[:,:f]*=np.linspace(0,1,f);y[:,-f:]*=np.linspace(1,0,f);full[:,i:i+y.shape[1]]+=y
lay(4,0,21);lay(25.5+.5,6,7);lay(33,0,12)
bands=[full,lp(full,2200),lp(full,650),lp(full,170)]
# how open the filter is: 0 = only the pulse, 3 = everything
o=env([4,8,11,13.8,14,22.4,22.6,23.7,24.95,25,26,30.9,31,33],[0,.7,1.6,2.3,3,3,.6,.3,.0,0,0,1.6,3,3])
g=env([4,4.5,9,13.8,14,22.5,24.9,25,25.9,26,30.9,31,31.2,32.6,33,41,43,44.7],[0,.5,.65,.75,.95,.9,.6,0,0,.6,.8,.9,.6,.6,.95,.95,.85,0])
w=[np.clip(1-np.abs(o-k),0,1) for k in (3,2,1,0)];bed=sum(x*y for x,y in zip(bands,w))*g
# --- effects, all recordings
kick,bnc,wh,crowd,imp,who,wc=[load('sfx/'+f) for f in('soccer-ball-kick.mp3','ball-bounce.mp3','referee-whistle.wav','stadium-crowd.mp3','impact-bass-1.mp3','whoosh.mp3','whoosh-cinematic.mp3')]
for t,d in((.5,-5),(1.1,-10),(1.46,-15),(1.676,-20)):put(kick,t,d,-.35)
D=json.load(open(P+'src/film/dots.json'));when=PchipInterpolator([0,5,14,27,40,51,62,82],[3.4,4.75,6.7,8.1,9.3,10.4,11.5,12.9]);last=0
for i in range(1,D['n']):
    t=float(when(D['year'][i]+D['frac'][i]/1000))+.3
    if t-last<max(.028,.075-.006*(t-4)):continue
    last=t;v=((i*7919)%1000)/1000;put(bnc,t,-21-6*v+env([4,13],[0,-2])[int(t*SR)],-.6+1.2*(t-4)/9,.8+.5*v)
sw=lambda y,peak,t,db,**k:put(y,t-peak,db,**k)
pk=lambda y:float(np.argmax(np.convolve(np.abs(y).mean(0),np.ones(2400),'same'))/SR)
put(kick,18,0);put(imp,18,-3);sw(who,pk(who),14.6,-15,rate=.7);sw(wc,pk(wc),25,-7)
put(wh[:,:int(.55*SR)]*np.r_[np.ones(int(.45*SR)),np.linspace(1,0,int(.55*SR)-int(.45*SR))],25.2,-15)
G=[14,17,38,40,43,45,51,54,60,61,67,70,77,80,87];gt=[25.5+np.floor(x*.5+.5)*.125 for x in G]
for k,t in enumerate(gt):put(kick,t,-4+k*.15,(-.25,.25)[k%2],.94+.08*((k*37)%5)/4);put(imp,t,-13+k*.45,0,1.05)
put(wh,31.125,-10)
# crowd: murmur → grows with every goal → roars at the end
crowd*=.2/crowd.std()
L=crowd.shape[1]-SR//2;f=SR//2;loop=np.zeros((2,N+L));c=crowd.copy();c[:,:f]*=np.sin(np.linspace(0,np.pi/2,f));c[:,-f:]*=np.cos(np.linspace(0,np.pi/2,f))
for i in range(0,N,L):loop[:,i:i+c.shape[1]]+=c[:,:loop.shape[1]-i]
loop=loop[:,:N];xs,ys=[0,2,4,6,17.9,18.1,20,22,25,25.4],[-25,-20,-23,-38,-40,-15,-24,-34,-34,-24]
for k,t in enumerate(gt):xs+=[t+.01,t+.09];ys+=[-23+k*.75,-20+k*.8]
xs+=[31.3,32.6,33.4,36,41,42,45];ys+=[-6.5,-8,-20,-34,-34,-26,-44];roar=loop*10**(env(xs,ys)/20)
for t,d,rr in((33.28,-15,1),(35.25,-17,.85),(37.22,-17,1.15)):sw(who,pk(who),t,d,rate=rr)
sw(wc,pk(wc),40.6,-13);put(imp,41.2,-8)
u,d=42.5,.3
for v in(-3,-9,-15,-21):put(kick,u,v);u+=2*d;d*=.6
# --- three buses, then a look-ahead limiter so a kick ducks for 60 ms instead of setting the level of the whole film
mix=mix*.5+bed+roar*2.3
mix*=env([0,.02,44.6,44.98],[0,1,1,0])
from scipy.ndimage import minimum_filter1d,uniform_filter1d
C=.6;gain=uniform_filter1d(minimum_filter1d(np.minimum(1,C/np.maximum(np.abs(mix).max(0),1e-9)),2881),2881)
mix*=gain;print('limiter: max cut dB',round(20*np.log10(gain.min()),1),'peak',round(float(np.abs(mix).max()),3))
sf.write(P+'public/music/mix-raw.wav',mix.T,SR,subtype='PCM_24')
q=lambda y,a,b:round(float(20*np.log10(np.sqrt((y[:,int(a*SR):int(b*SR)]**2).mean())+1e-9)),1)
for k in((0,4),(4,9),(9,14),(14,17.9),(18,18.5),(18.5,22),(22.6,25),(25.5,28),(28,31),(31,33),(33,39),(39,43),(43,45)):print(k,'mix',q(mix,*k),'music',q(bed,*k),'crowd',q(roar,*k))

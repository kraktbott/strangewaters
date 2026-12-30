"""Measures rendered scenes: clipping, loudness, brightness, phone-speaker survival, loops."""
import sys, glob, os
import numpy as np
from scipy.io import wavfile
from scipy import signal
def lufs(x, sr):
    b1,a1=signal.bilinear([1.585,2*np.pi*1500*1.5,(2*np.pi*1500)**2],[1,2*np.pi*1500*1.41,(2*np.pi*1500)**2],sr)
    b2,a2=signal.butter(2,38/(sr/2),'high'); y=signal.lfilter(b2,a2,signal.lfilter(b1,a1,x,axis=0),axis=0)
    n=int(sr*.4); p=np.array([ (y[i:i+n]**2).mean(0).sum() for i in range(0,len(y)-n,n//4)]); l=-.691+10*np.log10(p+1e-12)
    g=p[l>-70]; g=g[-.691+10*np.log10(g)>-.691+10*np.log10(g.mean())-10]; return -.691+10*np.log10(g.mean()), l
print(f"{'scene':9}{'peak':>6}{'clip':>6}{'LUFS':>7}{'p10':>7}{'max.4s':>8}{'phone':>7}{'centroid':>9}{'2-5k%':>7}{'rep':>6}{'DC':>8}")
for f in sorted(glob.glob(sys.argv[1]+'/*.wav')):
    sr,x=wavfile.read(f); x=x.astype(float); L,l=lufs(x,sr)
    ph=signal.sosfilt(signal.butter(4,[350/(sr/2),9000/(sr/2)],'band',output='sos'),x,axis=0)
    fr,P=signal.welch(x.mean(1),sr,nperseg=8192); c=(fr*P).sum()/P.sum(); h=P[(fr>2000)&(fr<5000)].sum()/P.sum()*100
    e=np.sqrt(np.convolve(x.mean(1)**2,np.ones(441)/441,'same')[::441]); e=e-e.mean(); a=signal.correlate(e,e,'full')[len(e)-1:]; a/=a[0]; rep=a[200:len(a)*2//3].max() if len(a)>600 else 0
    print(f"{os.path.basename(f)[:-4]:9}{np.abs(x).max():6.2f}{int((np.abs(x)>=.999).sum()):6d}{L:7.1f}{np.percentile(l,10):7.1f}{l.max():8.1f}{lufs(ph,sr)[0]-L:7.1f}{c:9.0f}{h:7.1f}{rep:6.2f}{x.mean():8.4f}")
if len(sys.argv)>2:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fs=sorted(glob.glob(sys.argv[1]+'/*.wav')); fig,ax=plt.subplots(len(fs),1,figsize=(15,2.6*len(fs)))
    for a,f in zip(np.atleast_1d(ax),fs):
        sr,x=wavfile.read(f); a.specgram(x.mean(1)+1e-9,NFFT=2048,Fs=sr,noverlap=1024,vmin=-125,vmax=-50,cmap='magma'); a.set_yscale('symlog',linthresh=500); a.set_ylim(40,12000); a.set_title(os.path.basename(f),loc='left',fontsize=9)
    plt.tight_layout(); plt.savefig(sys.argv[2],dpi=70)

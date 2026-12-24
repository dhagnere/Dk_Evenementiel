# Toits en pans plans : extraction de plans (RANSAC) dans le relief LiDAR, bâtiment par bâtiment.
import json,numpy as np,time
from PIL import Image,ImageDraw
from scipy import ndimage as N
t0=time.time();rng=np.random.default_rng(4)
D=json.load(open('quartier.json'));mnh=np.fromfile('/tmp/geo/MNH.bil','<f4').reshape(960,1280)
old=np.array(Image.open('hauteurs.png'));out=np.zeros((960,1280));own=np.zeros((960,1280),bool);med=N.median_filter(mnh,3);res=[];np_=0
for b in D['b']:
    X=[p[0]*2 for p in b['p'][0]];Y=[p[1]*2 for p in b['p'][0]]
    x0,y0=max(0,int(min(X))-3),max(0,int(min(Y))-3);x1,y1=min(1280,int(max(X))+4),min(960,int(max(Y))+4)
    if x1-x0<2 or y1-y0<2:continue
    im=Image.new('L',(x1-x0,y1-y0));d=ImageDraw.Draw(im)
    for k,r in enumerate(b['p']):d.polygon([(x*2-x0,y*2-y0) for x,y in r],fill=0 if k else 1)
    m=np.array(im)>0
    if not m.any():continue
    h=med[y0:y1,x0:x1];sp=b.get('n') in('Eglise','Tour, donjon');cap=99 if sp else b['h']+7
    for it in(3,2,1,0):
        c=(N.binary_erosion(m,iterations=it) if it else m)&(h>1.8)&(h<cap)
        if c.sum()>=max(8,.15*m.sum()):break
    gy,gx=np.mgrid[0:h.shape[0],0:h.shape[1]];r=np.full(h.shape,float(b['h']))
    if sp:
        i=N.distance_transform_edt(~c,return_distances=False,return_indices=True);r=N.gaussian_filter(N.median_filter(h[i[0],i[1]],3),.6)
    elif c.sum()>=8 and (sp or np.median(h[c])<=b['h']*1.6+2):
        left=c.copy();P=[];mn=max(14,int(.012*c.sum()));maxp=45 if sp else 10
        while left.sum()>mn and len(P)<maxp:
            yy,xx=np.nonzero(left);z=h[yy,xx];n=len(z);best=(0,None)
            for T in range(110):
                i=rng.integers(n);w=np.nonzero((abs(xx-xx[i])<12)&(abs(yy-yy[i])<12))[0]
                if len(w)<3:continue
                j=rng.choice(w,3,replace=False);A=np.c_[xx[j],yy[j],np.ones(3)]
                if T%3==0:s=np.array([0,0,np.median(z[w])])
                else:
                    if abs(np.linalg.det(A))<8:continue
                    s=np.linalg.solve(A,z[j])
                if np.hypot(s[0],s[1])>1.6:continue
                q=abs(xx*s[0]+yy*s[1]+s[2]-z)<.28;k=q.sum()*(1.12 if np.hypot(s[0],s[1])<.06 else 1)
                if k>best[0]:best=(k,s)
            if best[1] is None:break
            s=best[1]
            for _ in range(2):
                q=abs(xx*s[0]+yy*s[1]+s[2]-z)<.3
                if q.sum()<6:break
                s,*_=np.linalg.lstsq(np.c_[xx[q],yy[q],np.ones(q.sum())],z[q],rcond=None)
            q=abs(xx*s[0]+yy*s[1]+s[2]-z)<.33;M=np.zeros_like(left);M[yy[q],xx[q]]=1;lab,nl=N.label(N.binary_closing(M)&left)
            if q.sum()<mn or not nl:break
            sz=np.bincount(lab.ravel())[1:];ok=np.isin(lab,1+np.nonzero(sz>=mn*.6)[0])
            if not ok.any():ok=lab==1+sz.argmax()
            if np.hypot(s[0],s[1])<.05:s=np.array([0,0,np.median(h[ok])])
            for l in np.unique(lab[ok]):
                pass
            P.append((s,h[ok].min()-.4,h[ok].max()+.4,N.binary_dilation(ok,iterations=5)));left&=~ok;left&=~(M&left&(lab==0))
        if P:
            V=[np.clip(gx*s[0]+gy*s[1]+s[2],a,z) for s,a,z,_ in P];w=N.uniform_filter(c.astype(float),5)+1e-6
            C=np.array([N.uniform_filter(np.minimum(abs(v-h),1.2)*c,5)/w+(~g)*.8 for v,(_,_,_,g) in zip(V,P)]);L=C.argmin(0)
            i=N.distance_transform_edt(~c,return_distances=False,return_indices=True);L=L[i[0],i[1]];r=np.choose(L,V) if len(V)<32 else np.take_along_axis(np.array(V),L[None],0)[0];np_+=len(P);res.append(np.median(abs(r-h)[c]))
        else:r=np.full(h.shape,float(np.median(h[c])))
    g=(N.binary_dilation(m,iterations=2)&~own[y0:y1,x0:x1])|m
    out[y0:y1,x0:x1][g]=r[g];own[y0:y1,x0:x1]|=m
print('plans',np_,'écart médian',round(float(np.median(res)),2),'m',round(time.time()-t0),'s')
v=np.clip(out*100,0,65535).astype('u2');Image.fromarray(np.dstack([v>>8,v&255,old[...,2]]).astype('u1')).save('hauteurs.png')

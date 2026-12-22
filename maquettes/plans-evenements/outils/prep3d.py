import json,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N
G='/tmp/geo/';X0,Y1=655906,7104900
F=lambda n:json.load(open(G+n+'.json'))['features']
def loc(r):
    o=[]
    for p in r:
        q=[round(p[0]-X0,1),round(Y1-p[1],1)]
        if not o or o[-1]!=q:o.append(q)
    return o
polys=lambda g:[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
D=json.load(open('quartier.json'));D['b']=[]
im=Image.new('L',(1280,960));d=ImageDraw.Draw(im)
from collections import Counter
print(Counter((f['properties']['nature'],f['properties'].get('usage_1')) for f in F('batiment')))
for f in F('batiment'):
    p=f['properties']
    for pl in polys(f['geometry']):
        R=[loc(r) for r in pl];b={'h':p.get('hauteur') or 4,'p':R}
        if p['nature']!='Indifférenciée':b['n']=p['nature']
        if p.get('usage_1')=='Religieux':b['n']='Eglise'
        D['b'].append(b)
        t=Image.new('L',(1280,960));e=ImageDraw.Draw(t);e.polygon([(x*2,y*2) for x,y in R[0]],fill=1)
        for h in R[1:]:e.polygon([(x*2,y*2) for x,y in h],fill=0)
        im.paste(1,(0,0),t.point(lambda v:v*255))
bm=np.array(im)>0
mnh=np.fromfile(G+'MNH.bil','<f4').reshape(960,1280)
# toits : valeurs fiables à 1 m du bord, prolongées vers l'extérieur
h=N.median_filter(mnh,3)
ok=N.binary_erosion(bm,iterations=2)&(h>1.5)
i=N.distance_transform_edt(~ok,return_distances=False,return_indices=True);roof=h[i[0],i[1]]
v=np.clip(roof*100,0,65535).astype('u2')
# vert au sol
o=np.array(Image.open(G+'ortho.jpg').resize((1280,960),Image.BOX)).astype(float)
g=(o[...,1]>o[...,0]*1.04)&(o[...,1]>o[...,2]*1.12)&~bm
g=N.binary_opening(N.binary_closing(g,iterations=2),iterations=3)
Image.fromarray(np.dstack([v>>8,v&255,(g*255).astype('u1')]).astype('u1')).save('hauteurs.png',optimize=False)
# arbres
veg=mnh*(~N.binary_dilation(bm,iterations=3));s=N.gaussian_filter(veg,2.2)
mx=(s==N.maximum_filter(s,size=11))&(s>3.2);T=[]
seen=veg>2.5;lab,_=N.label(seen);sz=np.bincount(lab.ravel())
pk=[(y,x) for y,x in np.argwhere(mx) if sz[lab[y,x]]>24]
mk=np.zeros_like(lab);
for k,(y,x) in enumerate(pk):mk[y,x]=k+1
dist,ix=N.distance_transform_edt(mk==0,return_indices=True);own=mk[ix[0],ix[1]]*(seen&(dist<14));ar=np.bincount(own.ravel(),minlength=len(pk)+1)
for k,(y,x) in enumerate(pk):
    H=float(np.percentile(veg[max(0,y-4):y+5,max(0,x-4):x+5],90));r=float(np.sqrt(ar[k+1]*.25/np.pi))
    if H<30 and r>1:T.append([round(x/2,1),round(y/2,1),round(H,1),round(min(r*1.1,6),1)])
D['a']=T;print('arbres',len(T),[t for t in T if 300<t[0]<372 and 235<t[1]<320])
# chaussées
A={}
for f in F('troncon_de_route'):
    p=f['properties'];A.setdefault(p.get('nom_voie_ban_gauche') or p.get('nom_voie_ban_droite') or '',Counter())[(p.get('acces_vehicule_leger'),p.get('largeur_de_chaussee'),p['nature'])]+=1
for n in('Rue Thévenet','Rue des Chaudronniers','Rue Jean Bart','Rue Clémenceau','Cours François Bart','Cour Thévenet','Rue du Président Poincaré',''):print(n,A.get(n))
json.dump(D,open('quartier.json','w'),ensure_ascii=False,separators=(',',':'))

import json
from PIL import Image
G='/tmp/geo/';X0,Y1=655906,7104900
def loc(r): 
    o=[]
    for p in r:
        q=[round(p[0]-X0,1),round(Y1-p[1],1)]
        if not o or o[-1]!=q:o.append(q)
    return o
def polys(g): return [g['coordinates']] if g['type']=='Polygon' else g['coordinates']
F=lambda n:json.load(open(G+n+'.json'))['features']
out={'w':640,'h':480,'b':[],'r':[],'e':[],'v':[]}
for f in F('batiment'):
    p=f['properties']
    for pl in polys(f['geometry']): out['b'].append({'h':p.get('hauteur') or 4,'p':[loc(r) for r in pl]})
for k,n in(('e','surface_hydrographique'),('v','zone_de_vegetation')):
    for f in F(n):
        for pl in polys(f['geometry']): out[k].append([loc(r) for r in pl])
for f in F('troncon_de_route'):
    p=f['properties'];g=f['geometry']
    if p.get('position_par_rapport_au_sol') not in('0',None):continue
    for l in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        out['r'].append({'n':p.get('nom_voie_ban_gauche') or p.get('nom_voie_ban_droite') or '','l':p.get('largeur_de_chaussee') or 0,'t':p['nature'],'p':loc(l)})
print({k:len(v) for k,v in out.items() if isinstance(v,list)}, sorted({r['n'] for r in out['r']})[:40], {r['t'] for r in out['r']})
json.dump(out,open('quartier.json','w'),ensure_ascii=False,separators=(',',':'))
Image.open(G+'ortho.jpg').save('photo.jpg',quality=84)
Image.open(G+'plan.jpg').save('plan-ign.jpg',quality=82)

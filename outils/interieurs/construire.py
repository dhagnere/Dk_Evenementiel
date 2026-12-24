"""Plans intérieurs des lieux publics, en mètres (x vers la droite, y vers le bas), écrits dans server/donnees/interieurs.json.

Murs du Kursaal et de la B!B : zones épaisses des plans publiés par leurs exploitants et architectes, relevées par traitement d'image.
Le reste est repris à la main sur les mêmes plans. Échelles vérifiées sur les cotes des fiches techniques.
"""
import json, math, os
ICI = os.path.dirname(os.path.abspath(__file__))
r2 = lambda v: round(v + 0.0, 2)

def lire(nom, f):
    murs = []
    for l in open(os.path.join(ICI, nom)):
        if not l.strip(): continue
        poly = []
        for a in l.strip().split('|'):
            x = y = 0; p = []
            for k in a.split(' '):
                dx, dy = map(int, k.split(',')); x += dx; y += dy; p.append(f(x, y))
            poly.append(p)
        murs.append(poly)
    return murs

def L(t, e, pts, f, h=None):
    """Ligne extrudée. t : m mur, c cloison, v vitrage, g garde-corps ; e : épaisseur ; h : hauteur si elle n'est pas celle du niveau."""
    o = {'t': t, 'e': e, 'p': [f(*p) for p in pts]}
    if h: o['h'] = h
    return o
def Z(n, pts, f, **x): return {'n': n, 'p': [f(*p) for p in pts], **x}
def portes(l, f): return [f(a, b) + f(c, d) for a, b, c, d in l]

# ————— Le Kursaal, rez-de-chaussée —————
H = 100; X0 = 4
kv = lambda x, y: [r2(x / 50 + X0), r2(H - y / 50)]                                   # murs vectoriels, 1/50 m
kc = lambda x, y: [r2(x / 8.9146 + X0), r2(H - (898 - y) / 8.9146)]                    # vue de contrôle du plan de la salle Europe
ki = lambda x, y: [r2((1090 + x / .6285 - 39.5) / 14.88 + X0), r2(H - (1476.5 - 60 - y / .6285) / 14.88)]  # vue de contrôle du plan des points d'eau
kursaal = {
    'cle': 'kursaal', 'nom': 'Le Kursaal', 'mon': 'kursaal', 'erp': 'Palais des congrès',
    'source': 'Plans du kit organisateur du Kursaal (salle Europe au 1/350, points d’eau du rez-de-chaussée de septembre 2026)',
    'precision': 'Échelle calée sur les fiches techniques : 49,0 m relevés pour 49,4 m annoncés en salle Europe, 44,4 m pour 45,3 m dans le hall Reuze. Hauteurs des fiches.',
    'niveaux': [{
        'k': 'rdc', 'nom': 'Rez-de-chaussée', 'l': 156, 'd': 97, 'h': 9.4,
        'murs': lire('kursaal-murs.txt', kv),
        'lignes': [
            # Fond de scène et côtés de la salle Europe
            *[L('m', .25, p, kc) for p in ([(170, 60), (245, 60)], [(265, 60), (312, 60)], [(384, 60), (430, 60)], [(455, 60), (522, 60)], [(214, 60), (214, 196)], [(214, 214), (214, 232), (188, 256)], [(482, 60), (482, 120)], [(482, 137), (482, 196)], [(482, 214), (482, 236), (521, 265)], [(552, 294), (567, 310)], [(170, 60), (170, 190)], [(522, 60), (522, 98)], [(522, 135), (522, 172)])],
            L('v', .1, [(522, 62), (653, 66)], kc),
            L('v', .1, [(206, 820), (160, 822), (160, 888), (290, 888), (653, 850)], kc),
            # Hall Reuze
            *[L('m', .25, p, ki) for p in ([(22, 140), (22, 218)], [(22, 272), (22, 443)], [(22, 484), (22, 665)], [(441, 140), (441, 470)], [(441, 512), (441, 665)], [(60, 665), (205, 665)], [(240, 665), (288, 665)], [(325, 665), (400, 665)], [(418, 665), (441, 665)], [(332, 52), (332, 140)], [(370, 52), (370, 140)], [(22, 52), (22, 140)])],
            L('v', .1, [(22, 52), (332, 52)], ki), L('g', .08, [(38, 140), (316, 140)], ki, 1.1),
            L('v', .1, [(370, 140), (385, 140)], ki),
            L('c', .1, [(338, 191), (441, 191)], ki, 2.6), L('c', .1, [(338, 191), (338, 210), (441, 210)], ki, 2.6),
            L('c', .15, [(421, 245), (421, 300), (441, 300)], ki, 4.4), L('c', .15, [(421, 245), (441, 245)], ki, 4.4),
            L('c', .15, [(332, 665), (332, 617), (441, 617)], ki, 4.4), L('c', .15, [(398, 617), (398, 665)], ki, 4.4),
            # Foyer et façade d'entrée
            L('m', .2, [(570, 665), (570, 787), (445, 787)], ki), L('v', .1, [(155, 787), (238, 787)], ki), L('v', .1, [(276, 787), (328, 787)], ki), L('v', .1, [(370, 787), (407, 787)], ki),
            L('v', .1, [(155, 830), (238, 830)], ki), L('v', .1, [(276, 830), (328, 830)], ki), L('v', .1, [(370, 830), (407, 830)], ki), L('v', .1, [(445, 830), (445, 787)], ki),
            L('v', .1, [(155, 787), (155, 830)], ki), L('v', .1, [(407, 787), (407, 830)], ki),
            L('c', .15, [(156, 696), (249, 713), (240, 795), (156, 795), (156, 696)], ki, 3), L('c', .1, [(156, 765), (243, 765)], ki, 3),
            # Salle Jean Bart et circulations
            *[L('m', .6, p, ki) for p in ([(490, 204), (718, 204)], [(490, 204), (517, 292), (487, 470)], [(480, 505), (472, 541), (484, 541)], [(512, 541), (740, 541)], [(718, 204), (691, 292), (703, 360)], [(709, 390), (717, 437)], [(517, 292), (550, 292)], [(652, 292), (691, 292)])],
            L('m', .3, [(493, 437), (540, 455), (588, 461)], ki), L('m', .3, [(615, 461), (665, 452), (717, 437)], ki), L('v', .1, [(717, 437), (740, 541)], ki),
            L('c', .2, [(480, 541), (480, 665)], ki, 4), L('c', .2, [(514, 541), (514, 665)], ki, 4), L('c', .2, [(570, 541), (570, 665)], ki, 4), L('c', .2, [(441, 512), (480, 512)], ki, 4), L('c', .2, [(441, 470), (487, 470)], ki, 4),
            L('c', .2, [(739, 541), (735, 598), (742, 665), (746, 800), (665, 815), (570, 815), (570, 787)], ki, 4),
        ],
        'poteaux': [ki(*p) + [.2] for p in ((331, 326), (433, 326), (331, 462), (433, 462), (125, 57), (227, 57), (332, 761), (443, 754), (527, 749), (383, 775), (364, 823), (108, 775))],
        'zones': [
            Z('Salle Europe', [(215, 62), (481, 62), (481, 236), (521, 266), (566, 311), (566, 680), (482, 758), (424, 767), (273, 767), (216, 758), (130, 670), (130, 300), (188, 257), (215, 232)], kc, h=9.4, s=3040, q=600, j='2 355 assis avec gradin', i='13,80 m sous le gril de la partie B. Déchargement à niveau, porte de 3,70 x 3,90 m.'),
            Z('Hall Reuze', [(24, 141), (439, 141), (439, 663), (24, 663)], ki, h=8.98, s=2200, q=2000, j='2 200 en cocktail, 1 400 en repas', i='Déchargement à niveau, porte de 3,80 x 4,50 m.'),
            Z('Hall Reuze, sous les salles de commission', [(331, 191), (439, 191), (439, 617), (331, 617)], ki, h=4.43, q=2000),
            Z('Deck', [(24, 54), (330, 54), (330, 139), (24, 139)], ki, h=3.35, q=500, j='350 en cocktail', i='Plateforme surélevée : la hauteur de son plancher reste à relever, elle est dessinée au niveau du hall.'),
            Z('Foyer et accueil', [(62, 667), (568, 667), (568, 785), (445, 785), (443, 828), (118, 828), (62, 836)], ki, q=500, j='500 en cocktail'),
            Z('Salle Jean Bart', [(496, 210), (712, 210), (686, 292), (711, 436), (497, 436), (522, 292)], ki, j='507 assis', i='Fauteuils fixes et sol en pente : non dessinés.'),
        ],
        'portes': portes([(245, 60, 265, 60), (312, 60, 384, 60), (430, 60, 455, 60), (129, 385, 129, 408), (129, 436, 129, 455), (129, 505, 129, 523), (129, 574, 129, 593), (567, 360, 567, 386), (567, 435, 567, 461), (567, 478, 567, 507), (567, 527, 567, 546), (567, 597, 567, 620), (292, 768, 310, 768), (314, 768, 382, 768), (388, 768, 405, 768), (521, 265, 552, 294)], kc)
                + portes([(22, 218, 22, 272), (22, 443, 22, 484), (441, 470, 441, 512), (25, 665, 60, 665), (205, 665, 240, 665), (288, 665, 325, 665), (400, 665, 418, 665), (385, 140, 441, 140), (118, 830, 155, 830), (238, 830, 276, 830), (328, 830, 370, 830), (407, 830, 445, 830), (238, 787, 276, 787), (328, 787, 370, 787), (407, 787, 445, 787), (484, 541, 512, 541)], ki),
    }],
}

# ————— Le Bateau Feu —————
bf = lambda x, y: [r2((x - 20) / 15.556), r2((y - 350) / 15.556)]
grande = {
    'k': 'gs', 'nom': 'Grande salle', 'l': 49, 'd': 31, 'h': 9.5,
    'murs': [],
    'lignes': [
        *[L('m', .4, p, bf) for p in ([(100, 435), (302, 435)], [(325, 435), (332, 435)], [(330, 435), (330, 499)], [(330, 735), (330, 797), (260, 797)], [(137, 797), (104, 797), (104, 740)], [(104, 435), (104, 500)], [(45, 372), (45, 805)])],
        *[L('m', .3, p, bf) for p in ([(330, 498), (520, 448), (718, 457)], [(330, 737), (520, 787), (690, 780), (718, 790)], [(718, 445), (750, 505), (757, 617), (750, 730), (718, 790)])],
        L('c', .15, [(505, 577), (540, 577), (540, 657), (505, 657), (505, 577)], bf, 1.1),
    ],
    'poteaux': [bf(190, 798) + [.25]],
    'zones': [
        Z('Scène', [(106, 437), (328, 437), (328, 499), (375, 487), (388, 550), (392, 617), (388, 680), (375, 748), (328, 735), (328, 795), (106, 795)], bf, h=17.5, q=750, i='Ouverture du cadre 15 m, hauteur 8 m. La scène sert de niveau de référence.'),
        Z('Arrière-scène', [(48, 500), (106, 500), (106, 740), (48, 740)], bf, q=750),
        Z('Salle', [(377, 487), (520, 451), (718, 460), (748, 505), (754, 617), (748, 730), (716, 787), (520, 784), (377, 748), (390, 680), (394, 617), (390, 550)], bf, j='708 assis, 623 avec le proscenium', i='Fauteuils fixes et sol en pente : non dessinés.'),
    ],
    'portes': portes([(302, 435, 325, 435), (137, 797, 260, 797)], bf),
}
petite = {
    'k': 'ps', 'nom': 'Petite salle', 'l': 21.9, 'd': 12.6, 'h': 9, 'murs': [],
    'lignes': [{'t': 'm', 'e': .3, 'p': [[.15, .15], [21.75, .15], [21.75, 12.45], [.15, 12.45], [.15, .15]]}, {'t': 'c', 'e': 1.4, 'p': [[17.9, .4], [17.9, 12.2]], 'h': 3.6}],
    'zones': [{'n': 'Plateau, gradin replié', 'p': [[.3, .3], [17.2, .3], [17.2, 12.3], [.3, 12.3]], 'h': 8, 'q': 750, 'j': '189 assis, gradin déployé', 'i': '16,90 x 12 m gradin replié. Gradin déployé, il reste 7 m de profondeur de scène. Portes à placer.'}],
    'portes': [],
}
bateau = {'cle': 'bateau-feu', 'nom': 'Le Bateau Feu', 'mon': 'bateau-feu', 'erp': 'Théâtre, type L, 2e catégorie', 'source': 'Plans au 1/125 et au 1/50 et dossier technique d’octobre 2026 du Bateau Feu',
          'precision': 'Grande salle à l’échelle du plan : 13,8 m de profondeur de scène relevés pour 14 m annoncés, 22,9 m de large pour 22 m. Petite salle aux cotes du dossier.', 'niveaux': [grande, petite]}

av = lambda x, y: [r2((x - 75) / 22), r2((y - 112) / 22)]
avant = {'cle': 'avant-scene', 'nom': 'L’Avant-Scène', 'point': [651000, 0], 'erp': 'Salle de répétition, 50 personnes', 'source': 'Plan de plateau du Bateau Feu', 'precision': 'Échelle calée sur le plateau de 13,60 x 10,50 m.',
         'niveaux': [{'k': 'rdc', 'nom': 'Plateau', 'l': 13.8, 'd': 18.5, 'h': 6.6, 'murs': [],
                      'lignes': [*[L('m', .28, p, av) for p in ([(83, 122), (251, 122)], [(288, 122), (347, 122), (347, 375)], [(347, 384), (365, 384)], [(83, 122), (83, 479), (188, 490)], [(184, 432), (184, 490)], [(247, 432), (247, 498), (350, 507)], [(358, 410), (351, 472)])]],
                      'zones': [Z('Plateau', [(97, 139), (327, 139), (327, 412), (97, 412)], av, h=6.6, j='50 personnes au plus')],
                      'portes': portes([(251, 122, 288, 122), (188, 462, 243, 462), (347, 386, 358, 410)], av)}]}

# ————— La B!B —————
bb = lambda x, y: [r2(x / 29.92), r2(y / 29.92)]
bib = {'cle': 'bib', 'nom': 'La B!B', 'mon': 'bib', 'erp': 'Bibliothèque', 'source': 'Plan du rez-de-chaussée publié par D’Houndt + Bajart architectes',
       'precision': 'Échelle calée sur la trame de 5 m, soit 51,1 x 33,1 m pour le corps principal. Hauteurs non indiquées : 4 m par défaut.',
       'niveaux': [{'k': 'rdc', 'nom': 'Rez-de-chaussée', 'l': 66.8, 'd': 52.5, 'h': 4, 'murs': lire('bib-murs.txt', bb),
                    'lignes': [L('v', .1, [(265, 268), (1740, 268)], bb), L('v', .1, [(140, 545), (140, 930), (240, 930)], bb), L('v', .1, [(742, 1253), (742, 1510), (771, 1540), (942, 1540), (967, 1510), (967, 1253)], bb),
                               L('m', .3, [(1001, 918), (1449, 918)], bb), L('c', .15, [(1001, 590), (1001, 918)], bb, 3), L('c', .12, [(812, 590), (996, 590)], bb, 3), L('c', .12, [(812, 590), (812, 920), (996, 920)], bb, 3),
                               L('c', .12, [(1455, 648), (1615, 648), (1615, 810), (1455, 810)], bb, 3), L('c', .12, [(312, 1070), (545, 1070)], bb, 3), L('c', .12, [(545, 1070), (545, 1230)], bb, 3)],
                    'zones': [Z('Auditorium', [(1006, 595), (1440, 595), (1440, 912), (1006, 912)], bb, i='Sièges fixes : non dessinés.'), Z('Grand espace, côté jardin', [(265, 275), (1735, 275), (1735, 560), (560, 560), (560, 920), (265, 920)], bb)],
                    'portes': []}]}

def lambert(lat, lon):
    la, lo = math.radians(lat), math.radians(lon); e = 0.0818191910428158; n = 0.7256077650532670; C = 11754255.4261; xs, ys = 700000, 12655612.0499
    iso = math.log(math.tan(math.pi / 4 + la / 2) * ((1 - e * math.sin(la)) / (1 + e * math.sin(la))) ** (e / 2)); R = C * math.exp(-n * iso); g = n * (lo - math.radians(3))
    return [round(xs + R * math.sin(g)), round(ys - R * math.cos(g))]
avant['point'] = lambert(51 + 2 / 60 + 19.4 / 3600, 2 + 22 / 60 + 53.6 / 3600)
sortie = {'lieux': [kursaal, bateau, avant, bib]}
json.dump(sortie, open(os.path.join(ICI, '../../server/donnees/interieurs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
for b in sortie['lieux']:
    print(b['nom'], b.get('point', ''), [(n['nom'], len(n['murs']), len(n['lignes']), n['l'], n['d']) for n in b['niveaux']])

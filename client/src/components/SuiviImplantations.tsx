import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Empty, Segmented, Space, Tag, Tooltip, Typography } from 'antd';
import { AimOutlined, CompressOutlined, HistoryOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { calculerPlan, euros, FOURNITURES, nombre, type Chiffrage, type Contexte, type Fourniture, type ObjetPlan } from '../lib/chiffrage';
import { PLAN, SANS_COUT } from '../lib/coutsReference';

const { Text } = Typography;
const PLACE = 'suivi-implantations';
const CODES: Record<Fourniture, '' | 'r' | 'c'> = { auto: '', regie: 'r', contrat: 'c' };

interface Mouvement {
  n: number;
  heure: string;
  nom: string;
  delta: number;
  texte?: string;
}

/** Quantité lisible d'un objet du plan : pièces d'un tracé, mètres carrés d'une surface, sinon nombre d'objets. */
const compter = (o: ObjetPlan) => o.pieces || (o.l ? Math.ceil(o.l) : o.nb);
const parType = (l: ObjetPlan[]) => {
  const m = new Map<string, { n: string; q: number; og: string }>();
  for (const o of l) {
    const e = m.get(o.t) ?? { n: o.n, q: 0, og: '' };
    e.q += compter(o);
    e.og += `${o.og}${compter(o)};`;
    m.set(o.t, e);
  }
  return m;
};

/**
 * Fenêtre de suivi, posée sur le plan en 2D comme en 3D : ce qui est implanté, d'où vient chaque objet, ce que cela coûte, et les
 * derniers changements. « Accepter » porte le tout dans la fiche de chiffrage.
 */
export function SuiviImplantations({
  objets,
  contexte,
  fiche,
  ecarts,
  enCours,
  origine,
  choisirOrigine,
  voir,
  poser,
  accepter,
}: {
  objets: ObjetPlan[];
  contexte: Contexte;
  /** Fiche déjà acceptée, pour reprendre ses prix. */
  fiche?: Chiffrage;
  /** Écarts avec la fiche déjà acceptée ; null : pas encore de fiche. */
  ecarts: { nom: string; de: number; a: number }[] | null;
  enCours: boolean;
  origine: Fourniture;
  choisirOrigine: (f: Fourniture) => void;
  voir: (types: string[]) => void;
  poser: (types: string[], origine: '' | 'r' | 'c') => void;
  accepter: () => void;
}) {
  const [ouvert, setOuvert] = useState(() => window.innerWidth > 1250);
  const [journalOuvert, setJournalOuvert] = useState(false);
  const [mouvements, setMouvements] = useState<Mouvement[]>([]);
  const [vifs, setVifs] = useState<Record<string, number>>({});
  const [place, setPlace] = useState<{ x: number; y: number } | null>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PLACE) ?? 'null');
      return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null;
    } catch {
      return null;
    }
  });
  const cadre = useRef<HTMLDivElement>(null);
  const avant = useRef<ReturnType<typeof parType> | null>(null);
  const numero = useRef(0);

  const resultat = useMemo(() => calculerPlan(objets, contexte, fiche), [objets, contexte, fiche]);
  // Types du plan derrière chaque ligne de coût
  const types = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const o of objets) {
      const id = PLAN[o.t]?.[1] ?? `plan:${o.t}`;
      if (!SANS_COUT.has(o.t) && !(m.get(id) ?? []).includes(o.t)) m.set(id, [...(m.get(id) ?? []), o.t]);
    }
    return m;
  }, [objets]);
  const reperes = objets.filter((o) => SANS_COUT.has(o.t)).reduce((s, o) => s + o.nb, 0);

  useEffect(() => {
    const maintenant = parType(objets), ancien = avant.current;
    avant.current = maintenant;
    if (!ancien) return;
    const heure = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), l: Mouvement[] = [], v: Record<string, number> = {};
    for (const t of new Set([...ancien.keys(), ...maintenant.keys()])) {
      const a = ancien.get(t), b = maintenant.get(t), delta = Math.round((b?.q ?? 0) - (a?.q ?? 0)), nom = (b ?? a)!.n;
      if (delta) l.push({ n: numero.current++, heure, nom, delta });
      else if (a?.og !== b?.og) l.push({ n: numero.current++, heure, nom, delta: 0, texte: 'origine changée' });
      if (delta) v[PLAN[t]?.[1] ?? `plan:${t}`] = delta;
    }
    if (!l.length) return;
    // Une barrière qu'on étire donne dix changements par seconde : même objet, même minute, une seule ligne
    setMouvements((m) => {
      const suite = [...m];
      for (const x of l) {
        const d = suite[0];
        if (d && d.nom === x.nom && d.heure === x.heure && !d.texte === !x.texte && Math.sign(d.delta) === Math.sign(x.delta)) suite[0] = { ...d, delta: d.delta + x.delta };
        else suite.unshift(x);
      }
      return suite.slice(0, 60);
    });
    setVifs((x) => ({ ...x, ...v }));
    const t = setTimeout(() => setVifs({}), 2500);
    return () => clearTimeout(t);
  }, [objets]);

  const glisser = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || !cadre.current) return;
    const c = cadre.current, r = c.getBoundingClientRect(), p = c.offsetParent!.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    let fin = { x: r.left - p.left, y: r.top - p.top };
    const bouge = (q: PointerEvent) => {
      fin = { x: Math.max(4, Math.min(p.width - 90, q.clientX - dx - p.left)), y: Math.max(4, Math.min(p.height - 48, q.clientY - dy - p.top)) };
      setPlace(fin);
    };
    const lache = () => {
      window.removeEventListener('pointermove', bouge);
      window.removeEventListener('pointerup', lache);
      try {
        localStorage.setItem(PLACE, JSON.stringify(fin));
      } catch {
        /* stockage refusé : la place n'est pas retenue */
      }
    };
    window.addEventListener('pointermove', bouge);
    window.addEventListener('pointerup', lache);
  };

  const total = resultat.materiels.length + resultat.roles.length + resultat.contrats.length;
  // Rangée hors de l'écran après un changement de taille de fenêtre : elle revient au bord
  const style: React.CSSProperties = place ? { left: `min(${place.x}px, calc(100% - 90px))`, top: `min(${place.y}px, calc(100% - 48px))` } : window.innerWidth > 1250 ? { right: 384, bottom: 24 } : { right: 12, bottom: 84 };

  if (!ouvert)
    return (
      <div ref={cadre} style={{ position: 'absolute', zIndex: 5, ...(window.innerWidth > 1000 ? style : { right: 8, bottom: 76 }) }}>
        <Button type="primary" icon={<UnorderedListOutlined />} onClick={() => setOuvert(true)} style={{ boxShadow: '0 4px 16px rgba(0,0,0,.25)' }}>
          Suivi : {euros(resultat.payer)} à payer
        </Button>
      </div>
    );

  return (
    <div
      ref={cadre}
      role="region"
      aria-label="Suivi des implantations"
      style={{
        position: 'absolute', zIndex: 5, width: 'min(400px, calc(100% - 16px))', maxHeight: 'min(620px, calc(100% - 100px))', display: 'flex', flexDirection: 'column',
        background: '#fff', borderRadius: 10, boxShadow: '0 8px 32px rgba(0,0,0,.28)', overflow: 'hidden', ...(window.innerWidth > 1000 ? style : { left: 8, bottom: 72 }),
      }}
    >
      <div onPointerDown={glisser} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: '#14202a', color: '#fff', cursor: 'move', touchAction: 'none' }}>
        <strong style={{ flex: 1 }}>Suivi des implantations</strong>
        <Tooltip title="Derniers changements">
          <Button size="small" type={journalOuvert ? 'primary' : 'default'} icon={<HistoryOutlined />} onClick={() => setJournalOuvert(!journalOuvert)} aria-label="Derniers changements" aria-pressed={journalOuvert} />
        </Tooltip>
        <Tooltip title="Réduire">
          <Button size="small" icon={<CompressOutlined />} onClick={() => setOuvert(false)} aria-label="Réduire le suivi" />
        </Tooltip>
      </div>

      <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid #eee' }}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
          Prochains objets posés
        </Text>
        <Segmented block size="small" value={origine} onChange={(v) => choisirOrigine(v as Fourniture)} options={FOURNITURES.map((f) => ({ value: f.value, label: <Tooltip title={f.aide}>{f.label}</Tooltip> }))} />
      </div>

      <div style={{ overflowY: 'auto', flex: 1, padding: '4px 12px' }}>
        {journalOuvert ? (
          mouvements.length ? (
            mouvements.map((m) => (
              <div key={m.n} style={{ display: 'flex', gap: 8, padding: '6px 0', borderBottom: '1px solid #f3f3f3' }}>
                <Text type="secondary">{m.heure}</Text>
                <span style={{ flex: 1 }}>{m.nom}</span>
                <strong style={{ color: m.texte ? undefined : m.delta > 0 ? '#237804' : '#a8071a' }}>{m.texte ?? `${m.delta > 0 ? '+' : '−'}${nombre(Math.abs(m.delta))}`}</strong>
              </div>
            ))
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucun changement depuis l’ouverture du plan." />
          )
        ) : total === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Posez un premier objet : il apparaît ici, avec son coût." />
        ) : (
          <>
            {resultat.materiels.map((m) => {
              const t = types.get(m.id) ?? [];
              return (
                <div key={m.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ flex: 1 }}>{m.nom}</span>
                    {vifs[m.id] && <Tag color={vifs[m.id] > 0 ? 'green' : 'red'} style={{ margin: 0 }}>{`${vifs[m.id] > 0 ? '+' : '−'}${nombre(Math.abs(vifs[m.id]))}`}</Tag>}
                    <strong style={{ whiteSpace: 'nowrap' }}>
                      {nombre(m.qte)} {m.unite === 'u.' ? '' : m.unite}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Segmented size="small" value={m.mixte ? undefined : m.fourniture} onChange={(v) => poser(t, CODES[v as Fourniture])} options={FOURNITURES.map((f) => ({ value: f.value, label: f.label }))} aria-label={`Origine : ${m.nom}`} />
                    <Tooltip title="Montrer sur le plan">
                      <Button size="small" type="text" icon={<AimOutlined />} onClick={() => voir(t)} aria-label={`Montrer ${m.nom} sur le plan`} />
                    </Tooltip>
                    <span style={{ flex: 1, textAlign: 'right' }}>{m.prix === null ? <Tag color="orange" style={{ margin: 0 }}>À chiffrer</Tag> : <Tooltip title={`${euros(m.payer)} à payer, ${euros(m.interne)} en interne`}>{euros(m.total)}</Tooltip>}</span>
                  </div>
                  <Text type={m.manque ? 'danger' : 'secondary'} style={{ fontSize: 12 }}>
                    {m.manque
                      ? `Il manque ${nombre(m.manque)} au stock de la régie (${nombre(m.stock)})`
                      : [m.enRegie && `${nombre(m.enRegie)} de la régie`, m.sousContrat && `${nombre(m.sousContrat)} sous contrat`].filter(Boolean).join(', ')}
                    {m.mixte ? ', choisi objet par objet' : ''}
                  </Text>
                </div>
              );
            })}
            {[...resultat.contrats, ...resultat.roles].map((c) => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'baseline', gap: 8, padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                <span style={{ flex: 1 }}>{c.nom}</span>
                <Tag style={{ margin: 0 }}>{'famille' in c ? 'Contrat' : 'Équipe'}</Tag>
                <strong style={{ whiteSpace: 'nowrap' }}>{'famille' in c ? `${nombre(c.qte)} ${c.unite}` : `${nombre(c.nb)} pers.`}</strong>
                <span>{euros(c.total)}</span>
              </div>
            ))}
            {reperes > 0 && (
              <Text type="secondary" style={{ display: 'block', padding: '8px 0', fontSize: 12 }}>
                {reperes} repère{reperes > 1 ? 's' : ''} ou véhicule{reperes > 1 ? 's' : ''} sans coût pour l’organisateur.
              </Text>
            )}
          </>
        )}
      </div>

      <div style={{ padding: 12, borderTop: '1px solid #eee', background: '#fafafa' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>À payer, TTC</span>
          <strong>{euros(resultat.payer)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text type="secondary">En interne, dont {nombre(resultat.heures)} h de travail</Text>
          <Text type="secondary">{euros(resultat.interne)}</Text>
        </div>
        {ecarts !== null && ecarts.length > 0 && (
          <Alert
            type="info"
            style={{ marginBottom: 8, padding: '6px 10px' }}
            message={
              <Tooltip title={ecarts.slice(0, 12).map((x) => <div key={x.nom}>{`${x.nom} : ${nombre(x.de)} → ${nombre(x.a)}`}</div>)}>
                {ecarts.length} écart{ecarts.length > 1 ? 's' : ''} avec la fiche de chiffrage
              </Tooltip>
            }
          />
        )}
        <Space.Compact block>
          <Button type="primary" block disabled={total === 0 && !ecarts} loading={enCours} onClick={accepter}>
            {ecarts === null ? 'Accepter et chiffrer' : ecarts.length ? 'Mettre à jour la fiche' : 'Ouvrir la fiche'}
          </Button>
        </Space.Compact>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, ConfigProvider, Empty, Input, InputNumber, message, Popconfirm, Segmented, Select, Space, Switch, Table, Tabs, Tag, Tooltip, Typography } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, DownloadOutlined, EnvironmentOutlined, FilePdfOutlined, LockOutlined, PlusOutlined, SaveOutlined, UnlockOutlined } from '@ant-design/icons';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { contexteDe, type ReponseChiffrage } from '../components/PlanTerrain';
import {
  calculer, chiffrageVide, euros, FAMILLES, FOURNITURES, LIBELLES_REGLES, nombre, PHASES, TAILLES,
  type Chiffrage, type ContratCalcule, type Fourniture, type LigneContrat, type LigneMateriel, type LigneRole, type MaterielCalcule, type Regles, type RoleCalcule, type Taille, type TarifsService,
} from '../lib/chiffrage';
import { CONTRATS, MATERIELS, MOMENTS, PROFILS, ROLES } from '../lib/coutsReference';
import { exporterChiffrageCsv, exporterChiffragePdf } from '../lib/chiffrageExport';
import { comparerNoms } from '../lib/libelles';
import { formatLong } from '../lib/projets';

const { Text, Title } = Typography;
const options = (l: string[]) => l.map((v) => ({ value: v, label: v }));
const ORIGINES = { plan: { nom: 'Plan', couleur: 'blue' }, type: { nom: 'Proposé', couleur: 'default' }, ajout: { nom: 'Ajouté', couleur: 'purple' } } as const;

/** Case à remplir : vide, elle garde la valeur proposée, affichée en gris. */
function Saisie({ valeur, defaut, onChange, suffixe, largeur = 96, pas, label, max }: { valeur: number | undefined; defaut?: number | null; onChange: (v: number | undefined) => void; suffixe?: string; largeur?: number; pas?: number; label: string; max?: number }) {
  return (
    <InputNumber
      size="small"
      min={0}
      max={max}
      step={pas}
      value={valeur ?? null}
      placeholder={defaut === null || defaut === undefined ? '' : nombre(defaut, 2)}
      decimalSeparator=","
      suffix={suffixe}
      onChange={(v) => onChange(v === null ? undefined : Number(v))}
      style={{ width: largeur, ...(valeur !== undefined ? { background: '#fff8dc' } : {}) }}
      aria-label={label}
    />
  );
}

export default function ChiffrageEvenement() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { peut } = useAuth();
  const [donnees, setDonnees] = useState<ReponseChiffrage | null>(null);
  const [fiche, setFiche] = useState<Chiffrage | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [etat, setEtat] = useState<'' | 'attente' | 'enregistre' | 'refus'>('');
  const [vue, setVue] = useState<'utiles' | 'plan' | 'toutes'>('utiles');
  const revision = useRef(0), minuterie = useRef<ReturnType<typeof setTimeout>>(undefined), derniere = useRef<Chiffrage | null>(null), envoi = useRef<Promise<void>>(Promise.resolve());

  const charger = useCallback(() => {
    api
      .get<ReponseChiffrage>(`/plans/evenement/${id}/chiffrage`)
      .then((d) => {
        revision.current = d.chiffrage?.revision ?? 0;
        setDonnees(d);
        setFiche(d.chiffrage?.document ?? chiffrageVide());
      })
      .catch((err: Error) => setErreur(err.message));
  }, [id]);
  useEffect(charger, [charger]);

  const contexte = useMemo(() => donnees && contexteDe(donnees), [donnees]);
  const r = useMemo(() => (fiche && contexte ? calculer(fiche, contexte) : null), [fiche, contexte]);
  const valide = donnees?.chiffrage?.statut === 'valide';
  const droit = peut('projets', 'contribution'), modifiable = droit && !valide && !!donnees?.planExiste, administrateur = peut('projets', 'administration');

  /** Un enregistrement à la fois : le suivant part de la révision rendue par le précédent. */
  const envoyer = useCallback(
    (document: Chiffrage, statut?: 'brouillon' | 'valide') => {
      if (!contexte) return Promise.resolve();
      const suite = envoi.current.then(async () => {
        const c = calculer(document, contexte);
        const res = await api.put<{ revision: number }>(`/plans/evenement/${id}/chiffrage`, { revision: revision.current, document, statut, coutTotal: c.total, aPayer: c.payer });
        revision.current = res.revision;
        if (derniere.current === document) derniere.current = null;
        setEtat(derniere.current ? 'attente' : 'enregistre');
      });
      envoi.current = suite.catch(() => undefined);
      return suite.catch((err: Error) => {
        setEtat('refus');
        message.error(err.message);
        throw err;
      });
    },
    [contexte, id]
  );
  const modifier = (f: (c: Chiffrage) => Chiffrage) => {
    if (!fiche || !modifiable) return;
    const neuve = f(fiche);
    setFiche(neuve);
    derniere.current = neuve;
    setEtat('attente');
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => envoyer(neuve).catch(() => null), 800);
  };
  // En quittant la page, ce qui attendait part aussitôt
  const envoyerRef = useRef(envoyer);
  envoyerRef.current = envoyer;
  useEffect(
    () => () => {
      clearTimeout(minuterie.current);
      if (derniere.current) envoyerRef.current(derniere.current).catch(() => null);
    },
    []
  );
  useEffect(() => {
    const avertir = (e: BeforeUnloadEvent) => {
      if (derniere.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', avertir);
    return () => window.removeEventListener('beforeunload', avertir);
  }, []);

  if (erreur) return <Alert type="error" showIcon message={erreur} action={<Button onClick={() => navigate(-1)}>Retour</Button>} />;
  if (!donnees || !fiche || !r || !contexte) return null;
  const e = donnees.evenement;

  const ligne = <K extends 'materiels' | 'roles' | 'contrats'>(k: K, idLigne: string, champs: Partial<Chiffrage[K][number]>) =>
    modifier((c) => {
      const l = c[k] as { id: string }[];
      return { ...c, [k]: l.some((x) => x.id === idLigne) ? l.map((x) => (x.id === idLigne ? { ...x, ...champs } : x)) : [...l, { id: idLigne, ...champs }] };
    });
  const oter = (k: 'materiels' | 'roles' | 'contrats', idLigne: string) => {
    if (idLigne.startsWith('libre:')) modifier((c) => ({ ...c, [k]: (c[k] as { id: string }[]).filter((x) => x.id !== idLigne) }));
    else ligne(k, idLigne, { retire: true });
  };
  const neuf = () => `libre:${Date.now().toString(36)}`;
  const garder = async (tarifs: TarifsService) => {
    try {
      const res = await api.put<{ service: TarifsService }>('/plans/couts', tarifs);
      setDonnees({ ...donnees, service: res.service });
      message.success('Gardé pour toutes les fiches de chiffrage');
      return true;
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Enregistrement refusé');
      return false;
    }
  };
  const changerStatut = async (statut: 'brouillon' | 'valide') => {
    clearTimeout(minuterie.current);
    try {
      await envoyer(fiche, statut);
      setDonnees({ ...donnees, chiffrage: { ...(donnees.chiffrage ?? { auteurNom: '', updatedAt: '' }), document: fiche, revision: revision.current, statut } });
      message.success(statut === 'valide' ? 'Fiche validée' : 'Fiche rouverte');
    } catch {
      /* le refus est déjà affiché */
    }
  };

  const voir = <T extends { origine: string; qte?: number; nb?: number; total: number; ligne: { retire?: boolean } }>(l: T[]) =>
    l.filter((x) => (vue === 'toutes' ? true : vue === 'plan' ? x.origine === 'plan' : !x.ligne.retire && (x.origine !== 'type' || (x.qte ?? x.nb ?? 0) > 0 || x.total > 0)));
  const marque = (o: keyof typeof ORIGINES) => (o === 'type' ? null : <Tag color={ORIGINES[o].couleur} style={{ marginInlineEnd: 0 }}>{ORIGINES[o].nom}</Tag>);
  const argent = (n: number, fort = false) => <span style={{ whiteSpace: 'nowrap', fontWeight: fort ? 600 : undefined, color: n ? undefined : '#bfbfbf' }}>{euros(n)}</span>;
  const retrait = (k: 'materiels' | 'roles' | 'contrats', x: { id: string; nom: string; ligne: { retire?: boolean } }) =>
    x.ligne.retire ? (
      <Button size="small" onClick={() => ligne(k, x.id, { retire: undefined })}>Remettre</Button>
    ) : (
      <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => oter(k, x.id)} aria-label={`Retirer ${x.nom}`} />
    );

  // ————— Détail d'un matériel —————
  const detailMateriel = (m: MaterielCalcule) => {
    const maj = (c: Partial<LigneMateriel>) => ligne('materiels', m.id, c), l = m.ligne;
    const champ = (titre: string, contenu: React.ReactNode) => (
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>{titre}</Text>
        {contenu}
      </label>
    );
    const moins = m.comparer && m.qte <= m.stock && (m.comparer.regie.total <= m.comparer.contrat.total ? 'regie' : 'contrat');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 0 8px' }}>
        {m.comparer && (
          <Space wrap size={12}>
            {(['regie', 'contrat'] as const).map((k) => (
              <div key={k} style={{ border: `1px solid ${moins === k ? '#52c41a' : '#d9d9d9'}`, borderRadius: 8, padding: '8px 12px' }}>
                <div>{k === 'regie' ? 'Tout en régie' : 'Tout sous contrat'} : <strong>{euros(m.comparer![k].total)}</strong></div>
                <Text type="secondary" style={{ fontSize: 12 }}>{euros(m.comparer![k].payer)} sortent du budget{moins === k ? ' · le moins cher au total' : ''}</Text>
              </div>
            ))}
            {m.qte > m.stock && <Text type="warning">La régie n’en a que {nombre(m.stock)} : « tout en régie » suppose d’en trouver {nombre(m.qte - m.stock)} de plus.</Text>}
          </Space>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {champ('Stock de la régie', <Saisie label="Stock de la régie" valeur={l.stock} defaut={l.stock === undefined ? m.stock : null} onChange={(v) => maj({ stock: v })} />)}
          {champ('Minutes par unité (pose et dépose)', <Saisie label="Minutes par unité" valeur={l.minutes} defaut={l.minutes === undefined ? m.minutes : null} onChange={(v) => maj({ minutes: v })} suffixe="min" largeur={120} />)}
          {champ('Agents dans l’équipe', <Saisie label="Agents dans l’équipe" valeur={l.equipe} defaut={m.equipe} onChange={(v) => maj({ equipe: v ? Math.round(v) : undefined })} />)}
          {champ('Profil', <Select size="small" style={{ width: 220 }} value={m.profil} options={options(Object.keys(PROFILS))} onChange={(v) => maj({ profil: v })} />)}
          {champ('Prix', <Segmented size="small" value={m.jour ? 'jour' : 'forfait'} options={[{ value: 'jour', label: 'Au jour' }, { value: 'forfait', label: 'Forfait' }]} onChange={(v) => maj({ jour: v === 'jour' })} />)}
          {champ('Le prestataire pose et dépose', <Switch size="small" checked={m.poseComprise} onChange={(v) => maj({ poseComprise: v })} style={{ alignSelf: 'flex-start' }} />)}
        </div>
        {m.sousContrat > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {champ('Fournisseur', <Input size="small" defaultValue={l.fournisseur} onBlur={(ev) => ev.target.value !== (l.fournisseur ?? '') && maj({ fournisseur: ev.target.value || undefined })} style={{ width: 240 }} maxLength={200} />)}
            {champ('Marché, devis ou bon de commande', <Input size="small" defaultValue={l.reference} onBlur={(ev) => ev.target.value !== (l.reference ?? '') && maj({ reference: ev.target.value || undefined })} style={{ width: 240 }} maxLength={120} />)}
          </div>
        )}
        <Text type="secondary" style={{ fontSize: 12 }}>
          {[
            m.ligne.plan?.detail && `Sur le plan : ${m.ligne.plan.detail}`,
            `${nombre(m.heures, 1)} h de travail, soit ${nombre(m.heures / Math.max(1, m.equipe), 1)} h à ${m.equipe}`,
            `location ${euros(m.location)}, usage du matériel ${euros(m.usage)}, pose ${euros(m.pose)}`,
            m.fiabilite !== 'À vous' && `prix ${m.fiabilite.toLowerCase()}`,
            m.repere,
          ].filter(Boolean).join(' · ')}
        </Text>
        {administrateur && !m.id.includes(':') && (l.prix !== undefined || l.stock !== undefined || l.minutes !== undefined) && (
          <div>
            <Button size="small" icon={<SaveOutlined />} onClick={async () => { if (await garder({ materiels: { [m.id]: { prix: l.prix, stock: l.stock, minutes: l.minutes } } })) maj({ prix: undefined, stock: undefined, minutes: undefined }); }}>
              Garder ces valeurs pour toutes les fiches
            </Button>
          </div>
        )}
      </div>
    );
  };

  const rangOrigine = { plan: 0, ajout: 1, type: 2 };
  const materiels = voir(r.materiels).sort((a, b) => rangOrigine[a.origine] - rangOrigine[b.origine] || comparerNoms(a.theme, b.theme) || comparerNoms(a.nom, b.nom));
  const barreVue = (
    <Segmented value={vue} onChange={(v) => setVue(v as typeof vue)} options={[{ value: 'utiles', label: 'Lignes utiles' }, { value: 'plan', label: 'Du plan seulement' }, { value: 'toutes', label: 'Toutes' }]} />
  );
  const manquants = <T extends { id: string; nom: string }>(refs: T[], presents: { id: string; ligne: { retire?: boolean }; origine: string; total: number }[]) => refs.filter((x) => !presents.some((p) => p.id === x.id && !p.ligne.retire && (p.origine !== 'type' || p.total > 0))).map((x) => ({ value: x.id, label: x.nom })).sort((a, b) => comparerNoms(a.label, b.label));
  const filtrer = (saisie: string, o?: { label?: unknown }) => String(o?.label ?? '').toLocaleLowerCase('fr').includes(saisie.toLocaleLowerCase('fr'));

  const ongletMateriel = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap>
        {barreVue}
        <Select showSearch placeholder="Ajouter un matériel" style={{ width: 300 }} value={null} options={manquants(MATERIELS, r.materiels)} filterOption={filtrer} onChange={(v: string | null) => v && ligne('materiels', v, { qte: 1, retire: undefined })} />
        <Button icon={<PlusOutlined />} onClick={() => modifier((c) => ({ ...c, materiels: [...c.materiels, { id: neuf(), nom: 'Nouvel article', theme: 'Ajouts', unite: 'u.', qte: 1 }] }))}>Article libre</Button>
      </Space>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        dataSource={materiels}
        scroll={{ x: 1080 }}
        locale={{ emptyText: <Empty description="Aucun matériel" /> }}
        expandable={{ expandedRowRender: detailMateriel }}
        onRow={(m) => ({ style: m.qte ? undefined : { opacity: 0.55 } })}
        columns={[
          {
            title: 'Matériel', key: 'nom', width: 290,
            render: (_, m) => (
              <div>
                {m.id.startsWith('libre:') ? <Input size="small" defaultValue={m.nom} onBlur={(ev) => ev.target.value.trim() && ligne('materiels', m.id, { nom: ev.target.value.trim() })} aria-label="Nom de l’article" /> : <span>{m.nom} {marque(m.origine)}</span>}
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{m.theme}</Text>
              </div>
            ),
          },
          { title: 'Quantité', key: 'q', width: 130, render: (_, m) => <Saisie label={`Quantité : ${m.nom}`} valeur={m.ligne.qte} defaut={m.proposee} onChange={(v) => ligne('materiels', m.id, { qte: v })} suffixe={m.unite} largeur={118} /> },
          {
            title: 'Qui fournit ?', key: 'f', width: 210,
            render: (_, m) => (
              <div>
                <Segmented size="small" value={m.mixte ? undefined : m.fourniture} options={FOURNITURES.map((f) => ({ value: f.value, label: <Tooltip title={f.aide}>{f.label}</Tooltip> }))} onChange={(v) => ligne('materiels', m.id, { fourniture: v as Fourniture })} />
                <Text type={m.manque ? 'danger' : 'secondary'} style={{ display: 'block', fontSize: 12 }}>
                  {m.manque ? `Stock ${nombre(m.stock)}, il en manque ${nombre(m.manque)}` : [m.enRegie && `${nombre(m.enRegie)} régie`, m.sousContrat && `${nombre(m.sousContrat)} contrat`].filter(Boolean).join(' + ')}
                </Text>
              </div>
            ),
          },
          {
            title: <Tooltip title="Prix de location ou d’achat, hors taxes. En régie, il sert à valoriser l’usage du matériel.">Prix HT</Tooltip>, key: 'p', width: 128,
            render: (_, m) => (
              <div>
                <Saisie label={`Prix HT : ${m.nom}`} valeur={m.ligne.prix} defaut={m.prixRef} onChange={(v) => ligne('materiels', m.id, { prix: v })} suffixe="€" pas={0.5} largeur={104} />
                <Text type={m.prix === null ? 'warning' : 'secondary'} style={{ display: 'block', fontSize: 12 }}>{m.prix === null ? 'À chiffrer' : m.jour ? 'par jour' : 'forfait'}</Text>
              </div>
            ),
          },
          {
            title: <Tooltip title="Devis ou marché, TTC. Il remplace quantité × prix pour la part sous contrat.">Contrat TTC</Tooltip>, key: 'c', width: 130,
            render: (_, m) => (m.sousContrat > 0 ? <Saisie label={`Montant du contrat : ${m.nom}`} valeur={m.ligne.montant} defaut={m.ligne.montant === undefined ? Math.round(m.location) : null} onChange={(v) => ligne('materiels', m.id, { montant: v })} suffixe="€" largeur={112} /> : <Text type="secondary">—</Text>),
          },
          { title: 'À payer', key: 'ap', width: 90, align: 'right', render: (_, m) => argent(m.payer) },
          { title: 'Interne', key: 'in', width: 90, align: 'right', render: (_, m) => argent(m.interne) },
          { title: 'Total', key: 't', width: 90, align: 'right', render: (_, m) => argent(m.total, true) },
          { title: '', key: 'x', width: 60, render: (_, m) => retrait('materiels', m) },
        ]}
      />
    </Space>
  );

  const ongletEquipes = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap>
        {barreVue}
        <Select showSearch placeholder="Ajouter un rôle" style={{ width: 300 }} value={null} options={manquants(ROLES, r.roles)} filterOption={filtrer} onChange={(v: string | null) => v && ligne('roles', v, { nb: 1, retire: undefined })} />
        <Button icon={<PlusOutlined />} onClick={() => modifier((c) => ({ ...c, roles: [...c.roles, { id: neuf(), nom: 'Nouveau rôle', phase: 'Exploitation', nb: 1, heures: 1 }] }))}>Rôle libre</Button>
      </Space>
      <Text type="secondary">La pose et la dépose du matériel sont déjà comptées dans l’onglet Matériel.</Text>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ x: 1100 }}
        dataSource={voir(r.roles).sort((a, b) => PHASES.indexOf(a.phase) - PHASES.indexOf(b.phase))}
        onRow={(x) => ({ style: x.heuresTotales ? undefined : { opacity: 0.55 } })}
        columns={[
          {
            title: 'Rôle', key: 'n', width: 300,
            render: (_, x: RoleCalcule) => (
              <div>
                {x.id.startsWith('libre:') ? (
                  <Space.Compact block>
                    <Input size="small" defaultValue={x.nom} onBlur={(ev) => ev.target.value.trim() && ligne('roles', x.id, { nom: ev.target.value.trim() })} aria-label="Nom du rôle" />
                    <Select size="small" value={x.phase} options={options(PHASES)} onChange={(v) => ligne('roles', x.id, { phase: v })} style={{ width: 130 }} aria-label="Phase" />
                  </Space.Compact>
                ) : (
                  <Tooltip title={x.repere}><span>{x.nom} {marque(x.origine)}</span></Tooltip>
                )}
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{x.phase}</Text>
              </div>
            ),
          },
          { title: 'Personnes', key: 'nb', width: 90, render: (_, x) => <Saisie label={`Personnes : ${x.nom}`} valeur={x.ligne.nb} defaut={x.nbRef} onChange={(v) => ligne('roles', x.id, { nb: v } as Partial<LigneRole>)} largeur={76} /> },
          { title: 'Heures chacune', key: 'h', width: 110, render: (_, x) => <Saisie label={`Heures par personne : ${x.nom}`} valeur={x.ligne.heures} defaut={x.heuresRef} onChange={(v) => ligne('roles', x.id, { heures: v })} suffixe="h" /> },
          { title: 'Profil', key: 'p', width: 210, render: (_, x) => <Select size="small" style={{ width: 196 }} value={x.profil} options={options(Object.keys(PROFILS))} onChange={(v) => ligne('roles', x.id, { profil: v })} aria-label={`Profil : ${x.nom}`} /> },
          { title: 'Moment', key: 'm', width: 190, render: (_, x) => <Select size="small" style={{ width: 176 }} value={x.moment} options={options(Object.keys(MOMENTS))} onChange={(v) => ligne('roles', x.id, { moment: v })} aria-label={`Moment : ${x.nom}`} /> },
          { title: 'À payer', key: 'ap', align: 'right', width: 90, render: (_, x) => argent(x.payer) },
          { title: 'Interne', key: 'in', align: 'right', width: 90, render: (_, x) => argent(x.interne) },
          { title: 'Total', key: 't', align: 'right', width: 90, render: (_, x) => argent(x.total, true) },
          { title: '', key: 'x', width: 60, render: (_, x) => retrait('roles', x) },
        ]}
      />
    </Space>
  );

  const ongletContrats = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap>
        {barreVue}
        <Select showSearch placeholder="Ajouter une prestation" style={{ width: 300 }} value={null} options={manquants(CONTRATS, r.contrats)} filterOption={filtrer} onChange={(v: string | null) => v && ligne('contrats', v, { qte: 1, retire: undefined })} />
        <Button icon={<PlusOutlined />} onClick={() => modifier((c) => ({ ...c, contrats: [...c.contrats, { id: neuf(), nom: 'Nouvelle prestation', famille: 'Prestations techniques', qte: 1, prix: 0 }] }))}>Prestation libre</Button>
      </Space>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ x: 1100 }}
        dataSource={voir(r.contrats).sort((a, b) => FAMILLES.indexOf(a.famille) - FAMILLES.indexOf(b.famille))}
        onRow={(x) => ({ style: x.total ? undefined : { opacity: 0.55 } })}
        columns={[
          {
            title: 'Prestation', key: 'n', width: 310,
            render: (_, x: ContratCalcule) => (
              <div>
                {x.id.startsWith('libre:') ? (
                  <Space direction="vertical" size={4} style={{ width: '100%' }}>
                    <Input size="small" defaultValue={x.nom} onBlur={(ev) => ev.target.value.trim() && ligne('contrats', x.id, { nom: ev.target.value.trim() })} aria-label="Nom de la prestation" />
                    <Select size="small" value={x.famille} options={options(FAMILLES)} onChange={(v) => ligne('contrats', x.id, { famille: v })} style={{ width: '100%' }} aria-label="Famille" />
                  </Space>
                ) : (
                  <>
                    <Tooltip title={x.repere}><span>{x.nom} {marque(x.origine)}</span></Tooltip>
                    <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{x.famille}{x.fiabilite === 'À vérifier' ? ' · à vérifier' : ''}</Text>
                  </>
                )}
              </div>
            ),
          },
          { title: 'Quantité', key: 'q', width: 170, render: (_, x) => (x.part ? <Text type="secondary">{euros(x.qte)} de cachets</Text> : <Space size={4}><Saisie label={`Quantité : ${x.nom}`} valeur={x.ligne.qte} defaut={x.qteRef} onChange={(v) => ligne('contrats', x.id, { qte: v } as Partial<LigneContrat>)} largeur={76} /><Text type="secondary" style={{ fontSize: 12 }}>{x.unite}</Text></Space>) },
          { title: 'Prix HT', key: 'p', width: 110, render: (_, x) => (x.part ? <Saisie label={`Taux : ${x.nom}`} valeur={x.ligne.prix === undefined ? undefined : x.ligne.prix * 100} defaut={x.prixRef * 100} onChange={(v) => ligne('contrats', x.id, { prix: v === undefined ? undefined : v / 100 })} suffixe="%" pas={0.1} /> : <Saisie label={`Prix HT : ${x.nom}`} valeur={x.ligne.prix} defaut={x.prixRef} onChange={(v) => ligne('contrats', x.id, { prix: v })} suffixe="€" />) },
          { title: 'TVA', key: 'tva', width: 86, render: (_, x) => <Select size="small" style={{ width: 80 }} value={x.tva} options={[0, 0.021, 0.055, 0.1, 0.2].map((t) => ({ value: t, label: `${nombre(t * 100, 1)} %` }))} onChange={(v) => ligne('contrats', x.id, { tva: v })} aria-label={`TVA : ${x.nom}`} /> },
          { title: <Tooltip title="Devis ou contrat signé, TTC : il remplace quantité × prix.">Montant signé TTC</Tooltip>, key: 'm', width: 126, render: (_, x) => <Saisie label={`Montant signé : ${x.nom}`} valeur={x.ligne.montant} onChange={(v) => ligne('contrats', x.id, { montant: v })} suffixe="€" largeur={112} /> },
          { title: 'Fournisseur, référence', key: 'f', width: 190, render: (_, x) => <Input size="small" key={x.ligne.fournisseur} defaultValue={x.ligne.fournisseur} onBlur={(ev) => ev.target.value !== (x.ligne.fournisseur ?? '') && ligne('contrats', x.id, { fournisseur: ev.target.value || undefined })} maxLength={200} aria-label={`Fournisseur : ${x.nom}`} /> },
          { title: 'Total TTC', key: 't', align: 'right', width: 100, render: (_, x) => <Space size={4}>{x.signe && <Tag color="green" style={{ margin: 0 }}>Signé</Tag>}{argent(x.total, true)}</Space> },
          {
            title: '', key: 'x', width: 96,
            render: (_, x) => (
              <Space size={0}>
                {administrateur && !x.id.includes(':') && x.ligne.prix !== undefined && (
                  <Tooltip title="Garder ce prix pour toutes les fiches">
                    <Button size="small" type="text" icon={<SaveOutlined />} aria-label={`Garder le prix : ${x.nom}`} onClick={async () => { if (await garder({ contrats: { [x.id]: { prix: x.ligne.prix } } })) ligne('contrats', x.id, { prix: undefined }); }} />
                  </Tooltip>
                )}
                {retrait('contrats', x)}
              </Space>
            ),
          },
        ]}
      />
    </Space>
  );

  const majRecette = (idR: string, champs: { nom?: string; montant?: number }) =>
    modifier((c) => ({ ...c, recettes: c.recettes.some((x) => x.id === idR) ? c.recettes.map((x) => (x.id === idR ? { ...x, ...champs } : x)) : [...c.recettes, { id: idR, ...champs }] }));
  const ongletRecettes = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Text type="secondary">Rien n’est compté d’office : seules vos saisies viennent en déduction. Le montant gris est l’ordre de grandeur du tableur.</Text>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        dataSource={r.recettes}
        columns={[
          { title: 'Recette', key: 'n', render: (_, x) => (x.id.startsWith('libre:') ? <Input size="small" defaultValue={x.nom} placeholder="Nom de la recette" onBlur={(ev) => majRecette(x.id, { nom: ev.target.value.trim() })} aria-label="Nom de la recette" /> : <div>{x.nom}<Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{x.repere}</Text></div>) },
          { title: 'Montant', key: 'm', width: 160, render: (_, x) => <Saisie label={`Montant : ${x.nom}`} valeur={fiche.recettes.find((y) => y.id === x.id)?.montant} defaut={x.propose} onChange={(v) => majRecette(x.id, { montant: v })} suffixe="€" largeur={130} /> },
        ]}
      />
      <Button icon={<PlusOutlined />} onClick={() => majRecette(neuf(), { nom: '' })}>Autre recette</Button>
    </Space>
  );

  const champReglage = (titre: string, contenu: React.ReactNode, aide?: string) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
      <div style={{ flex: '1 1 320px' }}>{titre}{aide && <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{aide}</Text>}</div>
      {contenu}
    </div>
  );
  const reglesSaisies = Object.keys(fiche.regles ?? {}).some((k) => fiche.regles?.[k as keyof Regles] !== undefined), profilsSaisis = Object.values(fiche.profils ?? {}).some((v) => v !== undefined);
  const ongletReglages = (
    <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 820 }}>
      <Card size="small" title="Coût horaire des agents">
        {champReglage('Base de calcul', <Segmented value={fiche.base} onChange={(v) => modifier((c) => ({ ...c, base: v as Chiffrage['base'] }))} options={[{ value: 'reel', label: 'Coût réel chargé' }, { value: 'tarif', label: 'Tarif municipal' }]} />, 'Le tarif municipal sert à refacturer. Pour connaître le coût, gardez le coût réel.')}
        {Object.entries(PROFILS).filter(([, t]) => t[0] > 0).map(([p, t]) => <div key={p}>{champReglage(p, <Saisie label={`Taux horaire : ${p}`} valeur={fiche.profils?.[p]} defaut={contexte.service.profils?.[p] ?? t[fiche.base === 'tarif' ? 1 : 0]} onChange={(v) => modifier((c) => { const n = { ...c.profils }; if (v === undefined) delete n[p]; else n[p] = v; return { ...c, profils: n }; })} suffixe="€/h" largeur={120} />)}</div>)}
      </Card>
      <Card size="small" title="Règles de calcul">
        {LIBELLES_REGLES.map((g) => { const k = g.pourcent ? 100 : 1, v = fiche.regles?.[g.cle]; return <div key={g.cle}>{champReglage(g.nom, <Saisie label={g.nom} valeur={v === undefined ? undefined : v * k} defaut={v === undefined ? r.regles[g.cle] * k : null} onChange={(x) => modifier((c) => { const n = { ...c.regles }; if (x === undefined) delete n[g.cle]; else n[g.cle] = x / k; return { ...c, regles: n }; })} suffixe={g.pourcent ? '%' : ''} pas={g.pourcent ? 1 : 0.1} largeur={110} />, g.aide)}</div>; })}
      </Card>
      {administrateur && (reglesSaisies || profilsSaisis) && (
        <Button icon={<SaveOutlined />} onClick={async () => { if (await garder({ ...(profilsSaisis ? { profils: fiche.profils } : {}), ...(reglesSaisies ? { regles: fiche.regles } : {}) })) modifier((c) => ({ ...c, profils: undefined, regles: undefined })); }}>
          Garder ces réglages pour toutes les fiches
        </Button>
      )}
    </Space>
  );

  const plusGros = Math.max(1, ...r.postes.map((p) => p.total)), realises = Object.values(fiche.realise ?? {}).filter((v) => v !== undefined), totalRealise = realises.reduce((s, v) => s + v, 0);
  const synthese = (
    <Table
      rowKey="nom"
      size="small"
      pagination={false}
      scroll={{ x: 820 }}
      dataSource={r.postes}
      columns={[
        { title: 'Poste', dataIndex: 'nom', width: 260 },
        {
          title: 'Répartition', key: 'b', width: 220,
          render: (_, p) => (
            <div aria-hidden style={{ display: 'flex', height: 12, width: 200 }}>
              <div style={{ width: `${(p.payer / plusGros) * 100}%`, background: '#1f3a5f' }} />
              <div style={{ width: `${(p.interne / plusGros) * 100}%`, background: '#e0a526' }} />
            </div>
          ),
        },
        { title: <span><i style={{ display: 'inline-block', width: 10, height: 10, background: '#1f3a5f', marginRight: 6 }} />À payer</span>, key: 'p', align: 'right', render: (_, p) => argent(p.payer) },
        { title: <span><i style={{ display: 'inline-block', width: 10, height: 10, background: '#e0a526', marginRight: 6 }} />Interne</span>, key: 'i', align: 'right', render: (_, p) => argent(p.interne) },
        { title: 'Coût complet', key: 't', align: 'right', render: (_, p) => argent(p.total, true) },
        { title: <Tooltip title="Montant constaté, à remplir au bilan">Réalisé</Tooltip>, key: 'r', width: 130, render: (_, p) => <Saisie label={`Réalisé : ${p.nom}`} valeur={fiche.realise?.[p.nom]} onChange={(v) => modifier((c) => { const n = { ...c.realise }; if (v === undefined) delete n[p.nom]; else n[p.nom] = v; return { ...c, realise: n }; })} suffixe="€" largeur={116} /> },
        { title: 'Écart', key: 'e', align: 'right', render: (_, p) => { const v = fiche.realise?.[p.nom]; return v === undefined ? '' : <Text type={v > p.total ? 'danger' : 'success'}>{v > p.total ? '+' : ''}{euros(v - p.total)}</Text>; } },
      ]}
      summary={() => (
        <Table.Summary.Row>
          <Table.Summary.Cell index={0} colSpan={2}><strong>Total</strong></Table.Summary.Cell>
          <Table.Summary.Cell index={2} align="right">{argent(r.payer, true)}</Table.Summary.Cell>
          <Table.Summary.Cell index={3} align="right">{argent(r.interne, true)}</Table.Summary.Cell>
          <Table.Summary.Cell index={4} align="right">{argent(r.total, true)}</Table.Summary.Cell>
          <Table.Summary.Cell index={5}>{realises.length ? euros(totalRealise) : ''}</Table.Summary.Cell>
          <Table.Summary.Cell index={6} />
        </Table.Summary.Row>
      )}
    />
  );

  const chiffre = (titre: string, valeur: string, aide?: string) => (
    <div style={{ flex: '1 1 150px', minWidth: 140 }}>
      <Text type="secondary" style={{ display: 'block' }}>{titre}</Text>
      <div style={{ fontSize: 22, fontWeight: 600, whiteSpace: 'nowrap' }}>{valeur}</div>
      {aide && <Text type="secondary" style={{ fontSize: 12 }}>{aide}</Text>}
    </div>
  );
  const exporter = { titre: e.nom, dates: [...new Set([formatLong(e.dateDeDebut), e.dateDeFin ? formatLong(e.dateDeFin) : ''])].filter(Boolean).join(' → '), lieu: e.lieu, statut: valide ? 'Validée' : 'Brouillon' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Button type="link" icon={<ArrowLeftOutlined />} style={{ padding: 0 }} onClick={() => navigate(donnees.test ? '/projets/tests' : id!.startsWith('projet:') ? `/projets/${id!.slice(7)}?onglet=plan` : `/evenement/${id}`)}>
          {donnees.test ? 'Événements de test' : id!.startsWith('projet:') ? 'Projet' : 'Fiche événement'}
        </Button>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
          <div>
            <Text type="secondary">Fiche de chiffrage</Text>
            <Title level={3} style={{ margin: 0 }}>
              {e.nom} {donnees.test && <Tag color="gold">Test</Tag>} <Tag color={valide ? 'green' : 'default'}>{valide ? 'Validée' : 'Brouillon'}</Tag>
            </Title>
            <Text type="secondary">{[exporter.dates, e.lieu].filter(Boolean).join(' · ')}</Text>
          </div>
          <Space wrap>
            <Text type={etat === 'refus' ? 'danger' : 'secondary'} role="status">{{ '': '', attente: 'Enregistrement…', enregistre: 'Enregistré', refus: 'Non enregistré' }[etat]}</Text>
            {etat === 'refus' && <Button onClick={charger}>Recharger la fiche</Button>}
            <Button icon={<EnvironmentOutlined />} onClick={() => navigate(`/evenement/${id}/plan`)}>Ouvrir le plan</Button>
            <Button icon={<DownloadOutlined />} onClick={() => exporterChiffrageCsv(exporter, r)}>Excel (CSV)</Button>
            <Button icon={<FilePdfOutlined />} onClick={() => exporterChiffragePdf(exporter, r)}>PDF</Button>
            {droit && donnees.planExiste && (valide ? <Button icon={<UnlockOutlined />} onClick={() => changerStatut('brouillon')}>Rouvrir</Button> : (
              <Popconfirm title="Valider cette fiche ?" description={r.sansPrix || r.manques ? `Il reste ${[r.sansPrix && `${r.sansPrix} ligne(s) sans prix`, r.manques && `${r.manques} stock(s) dépassé(s)`].filter(Boolean).join(' et ')}.` : 'Elle ne sera plus modifiable, sauf à la rouvrir.'} okText="Valider" cancelText="Annuler" onConfirm={() => changerStatut('valide')}>
                <Button type="primary" icon={<LockOutlined />}>Valider la fiche</Button>
              </Popconfirm>
            ))}
          </Space>
        </div>
      </div>

      {!donnees.planExiste && <Alert type="info" showIcon message="Aucun plan pour cet événement" description="Posez d’abord les objets sur le plan : la fiche se remplit quand vous acceptez le suivi des implantations." action={<Button type="primary" onClick={() => navigate(`/evenement/${id}/plan`)}>Créer le plan</Button>} />}
      {donnees.planExiste && !donnees.chiffrage && <Alert type="info" showIcon message="Le plan n’a pas encore été repris" description="Ouvrez-le, puis choisissez « Accepter et chiffrer » dans la fenêtre de suivi. Vous pouvez aussi remplir cette fiche à la main." />}
      {(r.sansPrix > 0 || r.manques > 0) && (
        <Alert type="warning" showIcon message={[r.sansPrix > 0 && `${r.sansPrix} ligne${r.sansPrix > 1 ? 's' : ''} sans prix : le total est incomplet`, r.manques > 0 && `${r.manques} matériel${r.manques > 1 ? 's' : ''} demandé${r.manques > 1 ? 's' : ''} en régie au-delà du stock`].filter(Boolean).join('. ') + '.'} />
      )}

      <Card size="small">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {chiffre('Coût complet', euros(r.total), `${euros(r.parVisiteur)} par visiteur`)}
          {chiffre('À payer, TTC', euros(r.payer), 'Ce qui sort du budget')}
          {chiffre('En interne', euros(r.interne), 'Agents et matériel déjà payés')}
          {chiffre('Reste à payer', euros(r.reste), `après ${euros(r.totalRecettes)} de recettes`)}
          {chiffre('Travail', `${nombre(r.heures)} h`)}
        </div>
      </Card>

      <ConfigProvider componentDisabled={!modifiable}>
        <Space wrap size={[16, 8]}>
          <Space size={6}><Text>Taille</Text><Segmented value={r.taille} options={TAILLES.map((t) => t.nom)} onChange={(v) => modifier((c) => ({ ...c, taille: v as Taille }))} /></Space>
          <Space size={6}><Text>Jours ouverts</Text><Saisie label="Jours ouverts" valeur={fiche.jours} defaut={fiche.jours === undefined ? r.jours : null} onChange={(v) => modifier((c) => ({ ...c, jours: v ? Math.round(v) : undefined }))} largeur={70} max={366} /></Space>
          <Space size={6}><Text>Visiteurs</Text><Saisie label="Visiteurs" valeur={fiche.visiteurs} defaut={fiche.visiteurs === undefined ? r.visiteurs : null} onChange={(v) => modifier((c) => ({ ...c, visiteurs: v === undefined ? undefined : Math.round(v) }))} largeur={100} /></Space>
          <Tooltip title="Ajoute au plan les quantités du tableur pour cette taille : talkies, équipes, sécurité, assurances… Sans cela, seul ce qui est sur le plan et vos ajouts comptent.">
            <Space size={6}><Switch checked={fiche.types} onChange={(v) => modifier((c) => ({ ...c, types: v }))} aria-label="Compléter avec les quantités types" /><Text>Compléter avec les quantités types</Text></Space>
          </Tooltip>
        </Space>
      </ConfigProvider>

      <Tabs
        items={[
          { key: 'synthese', label: 'Synthèse', contenu: synthese },
          { key: 'materiel', label: `Matériel (${euros(r.postes[0].total + r.postes[1].total + r.postes[2].total)})`, contenu: ongletMateriel },
          { key: 'equipes', label: `Équipes (${euros(r.roles.reduce((s, x) => s + x.total, 0))})`, contenu: ongletEquipes },
          { key: 'contrats', label: `Contrats (${euros(r.contrats.reduce((s, x) => s + x.total, 0))})`, contenu: ongletContrats },
          { key: 'recettes', label: 'Recettes', contenu: ongletRecettes },
          { key: 'reglages', label: 'Réglages', contenu: ongletReglages },
        ].map(({ contenu, ...o }) => ({ ...o, children: <ConfigProvider componentDisabled={!modifiable}>{contenu}</ConfigProvider> }))}
      />
      <Text type="secondary" style={{ fontSize: 12 }}>Une case vide garde la valeur grise, reprise du tableur ou des tarifs du service. Les prix « estimés » sont des ordres de grandeur, à remplacer par un devis avant tout usage budgétaire.</Text>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { Alert, Button, DatePicker, Dropdown, Empty, Grid, Modal, Select, Space, Switch, Tag, Typography } from 'antd';
import { FilePdfOutlined, PlusOutlined } from '@ant-design/icons';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { majusculeInitiale } from '../lib/formatDate';
import { formatTitreEvenement } from '../lib/formatTitre';
import { MAJ, comparerNoms } from '../lib/libelles';
import { exporterEcheancesPdf } from '../lib/pdfEcheances';
import { COULEURS_NIVEAU, METEO, STATUTS_PROJET, aujourdhui, decaler, formatLong } from '../lib/projets';
import { lireRetour, useRetourFiche } from '../lib/retourFiche';
import type { EcheanceSuivi, EtapeSuivi, EvenementSuivi } from '../types';
import { CreerSuivi } from './projets/CreerSuivi';

const { Text, Title } = Typography;

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const BORDURE = '#bfbfbf';
const ROUGE = '#be3327';
const VERT = '#2c7a4b';
/** Une couleur par événement suivi, pour relier d'un coup d'œil une étape à son événement (texte blanc lisible dessus). */
const PALETTE = ['#1c5da8', '#a8441c', '#2c7a4b', '#722ed1', '#a61d6b', '#0b7285', '#7a5b00', '#4b5563', '#9f1239', '#3f6212'];

/** Ce qui s'affiche dans une case : le jour de l'événement, l'échéance d'une étape, ou une échéance de détail. */
type Entree = { cle: string; suivi: EvenementSuivi } & (
  | { genre: 'evenement' }
  | { genre: 'etape'; etape: EtapeSuivi }
  | { genre: 'tache' | 'demarche'; echeance: EcheanceSuivi }
);

const RANG = { evenement: 0, etape: 1, demarche: 2, tache: 3 } as const;
const cleMois = (jour: string) => jour.slice(0, 7);

/** Range chaque échéance à son jour (AAAA-MM-JJ). Un événement de plusieurs jours occupe chacun d'eux. */
function parJour(suivis: EvenementSuivi[]): Map<string, Entree[]> {
  const index = new Map<string, Entree[]>();
  const poser = (jour: string, e: Entree) => {
    const liste = index.get(jour);
    if (liste) liste.push(e);
    else index.set(jour, [e]);
  };
  for (const suivi of suivis) {
    const fin = suivi.dateFin ?? suivi.dateJour;
    for (let j = suivi.dateJour, n = 0; j <= fin && n < 400; j = decaler(j, 1), n++) {
      poser(j, { cle: `${suivi._id}-${j}`, suivi, genre: 'evenement' });
    }
    for (const etape of suivi.etapes) poser(etape.date, { cle: `${suivi._id}-${etape.code}`, suivi, genre: 'etape', etape });
    for (const echeance of suivi.demarches ?? []) poser(echeance.date, { cle: echeance._id, suivi, genre: 'demarche', echeance });
    for (const echeance of suivi.taches ?? []) poser(echeance.date, { cle: echeance._id, suivi, genre: 'tache', echeance });
  }
  for (const liste of index.values()) liste.sort((a, b) => RANG[a.genre] - RANG[b.genre] || comparerNoms(a.suivi.titre, b.suivi.titre));
  return index;
}

const enRetard = (e: Entree) => (e.genre === 'etape' ? e.etape.enRetard : e.genre !== 'evenement' && e.echeance.enRetard);
const estFaite = (e: Entree) => (e.genre === 'etape' ? e.etape.franchie : e.genre !== 'evenement' && e.echeance.faite);

function libelleEntree(e: Entree): string {
  if (e.genre === 'evenement') return formatTitreEvenement(e.suivi.titre);
  if (e.genre === 'etape') return `${e.etape.code} ${e.etape.libelle}`;
  return e.echeance.libelle;
}

function Vignette({ entree, couleur }: { entree: Entree; couleur: string }) {
  const titre = formatTitreEvenement(entree.suivi.titre);
  const coupe: React.CSSProperties = { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' };
  if (entree.genre === 'evenement') {
    return (
      <div title={titre} style={{ ...coupe, background: couleur, color: '#fff', borderRadius: 4, padding: '3px 6px', fontSize: 11, fontWeight: 600 }}>
        {titre}
      </div>
    );
  }
  const retard = enRetard(entree);
  const faite = estFaite(entree);
  const libelle = libelleEntree(entree);
  return (
    <div
      title={`${libelle} · ${titre}${retard ? ' · en retard' : faite ? ' · fait' : ''}`}
      style={{ borderLeft: `4px solid ${couleur}`, background: retard ? '#fff1f0' : '#f5f5f5', borderRadius: 4, padding: '2px 6px', fontSize: 11, lineHeight: 1.35 }}
    >
      <div style={{ ...coupe, fontWeight: entree.genre === 'etape' ? 600 : 400, color: retard ? ROUGE : faite ? VERT : '#262626' }}>
        {faite ? '✓ ' : retard ? '! ' : ''}
        {libelle}
      </div>
      <div style={{ ...coupe, color: '#595959', fontSize: 10 }}>{titre}</div>
    </div>
  );
}

/** Ligne détaillée d'une échéance, dans la fenêtre d'un jour ou celle des retards. */
function LigneEntree({ entree, couleur, avecDate, onOuvrir }: { entree: Entree; couleur: string; avecDate?: boolean; onOuvrir?: () => void }) {
  const { suivi } = entree;
  const date = entree.genre === 'evenement' ? suivi.dateJour : entree.genre === 'etape' ? entree.etape.date : entree.echeance.date;
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', borderLeft: `4px solid ${couleur}`, background: '#fafafa', borderRadius: 4, padding: '8px 12px' }}>
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>
        <Space size={6} wrap>
          <Text strong>{libelleEntree(entree)}</Text>
          {entree.genre === 'evenement' && (
            <>
              <Tag color={COULEURS_NIVEAU[suivi.niveau]}>N{suivi.niveau}</Tag>
              <Tag color={STATUTS_PROJET[suivi.statut].couleur}>{STATUTS_PROJET[suivi.statut].libelle}</Tag>
            </>
          )}
          {entree.genre === 'demarche' && <Tag>Démarche</Tag>}
          {entree.genre === 'tache' && <Tag>{entree.echeance.bloquante ? 'Tâche bloquante' : 'Tâche'}</Tag>}
          {estFaite(entree) && <Tag color="green">{entree.genre === 'etape' ? 'Franchie' : 'Fait'}</Tag>}
          {enRetard(entree) && <Tag color="red">En retard</Tag>}
          {entree.genre === 'etape' && !entree.etape.franchie && !entree.etape.enRetard && entree.etape.meteo !== 'vert' && (
            <Tag color={METEO[entree.etape.meteo].tag}>{METEO[entree.etape.meteo].libelle}</Tag>
          )}
        </Space>
        <div style={{ fontSize: 12, color: '#595959' }}>
          {entree.genre === 'evenement'
            ? [`${formatLong(suivi.dateJour)}${suivi.dateFin ? ` → ${formatLong(suivi.dateFin)}` : ''}`, suivi.lieu].filter(Boolean).join(' · ')
            : [formatTitreEvenement(suivi.titre), avecDate && `échéance du ${formatLong(date)}`, entree.genre === 'tache' && entree.echeance.porte].filter(Boolean).join(' · ')}
        </div>
        {entree.genre === 'etape' && (
          <div style={{ fontSize: 12, color: '#595959' }}>
            {entree.etape.question} {entree.etape.faites}/{entree.etape.total} tâches faites. Attendu : {entree.etape.livrable}.
          </div>
        )}
      </div>
      {onOuvrir && (
        <Button size="small" onClick={onOuvrir}>
          Ouvrir le suivi
        </Button>
      )}
    </div>
  );
}

interface EtatCalendrier {
  mois: string;
  choisis: string[];
  detail: boolean;
}

/**
 * Calendrier opérationnel : uniquement les événements dont le suivi a été créé, avec l'échéance de
 * chacune de leurs étapes. Le calendrier général (pages/Calendrier) garde tous les événements.
 * Accès accordé à part (module « operationnel ») ; ouvrir ou créer un suivi dépend des droits Projets.
 */
export default function CalendrierOperationnel() {
  const { peut } = useAuth();
  const navigate = useNavigate();
  const ecran = Grid.useBreakpoint();
  const mobile = !ecran.sm;
  const tablette = !ecran.md;
  const [retour] = useState(() => lireRetour<EtatCalendrier>('calendrier-operationnel')?.etat);
  const [mois, setMois] = useState(() => retour?.mois ?? cleMois(aujourdhui()));
  const [choisis, setChoisis] = useState<string[]>(retour?.choisis ?? []);
  const [detail, setDetail] = useState(retour?.detail ?? false);
  const [suivis, setSuivis] = useState<EvenementSuivi[] | null>(null);
  const [branches, setBranches] = useState<string[]>([]);
  const [pdfEnCours, setPdfEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [jourOuvert, setJourOuvert] = useState<string | null>(null);
  const [retardsOuverts, setRetardsOuverts] = useState(false);
  const [creation, setCreation] = useState<{ jour: string | null } | null>(null);
  useRetourFiche<EtatCalendrier>('calendrier-operationnel', { mois, choisis, detail }, !!jourOuvert || retardsOuverts, suivis !== null);

  const charger = useCallback(
    () =>
      api
        .get<{ suivis: EvenementSuivi[]; branches: string[] }>(`/projets/calendrier-operationnel${detail ? '?taches=oui' : ''}`)
        .then((d) => {
          setSuivis(d.suivis);
          setBranches(d.branches);
          setErreur(null);
        })
        .catch((err: Error) => setErreur(err.message)),
    [detail]
  );
  useEffect(() => {
    charger();
  }, [charger]);

  const couleurs = useMemo(() => new Map((suivis ?? []).map((s, i) => [s._id, PALETTE[i % PALETTE.length]])), [suivis]);
  const visibles = useMemo(() => (suivis ?? []).filter((s) => choisis.length === 0 || choisis.includes(s._id)), [suivis, choisis]);
  const index = useMemo(() => parJour(visibles), [visibles]);
  const retards = useMemo(
    () =>
      visibles
        .flatMap((suivi) => suivi.etapes.filter((e) => e.enRetard).map((etape): Entree => ({ cle: `${suivi._id}-${etape.code}`, suivi, genre: 'etape', etape })))
        .sort((a, b) => (a.genre === 'etape' && b.genre === 'etape' ? a.etape.date.localeCompare(b.etape.date) : 0)),
    [visibles]
  );
  const decales = visibles.filter((s) => s.dateCalendrier && s.statut !== 'cloture');

  const premier = dayjs(`${mois}-01`);
  const cases = useMemo(() => {
    const premierJour = `${mois}-01`;
    const recul = (new Date(`${premierJour}T12:00:00`).getDay() + 6) % 7; // 0 = lundi
    return Array.from({ length: 42 }, (_, i) => decaler(premierJour, i - recul));
  }, [mois]);
  const allerAuMois = (n: number) => setMois(premier.add(n, 'month').format('YYYY-MM'));

  const voitProjets = peut('projets', 'lecture');
  const peutCreer = peut('projets', 'administration');

  /** Échéances du mois affiché, pour toutes les branches ou une seule, limitées aux événements choisis. */
  const imprimer = async (branche: string | null) => {
    setPdfEnCours(true);
    try {
      // Les tâches ne sont chargées à l'écran que sur demande : le PDF les relit toujours.
      const d = await api.get<{ suivis: EvenementSuivi[] }>('/projets/calendrier-operationnel?taches=oui');
      await exporterEcheancesPdf({
        mois,
        branches: branche ? [branche] : branches,
        complet: branche === null,
        suivis: d.suivis.filter((s) => choisis.length === 0 || choisis.includes(s._id)),
        selection: choisis.length > 0,
      });
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Le PDF n’a pas pu être créé.');
    } finally {
      setPdfEnCours(false);
    }
  };
  const couleur = (e: Entree) => couleurs.get(e.suivi._id) ?? PALETTE[0];
  const ouvrir = (e: Entree) =>
    navigate(`/projets/${e.suivi._id}?onglet=${e.genre === 'demarche' ? 'reglementaire' : e.genre === 'evenement' ? 'pilotage' : 'retro'}`, {
      state: { depuis: 'calendrier-operationnel' },
    });
  const jourCourant = aujourdhui();
  const entreesJour = jourOuvert ? (index.get(jourOuvert) ?? []) : [];
  const maxLignes = tablette ? 2 : 4;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <Space wrap>
          <Button onClick={() => allerAuMois(-1)} aria-label="Mois précédent">
            ←
          </Button>
          <Title level={4} style={{ width: 170, textAlign: 'center', margin: 0 }}>
            {majusculeInitiale(premier.toDate().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}
          </Title>
          <Button onClick={() => allerAuMois(1)} aria-label="Mois suivant">
            →
          </Button>
          <DatePicker picker="month" value={premier} onChange={(d) => d && setMois(d.format('YYYY-MM'))} allowClear={false} format="MMMM YYYY" />
          <Button onClick={() => setMois(cleMois(jourCourant))}>Aujourd'hui</Button>
        </Space>
        <Space wrap>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                { key: 'toutes', label: MAJ('Toutes les branches') },
                { type: 'divider' },
                ...branches.map((b) => ({ key: `branche:${b}`, label: MAJ(b) })),
              ],
              onClick: ({ key }) => imprimer(key === 'toutes' ? null : key.slice('branche:'.length)),
            }}
          >
            <Button icon={<FilePdfOutlined />} loading={pdfEnCours} disabled={!suivis?.length}>
              Échéances du mois
            </Button>
          </Dropdown>
          {peutCreer && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreation({ jour: null })}>
              Créer un suivi
            </Button>
          )}
        </Space>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <Select
          mode="multiple"
          allowClear
          showSearch
          optionFilterProp="label"
          maxTagCount="responsive"
          placeholder={MAJ('Tous les événements suivis')}
          aria-label="Événements affichés"
          value={choisis}
          onChange={setChoisis}
          options={[...(suivis ?? [])]
            .sort((a, b) => comparerNoms(a.titre, b.titre) || a.dateJour.localeCompare(b.dateJour))
            .map((s) => ({ value: s._id, label: MAJ(`${s.titre} — ${formatLong(s.dateJour)}`) }))}
          style={{ flex: '1 1 260px', maxWidth: 520 }}
        />
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <Switch size="small" checked={detail} onChange={setDetail} />
          Afficher aussi les tâches et démarches
        </label>
        {retards.length > 0 && (
          <Button danger onClick={() => setRetardsOuverts(true)}>
            {retards.length} étape{retards.length > 1 ? 's' : ''} en retard
          </Button>
        )}
      </div>

      {erreur && <Alert type="error" showIcon message={erreur} />}
      {decales.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="Des dates ont changé au calendrier général : les étapes ci-dessous sont encore calculées sur l'ancienne date."
          description={
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              {decales.map((s) => (
                <Button
                  key={s._id}
                  type="link"
                  size="small"
                  style={{ padding: 0, whiteSpace: 'normal', height: 'auto', textAlign: 'left' }}
                  disabled={!voitProjets}
                  onClick={() => navigate(`/projets/${s._id}`, { state: { depuis: 'calendrier-operationnel' } })}
                >
                  {s.titre} : {formatLong(s.dateCalendrier)} au calendrier, {formatLong(s.dateJour)} dans le suivi.{voitProjets && ' Ouvrir pour aligner'}
                </Button>
              ))}
            </div>
          }
        />
      )}
      {suivis?.length === 0 && (
        <Alert
          type="info"
          showIcon
          message="Aucun événement suivi pour l'instant."
          description={peutCreer ? 'Créez un suivi : l’événement et les échéances de ses étapes s’inscriront ici.' : undefined}
        />
      )}

      <div style={{ border: `2px solid ${BORDURE}`, borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', background: '#fafafa', borderBottom: `2px solid ${BORDURE}` }}>
          {JOURS.map((j) => (
            <div key={j} style={{ textAlign: 'center', padding: mobile ? '6px 0' : '10px 0', fontSize: mobile ? 11 : 13, fontWeight: 600 }}>
              {mobile ? j.slice(0, 1) : j}
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
          {cases.map((jour, i) => {
            const entrees = index.get(jour) ?? [];
            const horsMois = cleMois(jour) !== mois;
            const estAujourdhui = jour === jourCourant;
            // Une seule ligne de trop : autant l'afficher que d'écrire « +1 ».
            const montrees = entrees.length === maxLignes + 1 ? entrees : entrees.slice(0, maxLignes);
            const surplus = entrees.length - montrees.length;
            return (
              <button
                key={jour}
                onClick={() => setJourOuvert(jour)}
                aria-label={`${formatLong(jour)}, ${entrees.length} échéance${entrees.length > 1 ? 's' : ''}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  minHeight: mobile ? 52 : tablette ? 96 : 128,
                  minWidth: 0,
                  background: horsMois ? '#fafafa' : '#fff',
                  border: 'none',
                  borderRight: i % 7 !== 6 ? `1px solid ${BORDURE}` : 'none',
                  borderBottom: i < 35 ? `1px solid ${BORDURE}` : 'none',
                  textAlign: 'left',
                  padding: mobile ? 4 : 8,
                  cursor: 'pointer',
                  opacity: horsMois ? 0.55 : 1,
                }}
              >
                <span
                  style={{
                    alignSelf: 'flex-start',
                    fontSize: mobile ? 11 : 13,
                    fontWeight: estAujourdhui ? 700 : 500,
                    borderRadius: 999,
                    padding: estAujourdhui ? '1px 7px' : undefined,
                    background: estAujourdhui ? '#1d4ed8' : undefined,
                    color: estAujourdhui ? '#fff' : '#141414',
                  }}
                >
                  {Number(jour.slice(8))}
                </span>
                {mobile ? (
                  <span style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                    {entrees.slice(0, 6).map((e) => (
                      <span
                        key={e.cle}
                        style={{
                          width: 9,
                          height: 9,
                          boxSizing: 'border-box',
                          // Plein et carré : l'événement ; rond évidé : une échéance.
                          borderRadius: e.genre === 'evenement' ? 2 : '50%',
                          background: e.genre === 'evenement' ? couleur(e) : enRetard(e) ? '#ffccc7' : '#fff',
                          border: `2px solid ${couleur(e)}`,
                        }}
                      />
                    ))}
                    {entrees.length > 6 && <span style={{ fontSize: 9, fontWeight: 700 }}>+{entrees.length - 6}</span>}
                  </span>
                ) : (
                  <span style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                    {montrees.map((e) => (
                      <Vignette key={e.cle} entree={e} couleur={couleur(e)} />
                    ))}
                    {surplus > 0 && <span style={{ fontSize: 11, fontWeight: 600, color: '#595959' }}>+{surplus} échéances</span>}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <Text type="secondary" style={{ fontSize: 12 }}>
        Chaque événement suivi a sa couleur : {mobile ? 'carré plein pour le jour J, rond pour une échéance' : 'fond plein pour le jour J, liseré pour ses étapes'}.
        {!mobile && ' ✓ étape franchie, ! étape en retard.'} Tous les autres événements restent au calendrier général.
      </Text>

      <Modal
        open={!!jourOuvert}
        onCancel={() => setJourOuvert(null)}
        width={mobile ? '94%' : 720}
        title={
          jourOuvert
            ? majusculeInitiale(
                new Date(`${jourOuvert}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
              )
            : ''
        }
        footer={
          peutCreer ? (
            <Button
              icon={<PlusOutlined />}
              onClick={() => {
                setCreation({ jour: jourOuvert });
                setJourOuvert(null);
              }}
            >
              Créer un suivi à cette date
            </Button>
          ) : null
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '65vh', overflowY: 'auto' }}>
          {entreesJour.length === 0 && <Empty description="Aucune échéance ce jour" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
          {entreesJour.map((e) => (
            <LigneEntree key={e.cle} entree={e} couleur={couleur(e)} onOuvrir={voitProjets ? () => ouvrir(e) : undefined} />
          ))}
        </div>
      </Modal>

      <Modal open={retardsOuverts} onCancel={() => setRetardsOuverts(false)} width={mobile ? '94%' : 720} title="Étapes en retard" footer={null}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '65vh', overflowY: 'auto' }}>
          {retards.map((e) => (
            <LigneEntree key={e.cle} entree={e} couleur={couleur(e)} avecDate onOuvrir={voitProjets ? () => ouvrir(e) : undefined} />
          ))}
        </div>
      </Modal>

      {peutCreer && (
        <CreerSuivi
          ouvert={creation !== null}
          jour={creation?.jour ?? null}
          onFerme={() => setCreation(null)}
          onCree={async (_, dateJour) => {
            setCreation(null);
            setChoisis([]);
            await charger();
            setMois(cleMois(dateJour));
          }}
        />
      )}
    </div>
  );
}

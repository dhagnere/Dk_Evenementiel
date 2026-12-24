import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Empty, message, Modal, Space, Typography } from 'antd';
import dayjs from 'dayjs';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { lirePlan } from '../lib/planImage';
import { aujourdhui, formatLong } from '../lib/projets';
import { calculer, chiffrageVide, ecartsAvecPlan, reporterPlan, type Chiffrage, type Contexte, type Fourniture, type ObjetPlan } from '../lib/chiffrage';
import type { ArticleMateriel } from '../types';
import { SuiviImplantations } from './SuiviImplantations';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';

interface VersionPlan {
  _id: string;
  libelle: string;
  auteurNom: string;
  createdAt: string;
}

interface ReponsePlan {
  evenement: { _id: string; nom: string; dateDeDebut: string | null; dateDeFin: string | null; lieu: string };
  /** Événement de test, hors calendrier. */
  test?: boolean;
  jauge?: number | null;
  point: { lat: number; lon: number } | null;
  plan: { document: unknown; revision: number; auteurNom: string; updatedAt: string } | null;
  versions: VersionPlan[];
  projet: { _id: string; jauge: number | null; materiel: { code: string; quantite: number }[] } | null;
}

type Mode = 'edit' | 'lecture' | 'apercu';

/** Éditeur monté dans un conteneur (JavaScript non typé, voir client/public/plan-evenement/plan.js). */
interface Editeur {
  modifie: boolean;
  /** Enregistre ce qui reste ; faux si le serveur a refusé ou n'a pas répondu. */
  enregistrer(): Promise<boolean>;
  demonter(): Promise<void>;
  /** Fournisseur donné aux prochains objets posés : « r » régie, « c » contrat, vide : automatique. */
  origine: '' | 'r' | 'c';
  donnerOrigine(type: string, origine: '' | 'r' | 'c'): void;
  voir(type: string): void;
}

/** Fiche de chiffrage telle que le serveur la donne. */
export interface ReponseChiffrage {
  evenement: { _id: string; nom: string; dateDeDebut: string | null; dateDeFin: string | null; lieu: string };
  test: boolean;
  jauge: number;
  planExiste: boolean;
  chiffrage: { document: Chiffrage; revision: number; statut: 'brouillon' | 'valide'; auteurNom: string; updatedAt: string } | null;
  service: Contexte['service'];
  stocks: Contexte['stocks'];
}
export const contexteDe = (d: ReponseChiffrage): Contexte => ({
  jauge: d.jauge,
  joursCalendrier: d.evenement.dateDeDebut && d.evenement.dateDeFin ? Math.max(1, dayjs(d.evenement.dateDeFin).startOf('day').diff(dayjs(d.evenement.dateDeDebut).startOf('day'), 'day') + 1) : 1,
  service: d.service,
  stocks: d.stocks,
});


const BASE = '/plan-evenement/';
// Éléments du plan présents au catalogue du matériel (codes de la migration 004).
const STOCK = { vauban: 'a01', podium: 'a02', table: 'a03', chaise: 'a04', t3: 'a05', expo: 'a06', sono: 'a07', ge: 'a08', ben: 'a09' };

let chargement: Promise<void> | null = null;
const script = (fichier: string) =>
  new Promise<void>((ok, ko) => {
    const s = document.createElement('script');
    s.src = BASE + fichier;
    // Téléchargés ensemble, exécutés dans l'ordre demandé : littoral.js s'appuie sur lieux.js
    s.async = false;
    s.onload = () => ok();
    s.onerror = () => {
      s.remove();
      ko(new Error(fichier));
    };
    document.head.append(s);
  });
/** L'éditeur ne se charge qu'à l'ouverture d'un premier plan ; un échec peut être retenté. */
export const chargerEditeur = () =>
  (chargement ??= Promise.all(['edifices.js', 'tunnels.js', 'lieux.js', 'voirie.js', 'facades-relevees.js', 'releves-digue.js', 'releves-ville.js', 'releves-equipements.js', 'commerces-releves.js', 'habillage.js', 'littoral.js', 'catalogue.js', 'icones-materiel.js'].map(script))
    .then(() => script('plan.js'))
    .catch((err) => {
      chargement = null;
      throw err;
    }));

/** Corrections de façades faites dans la vue 3D, réservées aux comptes qui modifient les projets. */
const facades = {
  garder: (cle: string, donnees: object) => api.put(`/facades/${cle}`, donnees),
  retirer: (cle: string) => api.delete(`/facades/${cle}`),
};

/** Intérieur des bâtiments : lu par tous, modifié par les comptes qui modifient les projets. */
const interieurs = {
  liste: () => api.get('/interieurs'),
  lire: (cle: string) => api.get(`/interieurs/${cle}`),
  url: (cle: string, niveau: string, version: number) => `/api/interieurs/${cle}/${niveau}/fond?v=${version}`,
};
const interieursModifiables = {
  ...interieurs,
  garder: (cle: string, donnees: object) => api.put(`/interieurs/${cle}`, donnees),
  envoyer: (cle: string, niveau: string, image: Blob) => {
    const formulaire = new FormData();
    formulaire.append('image', image, 'plan.jpg');
    return api.postForm(`/interieurs/${cle}/${niveau}/fond`, formulaire);
  },
  retirer: (cle: string, niveau: string) => api.delete(`/interieurs/${cle}/${niveau}/fond`),
  lirePlan,
};

const telecharger = async ({ filename, data }: { filename: string; data: Blob | string }) => {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = filename;
  lien.click();
  URL.revokeObjectURL(url);
};

const versionsPourEditeur = (versions: VersionPlan[]) =>
  versions.map((v) => ({ _id: v._id, label: v.libelle, auteur: v.auteurNom, creeLe: dayjs(v.createdAt).format('YYYY-MM-DD') }));

function Plan({ donnees, mode, fermer }: { donnees: ReponsePlan; mode: Mode; fermer?: () => void }) {
  const { peut, session } = useAuth();
  const navigate = useNavigate();
  const modifieFacades = peut('projets', 'contribution');
  const conteneur = useRef<HTMLDivElement>(null);
  const editeurRef = useRef<Editeur | null>(null);
  const [erreur, setErreur] = useState(false);
  const [objets, setObjets] = useState<ObjetPlan[] | null>(null);
  const [fiche, setFiche] = useState<ReponseChiffrage | null>(null);
  const [origine, setOrigine] = useState<Fourniture>('auto');
  const [enCours, setEnCours] = useState(false);
  const adresse = `/plans/evenement/${donnees.evenement._id}/chiffrage`;

  useEffect(() => {
    if (mode !== 'edit') return;
    let actif = true;
    api
      .get<ReponseChiffrage>(adresse)
      .then((d) => actif && setFiche(d))
      .catch(() => null); // sans les tarifs, le plan reste utilisable : seule la fenêtre de suivi manque
    return () => {
      actif = false;
    };
  }, [adresse, mode]);

  const contexte = useMemo(() => fiche && contexteDe(fiche), [fiche]);
  const ecarts = useMemo(() => (fiche?.chiffrage && objets ? ecartsAvecPlan(fiche.chiffrage.document, objets) : null), [fiche, objets]);

  /** Porte le plan dans la fiche, puis l'ouvre. Les saisies déjà faites sur la fiche sont gardées. */
  const accepter = async () => {
    if (!objets) return;
    const ouvrir = () => navigate(`/evenement/${donnees.evenement._id}/chiffrage`);
    setEnCours(true);
    try {
      if (!(await editeurRef.current?.enregistrer())) throw new Error('Le plan n’est pas enregistré : vérifiez la connexion, puis réessayez.');
      const d = await api.get<ReponseChiffrage>(adresse);
      const deja = d.chiffrage;
      if (deja && !ecartsAvecPlan(deja.document, objets).length) return ouvrir();
      const porter = async () => {
        const document: Chiffrage = { ...reporterPlan(deja?.document ?? chiffrageVide(), objets), accepte: { le: new Date().toISOString(), par: session?.nom ?? '' } };
        const r = calculer(document, contexteDe(d));
        await api.put(adresse, { revision: deja?.revision ?? 0, document, statut: 'brouillon', coutTotal: r.total, aPayer: r.payer });
        ouvrir();
      };
      if (deja?.statut !== 'valide') return await porter();
      Modal.confirm({
        title: 'La fiche de chiffrage est validée',
        content: 'La mettre à jour avec le plan la repasse en brouillon. Il faudra la valider de nouveau.',
        okText: 'Mettre à jour',
        cancelText: 'Garder la fiche validée',
        onOk: () => porter().catch((err: Error) => { message.error(err.message); }),
      });
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Chiffrage impossible');
    } finally {
      setEnCours(false);
    }
  };

  useEffect(() => {
    // Un shadow root ne se crée qu'une fois par élément : chaque montage a le sien.
    const hote = document.createElement('div');
    hote.style.height = '100%';
    conteneur.current?.replaceChildren(hote);
    let editeur: Editeur | null = null;
    let demonte = false;
    let revision = donnees.plan?.revision ?? 0;
    let articles: ArticleMateriel[] = [];
    let materiel = (donnees.projet?.materiel ?? []).map((m) => ({ a: m.code, q: m.quantite }));
    const { evenement, projet } = donnees;
    const chemin = `/plans/evenement/${evenement._id}`;

    const quitter = async () => {
      if (!editeur || (await editeur.enregistrer())) return fermer?.();
      Modal.confirm({
        title: 'Les dernières modifications ne sont pas enregistrées',
        content: 'Fermer le plan les fera perdre.',
        okText: 'Fermer sans enregistrer',
        okButtonProps: { danger: true },
        cancelText: 'Rester sur le plan',
        onOk: () => fermer?.(),
      });
    };
    const avantDepart = (e: BeforeUnloadEvent) => {
      if (editeur?.modifie) e.preventDefault();
    };
    window.addEventListener('beforeunload', avantDepart);

    (async () => {
      await chargerEditeur();
      if (mode === 'edit' && projet) articles = (await api.get<{ articles: ArticleMateriel[] }>('/projets/materiel')).articles;
      if (demonte) return;
      const { PlanTerrain } = window as unknown as { PlanTerrain: { mount(hote: HTMLElement, ctx: object): Promise<Editeur> } };
      const monte = await PlanTerrain.mount(hote, {
        base: BASE,
        mode,
        stock: STOCK,
        today: aujourdhui(),
        fmtD: (jour: string) => formatLong(jour),
        jalon: () => 'Réunion',
        point: donnees.point,
        initial: donnees.plan ? JSON.stringify(donnees.plan.document) : undefined,
        getEvent: () => ({ titre: evenement.nom, date: evenement.dateDeDebut, lieu: evenement.lieu, jauge: projet?.jauge ?? donnees.jauge ?? 0, materiel }),
        articles: () => articles.filter((a) => a.code).map((a) => ({ id: a.code, nom: a.nom, total: a.total })),
        sansStock: projet ? '' : donnees.test ? 'Un événement de test ne réserve aucun matériel.' : "Créez le projet de l'événement pour comparer le plan au matériel réservé.",
        suivi: mode === 'edit' ? (l: ObjetPlan[]) => !demonte && setObjets(l) : undefined,
        applyQuantities: async (quantites: Record<string, number>) => {
          try {
            const res = await api.post<{ ok: boolean; message: string }>(`/projets/${projet!._id}/materiel/depuis-plan`, { quantites });
            if (!res.ok) throw new Error(res.message);
            materiel = [...materiel.filter((m) => !(m.a in quantites)), ...Object.entries(quantites).map(([a, q]) => ({ a, q }))];
            message.success(res.message);
            return true;
          } catch (err) {
            message.error(err instanceof Error ? err.message : 'Mise à jour refusée');
            return false;
          }
        },
        garde: async (json: string) => {
          const res = await api.put<{ revision: number }>(chemin, { revision, document: JSON.parse(json) });
          revision = res.revision;
        },
        versions: versionsPourEditeur(donnees.versions),
        figer: async (libelle: string, json: string) => {
          // La version se rattache à un plan enregistré : le tout premier passe par « garde ».
          if (revision === 0) revision = (await api.put<{ revision: number }>(chemin, { revision, document: JSON.parse(json) })).revision;
          const res = await api.post<{ versions: VersionPlan[] }>(`${chemin}/versions`, { libelle, document: JSON.parse(json) });
          return versionsPourEditeur(res.versions);
        },
        version: async (id: string) => JSON.stringify((await api.get<{ document: unknown }>(`${chemin}/versions/${id}`)).document),
        downloads: { save: telecharger },
        toast: (texte: string) => message.info(texte),
        facades: modifieFacades ? facades : undefined,
        interieurs: modifieFacades ? interieursModifiables : interieurs,
        fermer: quitter,
      });
      if (demonte) monte.demonter();
      else editeurRef.current = editeur = monte;
    })().catch((err) => {
      console.error(err);
      if (!demonte) setErreur(true);
    });

    return () => {
      demonte = true;
      window.removeEventListener('beforeunload', avantDepart);
      editeur?.demonter();
    };
    // L'éditeur est monté une fois par plan ouvert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donnees, mode]);

  if (erreur) {
    return (
      <Empty style={{ paddingTop: 48 }} description="Le plan n'a pas pu s'ouvrir. Rechargez la page.">
        {fermer && <Button onClick={fermer}>Fermer</Button>}
      </Empty>
    );
  }
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div ref={conteneur} style={{ height: '100%' }} />
      {mode === 'edit' && objets && contexte && (
        <SuiviImplantations
          objets={objets}
          contexte={contexte}
          fiche={fiche?.chiffrage?.document}
          ecarts={ecarts}
          enCours={enCours}
          origine={origine}
          choisirOrigine={(f) => {
            setOrigine(f);
            if (editeurRef.current) editeurRef.current.origine = f === 'regie' ? 'r' : f === 'contrat' ? 'c' : '';
          }}
          voir={(types) => editeurRef.current?.voir(types[0])}
          poser={(types, og) => types.forEach((t) => editeurRef.current?.donnerOrigine(t, og))}
          accepter={accepter}
        />
      )}
    </div>
  );
}

function usePlan(evenementId: string) {
  const [donnees, setDonnees] = useState<ReponsePlan | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  useEffect(() => {
    let actif = true;
    setDonnees(null);
    setErreur(null);
    api
      .get<ReponsePlan>(`/plans/evenement/${evenementId}`)
      .then((d) => actif && setDonnees(d))
      .catch((err: Error) => actif && setErreur(err.message));
    return () => {
      actif = false;
    };
  }, [evenementId]);
  return { donnees, erreur };
}

/** Aperçu du plan sur la fiche événement et la fiche projet. */
export function CartePlanEvenement({ evenementId }: { evenementId: string }) {
  const { peut } = useAuth();
  const navigate = useNavigate();
  const { donnees, erreur } = usePlan(evenementId);
  const modifiable = peut('projets', 'contribution');
  const ouvrir = () => navigate(`/evenement/${evenementId}/plan`);
  const plan = donnees?.plan;

  return (
    <Card
      title="Plan de terrain"
      loading={!donnees && !erreur}
      extra={
        plan && (
          <Space>
            <Button onClick={() => navigate(`/evenement/${evenementId}/chiffrage`)}>Chiffrage</Button>
            <Button type="primary" onClick={ouvrir}>{modifiable ? 'Ouvrir et modifier' : 'Ouvrir le plan'}</Button>
          </Space>
        )
      }
    >
      {erreur ? (
        <Typography.Text type="danger">{erreur}</Typography.Text>
      ) : plan ? (
        <Space direction="vertical" style={{ width: '100%' }}>
          <div onClick={ouvrir} style={{ height: 360, borderRadius: 8, overflow: 'hidden', cursor: 'pointer' }}>
            <Plan donnees={donnees} mode="apercu" />
          </div>
          <Typography.Text type="secondary">
            Modifié le {dayjs(plan.updatedAt).format('DD/MM/YYYY à HH:mm')}
            {plan.auteurNom && ` par ${plan.auteurNom}`}
          </Typography.Text>
        </Space>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucun plan pour cet événement.">
          {modifiable && <Button type="primary" onClick={ouvrir}>Créer le plan</Button>}
        </Empty>
      )}
    </Card>
  );
}

/** Vue 3D de la ville à un point donné, en plein écran, sans événement : rien n'est modifiable ni enregistré. */
export function VueVille3D({ lat, lon, titre, fermer }: { lat: number; lon: number; titre: string; fermer: () => void }) {
  const modifieFacades = useAuth().peut('projets', 'contribution');
  const conteneur = useRef<HTMLDivElement>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    const hote = document.createElement('div');
    hote.style.height = '100%';
    conteneur.current?.replaceChildren(hote);
    let vue: Editeur | null = null;
    let demonte = false;
    chargerEditeur()
      .then(async () => {
        if (demonte) return;
        const { PlanTerrain } = window as unknown as { PlanTerrain: { mount(hote: HTMLElement, ctx: object): Promise<Editeur> } };
        const monte = await PlanTerrain.mount(hote, {
          base: BASE,
          mode: 'lecture',
          carte: true,
          stock: STOCK,
          today: aujourdhui(),
          fmtD: formatLong,
          jalon: () => '',
          point: { lat, lon },
          getEvent: () => ({ titre, date: aujourdhui(), lieu: '', jauge: 0, materiel: [] }),
          articles: () => [],
          sansStock: '',
          applyQuantities: async () => false,
          garde: async () => {},
          versions: [],
          figer: async () => [],
          version: async () => '',
          downloads: { save: telecharger },
          toast: (texte: string) => message.info(texte),
          facades: modifieFacades ? facades : undefined,
          interieurs: modifieFacades ? interieursModifiables : interieurs,
          fermer,
        });
        if (demonte) monte.demonter();
        else vue = monte;
      })
      .catch((err) => {
        console.error(err);
        if (!demonte) setErreur(true);
      });
    return () => {
      demonte = true;
      vue?.demonter();
    };
    // La vue est montée une fois par point choisi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lon]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Carte en 3D" style={{ position: 'fixed', inset: 0, zIndex: 900, background: '#fff' }}>
      {erreur ? (
        <Empty style={{ paddingTop: 48 }} description="La vue 3D n'a pas pu s'ouvrir. Rechargez la page.">
          <Button onClick={fermer}>Retour à la carte</Button>
        </Empty>
      ) : (
        <div ref={conteneur} style={{ height: '100%' }} />
      )}
    </div>
  );
}

/** Éditeur en plein écran. */
export function PlanPleinEcran({ evenementId, fermer }: { evenementId: string; fermer: () => void }) {
  const { peut } = useAuth();
  const { donnees, erreur } = usePlan(evenementId);
  return (
    <div role="dialog" aria-modal="true" aria-label="Plan de terrain" style={{ position: 'fixed', inset: 0, zIndex: 900, background: '#fff' }}>
      {erreur ? (
        <Empty style={{ paddingTop: 48 }} description={erreur}>
          <Button onClick={fermer}>Fermer</Button>
        </Empty>
      ) : (
        donnees && <Plan donnees={donnees} mode={peut('projets', 'contribution') ? 'edit' : 'lecture'} fermer={fermer} />
      )}
    </div>
  );
}

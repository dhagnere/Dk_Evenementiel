import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Button,
  DatePicker,
  Drawer,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Popover,
  Select,
  Space,
  Typography,
  Upload,
  message,
} from "antd";
import {
  CheckOutlined,
  InboxOutlined,
  PlusOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { api } from "../api";
import { lancer } from "../lib/actionStock";
import { MAJ, parNom } from "../lib/libelles";

const { Paragraph, Text } = Typography;

// --- Données renvoyées par /api/assistant/index ---------------------------------------------------

interface Echeance {
  date?: string | null;
  libelle?: string;
}
interface PieceJointe {
  nom?: string;
  type?: string;
  taille?: string;
  emplacement?: string;
  fichierId?: string;
  /** Rangée dans OneDrive : lien vers le fichier, ou true. */
  onedrive?: string | boolean;
}
interface LigneBudget {
  type?: string;
  reference?: string;
  fournisseur?: string;
  montant_ttc?: number | null;
  statut_lecture?: string;
}
interface Fiche {
  id: string;
  evenement: string;
  branche: string;
  titre: string;
  demandeur?: string;
  contacts?: string[];
  statut: string;
  priorite: string;
  echeances?: Echeance[];
  resume?: string;
  actions?: string[];
  vigilance?: string[];
  pieces_jointes?: PieceJointe[];
  budget?: LigneBudget[];
  mails?: number[];
  brouillon?: string | null;
  /** Date de la dernière analyse complète. */
  analyse?: string;
  /** Consignes écrites au-dessus des mails (mise à jour automatique). */
  remarques?: string[];
  origine?: string;
  dernier_mail?: string;
  /** 'brut' : repris en masse, classé par règles, pas encore lu en détail. Absent ou 'analysé' : lu. */
  niveau?: string;
  /** Dernier changement de niveau (brut → analysé, ou retour). */
  niveau_maj?: { le: string; par: string; mode: string };
  /** Fiche annulée : retirée des listes, rétablissable. */
  annulation?: { le: string; par: string; motif?: string; statutAvant?: string };
}
interface Corrections {
  statut?: string;
  note?: string;
  maj?: string;
  par?: string;
}
interface Dossier {
  code: string;
  /** 'index' : fiche de l'assistant ; 'releve' : dossier ouvert par la mise à jour automatique (M001…). */
  source: string;
  donnees: Fiche;
  converties: Record<string, { tacheId: string; projetId: string }>;
  corrections: Corrections;
}
interface Evenement {
  code: string;
  nom: string;
  dateJour: string | null;
  lieu: string;
  projetId: string | null;
  projetTitre: string | null;
  proposition: { projetId: string; titre: string } | null;
  /** Dossier OneDrive des pièces jointes (Mes fichiers → Assistant → …) ; vide = nom court de l'événement. */
  dossierOnedrive: string;
  /** Chemin de rangement calculé par le serveur : « 01_Evenements/La Féerique 2026 ». */
  dossierRangement?: string;
}
interface Mail {
  _id: string;
  numero: number;
  date: string;
  expediteur: string;
  objet: string;
  dossierCode: string;
  source: "index" | "releve";
  sens: string;
  destinataires: string;
  consigne: string;
  piecesJointes: {
    nom: string;
    type: string;
    taille: number;
    fichierId?: string;
    onedrive?: { chemin: string; lien?: string };
  }[];
  classement: string;
}
interface Releve {
  _id: string;
  debut: string;
  fin: string | null;
  lus: number;
  nouveaux: number;
  doublons: number;
  dossiersCrees: number;
  ignores: number;
  analyses: number;
  pieces?: number;
  deplaces?: number;
  erreur: string;
  par: string;
}
interface EtatReleve {
  /** Dernière lecture d'Outlook déposée dans l'application. */
  derniereLectureOutlook: string | null;
  /** Réglages de la lecture d'Outlook et lancement demandé. */
  outlook: ReglagesOutlook;
  prochainPassage: string;
  /** Le bouton lance la lecture tout de suite (déclencheur configuré sur le serveur). */
  lancementImmediat: boolean;
  derniers: Releve[];
}
interface Prestataire {
  nom: string;
  domaine: string;
  donnees: {
    contacts?: string[];
    evenements?: string[];
    documents?: string[];
    dossiers?: string[];
  };
}
interface Index {
  dernierImport: {
    genereLe: string;
    periode: string;
    par: string;
    createdAt: string;
    compte: Record<string, number>;
  } | null;
  releve: EtatReleve;
  branches: string[];
  joursAvantAlerte: number;
  evenements: Evenement[];
  dossiers: Dossier[];
  mails: Mail[];
  prestataires: Prestataire[];
  projets: { _id: string; titre: string; dateJour: string }[];
  /** Cycle de vie proposé pour chaque dossier (calculé par le serveur, voir lib/assistant/cycle.ts). */
  cycles: Record<string, EtatCycle>;
  joursAvantArchivage: number;
  /** Rangement en trois niveaux (00_Entrants, 01_Evenements, 02_Branches, 03_Non_classes) : chemin de chaque dossier. */
  rangement?: { niveaux: Record<string, string>; dossiers: Record<string, string> };
}
type Cycle = "garder" | "archiver" | "eliminer" | "trier" | "archive" | "elimine";
interface EtatCycle {
  cycle: Cycle;
  motif: string;
}
type ActionLot = "clore" | "rouvrir" | "annuler" | "retablir";

// --- Règles d'affichage reprises de l'application d'origine ----------------------------------------

/** Statut des dossiers à porter au prochain comité de pilotage. */
const STATUT_COPIL = "COPIL à arbitrer";
const STATUTS = [
  "À traiter",
  "En attente de réponse",
  "En attente de validation",
  "COPIL à arbitrer",
  "COPIL validé",
  "En cours",
  "Rendez-vous fixé",
  "Bon de commande émis",
  "Bon de commande transmis au fournisseur",
  "Répondu",
  "Validé",
  "Validé – consultation lancée",
  "Pour information",
  "Clos",
];
const MOIS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const aujourdhui = () => dayjs().startOf("day");
const jours = (date: string) =>
  dayjs(date.slice(0, 10)).diff(aujourdhui(), "day");
const fdate = (s?: string | null) =>
  s ? dayjs(s.slice(0, 10)).format("DD/MM/YYYY") : "—";
const classeStatut = (s: string) =>
  /Annulé/.test(s)
    ? "st-annule"
    : /traiter/.test(s)
    ? "st-todo"
    : /attente|arbitrer/i.test(s)
      ? "st-wait"
      : /information/.test(s)
        ? "st-info"
        : /Clos|Répondu|Validé/i.test(s)
          ? "st-done"
          : "st-run";
const statutOuvert = (s: string) => !/Clos|information|Annulé/.test(s);
const euros = (v?: number | null) =>
  v === null || v === undefined
    ? "—"
    : v
        .toLocaleString("fr-FR", { style: "currency", currency: "EUR" })
        .replace(/\u202f/g, "\u00a0");
const estAnnulee = (d: Dossier) => !!d.donnees.annulation || /^annul/i.test(d.donnees.statut);
const statutDe = (d: Dossier) => (estAnnulee(d) ? "Annulé" : d.corrections.statut ?? d.donnees.statut);
const SANS_EVENEMENT = "";
/** Filtre « Cycle de vie » : libellés des propositions. Les dossiers archivés ne s'affichent que sur demande. */
const CYCLES: [Cycle, string][] = [
  ["garder", "À garder"],
  ["trier", "À trier"],
  ["archiver", "À archiver"],
  ["eliminer", "À éliminer"],
  ["archive", "Archivés"],
];
const cycleDe = (index: Index, d: Dossier): EtatCycle =>
  index.cycles?.[d.code] ?? { cycle: estAnnulee(d) ? "elimine" : /^clos/i.test(statutDe(d)) ? "archive" : "garder", motif: "" };
const SANS_ANNEE = "sans-date";
const TOUTES = "toutes";
/** OneDrive du chef de service : les pièces jointes de chaque événement sont rangées dans Mes fichiers › Assistant › <dossier>. */
const ONEDRIVE_PERSO = "https://dunkerquegrandlittoral-my.sharepoint.com/personal/david_hagnere_cud_fr";
/** Même règle que le serveur : dossier choisi, sinon nom court de l'événement (« Fonctionnement du service » à part). */
const NON_CLASSES = "03_Non_classes";
const PREFIXE_BRANCHES = "02_Branches/";
/** Groupe d'affichage d'un dossier sans événement rangé dans une branche : « #Logistique ». */
const GROUPE_BRANCHE = "#";
const dossierPiecesJointes = (e: Evenement) => {
  if (e.dossierRangement) return e.dossierRangement;
  if (e.dossierOnedrive) return e.dossierOnedrive;
  const court = e.nom.split(/\s+[–—-]\s+/)[0].replace(/[\\/:*?"<>|#%]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  return /^fonctionnement du service/i.test(court) ? "Fonctionnement du service" : court;
};
const lienPiecesJointes = (dossier: string) =>
  `${ONEDRIVE_PERSO}/_layouts/15/onedrive.aspx?id=${encodeURIComponent(`/personal/david_hagnere_cud_fr/Documents/Assistant/${dossier}`)}`;
/** Lien vers un dossier OneDrive donné par son chemin complet (« Mes fichiers/Assistant/Budget »). */
const lienDossierOneDrive = (chemin: string) =>
  `${ONEDRIVE_PERSO}/_layouts/15/onedrive.aspx?id=${encodeURIComponent(`/personal/david_hagnere_cud_fr/Documents/${chemin.replace(/^Mes fichiers\/?/, "")}`)}`;
const MOTIFS: Record<string, string> = {
  consigne: "classé par votre consigne",
  fil: "même conversation",
  expediteur: "expéditeur connu du dossier",
  evenement: "événement cité dans le mail",
  nouveau: "nouveau dossier, à classer",
  analyse: "classé par l'analyse",
  manuel: "déplacé à la main",
};
const recent = (f: Fiche) =>
  !!f.dernier_mail &&
  dayjs().diff(dayjs(f.dernier_mail.replace(" ", "T")), "hour") < 48;
const ko = (o: number) =>
  o >= 1_048_576
    ? `${(o / 1_048_576).toFixed(1).replace(".", ",")} Mo`
    : `${Math.max(1, Math.round(o / 1024))} Ko`;
const prochaineEcheance = (f: Fiche) =>
  (f.echeances ?? [])
    .filter((e) => e.date && jours(e.date) >= 0)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0];
const delai = (date: string) => {
  const n = jours(date);
  return n < 0 ? `J+${-n}` : `J-${n}`;
};

type Vue =
  "dossiers" | "echeances" | "budget" | "mails" | "annuaire" | "projets";
const ONGLETS: [Vue, string][] = [
  ["dossiers", "Dossiers"],
  ["echeances", "Échéances"],
  ["budget", "Suivi budgétaire"],
  ["mails", "Registre des mails"],
  ["annuaire", "Annuaire prestataires"],
  ["projets", "Rattachement aux projets"],
];

/**
 * Onglet Assistant (super-administrateur). Reprend la présentation de l'application d'origine de l'assistant
 * de messagerie, avec en plus le lien aux projets : rattachement, création, échéances et actions versées au
 * rétroplanning. Les statuts corrigés et les notes sont enregistrés sur le serveur.
 */
/**
 * Récepteur de la reprise en masse : la page Outlook ouverte depuis ici envoie ses lots par message,
 * le récepteur les dépose et renvoie le dossier Outlook où ranger chaque mail.
 */
const ORIGINES_OUTLOOK = ["https://outlook.cloud.microsoft", "https://outlook.office.com", "https://outlook.office365.com"];
/** OneDrive professionnel : la copie de l'index (99_Index) y est déposée depuis l'onglet OneDrive. */
const ORIGINE_ONEDRIVE = "https://dunkerquegrandlittoral-my.sharepoint.com";
function ReceptionOutlook() {
  const [compte, setCompte] = useState({ lots: 0, mails: 0, nouveaux: 0, dossiers: 0, erreurs: 0 });
  const [dernier, setDernier] = useState("");
  const [fenetre, setFenetre] = useState<Window | null>(null);
  useEffect(() => {
    const ecoute = async (e: MessageEvent) => {
      const repondre = (r: unknown) => (e.source as Window | null)?.postMessage({ dk: "reponse", id: e.data.id, ...(r as object) }, e.origin);
      // Copie de l'index pour OneDrive → Assistant → 99_Index : l'onglet OneDrive la demande, puis signale le dépôt.
      if (e.origin === ORIGINE_ONEDRIVE && e.data && ["index", "indexDepose"].includes(e.data.dk)) {
        try {
          if (e.data.dk === "indexDepose") {
            await api.post("/assistant/index-export/depose", { chemin: String(e.data.chemin ?? "") });
            repondre({ ok: true });
          } else {
            const lire = async (f: string) => {
              const r = await fetch(`/api/assistant/index-export/${f}`, { credentials: "same-origin" });
              if (!r.ok) throw new Error(`${f} : erreur ${r.status}`);
              return r.text();
            };
            repondre({ ok: true, fichiers: { "donnees.json": await lire("donnees.json"), "registre_mails.csv": await lire("registre_mails.csv") } });
          }
          setDernier(new Date().toLocaleTimeString("fr-FR"));
        } catch (err) {
          setCompte((c) => ({ ...c, erreurs: c.erreurs + 1 }));
          repondre({ ok: false, erreur: (err as Error).message });
        }
        return;
      }
      if (!ORIGINES_OUTLOOK.includes(e.origin) || !e.data || !["lot", "corps", "depot"].includes(e.data.dk)) return;
      if (e.data.dk === "depot") {
        // Lecture détaillée : conversations lues dans Outlook avec leur analyse ; la réponse donne, pour chacune,
        // le dossier et le dossier Outlook où la ranger.
        try {
          const r = await api.post<{
            resultats: { dossier: string | null; dossierOutlook: string; dossierOnedrive: string; nouveaux: number; doublons: number }[];
          }>("/assistant/outlook/depot", { conversations: e.data.conversations });
          const nouveaux = r.resultats.reduce((n, x) => n + x.nouveaux, 0);
          setCompte((c) => ({ ...c, lots: c.lots + 1, mails: c.mails + e.data.conversations.length, nouveaux: c.nouveaux + nouveaux }));
          setDernier(new Date().toLocaleTimeString("fr-FR"));
          repondre({ ok: true, resultats: r.resultats });
        } catch (err) {
          setCompte((c) => ({ ...c, erreurs: c.erreurs + 1 }));
          repondre({ ok: false, erreur: (err as Error).message });
        }
        return;
      }
      if (e.data.dk === "corps") {
        // Relecture : texte complet d'un mail déjà déposé.
        try {
          const r = await api.post<{ ok: boolean; trouves: number; maj: number }>("/assistant/outlook/corps", {
            objet: e.data.objet,
            date: e.data.date,
            corps: e.data.corps,
          });
          setCompte((c) => ({ ...c, mails: c.mails + 1, nouveaux: c.nouveaux + (r.maj ?? 0) }));
          setDernier(new Date().toLocaleTimeString("fr-FR"));
          repondre({ ok: true, trouves: r.trouves, maj: r.maj });
        } catch (err) {
          setCompte((c) => ({ ...c, erreurs: c.erreurs + 1 }));
          repondre({ ok: false, erreur: (err as Error).message });
        }
        return;
      }
      try {
        const r = await api.post<{
          resultats: { dossier: string | null; dossierOutlook: string; nouveaux: number }[];
          bilan: { nouveaux: number; dossiersCrees: number };
        }>("/assistant/outlook/depot-brut", { conversations: e.data.conversations });
        setCompte((c) => ({
          ...c,
          lots: c.lots + 1,
          mails: c.mails + e.data.conversations.length,
          nouveaux: c.nouveaux + r.bilan.nouveaux,
          dossiers: c.dossiers + r.bilan.dossiersCrees,
        }));
        setDernier(new Date().toLocaleTimeString("fr-FR"));
        repondre({ ok: true, resultats: r.resultats });
      } catch (err) {
        setCompte((c) => ({ ...c, erreurs: c.erreurs + 1 }));
        repondre({ ok: false, erreur: (err as Error).message });
      }
    };
    window.addEventListener("message", ecoute);
    return () => window.removeEventListener("message", ecoute);
  }, []);
  return (
    <div className="asst" style={{ padding: 24, maxWidth: 640 }}>
      <style>{CSS}</style>
      <h2>Reprise de l'historique</h2>
      <p className="muted">
        Laisser cet onglet ouvert pendant la reprise. Les mails sont classés automatiquement et marqués « brut »
        jusqu'à leur lecture détaillée.
      </p>
      <p>
        <button
          className="btn"
          onClick={() => setFenetre(window.open("https://outlook.cloud.microsoft/mail/", "dk-reprise"))}
        >
          {fenetre ? "Rouvrir la messagerie" : "Ouvrir la messagerie"}
        </button>
      </p>
      <p>
        {compte.lots} lot(s) reçu(s) · {compte.mails} mail(s) · {compte.nouveaux} nouveau(x) au registre ·{" "}
        {compte.dossiers} dossier(s) ouvert(s){compte.erreurs ? ` · ${compte.erreurs} erreur(s)` : ""}
        {dernier && ` · dernier lot à ${dernier}`}
      </p>
    </div>
  );
}

export default function Assistant() {
  if (new URLSearchParams(window.location.search).get("reception") === "outlook") return <ReceptionOutlook />;
  return <AssistantPrincipal />;
}

function AssistantPrincipal() {
  const navigate = useNavigate();
  const [index, setIndex] = useState<Index | null>(null);
  const [vue, setVue] = useState<Vue>("dossiers");
  const [q, setQ] = useState("");
  const [fMois, setFMois] = useState("");
  const [fEv, setFEv] = useState("");
  const [fBr, setFBr] = useState("");
  const [fSt, setFSt] = useState("");
  const [fVig, setFVig] = useState(false);
  const [fBrut, setFBrut] = useState(false);
  const [fAnn, setFAnn] = useState(false);
  const [fCycle, setFCycle] = useState<"" | Cycle>("");
  const [ordreDuJour, setOrdreDuJour] = useState(false);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [miseAJour, setMiseAJour] = useState(false);
  const [releveEnCours, setReleveEnCours] = useState(false);

  const [annulees, setAnnulees] = useState<Dossier[]>([]);
  // Les fiches annulées sont mises à part : aucune liste, aucun compteur ni bilan n'en tient compte.
  const recevoir = (r: Index) => {
    setAnnulees(r.dossiers.filter(estAnnulee));
    setIndex({ ...r, dossiers: r.dossiers.filter((d) => !estAnnulee(d)) });
  };
  const charger = () => api.get<Index>("/assistant/index").then(recevoir);
  // Tant qu'une mise à jour est en cours, l'état est relu toutes les 20 secondes : le bouton s'arrête de
  // tourner dès que le bilan arrive ou que la demande est annulée (depuis un autre onglet ou un autre poste).
  // Pendant une mise à jour, l'avancement est relu toutes les 5 secondes (réglages seulement, requête légère) ;
  // les dossiers sont rechargés quand elle se termine.
  const [suivi, setSuivi] = useState<ReglagesOutlook | null>(null);
  const oCourant = suivi ?? index?.releve.outlook ?? null;
  const enCours = !!oCourant && demandeEnCours(oCourant);
  useEffect(() => {
    if (!enCours) return;
    const minuterie = window.setInterval(() => {
      api
        .get<{ reglages: ReglagesOutlook }>("/assistant/outlook/reglages")
        .then((r) => {
          setSuivi(r.reglages);
          if (!demandeEnCours(r.reglages)) {
            setSuivi(null);
            charger();
          }
        })
        .catch(() => undefined);
    }, 5_000);
    return () => window.clearInterval(minuterie);
  }, [enCours]);
  const [parametres, setParametres] = useSearchParams();
  useEffect(() => {
    // Lien depuis l'accueil ou une fiche projet : /admin/assistant?dossier=D12
    const d = parametres.get("dossier");
    if (d) {
      setOuvert(d);
      parametres.delete("dossier");
      setParametres(parametres, { replace: true });
    }
    charger();
  }, []);

  const [bilan, setBilan] = useState<string | null>(null);
  const mailParNumero = useMemo(
    () => new Map((index?.mails ?? []).map((m) => [m.numero, m])),
    [index],
  );
  const branches = useMemo(
    () => [
      ...new Set(
        [
          ...(index?.branches ?? []),
          ...(index?.dossiers ?? []).map((d) => d.donnees.branche),
        ].filter(Boolean),
      ),
    ],
    [index],
  );
  const mois = useMemo(
    () =>
      [
        ...new Set(
          (index?.mails ?? [])
            .map((m) => m.date.slice(0, 7))
            .filter((k) => /^\d{4}-\d{2}$/.test(k)),
        ),
      ]
        .sort()
        .reverse(),
    [index],
  );

  const filtres = useMemo(() => {
    if (!index) return [];
    const r = q.trim().toLowerCase();
    return (fAnn ? annulees : index.dossiers).filter((d) => {
      const f = d.donnees;
      const c = cycleDe(index, d).cycle;
      return (
        // Les archives restent hors des listes, sauf si on les demande (cycle « Archivés » ou statut « Clos »).
        (fAnn || (fCycle ? c === fCycle : c !== "archive" || fSt === "Clos")) &&
        (!fMois ||
          (f.mails ?? []).some(
            (n) => mailParNumero.get(n)?.date.slice(0, 7) === fMois,
          )) &&
        (!fEv || f.evenement === fEv) &&
        (!fBr || f.branche === fBr) &&
        (!fSt || statutDe(d) === fSt) &&
        (!fVig || (f.vigilance ?? []).length > 0) &&
        (!fBrut || f.niveau === "brut") &&
        (!r ||
          JSON.stringify(f).toLowerCase().includes(r) ||
          (d.corrections.note ?? "").toLowerCase().includes(r))
      );
    });
  }, [index, annulees, q, fMois, fEv, fBr, fSt, fVig, fBrut, fAnn, fCycle, mailParNumero]);

  if (!index)
    return <div style={{ padding: 24, color: "#5f6b73" }}>Chargement…</div>;

  const ev = (code: string) => index.evenements.find((e) => e.code === code);
  const dernier = index.dernierImport;
  const releve = index.releve;
  const o = suivi ?? releve.outlook;
  // Fraîcheur : dernière lecture d'Outlook, sinon dernier import d'index.
  const reference = releve.derniereLectureOutlook ?? dernier?.createdAt;
  const age = reference
    ? aujourdhui().diff(dayjs(reference).startOf("day"), "day")
    : null;
  const releverMaintenant = async () => {
    setReleveEnCours(true);
    try {
      // La demande est enregistrée ; elle est traitée à « mets à jour l'assistant » dans la session de travail, qui note l'avancement.
      const reponse = await api.post<{ ok: boolean; message?: string }>("/assistant/outlook/demande", {});
      if (await lancer(Promise.resolve(reponse))) await charger();
    } catch (e) {
      await lancer(Promise.reject(e));
    } finally {
      setReleveEnCours(false);
    }
  };
  const ouverts = index.dossiers.filter((d) => statutOuvert(statutDe(d)));
  const aTraiter = index.dossiers.filter((d) => /traiter/.test(statutDe(d)));
  const aArbitrer = index.dossiers.filter((d) => statutDe(d) === STATUT_COPIL);
  const semaine = index.dossiers.flatMap((d) =>
    (d.donnees.echeances ?? []).filter(
      (e) => e.date && jours(e.date) >= 0 && jours(e.date) <= 7,
    ),
  );
  const vigilance = index.dossiers.filter(
    (d) => (d.donnees.vigilance ?? []).length > 0,
  );
  const kpi = (k: "all" | "todo" | "week" | "vig" | "copil" | "sas") => {
    setFSt(k === "todo" ? "À traiter" : k === "copil" ? STATUT_COPIL : "");
    setFVig(k === "vig");
    // Le sas (00_Entrants) : dossiers repris sans analyse, qui attendent avant de rejoindre leur place.
    setFBrut(k === "sas");
    setVue(k === "week" ? "echeances" : "dossiers");
  };
  const dossierOuvert =
    index.dossiers.find((d) => d.code === ouvert) ?? annulees.find((d) => d.code === ouvert) ?? null;
  const nbCorrections = index.dossiers.filter(
    (d) => d.corrections.statut || d.corrections.note,
  ).length;
  const sansProjet = index.evenements.filter((e) => !e.projetId).length;
  const nbBruts = index.dossiers.filter((d) => d.donnees.niveau === "brut").length;
  const parCycle = new Map<Cycle, number>();
  index.dossiers.forEach((d) => {
    const c = cycleDe(index, d).cycle;
    parCycle.set(c, (parCycle.get(c) ?? 0) + 1);
  });
  const lot = async (codes: string[], action: ActionLot, motif?: string) => {
    const ok = await lancer(api.post("/assistant/dossiers/lot", { codes, action, motif }));
    if (ok) await charger();
    return ok;
  };

  const exporterCorrections = () => {
    window.location.href = "/api/assistant/corrections/export";
  };

  return (
    <div className="asst">
      <style>{CSS}</style>
      <header>
        <div>
          <h1>Service événementiel – Gestion des dossiers</h1>
          <div className="sub">
            {releve.derniereLectureOutlook
              ? `Dernière mise à jour le ${dayjs(releve.derniereLectureOutlook).format("DD/MM/YYYY à HH:mm")}`
              : dernier
                ? `${dernier.periode} · dernière mise à jour le ${dayjs(dernier.createdAt).format("DD/MM/YYYY à HH:mm")}`
                : "Aucune mise à jour pour l’instant"}
            {demandeEnCours(o)
              ? ` · mise à jour en cours depuis ${dayjs(o.demandeLe).format("HH:mm")}`
              : ""}
            {demandeOubliee(o)
              ? " · la dernière mise à jour lancée n’a pas abouti"
              : ""}{" "}
            ·{" "}
            <button className="lien clair" onClick={() => setMiseAJour(true)}>
              état et réglages
            </button>
          </div>
        </div>
        <div className="kpis">
          <div className="kpi" onClick={() => kpi("all")}>
            <b>{ouverts.length}</b>
            <span>dossiers ouverts</span>
          </div>
          <div className="kpi alert" onClick={() => kpi("todo")}>
            <b>{aTraiter.length}</b>
            <span>à traiter</span>
          </div>
          <div className="kpi" onClick={() => kpi("week")}>
            <b>{semaine.length}</b>
            <span>échéances à 7 jours</span>
          </div>
          <div className="kpi" onClick={() => kpi("vig")}>
            <b>{vigilance.length}</b>
            <span>points de vigilance</span>
          </div>
          <div
            className="kpi copil"
            onClick={() => kpi("copil")}
            title="Dossiers au statut « COPIL à arbitrer » : cliquez pour les afficher et préparer l'ordre du jour"
          >
            <b>{aArbitrer.length}</b>
            <span>à arbitrer en COPIL</span>
          </div>
          <div
            className={`kpi sas${nbBruts ? "" : " vide"}`}
            onClick={() => kpi("sas")}
            title="Dossiers repris sans analyse, rangés dans 00_Entrants : une fois analysés, ils rejoignent leur événement, leur branche ou les non classés. Cliquez pour les afficher."
          >
            <b>{nbBruts}</b>
            <span>dans le sas</span>
          </div>
          <button
            className="maj"
            onClick={releverMaintenant}
            disabled={releveEnCours || demandeEnCours(o)}
          >
            <SyncOutlined spin={releveEnCours || demandeEnCours(o)} />{" "}
            {demandeEnCours(o)
              ? "Mise à jour en cours…"
              : "Mettre à jour maintenant"}
          </button>
        </div>
      </header>
      {o.progression && (demandeEnCours(o) || dayjs().diff(dayjs(o.progression.maj), "minute") < 15) && (
        <BandeauProgression
          p={o.progression}
          actif={demandeEnCours(o)}
          annuler={async () => {
            if (await lancer(api.delete("/assistant/outlook/demande"))) {
              setSuivi(null);
              charger();
            }
          }}
        />
      )}
      {age !== null && age > index.joursAvantAlerte && (
        <div className="stale">
          Dernière mise à jour il y a {age} jours : les dossiers ne sont
          peut-être plus à jour. Vérifiez que le poste du chef de service est
          allumé, avec Chrome ouvert, ou cliquez sur « Mettre à jour l'assistant
          ».
        </div>
      )}
      <nav>
        {ONGLETS.map(([v, l]) => (
          <button
            key={v}
            className={vue === v ? "on" : ""}
            onClick={() => setVue(v)}
          >
            {l}
            {v === "projets" && sansProjet ? ` (${sansProjet})` : ""}
          </button>
        ))}
      </nav>
      {vue !== "projets" && (
        <div className="filters">
          <input
            type="search"
            placeholder="Rechercher (titre, contact, mot-clé…)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select value={fMois} onChange={(e) => setFMois(e.target.value)}>
            <option value="">{MAJ("Tous les mois")}</option>
            {mois.map((k) => (
              <option key={k} value={k}>
                {MAJ(`${MOIS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`)}
              </option>
            ))}
          </select>
          <select value={fEv} onChange={(e) => setFEv(e.target.value)}>
            <option value="">{MAJ("Tous les événements")}</option>
            {parNom(index.evenements).map((e) => (
              <option key={e.code} value={e.code}>
                {MAJ(e.nom)}
              </option>
            ))}
          </select>
          <select value={fBr} onChange={(e) => setFBr(e.target.value)}>
            <option value="">{MAJ("Toutes les branches")}</option>
            {branches.map((b) => (
              <option key={b} value={b}>
                {MAJ(b)}
              </option>
            ))}
          </select>
          <select value={fSt} onChange={(e) => setFSt(e.target.value)}>
            <option value="">{MAJ("Tous les statuts")}</option>
            {STATUTS.map((s) => (
              <option key={s} value={s}>
                {MAJ(s)}
              </option>
            ))}
          </select>
          <select
            value={fCycle}
            onChange={(e) => setFCycle(e.target.value as "" | Cycle)}
            title="Proposition de tri : garder, archiver, éliminer, ou à trier à la main"
          >
            <option value="">{MAJ("Cycle de vie : tous (hors archives)")}</option>
            {CYCLES.map(([c, l]) => (
              <option key={c} value={c}>
                {MAJ(`${l} (${parCycle.get(c) ?? 0})`)}
              </option>
            ))}
          </select>
          <label className="row muted">
            <input
              type="checkbox"
              checked={fVig}
              onChange={(e) => setFVig(e.target.checked)}
            />{" "}
            Avec point de vigilance
          </label>
          {nbBruts > 0 && (
            <label
              className="row muted"
              title="Dossiers repris en masse : classés automatiquement, à relire en détail"
            >
              <input
                type="checkbox"
                checked={fBrut}
                onChange={(e) => setFBrut(e.target.checked)}
              />{" "}
              À analyser ({nbBruts})
            </label>
          )}
          {annulees.length > 0 && (
            <label className="row muted" title="Fiches retirées des listes ; elles peuvent être rétablies">
              <input type="checkbox" checked={fAnn} onChange={(e) => setFAnn(e.target.checked)} /> Fiches
              annulées ({annulees.length})
            </label>
          )}
          <span style={{ marginLeft: "auto" }} />
          {fSt === STATUT_COPIL && aArbitrer.length > 0 && (
            <button className="btn primaire" onClick={() => setOrdreDuJour(true)}>
              Ordre du jour COPIL ({aArbitrer.length})
            </button>
          )}
          <OrdreDuJourCopil
            ouvert={ordreDuJour}
            fermer={() => setOrdreDuJour(false)}
            dossiers={aArbitrer}
            evenements={index.evenements}
          />
          <button
            className="btn"
            onClick={exporterCorrections}
            title="Vos statuts et notes, dans un fichier à transmettre à l'assistant"
          >
            Exporter mes corrections{nbCorrections ? ` (${nbCorrections})` : ""}
          </button>
        </div>
      )}
      <main>
        {vue === "dossiers" && (
          <VueDossiers dossiers={filtres} index={index} ouvrir={setOuvert} lot={lot} cycle={fAnn ? "elimine" : fCycle} />
        )}
        {vue === "echeances" && (
          <VueEcheances dossiers={filtres} ev={ev} ouvrir={setOuvert} />
        )}
        {vue === "budget" && (
          <VueBudget dossiers={filtres} ev={ev} ouvrir={setOuvert} />
        )}
        {vue === "mails" && (
          <VueMails
            dossiers={filtres}
            mails={index.mails}
            ev={ev}
            ouvrir={setOuvert}
            recharger={charger}
          />
        )}
        {vue === "annuaire" && (
          <VueAnnuaire
            dossiers={filtres}
            prestataires={index.prestataires}
            q={q}
            ev={ev}
            ouvrir={setOuvert}
          />
        )}
        {vue === "projets" && (
          <VueProjets
            index={index}
            recharger={charger}
            ouvrirProjet={(id) => navigate(`/projets/${id}`)}
            ouvrirBilan={setBilan}
          />
        )}
      </main>
      <footer>
        {index.dossiers.length} dossiers, {index.mails.length} mails au
        registre. Une consigne écrite au-dessus d'un mail (« #feerique
        #logistique », « #D12 », « #urgent ») force son classement. Statuts et
        notes sont enregistrés dans l'application.
      </footer>
      <FicheDossier
        dossier={dossierOuvert}
        evenement={
          dossierOuvert ? ev(dossierOuvert.donnees.evenement) : undefined
        }
        mails={(dossierOuvert?.donnees.mails ?? [])
          .map((n) => mailParNumero.get(n))
          .filter((m): m is Mail => !!m)}
        index={index}
        fermer={() => setOuvert(null)}
        recharger={charger}
        ouvrirProjet={(id) => navigate(`/projets/${id}`)}
      />
      <BilanEvenement
        evenement={
          bilan
            ? (index.evenements.find((e) => e.code === bilan) ?? null)
            : null
        }
        index={index}
        fermer={() => setBilan(null)}
        ouvrirDossier={(c) => {
          setBilan(null);
          setOuvert(c);
        }}
      />
      <PanneauMiseAJour
        ouvert={miseAJour}
        fermer={() => setMiseAJour(false)}
        releve={releve}
        relever={releverMaintenant}
        releveEnCours={releveEnCours}
        dernier={dernier}
        nbCorrections={nbCorrections}
        exporter={exporterCorrections}
        apres={() => {
          setMiseAJour(false);
          charger();
        }}
      />
    </div>
  );
}

// --- Vues ----------------------------------------------------------------------------------------

function Carte({
  d,
  ouvrir,
  cycle,
  coche,
  basculer,
}: {
  d: Dossier;
  ouvrir: (c: string) => void;
  cycle?: EtatCycle;
  coche?: boolean;
  basculer?: (c: string) => void;
}) {
  const f = d.donnees;
  const s = statutDe(d);
  const n = prochaineEcheance(f);
  const nbMails = (f.mails ?? []).length;
  const nbTaches = Object.keys(d.converties).length;
  return (
    <div className={`card p-${f.priorite}${coche ? " coche" : ""}`} onClick={() => ouvrir(d.code)}>
      <div className="meta">
        {basculer && (
          <input
            type="checkbox"
            className="case"
            checked={!!coche}
            onClick={(e) => e.stopPropagation()}
            onChange={() => basculer(d.code)}
            title="Cocher pour une action groupée"
          />
        )}
        <span className="tag">{f.branche || "Branche à préciser"}</span>
        <span className={`tag st ${classeStatut(s)}`}>{s}</span>
        <span>
          {d.code} · {nbMails} mail{nbMails > 1 ? "s" : ""}
        </span>
        {nbTaches > 0 && (
          <span className="tag st-done">{nbTaches} au rétroplanning</span>
        )}
        {recent(f) && <span className="tag neuf">nouveau mail</span>}
        {f.niveau === "brut" && (
          <span className="tag brut" title="Repris en masse, classé automatiquement, pas encore lu en détail">
            brut
          </span>
        )}
        {cycle && cycle.cycle !== "garder" && cycle.cycle !== "elimine" && (
          <span className={`tag cy-${cycle.cycle}`} title={cycle.motif}>
            {CYCLES.find(([c]) => c === cycle.cycle)?.[1]}
          </span>
        )}
      </div>
      <h3>{f.titre}</h3>
      <div className="meta">{f.demandeur}</div>
      {n?.date && (
        <div className="next">
          <b>{fdate(n.date)}</b> ({delai(n.date)}) – {n.libelle}
        </div>
      )}
      {(f.vigilance ?? []).length > 0 && (
        <div className="warn">⚠ {f.vigilance![0]}</div>
      )}
      {d.corrections.note && (
        <div className="note-carte">✎ {d.corrections.note}</div>
      )}
      {!d.corrections.note && (f.remarques ?? []).length > 0 && (
        <div className="note-carte">
          ✎ {f.remarques![f.remarques!.length - 1]}
        </div>
      )}
    </div>
  );
}

function VueDossiers({
  dossiers,
  index,
  ouvrir,
  lot,
  cycle,
}: {
  dossiers: Dossier[];
  index: Index;
  ouvrir: (c: string) => void;
  lot: (codes: string[], action: ActionLot, motif?: string) => Promise<boolean>;
  /** Cycle affiché par le filtre (vide : tous hors archives ; « elimine » : fiches annulées). */
  cycle: "" | Cycle;
}) {
  const [choisis, setChoisis] = useState<Set<string>>(new Set());
  const basculer = (code: string) =>
    setChoisis((c) => {
      const n = new Set(c);
      if (n.has(code)) n.delete(code);
      else n.add(code);
      return n;
    });
  const cocher = (codes: string[], oui = true) =>
    setChoisis((c) => {
      const n = new Set(c);
      codes.forEach((k) => (oui ? n.add(k) : n.delete(k)));
      return n;
    });
  // Année de rangement : date de l'événement, sinon année écrite dans son nom ou son code (« … 2025 », « DFM27 »),
  // sinon (rubriques sans date, dossiers sans événement) année du dernier mail du dossier.
  const anneeDe = useMemo(() => {
    const dates = new Map((index.mails ?? []).map((m) => [m.numero, m.date]));
    const parEvenement = new Map(
      index.evenements.map((e) => {
        const nom = e.nom.match(/\b(20\d{2})\b/)?.[1];
        const code = e.code.match(/(?:^|[A-Z])(\d{2})$/)?.[1];
        return [e.code, e.dateJour?.slice(0, 4) || nom || (code ? `20${code}` : "")] as const;
      }),
    );
    return (d: Dossier) => {
      const a = parEvenement.get(d.donnees.evenement);
      if (a) return a;
      const derniere = (d.donnees.mails ?? [])
        .map((n) => dates.get(n) ?? "")
        .concat(d.donnees.dernier_mail ?? "")
        .filter((x) => /^\d{4}/.test(x))
        .sort()
        .pop();
      return derniere?.slice(0, 4) ?? SANS_ANNEE;
    };
  }, [index]);
  const annees = useMemo(() => {
    const n = new Map<string, number>();
    dossiers.forEach((d) => n.set(anneeDe(d), (n.get(anneeDe(d)) ?? 0) + 1));
    return n;
  }, [dossiers, anneeDe]);
  const enCours = String(aujourdhui().year());
  const [annee, setAnnee] = useState<string>(enCours);
  // L'année choisie n'a plus de dossier (filtres) : on montre la plus proche de l'année en cours qui en a.
  const listeAnnees = [...annees.keys()].filter((a) => a !== SANS_ANNEE).sort();
  const choisie =
    annee === TOUTES || annees.has(annee)
      ? annee
      : (listeAnnees.find((a) => a >= enCours) ?? listeAnnees[listeAnnees.length - 1] ?? (annees.has(SANS_ANNEE) ? SANS_ANNEE : TOUTES));
  const visibles = choisie === TOUTES ? dossiers : dossiers.filter((d) => anneeDe(d) === choisie);
  // Seuls les dossiers cochés encore affichés comptent (un filtre a pu en masquer).
  const selection = visibles.filter((d) => choisis.has(d.code));
  const codesSel = selection.map((d) => d.code);
  const nbSel = selection.length;
  const s = nbSel > 1 ? "s" : "";
  const agir = async (action: ActionLot, motif: string) => {
    if (await lot(codesSel, action, motif)) setChoisis(new Set());
  };
  const tousCoches = visibles.length > 0 && nbSel === visibles.length;
  const actions = (
    <div className="lot">
      <label className="row">
        <input type="checkbox" checked={tousCoches} onChange={() => cocher(visibles.map((d) => d.code), !tousCoches)} />{" "}
        {nbSel ? `${nbSel} dossier${s} coché${s}` : `Tout cocher (${visibles.length})`}
      </label>
      {nbSel === 0 ? (
        <span className="muted petit">
          {cycle === "archiver"
            ? "Dossiers proposés aux archives : cochez-les puis « Archiver »."
            : cycle === "eliminer"
              ? "Notifications et données RH proposées à l'élimination : vérifiez, cochez, puis « Éliminer »."
              : "Cochez des dossiers pour les archiver, les éliminer ou les rouvrir en une fois."}
        </span>
      ) : (
        <>
          {cycle !== "archive" && cycle !== "elimine" && (
            <Popconfirm
              title={`Archiver ${nbSel} dossier${s} ?`}
              description="Ils passent en « Clos » et quittent les listes. Un nouveau mail les rouvre ; « Rouvrir » aussi."
              okText="Archiver"
              cancelText="Annuler"
              onConfirm={() => agir("clore", "Archivé en lot")}
            >
              <Button size="small" type="primary">
                Archiver
              </Button>
            </Popconfirm>
          )}
          {cycle !== "elimine" && (
            <Popconfirm
              title={`Éliminer ${nbSel} dossier${s} ?`}
              description="Les fiches sont annulées : elles sortent des listes et des compteurs, mais restent consultables et peuvent être rétablies."
              okText="Éliminer"
              cancelText="Annuler"
              okButtonProps={{ danger: true }}
              onConfirm={() => agir("annuler", "Éliminé en lot")}
            >
              <Button size="small" danger>
                Éliminer
              </Button>
            </Popconfirm>
          )}
          {cycle === "archive" && (
            <Button size="small" onClick={() => agir("rouvrir", "")}>
              Rouvrir
            </Button>
          )}
          {cycle === "elimine" && (
            <Button size="small" onClick={() => agir("retablir", "")}>
              Rétablir
            </Button>
          )}
          <button className="lien" onClick={() => setChoisis(new Set())}>
            tout décocher
          </button>
        </>
      )}
    </div>
  );
  const barre = (
    <>
    {actions}
    <div className="annees">
      {[...listeAnnees, ...(annees.has(SANS_ANNEE) ? [SANS_ANNEE] : []), TOUTES].map((a) => (
        <button key={a} className={choisie === a ? "on" : ""} onClick={() => setAnnee(a)}>
          {a === TOUTES ? "Toutes" : a === SANS_ANNEE ? "Sans date" : a}
          <span>{a === TOUTES ? [...annees.values()].reduce((x, y) => x + y, 0) : annees.get(a)}</span>
        </button>
      ))}
    </div>
    </>
  );
  if (!visibles.length)
    return (
      <>
        {barre}
        <div className="empty">Aucun dossier ne correspond aux filtres.</div>
      </>
    );
  // Comme l'assistant d'origine : événements, puis dossiers hors événement par branche (02_Branches), puis à classer.
  const groupeDe = (d: Dossier) => {
    if (d.donnees.evenement) return d.donnees.evenement;
    const chemin = index.rangement?.dossiers[d.code] ?? "";
    return chemin.startsWith(PREFIXE_BRANCHES) ? GROUPE_BRANCHE + chemin.slice(PREFIXE_BRANCHES.length) : SANS_EVENEMENT;
  };
  const parEv = new Map<string, Dossier[]>();
  visibles.forEach((d) =>
    parEv.set(groupeDe(d), [...(parEv.get(groupeDe(d)) ?? []), d]),
  );
  // Événements à venir d'abord (du plus proche au plus lointain), puis sans date, puis passés.
  const rang = (e: Evenement) =>
    !e.dateJour ? 1 : jours(e.dateJour) >= 0 ? 0 : 2;
  const tries = [...index.evenements].sort(
    (a, b) =>
      rang(a) - rang(b) ||
      (rang(a) === 2 ? -1 : 1) *
        (a.dateJour ?? "").localeCompare(b.dateJour ?? ""),
  );
  const ordre = [
    SANS_EVENEMENT,
    ...tries.map((e) => e.code),
    ...[...parEv.keys()].filter(
      (k) =>
        k !== SANS_EVENEMENT && !k.startsWith(GROUPE_BRANCHE) && !index.evenements.some((e) => e.code === k),
    ),
    ...[...parEv.keys()].filter((k) => k.startsWith(GROUPE_BRANCHE)).sort((a, b) => a.localeCompare(b, "fr")),
  ];
  return (
    <>
      {barre}
      {ordre
        .filter((code) => parEv.has(code))
        .map((code) => {
          const e = index.evenements.find((x) => x.code === code);
          const items = parEv
            .get(code)!
            .sort(
              (a, b) =>
                (a.donnees.priorite === "Haute" ? 0 : 1) -
                (b.donnees.priorite === "Haute" ? 0 : 1),
            );
          return (
            <div key={code}>
              <div
                className={`group${code === SANS_EVENEMENT ? " a-classer" : ""}`}
              >
                <h2>
                  {code === SANS_EVENEMENT
                    ? "À classer – sans événement"
                    : code.startsWith(GROUPE_BRANCHE)
                      ? `Hors événement – ${code.slice(GROUPE_BRANCHE.length)}`
                      : (e?.nom ?? code)}
                </h2>
                <small>
                  {e?.dateJour ? fdate(e.dateJour) : ""}
                  {e?.lieu ? ` · ${e.lieu}` : ""} · {items.length} dossier
                  {items.length > 1 ? "s" : ""}
                  {e?.projetTitre ? ` · projet : ${e.projetTitre}` : ""}
                  {" · "}
                  <a
                    className="lien-pj"
                    href={lienPiecesJointes(
                      e
                        ? dossierPiecesJointes(e)
                        : code.startsWith(GROUPE_BRANCHE)
                          ? PREFIXE_BRANCHES + code.slice(GROUPE_BRANCHE.length)
                          : NON_CLASSES,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    title="Ouvrir le dossier OneDrive des pièces jointes de cet événement"
                  >
                    📂 Pièces jointes
                  </a>
                  {" · "}
                  <button
                    className="lien"
                    onClick={() => cocher(items.map((d) => d.code), !items.every((d) => choisis.has(d.code)))}
                  >
                    {items.every((d) => choisis.has(d.code)) ? "décocher le groupe" : "cocher le groupe"}
                  </button>
                </small>
              </div>
              <div className="grid">
                {items.map((d) => (
                  <Carte
                    key={d.code}
                    d={d}
                    ouvrir={ouvrir}
                    cycle={cycleDe(index, d)}
                    coche={choisis.has(d.code)}
                    basculer={basculer}
                  />
                ))}
              </div>
            </div>
          );
        })}
    </>
  );
}

function VueEcheances({
  dossiers,
  ev,
  ouvrir,
}: {
  dossiers: Dossier[];
  ev: (c: string) => Evenement | undefined;
  ouvrir: (c: string) => void;
}) {
  const lignes = dossiers
    .flatMap((d) =>
      (d.donnees.echeances ?? [])
        .filter((e) => e.date)
        .map((e) => ({ ...e, d })),
    )
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  if (!lignes.length) return <div className="empty">Aucune échéance.</div>;
  return (
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Délai</th>
          <th>Échéance</th>
          <th>Dossier</th>
          <th>Événement</th>
          <th>Statut</th>
        </tr>
      </thead>
      <tbody>
        {lignes.map((r, i) => {
          const n = jours(r.date!);
          const s = statutDe(r.d);
          return (
            <tr
              key={i}
              className={`click ${n < 0 ? "late" : n <= 7 ? "soon" : ""}`}
              onClick={() => ouvrir(r.d.code)}
            >
              <td>{fdate(r.date)}</td>
              <td>{n < 0 ? "passée" : n === 0 ? "aujourd'hui" : `J-${n}`}</td>
              <td>{r.libelle}</td>
              <td>{r.d.donnees.titre}</td>
              <td>{ev(r.d.donnees.evenement)?.nom ?? r.d.donnees.evenement}</td>
              <td>
                <span className={`tag ${classeStatut(s)}`}>{s}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

type LigneBudgetDossier = LigneBudget & { d: Dossier };

function VueBudget({
  dossiers,
  ev,
  ouvrir,
}: {
  dossiers: Dossier[];
  ev: (c: string) => Evenement | undefined;
  ouvrir: (c: string) => void;
}) {
  const lignes: LigneBudgetDossier[] = dossiers.flatMap((d) =>
    (d.donnees.budget ?? []).map((b) => ({ ...b, d })),
  );
  const lus = lignes.filter((r) => typeof r.montant_ttc === "number");
  const somme = (arr: LigneBudgetDossier[]) =>
    arr.reduce((a, r) => a + (r.montant_ttc ?? 0), 0);
  const grouper = (
    cle: (r: LigneBudgetDossier) => string,
  ): [string, LigneBudgetDossier[]][] => {
    const m = new Map<string, LigneBudgetDossier[]>();
    lignes.forEach((r) => m.set(cle(r), [...(m.get(cle(r)) ?? []), r]));
    return [...m.entries()];
  };
  const tableauCumul = (
    titre: string,
    colonne: string,
    entrees: [string, LigneBudgetDossier[]][],
  ) => (
    <>
      <h3 className="h3">{titre}</h3>
      <table>
        <thead>
          <tr>
            <th>{colonne}</th>
            <th>Documents</th>
            <th>Montant lu (TTC)</th>
          </tr>
        </thead>
        <tbody>
          {entrees.length ? (
            entrees.map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{v.length}</td>
                <td>{euros(somme(v))}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={3} className="empty">
                —
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
  return (
    <>
      <div className="note">
        Le cumul ne compte que les montants effectivement lus.{" "}
        {lignes.length - lus.length} document(s) sur {lignes.length} restent à
        lire (pièce jointe non encore consultée ou montant absent du mail).
      </div>
      <div className="totals">
        <div className="tot">
          <b>{euros(somme(lus))}</b>Total lu (TTC)
        </div>
        <div className="tot">
          <b>{lignes.length}</b>documents financiers détectés
        </div>
        <div className="tot">
          <b>{lignes.filter((r) => /commande/i.test(r.type ?? "")).length}</b>
          bon(s) de commande
        </div>
      </div>
      {tableauCumul(
        "Cumul par événement",
        "Événement",
        grouper((r) => ev(r.d.donnees.evenement)?.nom ?? r.d.donnees.evenement),
      )}
      {tableauCumul(
        "Cumul par branche",
        "Branche",
        grouper((r) => r.d.donnees.branche),
      )}
      <h3 className="h3">Détail des documents</h3>
      <table>
        <thead>
          <tr>
            <th>Type</th>
            <th>Référence</th>
            <th>Fournisseur</th>
            <th>Dossier</th>
            <th>Montant TTC</th>
            <th>Lecture</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((r, i) => (
            <tr key={i} className="click" onClick={() => ouvrir(r.d.code)}>
              <td>{r.type}</td>
              <td>{r.reference}</td>
              <td>{r.fournisseur}</td>
              <td>{r.d.donnees.titre}</td>
              <td>{euros(r.montant_ttc)}</td>
              <td>{r.statut_lecture}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function VueMails({
  dossiers,
  mails,
  ev,
  ouvrir,
  recharger,
}: {
  dossiers: Dossier[];
  mails: Mail[];
  ev: (c: string) => Evenement | undefined;
  ouvrir: (c: string) => void;
  recharger: () => Promise<unknown>;
}) {
  const [choisis, setChoisis] = useState<Set<string>>(new Set());
  const parCode = new Map(dossiers.map((d) => [d.code, d]));
  const lignes = mails
    .filter((m) => parCode.has(m.dossierCode))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!lignes.length) return <div className="empty">Aucun mail.</div>;
  const basculer = (id: string) =>
    setChoisis((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const tous = lignes.every((m) => choisis.has(m._id));
  const supprimer = async () => {
    if (
      await lancer(
        api.post("/assistant/mails/supprimer", { ids: [...choisis] }),
      )
    ) {
      setChoisis(new Set());
      recharger();
    }
  };
  return (
    <>
      <div className="row" style={{ margin: "4px 0 10px", minHeight: 32 }}>
        {choisis.size > 0 ? (
          <>
            <span>
              {choisis.size} mail{choisis.size > 1 ? "s" : ""} sélectionné
              {choisis.size > 1 ? "s" : ""}
            </span>
            <Popconfirm
              title="Supprimer ces mails du registre ?"
              description="Ils ne reviendront pas, même transférés à nouveau. Un dossier ouvert automatiquement qui n'a plus de mail est retiré."
              okText="Supprimer"
              cancelText="Annuler"
              okButtonProps={{ danger: true }}
              onConfirm={supprimer}
            >
              <Button danger size="small">
                Supprimer la sélection
              </Button>
            </Popconfirm>
            <button className="lien" onClick={() => setChoisis(new Set())}>
              annuler la sélection
            </button>
          </>
        ) : (
          <span className="muted petit">
            Cochez des mails pour les supprimer du registre.
          </span>
        )}
      </div>
      <table>
        <thead>
          <tr>
            <th style={{ width: 28 }}>
              <input
                type="checkbox"
                aria-label="Tout sélectionner"
                checked={tous}
                onChange={() =>
                  setChoisis(
                    tous ? new Set() : new Set(lignes.map((m) => m._id)),
                  )
                }
              />
            </th>
            <th>Date</th>
            <th></th>
            <th>Expéditeur</th>
            <th>Objet</th>
            <th>Dossier</th>
            <th>Événement</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((m) => {
            const d = parCode.get(m.dossierCode)!;
            return (
              <tr
                key={m._id ?? m.numero}
                className={`click${choisis.has(m._id) ? " choisi" : ""}`}
                onClick={() => ouvrir(d.code)}
              >
                <td onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label="Sélectionner"
                    checked={choisis.has(m._id)}
                    onChange={() => basculer(m._id)}
                  />
                </td>
                <td>
                  {fdate(m.date)} {m.date.slice(11, 16)}
                </td>
                <td
                  title={
                    m.sens === "envoyé"
                      ? "Envoyé par le service"
                      : m.sens === "reçu"
                        ? "Reçu"
                        : ""
                  }
                >
                  {m.sens === "envoyé" ? "↗" : m.sens === "reçu" ? "↘" : ""}
                </td>
                <td>{m.expediteur}</td>
                <td>{m.objet}</td>
                <td>{d.code}</td>
                <td>{ev(d.donnees.evenement)?.nom ?? d.donnees.evenement}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

function VueAnnuaire({
  dossiers,
  prestataires,
  q,
  ev,
  ouvrir,
}: {
  dossiers: Dossier[];
  prestataires: Prestataire[];
  q: string;
  ev: (c: string) => Evenement | undefined;
  ouvrir: (c: string) => void;
}) {
  const codes = new Set(dossiers.map((d) => d.code));
  const r = q.trim().toLowerCase();
  const lignes = prestataires.filter(
    (p) =>
      (!r || JSON.stringify(p).toLowerCase().includes(r)) &&
      (!(p.donnees.dossiers ?? []).length ||
        (p.donnees.dossiers ?? []).some((x) => codes.has(x))),
  );
  if (!lignes.length)
    return <div className="empty">Aucun prestataire ne correspond.</div>;
  return (
    <table>
      <thead>
        <tr>
          <th>Prestataire</th>
          <th>Domaine</th>
          <th>Contacts</th>
          <th>Événements</th>
          <th>Documents</th>
          <th>Dossiers</th>
        </tr>
      </thead>
      <tbody>
        {lignes.map((p) => (
          <tr key={p.nom}>
            <td>
              <b>{p.nom}</b>
            </td>
            <td>{p.domaine}</td>
            <td>{(p.donnees.contacts ?? []).join(", ")}</td>
            <td>
              {(p.donnees.evenements ?? [])
                .map((e) => ev(e)?.nom ?? e)
                .join(" ; ")}
            </td>
            <td>{(p.donnees.documents ?? []).join(" ; ")}</td>
            <td>
              {(p.donnees.dossiers ?? []).map((x) => (
                <a
                  key={x}
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    ouvrir(x);
                  }}
                  style={{ marginRight: 6 }}
                >
                  {x}
                </a>
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Ordre du jour du COPIL : dossiers « COPIL à arbitrer », regroupés par événement, à copier ou imprimer. */
function OrdreDuJourCopil({
  ouvert,
  fermer,
  dossiers,
  evenements,
}: {
  ouvert: boolean;
  fermer: () => void;
  dossiers: Dossier[];
  evenements: Evenement[];
}) {
  const groupes = useMemo(() => {
    const parCode = new Map<string, Dossier[]>();
    for (const d of dossiers) {
      const c = d.donnees.evenement || "";
      parCode.set(c, [...(parCode.get(c) ?? []), d]);
    }
    const nommes = parNom(
      [...parCode.keys()].filter(Boolean).map((code) => ({ code, nom: evenements.find((e) => e.code === code)?.nom ?? code })),
    );
    const liste = nommes.map((e) => ({ titre: e.nom, dossiers: parCode.get(e.code)! }));
    if (parCode.has("")) liste.push({ titre: "Sans événement", dossiers: parCode.get("")! });
    return liste;
  }, [dossiers, evenements]);
  const ligne = (d: Dossier) => {
    const f = d.donnees;
    const n = prochaineEcheance(f);
    return {
      titre: `${d.code} – ${f.titre}`,
      details: [
        f.demandeur ? `Demandeur : ${f.demandeur}` : "",
        f.branche ? `Branche : ${f.branche}` : "",
        n?.date ? `Échéance : ${fdate(n.date)} – ${n.libelle}` : "",
      ].filter(Boolean),
      resume: (f.resume ?? "").slice(0, 280),
      note: d.corrections.note ?? "",
    };
  };
  const jour = dayjs().format("DD/MM/YYYY");
  const texte = () =>
    [
      `ORDRE DU JOUR – COPIL (préparé le ${jour})`,
      `${dossiers.length} dossier(s) à arbitrer`,
      "",
      ...groupes.flatMap((g, i) => [
        `${i + 1}. ${g.titre.toLocaleUpperCase("fr-FR")}`,
        ...g.dossiers.flatMap((d) => {
          const l = ligne(d);
          return [`   • ${l.titre}`, ...l.details.map((x) => `     ${x}`), ...(l.note ? [`     Note : ${l.note}`] : []), ...(l.resume ? [`     ${l.resume}`] : [])];
        }),
        "",
      ]),
    ].join("\n");
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(texte());
      message.success("Ordre du jour copié : collez-le dans votre mail ou votre document");
    } catch {
      message.error("Copie impossible : utilisez le bouton Imprimer");
    }
  };
  const imprimer = () => {
    const echapper = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const corps = groupes
      .map(
        (g, i) =>
          `<h2>${i + 1}. ${echapper(g.titre)}</h2>` +
          g.dossiers
            .map((d) => {
              const l = ligne(d);
              return `<div class="d"><b>${echapper(l.titre)}</b><div class="m">${l.details.map(echapper).join(" · ")}</div>${
                l.note ? `<div class="n">Note : ${echapper(l.note)}</div>` : ""
              }${l.resume ? `<p>${echapper(l.resume)}</p>` : ""}<div class="dec">Décision : ______________________________</div></div>`;
            })
            .join(""),
      )
      .join("");
    const w = window.open("", "_blank");
    if (!w) return void message.error("Le navigateur a bloqué la fenêtre d'impression");
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Ordre du jour COPIL – ${jour}</title>
<style>body{font:13px/1.45 Inter,Segoe UI,sans-serif;margin:28px;color:#1b2430}h1{font-size:20px;margin:0}h2{font-size:15px;margin:22px 0 6px;border-bottom:1px solid #ccd3da;padding-bottom:3px;text-transform:uppercase}
.d{margin:8px 0 12px;page-break-inside:avoid}.m{color:#5b6773;font-size:12px}.n{color:#8a6414}p{margin:4px 0}.dec{margin-top:6px;color:#5b6773}.sous{color:#5b6773;margin:4px 0 14px}</style></head>
<body><h1>Ordre du jour – COPIL</h1><div class="sous">Préparé le ${jour} · ${dossiers.length} dossier(s) à arbitrer</div>${corps}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };
  return (
    <Modal
      open={ouvert}
      onCancel={fermer}
      title={`Ordre du jour COPIL – ${dossiers.length} dossier(s) à arbitrer`}
      width={760}
      footer={[
        <Button key="copier" onClick={copier}>
          Copier le texte
        </Button>,
        <Button key="imprimer" type="primary" onClick={imprimer}>
          Imprimer
        </Button>,
      ]}
    >
      {groupes.map((g, i) => (
        <div key={g.titre} style={{ marginBottom: 14 }}>
          <Typography.Title level={5} style={{ marginBottom: 6 }}>
            {i + 1}. {g.titre}
          </Typography.Title>
          {g.dossiers.map((d) => {
            const l = ligne(d);
            return (
              <div key={d.code} style={{ marginBottom: 10 }}>
                <b>{l.titre}</b>
                {l.details.length > 0 && <div className="muted">{l.details.join(" · ")}</div>}
                {l.note && <div style={{ color: "#8a6414" }}>Note : {l.note}</div>}
                {l.resume && <div>{l.resume}</div>}
              </div>
            );
          })}
        </div>
      ))}
    </Modal>
  );
}

/** Code court d'un événement à partir de son nom : « Festival du carillon 2026 » → FESTIVALCAR26. */
function codeEvenement(nom: string, date: string, existants: string[]): string {
  const propre = nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  const annee = (date.match(/^20(\d{2})/) ?? propre.match(/\b20(\d{2})\b/))?.[1] ?? "";
  const mots = propre
    .replace(/\b20\d{2}\b/g, " ")
    .split(/[^A-Z0-9]+/)
    .filter((m) => m.length > 2 && !["DES", "DU", "DE", "LES", "LA", "LE", "ET", "AUX"].includes(m));
  const base = (mots.join("").slice(0, 10) || "EVENEMENT") + annee;
  let code = base;
  for (let i = 2; existants.includes(code); i++) code = `${base}${i}`;
  return code;
}

/** Fenêtre de création d'un événement : il rejoint aussitôt toutes les listes déroulantes. */
function NouvelEvenement({
  ouvert,
  fermer,
  existants,
  cree,
  nomPropose = "",
}: {
  ouvert: boolean;
  fermer: () => void;
  existants: string[];
  cree: (code: string) => void;
  nomPropose?: string;
}) {
  const [nom, setNom] = useState(nomPropose);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [lieu, setLieu] = useState("");
  const [dossier, setDossier] = useState("");
  useEffect(() => {
    if (ouvert) {
      setNom(nomPropose);
      setDate(null);
      setLieu("");
      setDossier("");
    }
  }, [ouvert, nomPropose]);
  const jour = date ? date.format("YYYY-MM-DD") : "";
  const code = codeEvenement(nom, jour, existants);
  const valider = async () => {
    if (nom.trim().length < 2) return void message.warning("Indiquez le nom de l'événement");
    const ok = await lancer(
      api.put(`/assistant/evenements/${code}`, {
        nom: nom.trim(),
        dateJour: jour,
        lieu: lieu.trim(),
        dossierOnedrive: dossier.trim(),
      }),
    );
    if (ok) {
      fermer();
      cree(code);
    }
  };
  return (
    <Modal open={ouvert} title="Nouvel événement" onCancel={fermer} onOk={valider} okText="Créer" cancelText="Annuler" destroyOnClose>
      <Space direction="vertical" style={{ width: "100%" }}>
        <Input placeholder="Nom (ex. Festival du carillon 2026)" value={nom} onChange={(e) => setNom(e.target.value)} autoFocus />
        <DatePicker placeholder="Date (facultative)" value={date} onChange={setDate} format="DD/MM/YYYY" style={{ width: "100%" }} />
        <Input placeholder="Lieu (facultatif)" value={lieu} onChange={(e) => setLieu(e.target.value)} />
        <Input
          placeholder="Nom du dossier OneDrive et Outlook (par défaut : le nom)"
          value={dossier}
          onChange={(e) => setDossier(e.target.value)}
        />
        <Typography.Text type="secondary">Code : {code}</Typography.Text>
      </Space>
    </Modal>
  );
}

function VueProjets({
  index,
  recharger,
  ouvrirProjet,
  ouvrirBilan,
}: {
  index: Index;
  recharger: () => void;
  ouvrirProjet: (id: string) => void;
  ouvrirBilan: (code: string) => void;
}) {
  const rattacher = async (code: string, projetId: string | null) => {
    if (
      await lancer(
        api.put(`/assistant/evenements/${code}/projet`, { projetId }),
      )
    )
      recharger();
  };
  const nbDossiers = (code: string) =>
    index.dossiers.filter((d) => d.donnees.evenement === code).length;
  const [creation, setCreation] = useState(false);
  return (
    <>
      <NouvelEvenement
        ouvert={creation}
        fermer={() => setCreation(false)}
        existants={index.evenements.map((e) => e.code)}
        cree={() => recharger()}
      />
      <p>
        <button className="btn" onClick={() => setCreation(true)}>
          + Nouvel événement
        </button>
      </p>
      <div className="note">
        Rattachez chaque événement de l'assistant à son projet. Le lien est
        conservé d'une mise à jour à l'autre. Les dossiers rattachés peuvent
        alors verser leurs échéances et actions au rétroplanning du projet.
      </div>
      <table>
        <thead>
          <tr>
            <th>Événement</th>
            <th>Date</th>
            <th>Dossiers</th>
            <th>Projet</th>
            <th title="OneDrive : Mes fichiers → Assistant → … ; Outlook : sous-dossier du dossier de rangement">
              Dossier OneDrive et Outlook
            </th>
          </tr>
        </thead>
        <tbody>
          {index.evenements.map((e) => (
            <tr key={e.code}>
              <td>
                <b>{e.nom}</b>
                <div className="muted">{e.lieu || "Lieu à préciser"}</div>
              </td>
              <td>{fdate(e.dateJour)}</td>
              <td>
                {nbDossiers(e.code)}
                {nbDossiers(e.code) > 0 && (
                  <div>
                    <button
                      className="lien"
                      style={{ padding: 0 }}
                      onClick={() => ouvrirBilan(e.code)}
                    >
                      bilan
                    </button>
                  </div>
                )}
              </td>
              <td>
                {e.projetId ? (
                  <Space wrap>
                    <a
                      href="#"
                      onClick={(x) => {
                        x.preventDefault();
                        ouvrirProjet(e.projetId!);
                      }}
                    >
                      {e.projetTitre}
                    </a>
                    <Button
                      size="small"
                      type="text"
                      onClick={() => rattacher(e.code, null)}
                    >
                      Détacher
                    </Button>
                  </Space>
                ) : (
                  <Space wrap>
                    {e.proposition && (
                      <Button
                        size="small"
                        type="primary"
                        ghost
                        onClick={() =>
                          rattacher(e.code, e.proposition!.projetId)
                        }
                      >
                        Rattacher à « {e.proposition.titre} »
                      </Button>
                    )}
                    <Select
                      size="small"
                      showSearch
                      placeholder="Choisir un projet"
                      style={{ width: 220 }}
                      optionFilterProp="label"
                      onChange={(v: string) => rattacher(e.code, v)}
                      options={index.projets.map((p) => ({
                        value: p._id,
                        label: `${p.titre} (${fdate(p.dateJour)})`,
                      }))}
                    />
                    <CreerProjet evenement={e} apres={recharger} />
                  </Space>
                )}
              </td>
              <td>
                <input
                  className="champ-od"
                  defaultValue={e.dossierOnedrive}
                  placeholder={e.nom.split(/\s+[–—-]\s+/)[0]}
                  onBlur={async (x) => {
                    const v = x.target.value.trim();
                    if (v !== (e.dossierOnedrive ?? "")) {
                      if (
                        await lancer(
                          api.put(`/assistant/evenements/${e.code}/onedrive`, {
                            dossier: v,
                          }),
                        )
                      )
                        recharger();
                    }
                  }}
                />
                <a
                  className="lien-pj"
                  href={lienPiecesJointes(dossierPiecesJointes(e))}
                  target="_blank"
                  rel="noreferrer"
                  title="Ouvrir le dossier OneDrive des pièces jointes"
                  style={{ marginLeft: 8 }}
                >
                  📂 Ouvrir
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function CreerProjet({
  evenement,
  apres,
}: {
  evenement: Evenement;
  apres: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [jour, setJour] = useState<Dayjs | null>(
    evenement.dateJour ? dayjs(evenement.dateJour) : null,
  );
  const [jauge, setJauge] = useState<number | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const creer = async () => {
    setEnvoi(true);
    const ok = await lancer(
      api.post(`/assistant/evenements/${evenement.code}/creer-projet`, {
        dateJour: jour?.format("YYYY-MM-DD"),
        jauge: jauge ?? null,
      }),
    );
    setEnvoi(false);
    if (ok) {
      setOuvert(false);
      apres();
    }
  };
  return (
    <Popover
      open={ouvert}
      onOpenChange={setOuvert}
      trigger="click"
      title={`Créer le projet « ${evenement.nom} »`}
      content={
        <Space direction="vertical" style={{ width: 280 }}>
          <Text type="secondary">
            Le rétroplanning est généré d'après la jauge. Le niveau pourra être
            affiné dans la fiche du projet.
          </Text>
          <DatePicker
            value={jour}
            onChange={setJour}
            format="DD/MM/YYYY"
            placeholder="Jour J"
            style={{ width: "100%" }}
          />
          <InputNumber
            value={jauge}
            onChange={(v) => setJauge(v)}
            min={0}
            placeholder="Jauge prévisionnelle (facultatif)"
            style={{ width: "100%" }}
          />
          <Button
            type="primary"
            block
            loading={envoi}
            disabled={!jour}
            onClick={creer}
          >
            Créer et rattacher
          </Button>
        </Space>
      }
    >
      <Button size="small" icon={<PlusOutlined />}>
        Créer le projet
      </Button>
    </Popover>
  );
}

// --- Fiche d'un dossier ----------------------------------------------------------------------------

function FicheDossier({
  dossier,
  evenement,
  mails,
  index,
  fermer,
  recharger,
  ouvrirProjet,
}: {
  dossier: Dossier | null;
  evenement?: Evenement;
  mails: Mail[];
  index: Index;
  fermer: () => void;
  recharger: () => Promise<unknown>;
  ouvrirProjet: (id: string) => void;
}) {
  const [note, setNote] = useState("");
  const [creationEv, setCreationEv] = useState(false);
  const [motifAnnulation, setMotifAnnulation] = useState("");
  useEffect(() => setNote(dossier?.corrections.note ?? ""), [dossier?.code]);
  if (!dossier) return null;
  const f = dossier.donnees;
  const s = statutDe(dossier);

  const niveau = async (analyse: boolean) => {
    if (await lancer(api.post(`/assistant/dossiers/${dossier.code}/analyse-faite`, { analyse }))) recharger();
  };
  const annuler = async () => {
    if (await lancer(api.post(`/assistant/dossiers/${dossier.code}/annuler`, { motif: motifAnnulation.trim() }))) {
      setMotifAnnulation("");
      recharger();
    }
  };
  const retablir = async () => {
    if (await lancer(api.post(`/assistant/dossiers/${dossier.code}/retablir`, {}))) recharger();
  };
  const corriger = async (corps: { statut?: string | null; note?: string }) => {
    const res = await api.put<{ ok: boolean; message: string }>(
      `/assistant/dossiers/${dossier.code}/correction`,
      corps,
    );
    if (!res.ok) message.error(res.message);
    await recharger();
  };
  const reclasser = async (corps: {
    evenement?: string;
    branche?: string;
    priorite?: string;
  }) => {
    if (
      await lancer(
        api.put(`/assistant/dossiers/${dossier.code}/classement`, corps),
      )
    )
      recharger();
  };
  const versTache = async (type: "echeance" | "action", i: number) => {
    if (
      await lancer(
        api.post(`/assistant/dossiers/${dossier.code}/tache`, {
          type,
          index: i,
        }),
      )
    )
      recharger();
  };
  const boutonTache = (type: "echeance" | "action", i: number) =>
    dossier.converties[`${type}:${i}`] ? (
      <span className="tag st-done">
        <CheckOutlined /> au rétroplanning
      </span>
    ) : evenement?.projetId ? (
      <button className="lien" onClick={() => versTache(type, i)}>
        + en faire une tâche
      </button>
    ) : null;
  const liste = (items: string[]) =>
    items.length ? (
      <ul>
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    ) : (
      <span className="muted">—</span>
    );

  // Toutes les pièces jointes du dossier : celles de la fiche et celles de chaque mail, sans doublon.
  const piecesDuDossier: { nom: string; type?: string; taille?: string; lien?: string; emplacement: string; origine?: string }[] = [];
  const vues = new Set<string>();
  for (const p of f.pieces_jointes ?? []) {
    if (!p.nom || vues.has(p.nom)) continue;
    vues.add(p.nom);
    piecesDuDossier.push({
      nom: p.nom,
      type: p.type,
      taille: p.taille,
      lien: p.fichierId ? `/api/assistant/fichiers/${p.fichierId}` : typeof p.onedrive === "string" ? p.onedrive : undefined,
      emplacement: p.emplacement || (p.fichierId ? "cliquez pour ouvrir" : "à récupérer"),
    });
  }
  // Dossier OneDrive où se trouvent réellement les pièces du dossier (le plus fréquent), et non celui du rangement prévu :
  // tant que le rangement n'est pas fait, le dossier prévu n'existe pas encore dans OneDrive.
  const dossiersReels = new Map<string, number>();
  for (const m of mails)
    for (const p of m.piecesJointes ?? [])
      if (p.onedrive?.chemin) {
        // Le chemin noté est celui du fichier (« …/Budget/devis.pdf ») ou, pour les plus anciennes, celui du dossier.
        const parties = p.onedrive.chemin.split("/");
        const dossierReel = (/\.[a-z0-9]{2,5}$/i.test(parties[parties.length - 1]) ? parties.slice(0, -1) : parties).join("/");
        dossiersReels.set(dossierReel, (dossiersReels.get(dossierReel) ?? 0) + 1);
      }
  const dossierOneDriveReel = [...dossiersReels.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  for (const m of mails)
    for (const p of m.piecesJointes ?? []) {
      if (vues.has(p.nom) || /\.(vcf|p7s)$|^winmail\.dat$/i.test(p.nom)) continue;
      vues.add(p.nom);
      piecesDuDossier.push({
        nom: p.nom,
        type: p.type,
        taille: p.taille ? ko(p.taille) : undefined,
        lien: p.fichierId ? `/api/assistant/fichiers/${p.fichierId}` : p.onedrive?.lien,
        emplacement: p.onedrive
          ? `OneDrive › ${p.onedrive.chemin.replace(/^Mes fichiers\//, "").split("/").slice(0, -1).join(" › ")}`
          : "dans le mail",
        origine: `reçue le ${fdate(m.date)} de ${m.expediteur}`,
      });
    }
  // Proposition de réponse : nouveau message prérempli dans Outlook (rien n'est envoyé automatiquement).
  const recus = mails.filter((m) => m.sens !== "envoyé");
  const dernierRecu = [...mails].sort((x, y) => x.date.localeCompare(y.date)).pop()?.sens === "envoyé" ? null : recus[recus.length - 1] ?? null;
  const adresseDe = (nom: string) =>
    (f.contacts ?? [])
      .filter((c) => nom && c.toLowerCase().includes(nom.toLowerCase().split(" ").pop() ?? ""))
      .map((c) => c.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0])
      .find(Boolean) ?? "";
  const lienReponseOutlook = (texte: string) => {
    const objet = dernierRecu?.objet ?? f.titre;
    const params = new URLSearchParams({
      subject: /^(re|tr|fw|fwd)\s*:/i.test(objet) ? objet : `RE : ${objet}`,
      body: texte,
    });
    const a = dernierRecu ? adresseDe(dernierRecu.expediteur) : "";
    if (a) params.set("to", a);
    return `https://outlook.office.com/mail/deeplink/compose?${params.toString().replace(/\+/g, "%20")}`;
  };

  return (
    <Modal
      open
      onCancel={fermer}
      footer={null}
      closable={false}
      width="min(1320px, 95vw)"
      style={{ top: 24, paddingBottom: 0 }}
      styles={{ container: { padding: 0, overflow: "hidden" }, body: { padding: 0 } }}
      destroyOnHidden
    >
      <div className="asst fiche grande">
        <style>{CSS}</style>
        <button className="close" aria-label="Fermer" onClick={fermer}>
          ×
        </button>
        <div className="meta">
          <span className="tag">{f.branche || "Branche à préciser"}</span>
          <span>{dossier.code}</span>
          <span>Priorité {f.priorite.toLowerCase()}</span>
          {dossier.source === "releve" && <span>· ouvert automatiquement</span>}
          {f.niveau === "brut" && (
            <>
              <span className="tag brut">brut, à analyser</span>
              <button className="lien" onClick={() => niveau(true)} title="Retire l'étiquette « brut » et sort la fiche du compteur « À analyser »">
                marquer comme analysé
              </button>
            </>
          )}
          {f.niveau === "analysé" && f.niveau_maj && (
            <span className="muted" title={`Analysé le ${dayjs(f.niveau_maj.le).format("DD/MM/YYYY à HH:mm")} (${f.niveau_maj.par})`}>
              · analysé{" "}
              <button className="lien" onClick={() => niveau(false)}>
                remettre à analyser
              </button>
            </span>
          )}
        </div>
        <h2>{f.titre}</h2>
        <div className="meta">
          {evenement?.nom ?? (f.evenement || "Sans événement")}
          {evenement?.dateJour ? ` · ${fdate(evenement.dateJour)}` : ""}
        </div>
        <div className="fiche-colonnes">
          <section className="synthese">
            <h3 className="bloc">Synthèse</h3>
            <h4>Résumé</h4>
            <div>{f.resume || "—"}</div>
            {f.analyse && (
              <div className="muted petit">
                Analysé le {dayjs(f.analyse).format("DD/MM/YYYY à HH:mm")}
              </div>
            )}
            <h4>Proposition de réponse</h4>
            {f.brouillon ? (
              <>
                <Paragraph
                  copyable={{
                    text: f.brouillon,
                    tooltips: ["Copier la proposition", "Copiée"],
                  }}
                  style={{ margin: 0 }}
                >
                  <pre className="draft">{f.brouillon}</pre>
                </Paragraph>
                <div className="row" style={{ marginTop: 6 }}>
                  <a className="btn" href={lienReponseOutlook(f.brouillon)} target="_blank" rel="noreferrer">
                    Ouvrir la réponse dans Outlook
                  </a>
                  <span className="muted petit">
                    Ouvre un nouveau message prérempli dans votre messagerie : rien n'est envoyé sans vous.
                  </span>
                </div>
              </>
            ) : (
              <div className="muted">
                {f.niveau === "brut"
                  ? "Pas encore de proposition : ce dossier attend son analyse (00_Entrants). Elle sera rédigée à la prochaine lecture détaillée."
                  : dernierRecu
                    ? "Aucune proposition : la lecture a jugé qu'aucune réponse n'était attendue."
                    : "Aucune proposition : le dernier message du dossier vient du service."}
              </div>
            )}
            <h4>Pièces jointes ({piecesDuDossier.length})</h4>
            {piecesDuDossier.length ? (
              <div className="pj-liste">
                {piecesDuDossier.map((p, i) => (
                  <div className="pj" key={i}>
                    <div>
                      {p.lien ? (
                        <a href={p.lien} target="_blank" rel="noreferrer">
                          📎 {p.nom}
                        </a>
                      ) : (
                        <>📎 {p.nom}</>
                      )}
                      {p.origine && <div className="muted petit">{p.origine}</div>}
                    </div>
                    <span>
                      {[p.type, p.taille].filter(Boolean).join(" · ")}
                      <br />
                      {p.emplacement}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="muted">Aucune pièce jointe dans les mails de ce dossier.</span>
            )}
            <h4>Échéances</h4>
            {(f.echeances ?? []).length ? (
              <ul>
                {(f.echeances ?? []).map((e, i) => (
                  <li key={i}>
                    {fdate(e.date)} – {e.libelle} {boutonTache("echeance", i)}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="muted">—</span>
            )}
            <h4>Actions à mener</h4>
            {(f.actions ?? []).length ? (
              <ul>
                {(f.actions ?? []).map((a, i) => (
                  <li key={i}>
                    {a} {boutonTache("action", i)}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="muted">—</span>
            )}
            {(f.vigilance ?? []).length > 0 && (
              <>
                <h4 style={{ color: "var(--amber)" }}>Points de vigilance</h4>
                {liste(f.vigilance ?? [])}
              </>
            )}
            {(f.budget ?? []).length > 0 && (
              <>
                <h4>Suivi budgétaire</h4>
                {liste(
                  (f.budget ?? []).map(
                    (b) =>
                      `${b.type ?? ""} ${b.reference ?? ""} – ${b.fournisseur ?? ""} : ${
                        b.montant_ttc == null
                          ? "montant à lire"
                          : `${euros(b.montant_ttc)} TTC`
                      } (${b.statut_lecture ?? ""})`,
                  ),
                )}
              </>
            )}
            {(f.remarques ?? []).length > 0 && (
              <>
                <h4>Vos consignes</h4>
                {liste(f.remarques ?? [])}
              </>
            )}
          </section>
          <aside className="gestion">
            <h3 className="bloc">Suivi du dossier</h3>
            <h4>Classement</h4>
            <div className="row classement">
              <select
                value={f.evenement}
                onChange={(e) =>
                  e.target.value === "__nouveau"
                    ? setCreationEv(true)
                    : reclasser({ evenement: e.target.value })
                }
                aria-label="Événement"
              >
                <option value="">{MAJ("— sans événement —")}</option>
                {parNom(index.evenements).map((e) => (
                  <option key={e.code} value={e.code}>
                    {MAJ(e.nom)}
                  </option>
                ))}
                <option value="__nouveau">{MAJ("+ Nouvel événement…")}</option>
              </select>
              <NouvelEvenement
                ouvert={creationEv}
                fermer={() => setCreationEv(false)}
                existants={index.evenements.map((e) => e.code)}
                nomPropose={f.titre.slice(0, 80)}
                cree={(code) => reclasser({ evenement: code })}
              />
              <select
                value={f.branche}
                onChange={(e) => reclasser({ branche: e.target.value })}
                aria-label="Branche"
              >
                <option value="">{MAJ("— branche —")}</option>
                {[...new Set([...index.branches, f.branche].filter(Boolean))].map(
                  (b) => (
                    <option key={b} value={b}>
                      {MAJ(b)}
                    </option>
                  ),
                )}
              </select>
              <select
                value={f.priorite}
                onChange={(e) => reclasser({ priorite: e.target.value })}
                aria-label="Priorité"
              >
                {["Haute", "Normale", "Basse"].map((x) => (
                  <option key={x} value={x}>
                    {MAJ(x)}
                  </option>
                ))}
              </select>
            </div>
            {dossier.source === "index" && (
              <div className="muted petit">
                Fiche de l'assistant : un nouvel import d'index réécrira ce
                classement.
              </div>
            )}
            {index.rangement?.dossiers[dossier.code] && (
              <div className="muted petit">
                Rangé dans{" "}
                {index.releve.outlook?.deplacerVers
                  ? `${index.releve.outlook.deplacerVers} › `
                  : ""}
                {index.rangement.dossiers[dossier.code].replace(/\//g, " › ")} ·{" "}
                {dossierOneDriveReel ? (
                  <a
                    className="lien-pj"
                    href={lienDossierOneDrive(dossierOneDriveReel)}
                    target="_blank"
                    rel="noreferrer"
                    title={`OneDrive › ${dossierOneDriveReel.replace(/^Mes fichiers\//, "").replace(/\//g, " › ")}`}
                  >
                    OneDrive
                  </a>
                ) : (
                  <span>aucune pièce dans OneDrive</span>
                )}
                {" "}(un changement de classement déplace les mails et les pièces à la prochaine mise à jour)
              </div>
            )}
            <h4>Projet</h4>
            {evenement?.projetId ? (
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  ouvrirProjet(evenement.projetId!);
                }}
              >
                {evenement.projetTitre}
              </a>
            ) : (
              <span className="muted">
                Événement non rattaché : voir l'onglet « Rattachement aux projets ».
              </span>
            )}
            {f.annulation && (
              <div className="annulee">
                Fiche annulée le {dayjs(f.annulation.le).format("DD/MM/YYYY à HH:mm")} par {f.annulation.par}
                {f.annulation.motif ? ` – ${f.annulation.motif}` : ""}.{" "}
                <button className="btn" onClick={retablir}>
                  Rétablir la fiche
                </button>
              </div>
            )}
            <h4>Statut</h4>
            <div className="row">
              <select
                disabled={!!f.annulation}
                value={s}
                onChange={(e) => corriger({ statut: e.target.value })}
              >
                {[...new Set([...STATUTS, s])].map((x) => (
                  <option key={x} value={x}>
                    {MAJ(x)}
                  </option>
                ))}
              </select>
              {dossier.corrections.statut && (
                <>
                  <span className="tag">
                    modifié par vous (assistant : {f.statut})
                  </span>
                  <button
                    className="lien"
                    onClick={() => corriger({ statut: null })}
                  >
                    annuler
                  </button>
                </>
              )}
            </div>
            {!f.annulation && (
              <div className="row" style={{ marginTop: 6 }}>
                <Popconfirm
                  title="Annuler cette fiche ?"
                  description={
                    <div style={{ maxWidth: 300 }}>
                      Elle sort des listes et des compteurs. Ses mails sont conservés et elle peut être rétablie.
                      <Input
                        style={{ marginTop: 8 }}
                        placeholder="Motif (facultatif)"
                        value={motifAnnulation}
                        onChange={(e) => setMotifAnnulation(e.target.value)}
                      />
                    </div>
                  }
                  okText="Annuler la fiche"
                  cancelText="Garder"
                  onConfirm={annuler}
                >
                  <button className="lien danger">Annuler la fiche</button>
                </Popconfirm>
              </div>
            )}
            <h4>Demandeur</h4>
            <div>{f.demandeur || "—"}</div>
            <h4>Contacts</h4>
            {liste(f.contacts ?? [])}
            <h4>Mes notes</h4>
            <textarea
              placeholder="Notes personnelles, enregistrées dans l'application"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() =>
                note !== (dossier.corrections.note ?? "") && corriger({ note })
              }
            />
          </aside>
        </div>
        <div className="fiche-mails">
        <h4>Mails du dossier</h4>
        <MailsDuDossier
          mails={mails}
          dossier={dossier}
          index={index}
          recharger={recharger}
        />
        </div>
      </div>
    </Modal>
  );
}

function MailsDuDossier({
  mails,
  dossier,
  index,
  recharger,
}: {
  mails: Mail[];
  dossier: Dossier;
  index: Index;
  recharger: () => Promise<unknown>;
}) {
  const [deplie, setDeplie] = useState<string | null>(null);
  const [corps, setCorps] = useState<Record<string, string>>({});
  if (!mails.length) return <span className="muted">—</span>;
  const tries = [...mails].sort((a, b) => b.date.localeCompare(a.date));
  const lire = async (m: Mail) => {
    if (deplie === m._id) return setDeplie(null);
    setDeplie(m._id);
    if (corps[m._id] === undefined) {
      const r = await api.get<{ mail: { corps: string } }>(
        `/assistant/mails/${m._id}`,
      );
      setCorps((c) => ({ ...c, [m._id]: r.mail.corps || "(texte vide)" }));
    }
  };
  const deplacer = async (m: Mail, cible: string) => {
    if (
      await lancer(
        api.put(`/assistant/mails/${m._id}/dossier`, { dossier: cible }),
      )
    )
      recharger();
  };
  return (
    <div className="mails">
      {tries.map((m) => (
        <div
          key={m._id ?? m.numero}
          className={`mail ${m.sens === "envoyé" ? "envoye" : ""}`}
        >
          <div
            className="entete"
            onClick={() => m.source === "releve" && lire(m)}
            style={{ cursor: m.source === "releve" ? "pointer" : "default" }}
          >
            <span className="sens">{m.sens === "envoyé" ? "↗" : "↘"}</span>
            <span className="quand">
              {fdate(m.date)} {m.date.slice(11, 16)}
            </span>
            <b>{m.expediteur}</b>
            <span className="objet">{m.objet}</span>
          </div>
          {m.source === "releve" && (
            <div className="details">
              {m.piecesJointes.length > 0 && (
                <span>
                  📎{" "}
                  {m.piecesJointes.map((p, i) => (
                    <span key={i}>
                      {i > 0 && ", "}
                      {p.fichierId ? (
                        <a
                          href={`/api/assistant/fichiers/${p.fichierId}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {p.nom}
                        </a>
                      ) : (
                        p.nom
                      )}{" "}
                      ({ko(p.taille)})
                      {p.onedrive && (
                        <span title={`OneDrive › ${p.onedrive.chemin}`}>
                          {" "}
                          ☁
                        </span>
                      )}
                    </span>
                  ))}
                </span>
              )}
              <span className="muted">
                {MOTIFS[m.classement] ?? m.classement}
              </span>
              <Popconfirm
                title="Supprimer ce mail du registre ?"
                description="Il ne reviendra pas, même transféré à nouveau."
                okText="Supprimer"
                cancelText="Annuler"
                okButtonProps={{ danger: true }}
                onConfirm={async () => {
                  if (
                    await lancer(
                      api.post("/assistant/mails/supprimer", { ids: [m._id] }),
                    )
                  )
                    recharger();
                }}
              >
                <button className="lien danger">supprimer</button>
              </Popconfirm>
              <select
                value=""
                onChange={(e) => e.target.value && deplacer(m, e.target.value)}
                aria-label="Déplacer le mail"
                className="deplacer"
              >
                <option value="">{MAJ("Déplacer vers…")}</option>
                <option value="nouveau">{MAJ("Un nouveau dossier")}</option>
                {index.dossiers
                  .filter(
                    (d) => d.code !== dossier.code && statutOuvert(statutDe(d)),
                  )
                  .map((d) => (
                    <option key={d.code} value={d.code}>
                      {MAJ(`${d.code} – ${d.donnees.titre.slice(0, 60)}`)}
                    </option>
                  ))}
              </select>
            </div>
          )}
          {deplie === m._id && (
            <div className="corps">
              {m.destinataires && (
                <div className="muted">À : {m.destinataires}</div>
              )}
              <pre>{corps[m._id] ?? "Chargement…"}</pre>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// --- Bilan d'un événement ---------------------------------------------------------------------------

/** Médiane d'une liste d'heures, ou null. */
const mediane = (v: number[]) => {
  if (!v.length) return null;
  const t = [...v].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
};
const duree = (h: number | null) =>
  h === null
    ? "—"
    : h < 1
      ? "moins d’1 h"
      : h < 48
        ? `${Math.round(h)} h`
        : `${Math.round(h / 24)} j`;
const dateMail = (d: string) => dayjs(d.replace(" ", "T"));
/** Contact externe d'un dossier : ni adresse de la collectivité, ni membre du service. */
const contactExterne = (
  contacts: string[],
  service: Set<string>,
  fournisseur: string,
) => {
  const externes = contacts.filter(
    (c) =>
      !/@(cud|ville-dunkerque)\.fr/i.test(c) &&
      ![...service].some((n) => n && c.toUpperCase().includes(n.toUpperCase())),
  );
  // De préférence celui dont le nom ou l'adresse rappelle le fournisseur.
  const mots = normaliserNom(fournisseur)
    .split(" ")
    .filter((m) => m.length >= 3);
  return (
    externes.find((c) =>
      mots.some((m) => normaliserNom(c).replace(/ /g, "").includes(m)),
    ) ??
    externes[0] ??
    ""
  );
};
const normaliserNom = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

interface LigneInterlocuteur {
  nom: string;
  recus: number;
  dossiers: Set<string>;
  delais: number[];
  sansReponse: number;
}

function calculerBilan(evenement: Evenement, index: Index) {
  const dossiers = index.dossiers.filter(
    (d) => d.donnees.evenement === evenement.code,
  );
  const codes = new Set(dossiers.map((d) => d.code));
  const mails = index.mails.filter((m) => codes.has(m.dossierCode));
  // Membres du service : expéditeurs des mails reconnus comme envoyés.
  const service = new Set(
    index.mails.filter((m) => m.sens === "envoyé").map((m) => m.expediteur),
  );
  const envoye = (m: Mail) => m.sens === "envoyé" || service.has(m.expediteur);

  const parNom = new Map<string, LigneInterlocuteur>();
  const ligne = (nom: string) => {
    let l = parNom.get(nom);
    if (!l)
      parNom.set(
        nom,
        (l = {
          nom,
          recus: 0,
          dossiers: new Set(),
          delais: [],
          sansReponse: 0,
        }),
      );
    return l;
  };
  const tousDelais: number[] = [];
  const enAttente: { dossier: Dossier; mail: Mail }[] = [];
  for (const d of dossiers) {
    const fil = mails
      .filter((m) => m.dossierCode === d.code)
      .sort((a, b) => a.date.localeCompare(b.date));
    let attente: Mail | null = null;
    for (const m of fil) {
      if (envoye(m)) {
        if (attente) {
          const h =
            dateMail(m.date).diff(dateMail(attente.date), "minute") / 60;
          if (h >= 0) {
            ligne(attente.expediteur).delais.push(h);
            tousDelais.push(h);
          }
          attente = null;
        }
      } else {
        const l = ligne(m.expediteur);
        l.recus++;
        l.dossiers.add(d.code);
        attente ??= m;
      }
    }
    if (attente && statutOuvert(statutDe(d))) {
      ligne(attente.expediteur).sansReponse++;
      enAttente.push({ dossier: d, mail: attente });
    }
  }
  const interlocuteurs = [...parNom.values()]
    .filter((l) => l.recus > 0)
    .sort((a, b) => b.recus - a.recus);

  // Budget : documents financiers par fournisseur et par branche.
  const lignes = dossiers.flatMap((d) =>
    (d.donnees.budget ?? []).map((b) => ({ ...b, dossier: d })),
  );
  const fournisseurs = new Map<
    string,
    {
      nom: string;
      total: number;
      documents: number;
      inconnus: number;
      dernier: (typeof lignes)[number];
    }
  >();
  for (const b of lignes) {
    const nom = (b.fournisseur || "Fournisseur non précisé").trim();
    const f = fournisseurs.get(nom) ?? {
      nom,
      total: 0,
      documents: 0,
      inconnus: 0,
      dernier: b,
    };
    f.documents++;
    if (typeof b.montant_ttc === "number") f.total += b.montant_ttc;
    else f.inconnus++;
    if (
      (b.dossier.donnees.dernier_mail ?? "") >=
      (f.dernier.dossier.donnees.dernier_mail ?? "")
    )
      f.dernier = b;
    fournisseurs.set(nom, f);
  }
  const parBranche = new Map<string, number>();
  for (const b of lignes)
    if (typeof b.montant_ttc === "number")
      parBranche.set(
        b.dossier.donnees.branche || "—",
        (parBranche.get(b.dossier.donnees.branche || "—") ?? 0) + b.montant_ttc,
      );

  // Échéances et vigilance.
  const echeances = dossiers.flatMap((d) =>
    (d.donnees.echeances ?? [])
      .filter((e) => e.date)
      .map((e) => ({ ...e, dossier: d })),
  );
  const passees = echeances.filter((e) => jours(e.date!) < 0);
  const depassees = passees.filter((e) => statutOuvert(statutDe(e.dossier)));
  const aVenir = echeances.filter((e) => jours(e.date!) >= 0);
  const vigilance = dossiers
    .filter((d) => statutOuvert(statutDe(d)))
    .flatMap((d) =>
      (d.donnees.vigilance ?? []).map((v) => ({ texte: v, dossier: d })),
    );

  const recontacter = [...fournisseurs.values()]
    .filter((f) => f.nom !== "Fournisseur non précisé")
    .map((f) => ({
      ...f,
      contact: contactExterne(
        dossiers
          .filter((d) =>
            (d.donnees.budget ?? []).some(
              (x) => (x.fournisseur || "").trim() === f.nom,
            ),
          )
          .flatMap((d) => d.donnees.contacts ?? []),
        service,
        f.nom,
      ),
    }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  return {
    dossiers,
    ouverts: dossiers.filter((d) => statutOuvert(statutDe(d))).length,
    mails,
    recus: mails.filter((m) => !envoye(m)).length,
    envoyes: mails.filter(envoye).length,
    delaiMedian: mediane(tousDelais),
    interlocuteurs,
    enAttente,
    fournisseurs: [...fournisseurs.values()].sort((a, b) => b.total - a.total),
    totalConnu: lignes.reduce(
      (t, b) => t + (typeof b.montant_ttc === "number" ? b.montant_ttc : 0),
      0,
    ),
    montantsInconnus: lignes.filter((b) => typeof b.montant_ttc !== "number")
      .length,
    parBranche: [...parBranche.entries()].sort((a, b) => b[1] - a[1]),
    passees,
    depassees,
    aVenir,
    vigilance,
    recontacter,
  };
}

function BilanEvenement({
  evenement,
  index,
  fermer,
  ouvrirDossier,
}: {
  evenement: Evenement | null;
  index: Index;
  fermer: () => void;
  ouvrirDossier: (code: string) => void;
}) {
  const b = useMemo(
    () => (evenement ? calculerBilan(evenement, index) : null),
    [evenement, index],
  );
  if (!evenement || !b) return null;
  const lienDossier = (d: Dossier) => (
    <button
      className="lien"
      style={{ padding: 0 }}
      onClick={() => ouvrirDossier(d.code)}
    >
      {d.code}
    </button>
  );
  const exporter = () => {
    const cel = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const l: unknown[][] = [
      [`Bilan – ${evenement.nom}`],
      [`Établi le ${dayjs().format("DD/MM/YYYY")}`],
      [],
      ["Prestataires à recontacter"],
      [
        "Fournisseur",
        "Interlocuteur",
        "Dernier document",
        "Référence",
        "Montant TTC",
        "Dossier",
      ],
      ...b.recontacter.map((f) => [
        f.nom,
        f.contact,
        f.dernier.type,
        f.dernier.reference,
        f.dernier.montant_ttc ?? "",
        f.dernier.dossier.code,
      ]),
      [],
      ["Montants par fournisseur"],
      ["Fournisseur", "Documents", "Total TTC connu", "Montants non lus"],
      ...b.fournisseurs.map((f) => [f.nom, f.documents, f.total, f.inconnus]),
      [],
      ["Interlocuteurs"],
      [
        "Nom",
        "Mails reçus",
        "Dossiers",
        "Délai médian de réponse (h)",
        "Sans réponse",
      ],
      ...b.interlocuteurs.map((i) => [
        i.nom,
        i.recus,
        i.dossiers.size,
        mediane(i.delais)?.toFixed(1) ?? "",
        i.sansReponse,
      ]),
    ];
    const blob = new Blob(
      ["﻿" + l.map((r) => r.map(cel).join(";")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bilan-${evenement.code.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <Drawer
      open
      onClose={fermer}
      width={860}
      title={`Bilan – ${evenement.nom}`}
      extra={<Button onClick={exporter}>Exporter (tableur)</Button>}
    >
      <div className="asst panneau bilan">
        <style>{CSS}</style>
        <div className="totals">
          <div className="tot">
            <b>{b.dossiers.length}</b>dossiers, dont {b.ouverts} ouverts
          </div>
          <div className="tot">
            <b>{b.mails.length}</b>mails : {b.recus} reçus, {b.envoyes} envoyés
          </div>
          <div className="tot">
            <b>{duree(b.delaiMedian)}</b>délai médian de réponse
          </div>
          <div className="tot">
            <b>{euros(b.totalConnu)}</b>engagés (montants lus)
            {b.montantsInconnus
              ? `, ${b.montantsInconnus} document${b.montantsInconnus > 1 ? "s" : ""} sans montant`
              : ""}
          </div>
        </div>

        <h3 className="h3">
          Prestataires à recontacter pour l'édition suivante
        </h3>
        {b.recontacter.length ? (
          <table>
            <thead>
              <tr>
                <th>Fournisseur</th>
                <th>Interlocuteur</th>
                <th>Dernier document</th>
                <th>Montant TTC</th>
                <th>Dossier</th>
              </tr>
            </thead>
            <tbody>
              {b.recontacter.map((f) => (
                <tr key={f.nom}>
                  <td>
                    <b>{f.nom}</b>
                  </td>
                  <td>{f.contact || "—"}</td>
                  <td>
                    {f.dernier.type || "Document"}{" "}
                    {f.dernier.reference ? `– ${f.dernier.reference}` : ""}
                  </td>
                  <td>{euros(f.dernier.montant_ttc)}</td>
                  <td>{lienDossier(f.dernier.dossier)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="muted">
            Aucun devis, bon de commande ou facture relevé pour cet événement.
          </div>
        )}

        <h3 className="h3">Montants engagés</h3>
        {b.fournisseurs.length ? (
          <div className="deux">
            <table>
              <thead>
                <tr>
                  <th>Fournisseur</th>
                  <th>Documents</th>
                  <th>Total TTC</th>
                </tr>
              </thead>
              <tbody>
                {b.fournisseurs.map((f) => (
                  <tr key={f.nom}>
                    <td>{f.nom}</td>
                    <td>{f.documents}</td>
                    <td>
                      {f.inconnus === f.documents ? (
                        <span className="muted">montant non lu</span>
                      ) : (
                        <>
                          {euros(f.total)}
                          {f.inconnus ? (
                            <span className="muted">
                              {" "}
                              + {f.inconnus} non lu{f.inconnus > 1 ? "s" : ""}
                            </span>
                          ) : null}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table>
              <thead>
                <tr>
                  <th>Branche</th>
                  <th>Total TTC</th>
                </tr>
              </thead>
              <tbody>
                {b.parBranche.length ? (
                  b.parBranche.map(([br, t]) => (
                    <tr key={br}>
                      <td>{br}</td>
                      <td>{euros(t)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2} className="muted">
                      Aucun montant lu
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="muted">Aucun montant relevé.</div>
        )}

        <h3 className="h3">Interlocuteurs et délais de réponse</h3>
        {b.interlocuteurs.length ? (
          <table>
            <thead>
              <tr>
                <th>Interlocuteur</th>
                <th>Mails reçus</th>
                <th>Dossiers</th>
                <th>Délai médian de réponse</th>
                <th>En attente de réponse</th>
              </tr>
            </thead>
            <tbody>
              {b.interlocuteurs.map((i) => (
                <tr key={i.nom}>
                  <td>{i.nom}</td>
                  <td>{i.recus}</td>
                  <td>{i.dossiers.size}</td>
                  <td>{duree(mediane(i.delais))}</td>
                  <td className={i.sansReponse ? "alerte" : ""}>
                    {i.sansReponse || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="muted">Aucun mail reçu.</div>
        )}
        {b.enAttente.length > 0 && (
          <div className="note">
            <b>Dernier message resté sans réponse :</b>{" "}
            {b.enAttente.map((a, k) => (
              <span key={a.dossier.code}>
                {k > 0 && " · "}
                {lienDossier(a.dossier)} {a.mail.expediteur} (
                {dateMail(a.mail.date).format("DD/MM")})
              </span>
            ))}
          </div>
        )}

        <h3 className="h3">Échéances et points de vigilance</h3>
        <ul className="aide">
          <li>
            {b.passees.length} échéance{b.passees.length > 1 ? "s" : ""} passée
            {b.passees.length > 1 ? "s" : ""}, dont{" "}
            <b className={b.depassees.length ? "alerte" : ""}>
              {b.depassees.length} sur des dossiers encore ouverts
            </b>{" "}
            ; {b.aVenir.length} à venir.
          </li>
          {b.depassees.map((e, k) => (
            <li key={k}>
              {fdate(e.date)} – {e.libelle} ({lienDossier(e.dossier)})
            </li>
          ))}
          <li>
            {b.vigilance.length} point{b.vigilance.length > 1 ? "s" : ""} de
            vigilance sur les dossiers ouverts
            {b.vigilance.length ? " :" : "."}
          </li>
          {b.vigilance.map((v, k) => (
            <li key={`v${k}`}>
              {v.texte} ({lienDossier(v.dossier)})
            </li>
          ))}
        </ul>
        <div className="muted petit" style={{ marginTop: 14 }}>
          Délai de réponse : temps entre le premier message reçu d'un échange et
          la réponse du service qui le suit, dans le même dossier. Montants :
          ceux lus sur les devis, bons de commande et factures.
        </div>
      </div>
    </Drawer>
  );
}

// --- Mise à jour ---------------------------------------------------------------------------------

interface ReglagesOutlook {
  pageTache?: string;
  deplacerVers: string;
  automatique: boolean;
  sousDossiers: boolean;
  rattrapageDepuis: string;
  rattrapageAtteint: string | null;
  rattrapageTermine: boolean;
  demandeLe: string | null;
  demandePar: string;
  progression?: Progression | null;
}
interface Progression {
  etape: "en attente" | "démarrage" | "lecture" | "terminé" | "erreur";
  texte: string;
  fait?: number;
  total?: number;
  maj: string;
}

/**
 * Mise à jour demandée ou en cours, avec un signe de vie récent (mêmes règles que le serveur) : en attente,
 * la demande peut patienter jusqu'au prochain passage de la veille ; en lecture, plus de 20 minutes sans
 * nouvelle signifie qu'elle s'est interrompue.
 */
const demandeEnCours = (o: ReglagesOutlook) => {
  // « En attente » : la demande patiente jusqu'à « mets à jour l'assistant » dans la session de travail.
  const p = o.progression;
  if (p && ["en attente", "démarrage", "lecture"].includes(p.etape))
    return dayjs().diff(dayjs(p.maj), "minute") < (p.etape === "en attente" ? 24 * 60 : 20);
  return !!o.demandeLe && dayjs().diff(dayjs(o.demandeLe), "minute") < 15;
};
const demandeOubliee = (o: ReglagesOutlook) =>
  !!o.demandeLe && !demandeEnCours(o);

/** Message de progression de la mise à jour, visible en haut de l'onglet. */
function BandeauProgression({ p, actif, annuler }: { p: Progression; actif: boolean; annuler?: () => void }) {
  const [, setTic] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTic((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const secondes = Math.max(0, dayjs().diff(dayjs(p.maj), "second"));
  const depuis = secondes < 60 ? `il y a ${secondes} s` : `il y a ${Math.round(secondes / 60)} min`;
  const pct = p.total ? Math.min(100, Math.round(((p.fait ?? 0) / p.total) * 100)) : null;
  const libelle: Record<Progression["etape"], string> = {
    "en attente": "Demande enregistrée",
    démarrage: "Démarrage",
    lecture: "Lecture d'Outlook",
    terminé: "Terminé",
    erreur: "Interrompu",
  };
  const classe = p.etape === "terminé" ? "ok" : p.etape === "erreur" || !actif ? "ko" : "encours";
  return (
    <div className={`progression ${classe}`} role="status" aria-live="polite">
      <div className="ligne">
        {actif && <SyncOutlined spin />}
        <b>{!actif && classe === "ko" && p.etape !== "erreur" ? "Sans nouvelle" : libelle[p.etape]}</b>
        <span className="texte">{p.texte}</span>
        <span className="muted">{depuis}</span>
        {actif && annuler && (
          <button className="lien" onClick={annuler}>
            annuler
          </button>
        )}
      </div>
      {pct !== null && (
        <div className="barre" aria-label={`${p.fait} sur ${p.total}`}>
          <i style={{ width: `${pct}%` }} />
          <span>
            {p.fait} / {p.total}
          </span>
        </div>
      )}
    </div>
  );
}

/** Avancement du rattrapage, en pourcentage de la période à reprendre (de la date de départ à aujourd'hui). */
function avancementRattrapage(o: ReglagesOutlook): number | null {
  if (!o.rattrapageDepuis) return null;
  if (o.rattrapageTermine) return 100;
  if (!o.rattrapageAtteint) return 0;
  const total = aujourdhui().diff(dayjs(o.rattrapageDepuis), "day");
  const fait = aujourdhui().diff(dayjs(o.rattrapageAtteint), "day");
  return total > 0
    ? Math.max(0, Math.min(99, Math.round((fait / total) * 100)))
    : 100;
}

function ReglagesLecture({
  o,
  apres,
}: {
  o: ReglagesOutlook;
  apres: () => void;
}) {
  const [dossier, setDossier] = useState(o.deplacerVers);
  const [deplacer, setDeplacer] = useState(!!o.deplacerVers);
  const [parEvenement, setParEvenement] = useState(o.sousDossiers);
  const [auto, setAuto] = useState(o.automatique);
  const [page, setPage] = useState(o.pageTache ?? "");
  const [depuis, setDepuis] = useState(o.rattrapageDepuis);
  const [envoi, setEnvoi] = useState(false);
  const modifie =
    (deplacer ? dossier.trim() : "") !== o.deplacerVers ||
    parEvenement !== o.sousDossiers ||
    auto !== o.automatique ||
    depuis !== o.rattrapageDepuis;
  const enregistrer = async () => {
    setEnvoi(true);
    try {
      if (
        await lancer(
          api.put("/assistant/outlook/reglages", {
            deplacerVers: deplacer ? dossier.trim() : "",
            sousDossiers: parEvenement,
            automatique: auto,
            rattrapageDepuis: depuis,
          }),
        )
      )
        apres();
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <div className="reglages">
      <Text strong>Réglages de la lecture</Text>
      <label>
        Passages
        <select
          value={auto ? "auto" : "demande"}
          onChange={(e) => setAuto(e.target.value === "auto")}
        >
          <option value="auto">
            {MAJ("Automatiques, toutes les heures en semaine de 8 h à 18 h, et à la demande")}
          </option>
          <option value="demande">
            {MAJ("À la demande seulement (bouton « Mettre à jour maintenant »)")}
          </option>
        </select>
      </label>
      <label className="case">
        <input
          type="checkbox"
          checked={deplacer}
          onChange={(e) => setDeplacer(e.target.checked)}
        />{" "}
        Une fois traité, déplacer le mail de la boîte de réception vers le
        dossier Outlook :
      </label>
      <input
        type="text"
        value={dossier}
        disabled={!deplacer}
        onChange={(e) => setDossier(e.target.value)}
        placeholder="DKEVENTS"
      />
      <label className="case">
        <input
          type="checkbox"
          checked={parEvenement}
          disabled={!deplacer}
          onChange={(e) => setParEvenement(e.target.checked)}
        />{" "}
        Ranger en trois niveaux, comme dans OneDrive : {dossier.trim() || "DKEVENTS"} →
        01_Evenements → La Féerique 2026, 02_Branches → Logistique (hors
        événement), 03_Non_classes ; 00_Entrants pour les mails pas encore
        analysés.
      </label>
      <label>
        Page de la tâche planifiée
        <input type="text" value={page} onChange={(e) => setPage(e.target.value)} placeholder="Adresse de la page de la tâche" />
      </label>
      <label>
        Reprendre aussi les mails reçus depuis le
        <input
          type="date"
          value={depuis}
          onChange={(e) => setDepuis(e.target.value)}
        />
      </label>
      <div className="muted petit" style={{ marginTop: 4 }}>
        Laissez la date vide pour ne lire que les nouveaux mails. Changer la
        date relance le rattrapage à partir de celle-ci.
      </div>
      <Space style={{ marginTop: 10 }}>
        <Button
          type="primary"
          loading={envoi}
          disabled={!modifie || (deplacer && !dossier.trim())}
          onClick={enregistrer}
        >
          Enregistrer
        </Button>
      </Space>
    </div>
  );
}

interface EtatRangement {
  niveaux: Record<string, string>;
  racineOneDrive: string;
  dossierOutlook: string;
  branches: { branche: string; chemin: string }[];
  index: { le: string; chemin: string } | null;
}
interface ADeplacer {
  totaux: { mails: number; inconnus: number; pieces: number };
  parCible: Record<string, number>;
}

/**
 * Arborescence de rangement, sur le modèle de l'assistant d'origine (00_Entrants, 01_Evenements, 02_Branches,
 * 03_Non_classes, 99_Index), avec les déplacements qui attendent la prochaine mise à jour.
 */
function BlocRangement({ ouvert }: { ouvert: boolean }) {
  const [etat, setEtat] = useState<EtatRangement | null>(null);
  const [attente, setAttente] = useState<ADeplacer | null>(null);
  useEffect(() => {
    if (!ouvert) return;
    api.get<EtatRangement>("/assistant/rangement").then(setEtat).catch(() => setEtat(null));
    api.get<ADeplacer>("/assistant/rangement/a-deplacer?limite=0").then(setAttente).catch(() => setAttente(null));
  }, [ouvert]);
  if (!etat) return null;
  const n = etat.niveaux;
  const compte = (prefixe: string) =>
    Object.entries(attente?.parCible ?? {})
      .filter(([c]) => c.includes(`/${prefixe}`))
      .reduce((t, [, v]) => t + v, 0);
  const contenu = (chemin: string, libelle: string) => {
    const k = compte(chemin);
    return (
      <>
        <a className="lien-pj" href={lienPiecesJointes(chemin)} target="_blank" rel="noreferrer">
          {chemin.split("/").pop()}
        </a>{" "}
        {libelle && <span className="muted">{libelle}</span>}
        {k > 0 && <span className="tag">{k} mail{k > 1 ? "s" : ""} à y déplacer</span>}
      </>
    );
  };
  const ligne = (chemin: string, libelle: string) => <li key={chemin}>{contenu(chemin, libelle)}</li>;
  return (
    <div>
      <Text strong>Rangement</Text>
      <Paragraph type="secondary" style={{ margin: "4px 0" }}>
        Même arborescence dans OneDrive ({etat.racineOneDrive.replace("/", " → ")}) et dans Outlook (
        {etat.dossierOutlook || "mails laissés dans la boîte de réception"}).
      </Paragraph>
      <ul className="aide arbo">
        {ligne(n.entrants, "mails repris sans analyse, en attente")}
        {ligne(n.evenements, "un dossier par événement")}
        <li>
          {contenu(n.branches, "hors événement")}
          <ul>{etat.branches.map((b) => ligne(b.chemin, ""))}</ul>
        </li>
        {ligne(n.nonClasses, "ni événement ni branche")}
        <li>
          <a className="lien-pj" href={lienPiecesJointes(n.index)} target="_blank" rel="noreferrer">
            {n.index}
          </a>{" "}
          <span className="muted">
            {etat.index
              ? `copie de l'index déposée le ${dayjs(etat.index.le).format("DD/MM/YYYY à HH:mm")}`
              : "copie de l'index : pas encore déposée"}
          </span>
        </li>
      </ul>
      {attente && (attente.totaux.mails > 0 || attente.totaux.pieces > 0) ? (
        <Paragraph type="secondary" style={{ margin: 0 }}>
          À la prochaine mise à jour : {attente.totaux.mails} mail{attente.totaux.mails > 1 ? "s" : ""} à ranger
          {attente.totaux.inconnus ? ` (dont ${attente.totaux.inconnus} dont l'emplacement actuel est inconnu, retrouvés par recherche)` : ""}
          {attente.totaux.pieces ? ` et ${attente.totaux.pieces} pièce${attente.totaux.pieces > 1 ? "s" : ""} jointe${attente.totaux.pieces > 1 ? "s" : ""} à déplacer dans OneDrive` : ""}.
        </Paragraph>
      ) : (
        attente && <Paragraph type="secondary" style={{ margin: 0 }}>Tout est rangé à sa place.</Paragraph>
      )}
    </div>
  );
}

interface EtatSas {
  total: number;
  totaux: Record<"1" | "2" | "3" | "4", number>;
  libelles: Record<"1" | "2" | "3" | "4", string>;
}

/**
 * Le sas (00_Entrants) : dossiers repris sans analyse, lus dans l'ordre de ce qui sert le plus aujourd'hui.
 * La lecture se lance par « analyse le sas » ; la priorité 4 peut sortir du sas sans relecture.
 */
function BlocSas({ ouvert, apres }: { ouvert: boolean; apres: () => void }) {
  const [etat, setEtat] = useState<EtatSas | null>(null);
  const charger = () => api.get<EtatSas>("/assistant/sas?limite=0").then(setEtat).catch(() => setEtat(null));
  useEffect(() => {
    if (ouvert) charger();
  }, [ouvert]);
  if (!etat) return null;
  if (!etat.total)
    return (
      <div>
        <Text strong>Sas (00_Entrants)</Text>
        <Paragraph type="secondary" style={{ margin: "4px 0 0" }}>
          Le sas est vide : tous les dossiers repris ont été lus ou triés.
        </Paragraph>
      </div>
    );
  const sortir = async () => {
    if (await lancer(api.post("/assistant/sas/sans-lecture", {}))) {
      await charger();
      apres();
    }
  };
  return (
    <div>
      <Text strong>Sas (00_Entrants) : {etat.total} dossier{etat.total > 1 ? "s" : ""} à lire</Text>
      <Paragraph type="secondary" style={{ margin: "4px 0" }}>
        Lecture détaillée dans cet ordre, quand vous demandez « analyse le sas ». Chaque dossier lu reçoit son
        résumé, ses actions, sa proposition de réponse et ses pièces jointes, puis rejoint son rangement.
      </Paragraph>
      <ol className="aide sas">
        {(["1", "2", "3", "4"] as const).map((k) => (
          <li key={k} className={etat.totaux[k] ? "" : "muted"}>
            {etat.libelles[k]} : <b>{etat.totaux[k]}</b>
            {k === "4" && etat.totaux[k] > 0 && (
              <Popconfirm
                title="Sortir ces dossiers du sas sans les relire ?"
                description={
                  <div style={{ maxWidth: 320 }}>
                    Ce sont des dossiers que l'application propose d'archiver ou d'éliminer (événement terminé sans
                    suite, notifications RH…). Ils passent « analysé » et rejoignent leur rangement à la prochaine
                    mise à jour. « Remettre à analyser », dans chaque fiche, annule ce choix.
                  </div>
                }
                okText="Sortir du sas"
                cancelText="Garder"
                onConfirm={sortir}
              >
                <button className="lien" style={{ marginLeft: 8 }}>
                  sortir sans relecture
                </button>
              </Popconfirm>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function PanneauMiseAJour({
  ouvert,
  fermer,
  releve,
  relever,
  releveEnCours,
  dernier,
  nbCorrections,
  exporter,
  apres,
}: {
  ouvert: boolean;
  fermer: () => void;
  releve: EtatReleve;
  relever: () => void;
  releveEnCours: boolean;
  dernier: Index["dernierImport"];
  nbCorrections: number;
  exporter: () => void;
  apres: () => void;
}) {
  const [envoi, setEnvoi] = useState(false);
  const [ancien, setAncien] = useState(false);
  const [aRanger, setARanger] = useState<{
    racine: string;
    pieces: { dossierOneDrive: string }[];
  } | null>(null);
  useEffect(() => {
    if (ouvert)
      api
        .get<{ racine: string; pieces: { dossierOneDrive: string }[] }>(
          "/assistant/pieces/a-ranger",
        )
        .then(setARanger)
        .catch(() => setARanger(null));
  }, [ouvert]);
  const o = releve.outlook;
  const avancement = avancementRattrapage(o);

  const importer = async (fichier: File) => {
    setEnvoi(true);
    try {
      const texte = await fichier.text();
      // donnees.js (« window.DONNEES = {…} ») est accepté comme donnees.json.
      const json = JSON.parse(
        texte
          .replace(/^﻿/, "")
          .replace(/^\s*window\.DONNEES\s*=\s*/, "")
          .replace(/;\s*$/, ""),
      );
      if (await lancer(api.post("/assistant/import", json))) apres();
    } catch {
      message.error(
        "Fichier illisible : déposez le donnees.json produit par l'assistant",
      );
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Drawer
      open={ouvert}
      onClose={fermer}
      width={620}
      title="Mise à jour des dossiers"
    >
      <div className="asst panneau">
        <style>{CSS}</style>
        <Space direction="vertical" size="large" style={{ width: "100%" }}>
          <div>
            <Paragraph style={{ marginBottom: 8 }}>
              {o.automatique
                ? "Les mails du service sont lus dans Outlook toutes les heures en semaine, de 8 h à 18 h, et à votre demande"
                : "Les mails du service sont lus dans Outlook à votre demande"}{" "}
              : chaque conversation rejoint son dossier, ses pièces jointes sont
              rangées dans OneDrive et les montants alimentent le suivi
              budgétaire.
              {o.deplacerVers
                ? ` Les mails traités sont ensuite déplacés vers le dossier Outlook « ${o.deplacerVers} »${o.sousDossiers ? ", rangés par événement, par branche ou en non classés" : ""}.`
                : ""}
            </Paragraph>
            <Space wrap>
              <Button
                type="primary"
                icon={<SyncOutlined spin={releveEnCours} />}
                onClick={relever}
                disabled={releveEnCours || demandeEnCours(o)}
              >
                {demandeEnCours(o) ? "Mise à jour en cours…" : "Mettre à jour maintenant"}
              </Button>
              {o.demandeLe && (
                <Button
                  onClick={async () => {
                    if (await lancer(api.delete("/assistant/outlook/demande"))) apres();
                  }}
                >
                  Annuler la demande
                </Button>
              )}
              <Text type="secondary">
                {demandeEnCours(o)
                  ? o.progression?.texte ?? `Demandée à ${dayjs(o.demandeLe).format("HH:mm")}`
                  : o.automatique
                    ? `Prochain passage automatique vers ${dayjs(releve.prochainPassage).format(dayjs(releve.prochainPassage).isSame(dayjs(), "day") ? "HH:mm" : "ddd DD/MM à HH:mm")}`
                    : "La lecture démarre dès le clic"}
              </Text>
            </Space>
            <div className="muted petit" style={{ marginTop: 6 }}>
              Le bouton enregistre la demande. Elle est traitée dès que vous dites « mets à jour l'assistant » dans
              la session de travail ; l'avancement s'affiche alors en haut de l'onglet.
            </div>
            {demandeOubliee(o) && (
              <div className="note">
                La mise à jour demandée le {dayjs(o.demandeLe).format("DD/MM à HH:mm")} n'a
                pas abouti : le poste du chef de service était peut-être éteint, Chrome fermé
                ou la session Outlook expirée. Vous pouvez la relancer.
              </div>
            )}
            <div className="muted petit" style={{ marginTop: 8 }}>
              {releve.derniereLectureOutlook
                ? `Dernière lecture le ${dayjs(releve.derniereLectureOutlook).format("DD/MM/YYYY à HH:mm")}.`
                : "Aucune lecture pour l’instant."}{" "}
              La lecture a besoin du poste du chef de service allumé, avec
              Chrome ouvert.
            </div>
          </div>

          {avancement !== null && (
            <div>
              <Text strong>
                Reprise des mails depuis le {fdate(o.rattrapageDepuis)}
              </Text>
              <div className="jauge" title={`${avancement} %`}>
                <span style={{ width: `${avancement}%` }} />
              </div>
              <div className="muted petit">
                {o.rattrapageTermine
                  ? "Terminée : tous les mails de la période ont été lus."
                  : o.rattrapageAtteint
                    ? `${avancement} % : mails lus jusqu'au ${fdate(o.rattrapageAtteint)} en remontant le temps. Chaque passage traite une trentaine de conversations après les nouveaux mails.`
                    : "Pas encore commencée : elle démarre au prochain passage, après les nouveaux mails."}
              </div>
            </div>
          )}

          <ReglagesLecture
            key={`${o.deplacerVers}|${o.sousDossiers}|${o.automatique}|${o.rattrapageDepuis}|${o.pageTache}`}
            o={o}
            apres={apres}
          />

          <BlocRangement ouvert={ouvert} />

          <BlocSas ouvert={ouvert} apres={apres} />

          {aRanger && (
            <div>
              <Text strong>Pièces jointes dans OneDrive</Text>
              <Paragraph type="secondary" style={{ margin: "4px 0 0" }}>
                {aRanger.pieces.length === 0
                  ? `Toutes les pièces jointes sont rangées (${aRanger.racine.replace("/", " → ")}).`
                  : `${aRanger.pieces.length} pièce${aRanger.pieces.length > 1 ? "s" : ""} jointe${aRanger.pieces.length > 1 ? "s" : ""} encore à ranger dans OneDrive (${aRanger.racine.replace("/", " → ")}), dans ${[...new Set(aRanger.pieces.map((p) => p.dossierOneDrive))].join(", ")}.`}
              </Paragraph>
            </div>
          )}

          <div>
            <Text strong>Consignes de classement</Text>
            <ul className="aide">
              <li>
                Au-dessus d'un mail transféré, écrivez{" "}
                <code>#feerique #logistique</code> (événement, branche),{" "}
                <code>#D12</code> (dossier précis) ou <code>#urgent</code>{" "}
                (priorité haute). Le reste du texte devient une remarque dans la
                fiche.
              </li>
              <li>
                Sans consigne, le mail rejoint sa conversation, le dossier de
                son expéditeur ou l'événement qu'il cite ; sinon il part « à
                classer ».
              </li>
              <li>
                Les mails sans rapport avec le service (lettres d'information,
                invitations extérieures) restent dans la boîte de réception,
                marqués « DK traité ».
              </li>
            </ul>
          </div>

          {releve.derniers.length > 0 && (
            <div>
              <Text strong>Derniers passages</Text>
              <table className="releves">
                <thead>
                  <tr>
                    <th>Quand</th>
                    <th>Lus</th>
                    <th>Ajoutés</th>
                    <th>Dossiers créés</th>
                    <th>Pièces</th>
                    <th>Déplacés</th>
                    <th>Remarque</th>
                  </tr>
                </thead>
                <tbody>
                  {releve.derniers.map((r) => (
                    <tr key={r._id}>
                      <td>{dayjs(r.debut).format("DD/MM HH:mm")}</td>
                      <td>{r.lus}</td>
                      <td>{r.nouveaux}</td>
                      <td>{r.dossiersCrees}</td>
                      <td>{r.pieces ?? 0}</td>
                      <td>{r.deplaces ?? 0}</td>
                      <td>{r.erreur || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <button className="lien-gris" onClick={() => setAncien(!ancien)}>
              {ancien ? "▾" : "▸"} Importer un index de l'assistant (ancien
              mode)
            </button>
            {ancien && (
              <div style={{ marginTop: 8 }}>
                <Upload.Dragger
                  accept=".json,.js"
                  multiple={false}
                  showUploadList={false}
                  disabled={envoi}
                  beforeUpload={(f) => {
                    importer(f);
                    return false;
                  }}
                >
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined />
                  </p>
                  <p className="ant-upload-text">Déposez ici donnees.json</p>
                  <p className="ant-upload-hint">
                    Remplace les fiches de l'assistant (D01…). Les dossiers et
                    mails lus dans Outlook, les rattachements, tâches, statuts
                    corrigés et notes sont conservés.
                  </p>
                </Upload.Dragger>
                {nbCorrections > 0 && (
                  <Button style={{ marginTop: 8 }} onClick={exporter}>
                    Télécharger mes corrections ({nbCorrections} dossier
                    {nbCorrections > 1 ? "s" : ""})
                  </Button>
                )}
                {dernier && (
                  <div className="muted petit" style={{ marginTop: 8 }}>
                    Dernier import le{" "}
                    {dayjs(dernier.createdAt).format("DD/MM/YYYY à HH:mm")} par{" "}
                    {dernier.par} : {dernier.compte.dossiers} dossiers,{" "}
                    {dernier.compte.mails} mails.
                  </div>
                )}
              </div>
            )}
          </div>
        </Space>
      </div>
    </Drawer>
  );
}

// --- Styles repris de l'application d'origine de l'assistant ---------------------------------------

const CSS = `
.asst{--bg:#f4f5f2;--panel:#fff;--ink:#1d2a33;--muted:#5f6b73;--line:#dde1dc;--navy:#16324f;--sea:#1f6f8b;--sand:#e9e2d0;
  --red:#b3392f;--amber:#b7791f;--green:#2f7d4f;--grey:#7a838a;background:var(--bg);color:var(--ink);font-size:14px;line-height:1.45;
  border-radius:8px;overflow:hidden}
.asst header{background:var(--navy);color:#fff;padding:14px 24px;display:flex;align-items:center;gap:24px;flex-wrap:wrap}
.asst header h1{font-size:18px;margin:0;font-weight:600;color:#fff}
.asst header .sub{font-size:12px;opacity:.75}
.asst .kpis{display:flex;gap:10px;margin-left:auto;flex-wrap:wrap;align-items:stretch}
.asst .kpi{background:rgba(255,255,255,.1);border-radius:6px;padding:6px 12px;min-width:92px;cursor:pointer}
.asst .kpi b{display:block;font-size:20px;line-height:1.1}
.asst .kpi span{font-size:11px;opacity:.85}
.asst .kpi.alert b{color:#ffb4a8}
.asst .kpi.copil b{color:#ffd88a}
.asst .kpi.sas b{color:#a8d8ff}
.asst .kpi.sas.vide{opacity:.55}
.asst .btn.primaire{background:var(--sea);color:#fff}
.asst .progression{margin:10px 0;padding:8px 12px;border-radius:6px;border:1px solid #c9d8e6;background:#f2f7fb}
.asst .progression.ok{border-color:#bfe0cc;background:#eef8f2}
.asst .progression.ko{border-color:#f0c8bf;background:#fdf3f1}
.asst .progression .ligne{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.asst .progression .texte{flex:1;min-width:200px}
.asst .progression .barre{position:relative;height:16px;margin-top:6px;background:#dfe8f0;border-radius:8px;overflow:hidden}
.asst .progression .barre i{position:absolute;inset:0 auto 0 0;background:var(--sea);transition:width .6s}
.asst .progression .barre span{position:relative;font-size:11px;padding-left:8px;line-height:16px;color:#0b2a44}
.asst .maj{border:1px solid rgba(255,255,255,.6);background:#fff;color:var(--navy);border-radius:6px;padding:6px 14px;font:inherit;font-weight:600;cursor:pointer}
.asst .maj:hover{background:#e9f2f6}
.asst .stale .btn.petit{padding:2px 10px;font-size:12px;margin-left:6px;border-color:#8a2a21;color:#8a2a21}
.asst .stale.err{background:#fde8e5;color:#8a2a21;border-bottom-color:#f2c2bb}
.asst .lien.clair{color:#cfe3ec;font-size:12px;padding:0;text-decoration:underline}
.asst .lien-gris{border:0;background:none;color:var(--muted);cursor:pointer;font:inherit;padding:0}
.asst .tag.neuf{background:#dff0e6;color:var(--green);font-weight:600}
.asst .tag.brut{background:#f3ead6;color:#8a6414;font-weight:600}
.asst .st-annule{background:#eceff1;color:#78858f;text-decoration:line-through}
.asst .annulee{background:#f4f5f6;border-left:3px solid #9aa5ad;padding:8px 10px;margin:8px 0;border-radius:4px}
.asst .group.a-classer h2{color:var(--amber)}
.asst .petit{font-size:12px}
.asst .classement select{max-width:260px}
.asst .mails{display:flex;flex-direction:column;gap:6px}
.asst .mail{border:1px solid var(--line);border-radius:5px;padding:6px 8px;background:#fff}
.asst .mail.envoye{background:#f5f8fa}
.asst .mail .entete{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline;font-size:13px}
.asst .mail .sens{color:var(--sea);font-weight:700}
.asst .mail .quand{color:var(--muted);font-size:12px}
.asst .mail .objet{color:var(--ink)}
.asst .mail .details{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:12px;margin-top:3px}
.asst .mail .deplacer{font-size:12px;padding:2px 4px;max-width:220px}
.asst .mail .corps pre{white-space:pre-wrap;font:inherit;font-size:13px;background:#fafaf8;border-radius:4px;padding:8px;margin:6px 0 0;max-height:320px;overflow:auto}
.asst .stale{background:#fff1d6;color:#7a4b00;padding:8px 24px;font-size:13px;border-bottom:1px solid #efdca8}
.asst nav{display:flex;gap:2px;padding:0 24px;background:var(--panel);border-bottom:1px solid var(--line);overflow-x:auto}
.asst nav button{border:0;background:none;padding:12px 16px;font:inherit;color:var(--muted);cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}
.asst nav button.on{color:var(--navy);border-bottom-color:var(--sea);font-weight:600}
.asst .filters{display:flex;gap:10px;padding:14px 24px;flex-wrap:wrap;align-items:center}
.asst select,.asst input[type=search],.asst textarea{font:inherit;border:1px solid var(--line);border-radius:5px;padding:7px 9px;background:#fff;color:var(--ink)}
.asst input[type=search]{min-width:240px}
.asst .btn{border:1px solid var(--sea);color:var(--sea);background:#fff;border-radius:5px;padding:7px 12px;font:inherit;cursor:pointer}
.asst .lien{border:0;background:none;color:var(--sea);cursor:pointer;font:inherit;font-size:12px;padding:0 4px}
.asst main{padding:0 24px 30px}
.asst .annees{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}
.asst .lot{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0 8px;min-height:32px;position:sticky;top:0;z-index:2;background:var(--bg,#f5f7f9);padding:4px 0}
.asst .card .case{margin:0 2px 0 0;cursor:pointer}
.asst .card.coche{outline:2px solid var(--navy);outline-offset:-2px}
.asst .tag.cy-archiver{background:#eef1f4;color:#5f6b73}
.asst .tag.cy-eliminer{background:#fdecec;color:#b42318}
.asst .tag.cy-trier{background:#fff6e5;color:#9a6700}
.asst .tag.cy-archive{background:#eef1f4;color:#5f6b73}
.asst .annees button{border:1px solid var(--line);background:var(--panel);border-radius:16px;padding:5px 12px;font:inherit;color:var(--muted);cursor:pointer}
.asst .annees button.on{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:600}
.asst .annees button span{margin-left:6px;font-size:11px;opacity:.75}
.asst .group{margin:18px 0 6px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.asst .group h2{font-size:15px;margin:0;color:var(--navy)}
.asst .group small{color:var(--muted)}
.asst .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
.asst .card{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--grey);border-radius:6px;padding:12px 14px;cursor:pointer;transition:box-shadow .15s}
.asst .card:hover{box-shadow:0 2px 10px rgba(0,0,0,.08)}
.asst .card.p-Haute{border-left-color:var(--red)}
.asst .card.p-Normale{border-left-color:var(--sea)}
.asst .card h3{font-size:14px;margin:4px 0 6px;font-weight:600}
.asst .meta{display:flex;gap:6px;flex-wrap:wrap;font-size:12px;color:var(--muted)}
.asst .tag{display:inline-block;font-size:11px;padding:2px 7px;border-radius:10px;background:var(--sand);color:var(--ink)}
.asst .st{font-weight:600}
.asst .st-todo{background:#f6d9d5;color:var(--red)}
.asst .st-wait{background:#f6e8cf;color:var(--amber)}
.asst .st-run{background:#d6e9ef;color:var(--sea)}
.asst .st-done{background:#d9ecdf;color:var(--green)}
.asst .st-info{background:#e6e8ea;color:var(--grey)}
.asst .next{font-size:12px;margin-top:8px}
.asst .next b{color:var(--navy)}
.asst .warn{font-size:12px;color:var(--amber);margin-top:4px}
.asst .note-carte{font-size:12px;color:var(--sea);margin-top:4px;font-style:italic}
.asst table{width:100%;border-collapse:collapse;background:var(--panel);border:1px solid var(--line);border-radius:6px;overflow:hidden;margin-top:14px}
.asst th,.asst td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
.asst th{background:#eef0ec;font-size:12px;color:var(--muted);font-weight:600}
.asst tr.click{cursor:pointer}
.asst tr.click:hover td{background:#f8f9f6}
.asst .late td:first-child{color:var(--red);font-weight:600}
.asst .soon td:first-child{color:var(--amber);font-weight:600}
.asst .empty{color:var(--muted);padding:30px;text-align:center}
.asst .muted{color:var(--muted)}
.asst .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.asst .totals{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin:14px 0}
.asst .tot{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:12px}
.asst .tot b{font-size:20px;display:block;color:var(--navy)}
.asst .note{background:#fff8e6;border:1px solid #efdca8;border-radius:6px;padding:10px 12px;font-size:13px;margin:12px 0}
.asst .h3{font-size:14px;color:var(--navy);margin:18px 0 0}
.asst footer{color:var(--muted);font-size:12px;padding:0 24px 20px}
.asst.fiche{background:var(--panel);padding:22px 26px;border-radius:0;position:relative;min-height:100%}
.asst.fiche.grande{padding:22px 30px 26px;max-height:calc(100vh - 48px);overflow:auto;border-radius:8px}
.asst.fiche.grande h2{font-size:21px;padding-right:30px}
.asst .fiche-colonnes{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(300px,1fr);gap:28px;margin-top:10px}
.asst .fiche-colonnes .synthese{min-width:0}
.asst .fiche-colonnes .gestion{background:#f6f7f4;border:1px solid var(--line);border-radius:8px;padding:4px 16px 14px;align-self:start}
.asst .fiche-colonnes .gestion .row.classement{flex-wrap:wrap}
.asst .fiche-colonnes .gestion select{max-width:100%}
.asst h3.bloc{margin:12px 0 0;font-size:13px;text-transform:uppercase;letter-spacing:.8px;color:var(--navy);border-bottom:2px solid var(--navy);padding-bottom:4px}
.asst .fiche-mails{margin-top:22px;border-top:1px solid var(--line)}
.asst .pj-liste{border:1px solid var(--line);border-radius:6px;padding:2px 10px}
.asst .pj-liste .pj:last-child{border-bottom:0}
@media (max-width:900px){.asst .fiche-colonnes{grid-template-columns:1fr}}
.asst.fiche h2{margin:6px 0 4px;font-size:18px;color:var(--navy)}
.asst.fiche h4{margin:18px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.6px;color:var(--muted)}
.asst.fiche ul{margin:0;padding-left:18px}
.asst.fiche li{margin:2px 0}
.asst .close{position:absolute;top:14px;right:16px;border:0;background:none;font-size:22px;cursor:pointer;color:var(--muted)}
.asst pre.draft{white-space:pre-wrap;background:#f6f7f4;border:1px solid var(--line);border-radius:5px;padding:10px;font-size:13px;line-height:1.5;margin:0;font-family:inherit}
.asst textarea{width:100%;min-height:70px}
.asst.panneau{background:none;overflow:visible}
.asst .reglages{background:#f6f7f4;border:1px solid var(--line);border-radius:6px;padding:12px 14px}
.asst .reglages label{display:block;margin-top:8px;font-size:13px;color:var(--muted)}
.asst .reglages input,.asst .reglages select{display:block;width:100%;margin-top:3px;font:inherit;border:1px solid var(--line);border-radius:5px;padding:7px 9px;background:#fff;color:var(--ink)}
.asst .lien.danger{color:var(--red)}
.asst .reglages label.case{display:flex;gap:8px;align-items:flex-start;color:var(--ink)}
.asst .reglages label.case input{display:inline-block;width:auto;margin-top:3px}
.asst.bilan .totals{grid-template-columns:repeat(4,1fr);margin-top:0}
.asst.bilan .tot{font-size:12px;color:var(--muted)}
.asst.bilan .deux{display:grid;grid-template-columns:2fr 1fr;gap:12px}
.asst.bilan .deux table{margin-top:6px}
.asst.bilan table{margin-top:6px}
.asst .alerte{color:var(--red);font-weight:600}
.asst .jauge{height:8px;background:var(--line);border-radius:4px;overflow:hidden;margin:6px 0 4px}
.asst .jauge span{display:block;height:100%;background:var(--sea)}
.asst tr.choisi td{background:#eef5f8}
.asst a.lien-pj{color:var(--sea);text-decoration:none;font-weight:600;white-space:nowrap}
.asst a.lien-pj:hover{text-decoration:underline}
.asst input.champ-od{font:inherit;font-size:12px;border:1px solid var(--line);border-radius:4px;padding:3px 6px;width:180px}
.asst ul.aide{margin:6px 0 0;padding-left:18px}
.asst ul.aide li{margin-bottom:4px}
.asst ul.aide.arbo ul{margin:4px 0 0;padding-left:18px}
.asst ul.aide.arbo .tag{margin-left:6px}
.asst ol.aide.sas{margin:6px 0 0;padding-left:20px}
.asst ol.aide.sas li{margin-bottom:3px}
.asst ul.aide code{background:var(--sand);border-radius:3px;padding:0 4px}
.asst table.releves{margin-top:6px;font-size:12px}
.asst .pj{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed var(--line);font-size:13px}
.asst .pj span{color:var(--muted);text-align:right}
`;

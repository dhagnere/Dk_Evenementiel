import { jsPDF } from 'jspdf';
import './pdfTexte';
import { autoTable } from 'jspdf-autotable';
import { estValide, type Evenement } from '../types';
import { formatTitreEvenement } from './formatTitre';
import { formatDate, majusculeInitiale } from './formatDate';
import { formatDuree } from './formatDuree';
import { chargerLogoPourPdf, type LogoCharge } from './logosPdf';

/** Même libellé que la pastille de l'écran : Date Clef, sinon Validé ou À valider. */
const libelleValidation = (e: Evenement) => (e.validParDateClef ? 'Date Clef' : estValide(e) ? 'Validé' : 'À valider');

const TITRE_APP = 'Calendrier Événements Dunkerque';
const MARGE = 40;
const HAUTEUR_LOGO = 28;

/**
 * jspdf-autotable pose `finalY` sur `doc.lastAutoTable` en effet de bord (non typé dans ses .d.ts,
 * `jsPDFDocument` y est déclaré `any`) : c'est le seul moyen documenté de savoir où reprendre après
 * un tableau pour enchaîner le suivant sans les superposer.
 */
function finalYDe(doc: jsPDF): number {
  return (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? MARGE;
}

/**
 * En-tête commun : titre de l'app et sous-titre à gauche, logo officiel dans le coin haut droit
 * (comme dans l'UI) avec la date/heure d'impression juste en dessous.
 */
function entete(doc: jsPDF, sousTitre: string, logo: LogoCharge | null): number {
  const largeurPage = doc.internal.pageSize.getWidth();

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(TITRE_APP, MARGE, MARGE - 4);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(sousTitre, MARGE, MARGE + 16);

  let yApresLogo = MARGE - 4;
  if (logo) {
    const largeurLogo = HAUTEUR_LOGO * (logo.largeur / logo.hauteur || 1);
    const yLogo = MARGE - 24;
    doc.addImage(logo.dataUrl, 'PNG', largeurPage - MARGE - largeurLogo, yLogo, largeurLogo, HAUTEUR_LOGO);
    yApresLogo = yLogo + HAUTEUR_LOGO + 12;
  }

  const maintenant = new Date();
  const texteImpression = `Imprimé le ${maintenant.toLocaleDateString('fr-FR')} à ${maintenant.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  doc.setFontSize(9);
  doc.setTextColor(140);
  doc.text(texteImpression, largeurPage - MARGE, yApresLogo, { align: 'right' });
  doc.setTextColor(0);

  const yLigne = MARGE + 26;
  doc.setDrawColor(220);
  doc.line(MARGE, yLigne, largeurPage - MARGE, yLigne);

  return yLigne + 20;
}

/**
 * Exporte en PDF les fiches détaillées de tous les événements d'un jour donné (une fiche par
 * événement, avec ses champs comme dans la pop-up du Calendrier), utile pour imprimer la journée.
 */
export async function exporterFicheJourPdf(jour: Date, evenements: Evenement[]): Promise<void> {
  const logo = await chargerLogoPourPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const largeurPage = doc.internal.pageSize.getWidth();

  const titreJour = majusculeInitiale(
    jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  );
  let y = entete(doc, titreJour, logo);

  if (evenements.length === 0) {
    doc.setFontSize(11);
    doc.text('Aucun événement ce jour.', MARGE, y);
  }

  for (const e of evenements) {
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 5 },
      columnStyles: { 0: { cellWidth: 130, fontStyle: 'bold' }, 1: { cellWidth: largeurPage - 2 * MARGE - 130 } },
      head: [
        [
          {
            content: formatTitreEvenement(e.nom),
            colSpan: 2,
            styles: {
              fillColor: estValide(e) ? [220, 245, 224] : [255, 235, 235],
              textColor: [20, 20, 20],
              fontStyle: 'bold',
              fontSize: 11,
              halign: 'left',
            },
          },
        ],
      ],
      body: [
        ['Lieu', e.lieu || '—'],
        ['Quartier', e.quartier || '—'],
        ['Nature', e.nature || '—'],
        ['Pilote', e.pilote || '—'],
        ['Direction pilote', e.directionPilote || '—'],
        ['Organisateur', e.organisateur || '—'],
        ['Type', e.type || '—'],
        ['Période', formatDuree(e) ?? formatDate(e.dateDeDebut)],
        ['Validation', libelleValidation(e)],
      ],
    });
    y = finalYDe(doc) + 16;
  }

  doc.save(`fiches-${jour.toISOString().slice(0, 10)}.pdf`);
}

type Rvb = [number, number, number];

/**
 * Case « Validation » de la Liste PDF : fond plein pour se lire d'un coup d'œil, même imprimé.
 * Date Clef en bleu, Validé en vert, À valider en rouge. Les teintes sont assez soutenues pour rester
 * distinctes en impression couleur et ne pas se confondre avec le bleu pâle des en-têtes de semaine.
 */
const FOND_DATE_CLEF: Rvb = [22, 119, 255];
const FOND_VALIDE: Rvb = [56, 158, 13];
const FOND_A_VALIDER: Rvb = [207, 19, 34];

function styleValidation(e: Evenement) {
  const fillColor = e.validParDateClef ? FOND_DATE_CLEF : estValide(e) ? FOND_VALIDE : FOND_A_VALIDER;
  return { fillColor, textColor: [255, 255, 255] as Rvb, fontStyle: 'bold' as const, halign: 'center' as const };
}

/**
 * Légende des couleurs sous l'en-tête, avec le décompte de chaque état : le lecteur du document
 * imprimé sait tout de suite combien d'événements restent à valider. Renvoie l'ordonnée suivante.
 */
function legendeValidation(doc: jsPDF, y: number, lignes: LigneExportPdf[]): number {
  const evenements = lignes.flatMap((l) => (l.type === 'evenement' ? [l.evenement] : []));
  const nbDateClef = evenements.filter((e) => e.validParDateClef).length;
  const nbValides = evenements.filter((e) => !e.validParDateClef && estValide(e)).length;
  const nbAValider = evenements.length - nbDateClef - nbValides;
  const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const entrees: [Rvb, string][] = [
    [FOND_DATE_CLEF, `${nbDateClef} ${nbDateClef > 1 ? 'dates clefs' : 'date clef'}`],
    [FOND_VALIDE, pluriel(nbValides, 'validé')],
    [FOND_A_VALIDER, `${nbAValider} à valider`],
  ];

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  let x = MARGE;
  for (const [couleur, texte] of entrees) {
    doc.setFillColor(...couleur);
    doc.rect(x, y - 7, 9, 9, 'F');
    doc.text(texte, x + 13, y);
    x += 13 + doc.getTextWidth(texte) + 18;
  }
  return y + 12;
}

/** Ligne de la Liste à exporter : soit un en-tête de semaine, soit un événement. */
export type LigneExportPdf = { type: 'entete'; label: string } | { type: 'evenement'; evenement: Evenement };

/** Exporte en PDF la Liste telle qu'affichée à l'écran (mêmes filtres, mêmes en-têtes de semaine). */
export async function exporterListePdf(lignes: LigneExportPdf[]): Promise<void> {
  const logo = await chargerLogoPourPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const y = legendeValidation(doc, entete(doc, 'Liste des événements', logo), lignes);

  const body = lignes.map((ligne) => {
    if (ligne.type === 'entete') {
      return [
        {
          content: ligne.label,
          colSpan: 5,
          styles: {
            fillColor: [230, 244, 255] as [number, number, number],
            textColor: [25, 88, 217] as [number, number, number],
            fontStyle: 'bold' as const,
            halign: 'left' as const,
          },
        },
      ];
    }
    const e = ligne.evenement;
    return [
      formatTitreEvenement(e.nom),
      e.quartier || '—',
      e.nature || '—',
      { content: libelleValidation(e), styles: styleValidation(e) },
      // La date d'une Date Clef reprend aussi le bleu, pour la repérer en parcourant la colonne Période.
      e.validParDateClef
        ? { content: formatDuree(e) ?? formatDate(e.dateDeDebut), styles: { textColor: FOND_DATE_CLEF, fontStyle: 'bold' as const } }
        : formatDuree(e) ?? formatDate(e.dateDeDebut),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: MARGE, right: MARGE },
    styles: { fontSize: 9 },
    headStyles: { fillColor: [29, 78, 216] },
    head: [['Nom', 'Quartier', 'Nature', 'Validation', 'Période']],
    body,
  });

  doc.save('liste-evenements.pdf');
}

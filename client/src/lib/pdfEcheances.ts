import { jsPDF } from 'jspdf';
import './pdfTexte';
import { autoTable } from 'jspdf-autotable';
import type { EcheanceSuivi, EvenementSuivi } from '../types';
import { formatTitreEvenement } from './formatTitre';
import { comparerNoms } from './libelles';
import { chargerLogoPourPdf } from './logosPdf';
import { decaler } from './projets';

/**
 * « Échéances du mois » : feuille de route d'une branche pour la réunion de service. Une page
 * d'ensemble (événements et étapes du mois), puis une feuille par branche : ce qu'elle a en retard et
 * ce qu'elle doit rendre dans le mois, avec une case à cocher.
 */
const MARGE = 36;
const BLEU: [number, number, number] = [0, 74, 153];
const ROUGE: [number, number, number] = [190, 51, 39];

type Ligne = EcheanceSuivi & { suivi: EvenementSuivi };

const jourCourt = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const dateCourte = (iso: string) => iso.split('-').reverse().join('/');
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

function finalY(doc: jsPDF): number {
  return (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? MARGE;
}

export async function exporterEcheancesPdf({
  mois,
  branches,
  complet,
  suivis,
  selection,
}: {
  /** AAAA-MM. */
  mois: string;
  branches: string[];
  /** Vrai : page d'ensemble puis toutes les branches ; faux : la seule feuille demandée. */
  complet: boolean;
  suivis: EvenementSuivi[];
  /** Vrai si le calendrier était limité à certains événements : le document le dit. */
  selection: boolean;
}): Promise<void> {
  const logo = await chargerLogoPourPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const nomMois = new Date(`${mois}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const debut = `${mois}-01`;
  const dansLeMois = (jour: string) => jour.startsWith(mois);

  // Les suivis clôturés n'attendent plus rien de personne.
  const ouverts = suivis.filter((s) => s.statut !== 'cloture');
  const lignes: Ligne[] = ouverts
    .flatMap((suivi) => [...(suivi.taches ?? []), ...(suivi.demarches ?? [])].map((e) => ({ ...e, suivi })))
    .sort((a, b) => a.date.localeCompare(b.date) || comparerNoms(a.suivi.titre, b.suivi.titre));
  const dela = (branche: string) => lignes.filter((l) => l.branche === branche || l.brancheRealise === branche);
  const duMois = (branche: string) => dela(branche).filter((l) => dansLeMois(l.date));
  const enSouffrance = (branche: string) => dela(branche).filter((l) => l.enRetard && l.date < debut);

  let premiere = true;
  const page = (titre: string, sousTitre: string): number => {
    if (!premiere) doc.addPage();
    premiere = false;
    if (logo) {
      const l = 26 * (logo.largeur / logo.hauteur || 1);
      doc.addImage(logo.dataUrl, 'PNG', largeur - MARGE - l, MARGE - 18, l, 26);
    }
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(titre, MARGE, MARGE);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`${sousTitre}${selection ? ` · sélection : ${pluriel(suivis.length, 'événement')}` : ''}`, MARGE, MARGE + 16);
    doc.setDrawColor(220);
    doc.line(MARGE, MARGE + 26, largeur - MARGE, MARGE + 26);
    return MARGE + 38;
  };

  if (complet) {
    const fin = decaler(`${decaler(debut, 31).slice(0, 7)}-01`, -1);
    const evenements = suivis
      .filter((s) => s.dateJour <= fin && (s.dateFin ?? s.dateJour) >= debut)
      .sort((a, b) => a.dateJour.localeCompare(b.dateJour) || comparerNoms(a.titre, b.titre));
    const etapes = ouverts
      .flatMap((suivi) => suivi.etapes.filter((e) => dansLeMois(e.date)).map((etape) => ({ suivi, etape })))
      .sort((a, b) => a.etape.date.localeCompare(b.etape.date) || comparerNoms(a.suivi.titre, b.suivi.titre));
    const y = page(`Échéances de ${nomMois}`, "Vue d'ensemble du service");
    const commun = { margin: { left: MARGE, right: MARGE, bottom: 36 }, styles: { fontSize: 9.5, cellPadding: 4 }, headStyles: { fillColor: BLEU } };
    autoTable(doc, {
      ...commun,
      startY: y,
      head: [['Événements du mois', 'Date', 'Lieu', 'Niveau']],
      body: evenements.length
        ? evenements.map((s) => [
            formatTitreEvenement(s.titre),
            `${dateCourte(s.dateJour)}${s.dateFin && s.dateFin !== s.dateJour ? ` au ${dateCourte(s.dateFin)}` : ''}`,
            s.lieu || '—',
            `N${s.niveau}`,
          ])
        : [[{ content: 'Aucun événement suivi ce mois-ci.', colSpan: 4 }]],
      columnStyles: { 1: { cellWidth: 140 }, 2: { cellWidth: 220 }, 3: { cellWidth: 50 } },
    });
    autoTable(doc, {
      ...commun,
      startY: finalY(doc) + 14,
      head: [['Étapes à franchir', 'Échéance', 'Événement', 'Tâches faites', 'État']],
      body: etapes.length
        ? etapes.map(({ suivi, etape }) => [
            `${etape.code} ${etape.libelle}`,
            jourCourt(etape.date),
            formatTitreEvenement(suivi.titre),
            `${etape.faites}/${etape.total}`,
            etape.franchie ? 'Franchie' : etape.enRetard ? { content: 'En retard', styles: { textColor: ROUGE, fontStyle: 'bold' as const } } : 'À venir',
          ])
        : [[{ content: 'Aucune étape ce mois-ci.', colSpan: 5 }]],
      columnStyles: { 0: { cellWidth: 150 }, 1: { cellWidth: 100 }, 3: { cellWidth: 80 }, 4: { cellWidth: 70 } },
    });
    autoTable(doc, {
      ...commun,
      startY: finalY(doc) + 14,
      head: [['Charge par branche', 'À rendre ce mois', 'dont bloquantes', 'Retards des mois précédents']],
      body: branches.map((b) => {
        const aRendre = duMois(b).filter((l) => !l.faite);
        return [b, String(aRendre.length), String(aRendre.filter((l) => l.bloquante).length), String(enSouffrance(b).length)];
      }),
      columnStyles: { 1: { cellWidth: 130 }, 2: { cellWidth: 130 }, 3: { cellWidth: 180 } },
    });
  }

  const tableau = (branche: string, y: number, titre: string, contenu: Ligne[], couleur: [number, number, number]) =>
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE, bottom: 36 },
      styles: { fontSize: 9.5, cellPadding: 4, valign: 'middle' },
      headStyles: { fillColor: couleur },
      head: [['', 'Échéance', `${titre} (${contenu.length})`, 'Événement', 'Étape', 'Rôle', 'Attendu']],
      body: contenu.map((l) => [
        '',
        { content: jourCourt(l.date), styles: l.enRetard ? { textColor: ROUGE, fontStyle: 'bold' as const } : {} },
        `${l.libelle}${l.bloquante && !l.faite ? ' (bloquante)' : ''}`,
        `${formatTitreEvenement(l.suivi.titre)}\nJour J : ${dateCourte(l.suivi.dateJour)}`,
        l.etape ?? '—',
        // Une tâche peut être portée par une branche et réalisée par une autre : chacune la voit sur sa feuille.
        l.branche === branche ? (l.porte ?? 'Démarche') : `Réalise pour : ${l.porte}`,
        l.livrable || '—',
      ]),
      columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 88 }, 3: { cellWidth: 185 }, 4: { cellWidth: 42 }, 5: { cellWidth: 100 }, 6: { cellWidth: 120 } },
      didDrawCell: ({ section, column, row, cell }) => {
        if (section !== 'body' || column.index !== 0) return;
        const [x, haut] = [cell.x + (cell.width - 10) / 2, cell.y + (cell.height - 10) / 2];
        doc.setDrawColor(90);
        doc.setLineWidth(0.8);
        doc.rect(x, haut, 10, 10);
        if (contenu[row.index]?.faite) {
          doc.line(x + 2, haut + 5, x + 4.5, haut + 8);
          doc.line(x + 4.5, haut + 8, x + 8.5, haut + 2);
        }
      },
    });

  for (const branche of branches) {
    const [retards, aFaire] = [enSouffrance(branche), duMois(branche)];
    // Dans le document complet, une branche sans rien à faire figure déjà dans la vue d'ensemble.
    if (complet && retards.length === 0 && aFaire.length === 0) continue;
    const faites = aFaire.filter((l) => l.faite).length;
    let y = page(
      `${branche} : échéances de ${nomMois}`,
      `${pluriel(aFaire.length, 'tâche')} ce mois-ci${faites ? `, dont ${pluriel(faites, 'faite')}` : ''} · ${pluriel(retards.length, 'retard')} des mois précédents`
    );
    if (retards.length === 0 && aFaire.length === 0) doc.text('Aucune échéance pour cette branche.', MARGE, y + 8);
    if (retards.length) {
      tableau(branche, y, 'En retard', retards, ROUGE);
      y = finalY(doc) + 14;
    }
    if (aFaire.length) tableau(branche, y, 'À rendre ce mois', aFaire, BLEU);
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(`Édité le ${new Date().toLocaleDateString('fr-FR')} depuis DK Événementiel`, MARGE, hauteur - 16);
    doc.text(`Page ${i}/${pages}`, largeur - MARGE, hauteur - 16, { align: 'right' });
  }
  const suffixe = complet ? 'toutes-branches' : branches[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`echeances-${mois}-${suffixe}.pdf`);
}

import type { Resultat } from './chiffrage';

interface Entete { titre: string; dates: string; lieu: string; statut: string }

const nomFichier = (titre: string) => `chiffrage-${titre.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60) || 'evenement'}`;

/** Toutes les lignes qui comptent, dans un tableau commun aux deux exports : [section, libellé, quantité, unité, fourniture, à payer, interne, total]. */
const lignes = (r: Resultat): (string | number)[][] => [
  ...r.materiels.filter((m) => m.qte > 0).map((m) => ['Matériel', m.nom, m.qte, m.unite, [m.enRegie && `régie ${m.enRegie}`, m.sousContrat && `contrat ${m.sousContrat}`].filter(Boolean).join(' + ') + (m.ligne.fournisseur ? ` (${m.ligne.fournisseur})` : ''), m.payer, m.interne, m.total]),
  ...r.roles.filter((x) => x.heuresTotales > 0).map((x) => [`Équipes : ${x.phase.toLowerCase()}`, x.nom, x.nb, `pers. × ${x.heures} h`, x.profil, x.payer, x.interne, x.total]),
  ...r.contrats.filter((x) => x.total > 0).map((x) => [x.famille, x.nom, x.part ? '' : x.qte, x.part ? '' : x.unite, x.signe ? `signé${x.ligne.fournisseur ? ` (${x.ligne.fournisseur})` : ''}` : x.ligne.fournisseur ?? 'estimé', x.total, 0, x.total]),
];

const enregistrer = (nom: string, contenu: Blob) => {
  const url = URL.createObjectURL(contenu), a = document.createElement('a');
  a.href = url;
  a.download = nom;
  a.click();
  URL.revokeObjectURL(url);
};

export function exporterChiffrageCsv(e: Entete, r: Resultat) {
  // Une cellule qui commence par un signe de formule serait exécutée par Excel
  const cellule = (v: string | number) => { const t = typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : /^[=+\-@\t]/.test(v) ? `'${v}` : v; return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const l: (string | number)[][] = [
    ['Fiche de chiffrage', e.titre], ['Dates', e.dates], ['Lieu', e.lieu], ['Statut', e.statut], ['Taille', r.taille], ['Jours ouverts', r.jours], ['Visiteurs', r.visiteurs], [],
    ['Poste', 'À payer TTC', 'Interne', 'Coût complet'], ...r.postes.map((p) => [p.nom, p.payer, p.interne, p.total]), ['Total', r.payer, r.interne, r.total], ['Recettes', r.totalRecettes], ['Reste à payer', r.reste], [],
    ['Section', 'Ligne', 'Quantité', 'Unité', 'Fourniture', 'À payer TTC', 'Interne', 'Total'], ...lignes(r),
  ];
  enregistrer(`${nomFichier(e.titre)}.csv`, new Blob(['\ufeff' + l.map((x) => x.map(cellule).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
}

export async function exporterChiffragePdf(e: Entete, r: Resultat) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable'), import('./pdfTexte')]);
  // Les polices du PDF n'ont pas l'espace fine des milliers
  const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')} €`;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' }), M = 40;
  doc.setFont('helvetica', 'bold').setFontSize(16).text(`Fiche de chiffrage : ${e.titre}`, M, 48, { maxWidth: 515 });
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(90);
  doc.text([[e.dates, e.lieu].filter(Boolean).join(' - '), `${e.statut}. Taille ${r.taille.toLowerCase()}, ${r.jours} jour(s) ouvert(s), ${r.visiteurs.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')} visiteurs. Édité le ${new Date().toLocaleDateString('fr-FR')}.`], M, 84, { maxWidth: 515 });
  doc.setTextColor(0);
  const droite = { halign: 'right' as const }, commun = { margin: { left: M, right: M }, styles: { fontSize: 8.5, cellPadding: 3.5 }, headStyles: { fillColor: [20, 32, 42] as [number, number, number] } };
  autoTable(doc, {
    ...commun, startY: 118, head: [['Poste', 'À payer TTC', 'Interne', 'Coût complet']], columnStyles: { 1: droite, 2: droite, 3: droite },
    body: r.postes.filter((p) => p.total > 0).map((p) => [p.nom, eur(p.payer), eur(p.interne), eur(p.total)]),
    foot: [['Total', eur(r.payer), eur(r.interne), eur(r.total)], ...(r.totalRecettes ? [['Reste à payer après recettes', eur(r.reste), '', '']] : [])], footStyles: { fillColor: [233, 238, 245], textColor: 20 }, showFoot: 'lastPage',
  });
  autoTable(doc, {
    ...commun, startY: ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 118) + 24, head: [['Section', 'Ligne', 'Quantité', 'Fourniture', 'À payer', 'Interne', 'Total']],
    columnStyles: { 0: { cellWidth: 82 }, 2: { cellWidth: 66 }, 4: droite, 5: droite, 6: droite },
    body: lignes(r).map(([s, n, q, u, f, p, i, t]) => [s, n, `${typeof q === 'number' ? q.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') : q} ${u}`, f, eur(Number(p)), eur(Number(i)), eur(Number(t))]),
  });
  doc.save(`${nomFichier(e.titre)}.pdf`);
}

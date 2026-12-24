import { jsPDF } from 'jspdf';

/**
 * Nettoyage du texte avant écriture dans un PDF (jsPDF + police Helvetica intégrée).
 *
 * La police standard couvre bien les accents français (é, è, à, ç, œ, «, », ’, —, €), mais pas :
 *  - les accents « décomposés » (lettre + accent séparés, fréquents dans un copier-coller depuis un Mac
 *    ou un PDF) : ils sortaient sans accent (« Fete » au lieu de « Fête ») → recomposition NFC ;
 *  - l'espace fine insécable (U+202F) que le navigateur et Word placent avant « ; : ! ? » et dans
 *    « 1 234,56 € » : elle sortait en « / » → remplacée par une espace insécable classique ;
 *  - quelques symboles hors jeu de caractères (→, ≥, ✓, émojis) qui sortaient en signes parasites.
 *
 * Le nettoyage est branché une fois pour toutes sur jsPDF (événement « preProcessText ») : il vaut pour
 * tous les PDF de l'application, tableaux jspdf-autotable compris. Il suffit d'importer ce module.
 */
const REMPLACEMENTS: [RegExp, string][] = [
  [/[      ]/g, ' '],
  [/[​-‍⁠﻿­]/g, ''],
  [/→/g, '->'],
  [/←/g, '<-'],
  [/≤/g, '<='],
  [/≥/g, '>='],
  [/≠/g, '!='],
  [/[‐‑‒]/g, '-'],
  [/′/g, "'"],
  [/″/g, '"'],
  [/[✓✔✅]/g, 'OK'],
  [/[✗✘❌]/g, 'X'],
  [/\p{Extended_Pictographic}️?/gu, ''],
];

export function texteCompatiblePdf(texte: string): string {
  return REMPLACEMENTS.reduce((t, [motif, remplacement]) => t.replace(motif, remplacement), texte.normalize('NFC'));
}

type TexteJsPdf = string | TexteJsPdf[];

const nettoyer = (t: unknown): unknown =>
  typeof t === 'string' ? texteCompatiblePdf(t) : Array.isArray(t) ? t.map(nettoyer) : t;

// `events` existe sur l'API jsPDF mais n'est pas déclaré dans ses types.
const api = jsPDF.API as unknown as { events: [string, (payload: { text: TexteJsPdf }) => void][]; __nettoyageFr?: boolean };
if (!api.__nettoyageFr) {
  api.__nettoyageFr = true;
  api.events.push([
    'preProcessText',
    (payload) => {
      payload.text = nettoyer(payload.text) as TexteJsPdf;
    },
  ]);
}

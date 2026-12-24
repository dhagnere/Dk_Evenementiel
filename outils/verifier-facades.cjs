/*
 * Protège les façades déjà relevées. Lancé avant chaque mise en ligne (npm run build) : la publication s'arrête si une façade du registre
 * a disparu, a été redessinée, ou se trouve recouverte par une autre.
 *   node outils/verifier-facades.cjs            contrôle
 *   node outils/verifier-facades.cjs --ajouter  enregistre les façades nouvelles, sans toucher aux autres
 *   node outils/verifier-facades.cjs --accepter 656212.4_7104669.2 …   valide le changement voulu de ces façades, et d'elles seules
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const D = path.join(__dirname, '../client/public/plan-evenement/'), REGISTRE = path.join(__dirname, 'facades-acquises.json');
global.window = global;
for (const f of ['releves-ville.js', 'facades-relevees.js']) require(D + f);
const styles = /const STYLES=(\{[\s\S]*?\});\n/.exec(fs.readFileSync(D + 'vue3d.js', 'utf8'));
if (!styles) { console.error('Façades : la liste STYLES est introuvable dans vue3d.js.'); process.exit(1); }
const empreinte = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 10);
const l = [
  ...Object.entries(new Function('return ' + styles[1])()).flatMap(([k, p]) => p.map(([x, y]) => ({ x, y, s: 'relevé de 2016', e: empreinte(k) }))),
  ...FACADES_VILLE.map(([x, y, f]) => ({ x, y, s: 'releves-ville', e: empreinte(f) })),
  ...FACADES_RELEVEES.map(([x, y, f]) => ({ x, y, s: 'facades-relevees', e: empreinte(f) })),
];
const cle = (f) => f.x + '_' + f.y, fautes = [], registre = fs.existsSync(REGISTRE) ? JSON.parse(fs.readFileSync(REGISTRE, 'utf8')) : {};
// Deux dessins pour un même bâtiment : l'un des deux ne se verra plus
const proches = new Map();
for (const f of l) {
  const i = Math.round(f.x / 2), j = Math.round(f.y / 2);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const g of proches.get(`${i + a}_${j + b}`) || []) if (Math.hypot(f.x - g.x, f.y - g.y) < 1.6) fautes.push(`${cle(f)} (${f.s}) recouvre ${cle(g)} (${g.s})`);
  (proches.get(`${i}_${j}`) || proches.set(`${i}_${j}`, []).get(`${i}_${j}`)).push(f);
}
const actuel = new Map(l.map((f) => [cle(f), f])), args = process.argv.slice(2), acceptes = args[0] === '--accepter' ? args.slice(1) : [];
for (const k of acceptes) { if (actuel.has(k)) registre[k] = actuel.get(k).e; else delete registre[k]; }
for (const [k, e] of Object.entries(registre)) if (!actuel.has(k)) fautes.push(`${k} a disparu`); else if (actuel.get(k).e !== e) fautes.push(`${k} a été redessinée`);
const neuves = l.filter((f) => !registre[cle(f)]);
if (fautes.length) {
  console.error(`Façades : ${fautes.length} problème(s), mise en ligne arrêtée.\n  ${fautes.join('\n  ')}\nSi le changement est voulu : node outils/verifier-facades.cjs --accepter ${'<clé>'}`);
  process.exit(1);
}
if (args[0] === '--ajouter') for (const f of neuves) registre[cle(f)] = f.e;
if (args.length) fs.writeFileSync(REGISTRE, JSON.stringify(Object.fromEntries(Object.entries(registre).sort(([a], [b]) => (a < b ? -1 : 1))), null, 0).replace(/,"/g, ',\n"') + '\n');
console.log(`Façades : ${l.length} relevées, aucune perdue ni recouverte${neuves.length && !args.length ? `, ${neuves.length} nouvelle(s) à enregistrer (--ajouter)` : ''}.`);

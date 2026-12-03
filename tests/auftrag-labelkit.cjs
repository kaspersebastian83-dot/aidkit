// Kopie gegen LabelKit (ab AidKit 0.49.0, Nebentour „Zweiter Ortstermin“): uebung-bericht.js (auftragsListen, auftragVon) rechnet die Regel
// von LabelKit nach (index.html, Block „NACHAUFTRAG (5.5.0)“: auftraegeAnwenden, auftraegePruefen, auftragMerkmalGilt, nrIstFest) – gleiche
// Projektdatei → gleicher Auftrag je Probe, auch wenn die Liste fehlt und LabelKit sie neu aufbaut. Ändert LabelKit die Regel, wird dieser
// Test rot. Muster: resultkit/tests/auftrag-labelkit.mjs (gleiche Fälle). Nur erfundene Proben.
// LabelKit daneben (../labelkit oder LABELKIT_DIR); in der CI Pflicht (LABELKIT_PFLICHT=1), sonst SKIP.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const U = require('../uebung-bericht.js');
const lk = path.resolve(process.env.LABELKIT_DIR || path.join(__dirname, '..', '..', 'labelkit')), datei = path.join(lk, 'index.html');
if (!fs.existsSync(datei)){
  if (process.env.LABELKIT_PFLICHT === '1'){ console.error(`LabelKit fehlt: ${datei} (LABELKIT_PFLICHT=1)`); process.exit(1); }
  console.log(`SKIP Kopie Laborauftrag: ${datei} nicht gefunden`); process.exit(0);
}
const html = fs.readFileSync(datei, 'utf8');
const zeile = start => { const i = html.indexOf(start); assert.ok(i >= 0, `LabelKit index.html: ${start}`); return html.slice(i, html.indexOf('\n', i)); };
const block = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `LabelKit index.html: Block ${a}`); return html.slice(i, j); };
const code = zeile('function nrIstFest(p)') + '\n' + zeile('function nummerierteListen()') + '\n' + block('// ── NACHAUFTRAG (5.5.0)', '// ── /NACHAUFTRAG');
const LISTEN = ['proben', 'chloridProben', 'asbestProben', 'sonstigeProben'];

/** LabelKit mit der Projektdatei laden (auftraegeAnwenden wie in applyProjektData) und je Probe fragen, ob ihr Merkmal gilt. */
function labelkit(data){
  const c = { console, APP_VERSION: '5.7.1', document: { getElementById: () => null }, PROJEKTORDNER: { state: { pj: null }, projektdaten: () => ({}) }, PROJEKT_URL: { projekt: null, mitteilung: null },
    proben: data.proben || [], chloridProben: data.chloridProben || [], asbestProben: data.asbestProben || [], sonstigeProben: data.sonstigeProben || [] };
  vm.createContext(c); vm.runInContext(code, c);
  c.auftraegeAnwenden(data);
  return LISTEN.flatMap(k => c[k]).map(p => c.auftragMerkmalGilt(p) ? Number(/^a(\d+)$/.exec(p.auftrag)[1]) : 0);
}
function aidkit(data){ const l = U.auftragsListen(data); return LISTEN.flatMap(k => Array.isArray(data[k]) ? data[k] : []).map(p => U.auftragVon(data, p, l)); }

const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const fest = tag => ({ am: `${tag}T10:00:00.000Z`, anlass: 'Abschluss' });
const probe = (n, a, x = {}) => ({ id: n, _nr: n, matrix: 'Wischprobe', datum: '2026-08-12', z2: `EG Raum ${n}`, z3: 'verrußt', z4: 'Untersicht', nrFest: fest(a === 'a1' ? '2026-08-14' : '2026-08-22'), ...(a ? { auftrag: a } : {}), ...x });
const gespeichert = () => ({ version: '5.5.0', nrSchutz: 1, projekt: { nr: '99.9001' },
  proben: [...r(1, 8).map(n => probe(n, 'a1')), ...r(14, 17).map(n => probe(n, 'a2'))], chloridProben: r(9, 13).map(n => probe(n, 'a1', { chloridNr: n })),
  asbestProben: r(18, 21).map(n => probe(n, 'a2', { matrix: 'Material (mineralisch)' })), sonstigeProben: [],
  weitereAuftraege: [{ id: 'a2', am: '2026-08-22', von: 'Ka', proben: r(14, 21) }], auftragZaehler: 2, auftrag1: { am: '2026-08-14', quelle: 'Laborübergabe vom 14.08.2026', proben: r(1, 13) } });
const ohne = (d, ...felder) => { for (const f of felder) delete d[f]; return d; };
const FAELLE = [
  ['wie gespeichert', gespeichert()],
  ['Liste und Zähler entfernt (älteres Fenster hat gespeichert)', ohne(gespeichert(), 'weitereAuftraege', 'auftragZaehler', 'auftrag1')],
  ['nur weitereAuftraege fehlt', ohne(gespeichert(), 'weitereAuftraege')],
  ['nur auftrag1 fehlt', ohne(gespeichert(), 'auftrag1')],
  ['Kopie P22 mit Merkmal a2 ohne feste Nummer', (d => { d.proben.push({ ...probe(22, 'a2'), nrFest: undefined }); return d; })(gespeichert())],
  ['P5 mit Merkmal a2, aber nicht in der Liste von Auftrag 2', (d => { d.proben[4].auftrag = 'a2'; return d; })(gespeichert())],
  ['P14 in der Liste, aber ohne feste Nummer', (d => { delete d.proben[8].nrFest; return d; })(gespeichert())],
  ['Merkmal a7 ohne Liste mit fester Nummer (wird aufgebaut)', (d => { d.proben.push(probe(22, 'a7', { nrFest: fest('2026-09-01') })); return d; })(gespeichert())],
  ['Merkmal a7 ohne feste Nummer und ohne Liste', (d => { d.proben.push({ ...probe(22, 'a7'), nrFest: undefined }); return d; })(gespeichert())],
  ['ein Auftrag (keine Merkmale)', ohne((d => { for (const l of ['proben', 'chloridProben', 'asbestProben']) for (const p of d[l]) delete p.auftrag; return d; })(gespeichert()), 'weitereAuftraege', 'auftragZaehler', 'auftrag1')],
  ['stornierte Probe mit Merkmal', (d => { d.proben.push({ ...probe(22, 'a2'), nrFest: undefined, storniert: { am: '2026-08-23', kuerzel: 'Ka', grund: 'doppelt' } }); d.weitereAuftraege[0].proben.push(22); return d; })(gespeichert())],
  ['seltsame Merkmale (a0, b2, Zahl, leer, null)', (d => { d.proben[0].auftrag = 'a0'; d.proben[1].auftrag = 'b2'; d.proben[2].auftrag = 2; d.proben[3].auftrag = ''; d.proben[4].auftrag = null; return d; })(gespeichert())],
  ['Nummer als Text, nrFest ohne Datum', (d => { d.proben[0]._nr = '1'; d.proben[8].nrFest = { anlass: 'Kopieren' }; return d; })(gespeichert())],
  ['Liste mit Nummern als Text, kaputte Einträge', (d => { d.auftrag1.proben = d.auftrag1.proben.map(String); d.weitereAuftraege.push(null, { id: 'x9' }, { id: 'a3' }); return d; })(gespeichert())],
  ['auftrag1 ohne Probenliste', (d => { d.auftrag1 = { am: '2026-08-14' }; return d; })(gespeichert())],
  ['Chlorid ohne _nr (nur chloridNr), Liste fehlt', (d => { for (const p of d.chloridProben) delete p._nr; return ohne(d, 'weitereAuftraege', 'auftragZaehler', 'auftrag1'); })(gespeichert())],
  ['Auftrag 2 zurückgenommen, a3 (Kennung verbraucht)', (d => { d.proben.push(...[22, 23].map(n => probe(n, 'a3', { nrFest: fest('2026-09-03') }))); d.weitereAuftraege = [{ id: 'a3', am: '2026-09-03', von: 'Ka', proben: [22, 23] }]; d.auftragZaehler = 3;
    for (const p of [...d.proben, ...d.asbestProben]) if (p.auftrag === 'a2') delete p.auftrag; return d; })(gespeichert())],
  ['Übungsrunde nach dem Nachauftrag (echte LabelKit-Datei)', JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'uebung-labelkit-nachauftrag.json'), 'utf8'))],
  ['Übungsrunde, Liste fehlt', ohne(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'uebung-labelkit-nachauftrag.json'), 'utf8')), 'weitereAuftraege', 'auftrag1')],
];
let n = 0;
for (const [name, data] of FAELLE){ assert.deepEqual(aidkit(JSON.parse(JSON.stringify(data))), labelkit(JSON.parse(JSON.stringify(data))), `${name}: Auftrag je Probe`); n++; }
// Gegenprobe: die Fälle unterscheiden wirklich
assert.equal(labelkit(FAELLE[1][1]).filter(x => x === 2).length, 8, 'Liste fehlt: Auftrag 2 aufgebaut');
assert.equal(labelkit(FAELLE[5][1])[4], 0, 'nicht in der Liste: gilt nicht'); assert.equal(labelkit(FAELLE[7][1]).at(12), 7, 'a7 wird aufgebaut');
assert.deepEqual(labelkit(FAELLE[18][1]).filter(x => x === 2).length, 6, 'Übungsrunde: 6 Proben in Auftrag 2');
console.log(`OK Kopie LabelKit: Laborauftrag je Probe gleich (${n} Fälle, ${lk})`);

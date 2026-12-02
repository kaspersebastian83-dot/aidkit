// Übungs-Prüfbericht (Kapitel „Lernen durch Machen“, uebung-bericht.js) – ohne Browser.
//  - Beschreibung je Probe = Regel aus ResultKit (src/labelkit.ts, description): Kopie gegen ../resultkit, in der CI Pflicht (BESCHREIBUNG_PFLICHT=1)
//  - „beim Labor“ = UEBERGABE_ANLAESSE wie in LabelKit (../labelkit/index.html, falls daneben)
//  - aus einer echten LabelKit-Datei (tests/fixtures/uebung-labelkit-station2.json, von LabelKit 5.6.4 nach Station 2 geschrieben, erfundene Daten):
//    11 Proben, Werte und Einheiten je Stelle wie im Plan, Labor-Nr. nur Ziffern, Kennzeile auf jeder PDF-Seite, kein „Eurofins“ in XML und PDF
//  - ohne Laborauftrag: kein Bericht, Satz „Erst in LabelKit …“; unbekannte Stelle → unauffällige Werte
//  - 0.49.0: aus einer echten LabelKit-Datei nach dem Nachauftrag (tests/fixtures/uebung-labelkit-nachauftrag.json, LabelKit 5.7.1): Bericht 2 nur
//    Auftrag 2 (-02, Freimessung), Kernweg-Bericht danach byte-gleich wie vorher (nur Auftrag 1); ohne Nachauftrag der Satz „Erst in LabelKit den Nachauftrag …“
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const U = require('../uebung-bericht.js');
const fixture = fs.readFileSync(path.join(__dirname, 'fixtures', 'uebung-labelkit-station2.json'), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('OK Übungs-Prüfbericht: ' + name); };
const latin1 = u8 => Buffer.from(u8).toString('latin1');
/** Seiten und ihr Text (Inhaltsströme sind unkomprimiert; Text in WinAnsi, Klammern escaped) */
function pdfSeiten(u8){
  const s = latin1(u8), obj = {}; for (const m of s.matchAll(/(\d+) 0 obj\n([\s\S]*?)\nendobj/g)) obj[m[1]] = m[2];
  const kids = /\/Kids \[([^\]]*)\]/.exec(obj[2])[1].match(/\d+(?= 0 R)/g);
  return kids.map(k => { const inhalt = /\/Contents (\d+) 0 R/.exec(obj[k])[1], strom = /stream\n([\s\S]*)\nendstream/.exec(obj[inhalt])[1];
    return [...strom.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\(.)/g, '$1')).join('\n'); });
}
const win = s => U.winAnsi(s);

ok('Beschreibung wie ResultKit (Kopie aus src/labelkit.ts)', () => {
  const datei = path.join(__dirname, '..', '..', 'resultkit', 'src', 'labelkit.ts');
  const faelle = [{}, { z2: 'EG Küche Brandraum Decke', z3: 'verrußt', z4: 'Untersicht', matrix: 'Wischprobe', cm2: '600' }, { z2: '  EG  Flur ', z3: '', z4: 'Ansicht', matrix: 'Wischprobe', cm2: 140 },
    { z2: 'EG Küche Brandraum Wand A', z3: 'Fliesenkleber', z4: 'fest gebunden', matrix: 'Putze / Spachtelmassen', cm2: '' }, { z2: 'OG Bad', matrix: 'Bohrmehl', tiefe: '0–2 cm' },
    { matrix: 'Bohrkern', bkId: 'EG-WZ-B-7-T1', bkMaterial: 'Beton', bkVon: 0, bkBis: 2, bkGesamt: 12, bkRueck: 'ja' }, { matrix: 'Bohrkern', bkBez: 'BK 3' }, { z2: null, z3: undefined, z4: 'Aufsicht', matrix: 'Wischprobe' },
    { z2: 'Raum, mit Komma', z3: 'a\nb', matrix: 'Wischprobe', cm2: '100', tiefe: ' ' }];
  if (!fs.existsSync(datei)){ assert.ok(process.env.BESCHREIBUNG_PFLICHT !== '1', `ResultKit fehlt: ${datei} (BESCHREIBUNG_PFLICHT=1)`); console.log('SKIP Vergleich mit ResultKit: ' + datei + ' nicht gefunden'); return; }
  const ts = fs.readFileSync(datei, 'utf8');
  const strZeile = ts.match(/^const str=\(v:unknown\)=>.*$/m), fn = ts.match(/^function description\(p:Probe\)\{\n[\s\S]*?\n\}$/m);
  assert.ok(strZeile && fn, 'str und description in resultkit/src/labelkit.ts gefunden');
  const quelle = (strZeile[0] + '\n' + fn[0]).replace(/\(v:unknown\)/, '(v)').replace(/\(p:Probe\)/, '(p)');
  const eigen = fs.readFileSync(path.join(__dirname, '..', 'uebung-bericht.js'), 'utf8').match(/const str=\(v\)=>.*\nfunction description\(p\)\{\n[\s\S]*?\n\}/)[0];
  assert.equal(eigen, quelle, 'uebung-bericht.js: str/description Zeichen für Zeichen wie ResultKit (ohne Typangaben)');
  const ctx = {}; vm.runInNewContext(quelle + '\nthis.description = description;', ctx);
  for (const f of faelle) assert.equal(U.description(f), ctx.description(f), JSON.stringify(f));
});
ok('„beim Labor“ wie LabelKit (UEBERGABE_ANLAESSE)', () => {
  const f = path.join(__dirname, '..', '..', 'labelkit', 'index.html');
  if (!fs.existsSync(f)){ assert.ok(!process.env.LABELKIT_PFLICHT, '../labelkit fehlt (LABELKIT_PFLICHT=1)'); return; }
  const m = fs.readFileSync(f, 'utf8').match(/const UEBERGABE_ANLAESSE=new Set\((\[[^\]]*\])\)/);
  assert.ok(m, 'UEBERGABE_ANLAESSE in LabelKit gefunden'); assert.deepEqual([...U.UEBERGABE_ANLAESSE], JSON.parse(m[1].replace(/'/g, '"')));
});
const B = U.bericht(fixture, { projektName: '26.9901 ÜBUNG Musterstraße Musterstadt Ric', heute: '2026-12-02' });
ok('aus der LabelKit-Datei nach Station 2: 11 Proben, Name, Auftragsreferenz', () => {
  assert.equal(B.ok, true); assert.equal(B.name, 'AR-UEBUNG-0001-01'); assert.equal(B.proben, 11); assert.equal(B.referenz, '26.9901 ÜBUNG Musterstraße');
  assert.deepEqual(B.unbekannt, []); assert.deepEqual(B.sonstige, []); assert.deepEqual(B.nichtBeimLabor, []); assert.deepEqual(B.zeichenFehlen, [], 'alles in WinAnsi darstellbar');
});
ok('XML: Proben, Referenz, Beschreibung, Datum, Labor-Nr., Werte und Einheiten je Stelle', () => {
  const x = B.xml, proben = [...x.matchAll(/<e:SamplePartner>([\s\S]*?)<\/e:SamplePartner>/g)].map(m => m[1]);
  const wert = (s, tag) => new RegExp(`<e:${tag}/>`).test(s) ? '' : (new RegExp(`<e:${tag}>([^<]*)</e:${tag}>`).exec(s) || [])[1];
  assert.equal(proben.length, 11);
  assert.match(x, /AnalyticalReportCode="AR-UEBUNG-0001-01"/); assert.match(x, /<e:ClientPurchaseOrderReference>26\.9901 ÜBUNG Musterstraße<\/e:ClientPurchaseOrderReference>/);
  const lk = JSON.parse(fixture), alle = [...lk.proben, ...lk.chloridProben, ...lk.asbestProben];
  const SOLL = { 1: [['Summe 16 EPA-PAK exkl. BG', '380', 'µg/m²'], ['Benzo[a]pyren', '6,8', 'µg/m²']], 2: [['Summe 16 EPA-PAK exkl. BG', '145', 'µg/m²'], ['Benzo[a]pyren', '2,9', 'µg/m²']],
    3: [['Summe 16 EPA-PAK exkl. BG', '&lt; 0,5', 'µg/m²'], ['Benzo[a]pyren', '&lt; 0,5', 'µg/m²']], 4: [['Summe 16 EPA-PAK exkl. BG', '14', 'µg/m²'], ['Benzo[a]pyren', '0,7', 'µg/m²']],
    5: [['Summe 16 EPA-PAK exkl. BG', '3,1', 'µg/m²'], ['Benzo[a]pyren', '&lt; 0,5', 'µg/m²']], 6: [['Chlorid', '24', 'µg/cm²']], 7: [['Chlorid', '13,5', 'µg/cm²']], 8: [['Chlorid', '0,6', 'µg/cm²']],
    9: [['Chlorid', '6,2', 'µg/cm²']], 10: [['Chlorid', '1,4', 'µg/cm²']], 11: [['Asbestart', 'Kein Asbest nachgewiesen', '']] };
  proben.forEach((s, i) => {
    const nr = i + 1, p = alle.find(q => q._nr === nr);
    assert.equal(wert(s, 'Description'), 'Probe ' + nr);
    assert.equal(wert(s, 'SamplePartnerCode'), '000-9999-' + String(nr).padStart(8, '0'));
    assert.match(wert(s, 'SamplePartnerCode'), /^\d{3}-\d{4}-\d{8}$/, 'Labor-Nr. nur Ziffern');
    assert.equal(wert(s, 'SamplingDate'), '2026-11-27T12:00:00Z', 'Probenahmedatum aus LabelKit');
    assert.equal((/Name="SPLPT_NAME">\s*<e:Value>([^<]*)</.exec(s) || [])[1], U.description(p).replace(/&/g, '&amp;'));
    const zeilen = [...s.matchAll(/<e:AnalyticalReportLine>([\s\S]*?)<\/e:AnalyticalReportLine>/g)].map(m => [wert(m[1], 'ParameterName'), wert(m[1], 'Result'), wert(m[1], 'Unit')]);
    assert.deepEqual(zeilen, SOLL[nr], 'Werte Probe ' + nr);
  });
  assert.match(x, /<e:GroupLevel1Name>Asbest nach VDI 3866 Blatt 5 Anhang B \[NWG 0,001 %\]<\/e:GroupLevel1Name>/, 'NWG für BerichtKit (Anhang B)');
  assert.ok(x.includes(U.KENNZEILE), 'Kennzeile im XML'); assert.ok(x.includes('Übungslabor (erfunden)'));
});
ok('PDF: Kennzeile auf jeder Seite, gleiche Proben und Werte, Labor-Nr.', () => {
  const s = latin1(B.pdf), seiten = pdfSeiten(B.pdf);
  assert.match(s, /^%PDF-1\.4/); assert.equal(seiten.length, B.seiten); assert.equal(seiten.length, 5, 'Deckblatt, drei Ergebnisseiten, Beschreibungen');
  for (const [i, t] of seiten.entries()) assert.ok(t.startsWith(win(U.KENNZEILE)), `Kennzeile oben auf Seite ${i + 1}`);
  assert.ok(seiten[0].includes(win('Ihre Auftragsreferenz')) && seiten[0].includes(win('26.9901 ÜBUNG Musterstraße')) && seiten[0].includes('AR-UEBUNG-0001-01'));
  const ergebnis = seiten.slice(1, 4).join('\n');
  for (let nr = 1; nr <= 11; nr++){ assert.ok(ergebnis.includes('\nProbe ' + nr + '\n'), 'Probe ' + nr); assert.ok(ergebnis.includes('\n' + String(nr).padStart(8, '0') + '\n'), 'Labor-Nr. ' + nr); }
  for (const w of ['380', '145', '14', '3,1', '6,8', '24', '13,5', '0,6', '6,2', '1,4', 'Kein Asbest nachgewiesen', win('µg/m²'), win('µg/cm²')]) assert.ok(ergebnis.includes('\n' + w + '\n'), 'Wert ' + w);
  assert.ok(seiten[4].includes(win('Weitere Erläuterungen')) && seiten[4].includes('000-9999-00000011'));
  assert.ok(s.includes('/Encoding /WinAnsiEncoding'));
  assert.equal(win('–'), '\x96', 'Gedankenstrich in WinAnsi'); assert.equal(win('ÜäöüßÄÖ„“µ²'), 'Üäöüß\xC4\xD6\x84\x93\xB5\xB2');
});
ok('Angaben im PDF (Titel, Betreff) als UTF-16 mit BOM, Steuerzeichen nie im XML', () => {
  const s = latin1(B.pdf), sub = /\/Subject <FEFF([0-9A-F]+)>/.exec(s);
  assert.ok(sub, 'Betreff als UTF-16BE'); assert.equal(Buffer.from(sub[1], 'hex').swap16().toString('utf16le'), U.KENNZEILE);
  const d = JSON.parse(fixture); d.proben[0].z3 = 'ver\u0001rußt';
  const r = U.bericht(d, { projektName: '26.9901 ÜBUNG Musterstraße Musterstadt Ric' }); assert.doesNotMatch(r.xml, /[\x00-\x08\x0B\x0C\x0E-\x1F]/);
});
ok('nirgends „Eurofins“', () => { assert.doesNotMatch(B.xml, /eurofins/i); assert.doesNotMatch(latin1(B.pdf), /eurofins/i); });
ok('ohne Laborauftrag kein Bericht', () => {
  const vorlage = JSON.parse(fixture); for (const l of ['proben', 'chloridProben', 'asbestProben']) vorlage[l].forEach(p => { delete p.nrFest; });
  const r = U.bericht(vorlage, { projektName: '26.9901 ÜBUNG Musterstraße Musterstadt Ric' });
  assert.equal(r.ok, false); assert.equal(r.grund, 'Erst in LabelKit „Laborauftrag speichern →“ – dann gibt es etwas, worauf das Labor antworten kann.');
  for (const anlass of ['Etiketten', 'Etiketten-PDF']){   // so setzt LabelKit die Nummer beim Etikettendruck fest
    for (const l of ['proben', 'chloridProben', 'asbestProben']) vorlage[l].forEach(p => { p.nrFest = { am: '2026-12-02T10:00:00.000Z', anlass }; });
    assert.equal(U.bericht(vorlage, { projektName: '26.9901 ÜBUNG Musterstraße Musterstadt Ric' }).ok, false, 'nur Etiketten gedruckt ist nicht beim Labor: ' + anlass); }
  assert.equal(U.bericht('{kaputt', {}).ok, false); assert.equal(U.bericht({ proben: [] }, { projektName: '26.0612 Teststraße Köln Ric' }).ok, false, 'kein Übungsprojekt');
});
ok('nur Proben beim Labor; storniert, Sonstige und unbekannte Stellen', () => {
  const d = JSON.parse(fixture);
  d.proben.push({ _nr: 12, z2: 'OG Bad Decke', z3: 'mit Staub', z4: 'Untersicht', matrix: 'Wischprobe', cm2: '600', datum: '27.11.2026', nrFest: { am: 'x', anlass: 'Nachauftrag' } });
  d.proben.push({ _nr: 13, z2: 'EG Flur Decke', matrix: 'Wischprobe', datum: '27.11.2026' });   // noch nicht beim Labor
  d.proben[1].storniert = { am: 'x', kuerzel: 'Ric', grund: 'Übung' };
  d.sonstigeProben = [{ _nr: 14, z2: 'Keller', matrix: 'Material', notiz: 'PCB', nrFest: { anlass: 'Abschluss' } }];
  const r = U.bericht(d, { projektName: '26.9902 ÜBUNG Musterstraße Musterstadt Ric', heute: '2026-12-02' });
  assert.equal(r.ok, true); assert.equal(r.name, 'AR-UEBUNG-0001-01', 'Nummer aus der LabelKit-Datei (26.9901)');
  assert.equal(r.proben, 11, '11 − storniert P2 + Nachauftrag P12'); assert.deepEqual(r.unbekannt, ['Probe 12']); assert.deepEqual(r.nichtBeimLabor, [13]); assert.deepEqual(r.sonstige, [14]);
  assert.doesNotMatch(r.xml, /<e:Description>Probe 2</); assert.match(r.xml, /<e:Description>Probe 12<[\s\S]*?<e:Result>3,1</, 'unbekannte Stelle: unauffällige Werte');
  assert.equal(U.stelle('EG Küche Referenz unbelastet').id, 'referenz', 'Referenz geht vor Küche');
});
// ---- 0.49.0: Nebentour „Zweiter Ortstermin“ – echte LabelKit-Datei nach dem Nachauftrag (LabelKit 5.7.1, in tests/uebung-browser.cjs mit
//      FIXTURE_NACHAUFTRAG=… geschrieben, erfundene Daten): Auftrag 1 = P1–P11, Auftrag 2 = P12–P17 vom zweiten Termin ----
const nach = fs.readFileSync(path.join(__dirname, 'fixtures', 'uebung-labelkit-nachauftrag.json'), 'utf8'), PN = '26.9901 ÜBUNG Musterstraße Musterstadt Ric';
const nrn = x => [...x.matchAll(/<e:Description>Probe (\d+)</g)].map(m => +m[1]);
ok('Bericht 2: nur Auftrag 2, Nummer -02, Werte der Freimessung, „Zweiter Ortstermin“ auf dem Deckblatt', () => {
  const r = U.bericht(nach, { projektName: PN, heute: '2026-12-02', auftrag: 2 });
  assert.equal(r.ok, true); assert.equal(r.name, 'AR-UEBUNG-0001-02'); assert.equal(r.auftrag, 2); assert.equal(r.proben, 6);
  assert.deepEqual(nrn(r.xml), [12, 13, 14, 15, 16, 17]); assert.deepEqual(r.andererAuftrag, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const wert = (s, t) => (new RegExp(`<e:${t}>([^<]*)</e:${t}>`).exec(s) || [])[1];
  const probe = nr => [...r.xml.matchAll(/<e:SamplePartner>([\s\S]*?)<\/e:SamplePartner>/g)].map(m => m[1]).find(x => wert(x, 'Description') === 'Probe ' + nr);
  const zeilen = nr => [...probe(nr).matchAll(/<e:AnalyticalReportLine>([\s\S]*?)<\/e:AnalyticalReportLine>/g)].map(m => wert(m[1], 'Result').replace(/&lt;/g, '<'));
  for (const nr of [12, 13, 14, 15, 16, 17]) assert.equal(wert(probe(nr), 'SamplingDate'), '2026-12-02T12:00:00Z', 'Datum des zweiten Termins: Probe ' + nr);
  assert.deepEqual(zeilen(12).slice(0, 2), ['2,4', '< 0,5'], 'Küche Decke gereinigt: PAK'); assert.deepEqual(zeilen(15), ['1,1'], 'Küche Decke gereinigt: Chlorid');
  assert.deepEqual(zeilen(13).slice(0, 2), ['1,8', '< 0,5']); assert.deepEqual(zeilen(16), ['0,8']);
  assert.deepEqual(zeilen(14).slice(0, 2), ['< 0,5', '< 0,5'], 'Flur gereinigt'); assert.deepEqual(zeilen(17), ['0,6']);
  const seiten = pdfSeiten(r.pdf); assert.ok(seiten[0].includes('AR-UEBUNG-0001-02') && seiten[0].includes('Zweiter Ortstermin'), 'Deckblatt');
  for (const t of seiten) assert.ok(t.startsWith(win(U.KENNZEILE)), 'Kennzeile auf jeder Seite');
  assert.doesNotMatch(r.xml + latin1(r.pdf), /eurofins/i);
});
ok('Kernweg nach dem Nachauftrag: weiter nur Auftrag 1 (-01, 11 Proben), Bericht gleich wie vorher', () => {
  const r = U.bericht(nach, { projektName: PN, heute: '2026-12-02', auftrag: 1 }), vorher = U.bericht(fixture, { projektName: PN, heute: '2026-12-02', auftrag: 1 });
  assert.equal(r.name, 'AR-UEBUNG-0001-01'); assert.equal(r.proben, 11); assert.deepEqual(nrn(r.xml), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(r.andererAuftrag, [12, 13, 14, 15, 16, 17]); assert.doesNotMatch(latin1(r.pdf), /Zweiter Ortstermin/);
  assert.equal(r.xml, vorher.xml, 'XML Zeichen für Zeichen wie vor dem Nachauftrag');
  assert.deepEqual(Buffer.from(r.pdf), Buffer.from(vorher.pdf), 'PDF byte-gleich wie vor dem Nachauftrag');
  assert.equal(U.bericht(fixture, { projektName: PN, heute: '2026-12-02' }).xml, vorher.xml, 'ohne Option wie 0.48 (vor dem Nachauftrag)');
});
ok('Bericht 2 ohne Nachauftrag: kein Bericht, Satz „Erst in LabelKit den Nachauftrag speichern …“', () => {
  const r = U.bericht(fixture, { projektName: PN, auftrag: 2 }); assert.equal(r.ok, false); assert.equal(r.grund, U.FEHLT_NACHAUFTRAG);
  assert.match(U.FEHLT_NACHAUFTRAG, /^Erst in LabelKit den Nachauftrag speichern \(„Laborauftrag speichern →“ mit „Nachauftrag: nur die … neuen“\)/);
  // Liste fehlt (älteres LabelKit-Fenster hat gespeichert): wie LabelKit aus den Merkmalen neu aufgebaut – Bericht 2 bleibt bei P12–P17
  const d = JSON.parse(nach); delete d.weitereAuftraege; delete d.auftrag1;
  assert.deepEqual(nrn(U.bericht(d, { projektName: PN, heute: '2026-12-02', auftrag: 2 }).xml), [12, 13, 14, 15, 16, 17], 'Liste fehlt: aufgebaut');
  assert.equal(U.bericht(d, { projektName: PN, auftrag: 1 }).proben, 11, 'Liste fehlt: Kernweg weiter 11');
  // Liste da, aber leer: Merkmal „a2“ gilt nicht (Nummer nicht in der Liste) – zählt zu Auftrag 1, Bericht 2 hat nichts
  const f = JSON.parse(nach); f.weitereAuftraege[0].proben = [];
  assert.equal(U.bericht(f, { projektName: PN, auftrag: 2 }).grund, U.FEHLT_NACHAUFTRAG);
  assert.equal(U.bericht(f, { projektName: PN, auftrag: 1 }).proben, 17, 'ungültiges Merkmal: zählt zu Auftrag 1');
  const e = JSON.parse(nach); delete e.proben.find(p => p._nr === 12).nrFest;   // ohne feste Nummer: nicht beim Labor
  const r2 = U.bericht(e, { projektName: PN, auftrag: 2 }); assert.equal(r2.proben, 5); assert.deepEqual(r2.nichtBeimLabor, [12]);
  assert.equal(U.auftragVon(JSON.parse(nach), { auftrag: 'a2', _nr: 99, nrFest: { anlass: 'Abschluss' } }), 0, 'Nummer nicht im Auftrag');
});
console.log(`OK Übungs-Prüfbericht: ${n} Fälle`);

// Probenbezeichnung Bohrkerne: Aufbau, Prüfung, gesprochene Form. Ohne Browser.
const assert = require('node:assert/strict');
const K = require('../konventionen.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('OK Konventionen: ' + name); };

ok('ID aus Teilen', () => {
  assert.equal(K.bohrkernId({ geschoss: 'EG', raum: 'WZ', flaeche: 'B', punkt: '7', tiefe: '2' }), 'EG-WZ-B-7-T2');
  assert.equal(K.bohrkernId({ geschoss: 'EG', raum: 'WZ', flaeche: 'B', punkt: '7' }), 'EG-WZ-B-7', 'ohne Tiefe = ganzer Kern');
  assert.equal(K.bohrkernId({ geschoss: '1OG', raum: 'KIZ', raumNr: '2', flaeche: 'B', punkt: '7', zusatz: 'a', tiefe: '2' }), '1OG-KIZ2-B-7a-T2');
  assert.equal(K.bohrkernId({ referenz: true, refNr: '1', tiefe: '2' }), 'REF-1-T2');
  assert.equal(K.bohrkernId({ freimessung: true, geschoss: 'EG', raum: 'WZ', flaeche: 'B', punkt: '7', tiefe: '1' }), 'F-EG-WZ-B-7-T1');
  assert.equal(K.bohrkernId({ geschoss: 'EG', raum: 'WZ', flaeche: 'B' }), '', 'unvollständig');
});
ok('jede übliche ID aus dem Baukasten besteht die Prüfung (höchstens 20 Zeichen)', () => {
  for (const [g] of K.GESCHOSSE) for (const [r] of K.RAEUME) for (const [f] of K.FLAECHEN) {
    const id = K.bohrkernId({ freimessung: true, geschoss: g, raum: r, raumNr: '4', flaeche: f, punkt: '9', zusatz: 'a', tiefe: '5' });
    const p = K.pruefeId(id); assert.ok(p.ok, `${id}: ${p.fehler.join(' ')}`);
  }
  const lang = K.pruefeId('F-1OG-HWR4-BO-12a-T5');
  assert.equal(lang.ok, true, 'längste mögliche ID (20 Zeichen) passt'); assert.equal('F-1OG-HWR4-BO-12a-T5'.length, K.MAX_LAENGE);
});
ok('Prüfung erklärt Fehler verständlich', () => {
  assert.match(K.pruefeId('eg-wz-b-7-t2').fehler.join(), /Großbuchstaben/);
  assert.match(K.pruefeId('EG-KÜ-B-7-T2').fehler.join(), /Umlaute/);
  assert.match(K.pruefeId('EG WZ B 7').fehler.join(), /Leerzeichen/);
  assert.match(K.pruefeId('EG-WZ-B-7a-T2-XYZ').fehler.join(), /Zeichen|Aufbau/);
  assert.match(K.pruefeId('EG-WZ-X-7-T2').fehler.join(), /Aufbau/);
  assert.match(K.pruefeId('EG-WZ-B-0-T2').fehler.join(), /Aufbau/, 'Punkt 0 gibt es nicht');
  assert.equal(K.pruefeId('').ok, false);
});
ok('Hinweise: unbekanntes Raumkürzel, ganzer Kern', () => {
  const p = K.pruefeId('EG-XY-B-7-T1'); assert.equal(p.ok, true); assert.match(p.hinweise.join(), /nicht in der Liste/);
  assert.match(K.pruefeId('EG-WZ-B-7').hinweise.join(), /ganzen Bohrkern/);
});
ok('gesprochene Form', () => {
  assert.equal(K.pruefeId('EG-WZ-B-7-T2').gesprochen, 'Erdgeschoss, Wohnzimmer, Wand B, Punkt 7 (bodennah links), Tiefe 2');
  assert.equal(K.pruefeId('EG-KUE-BO-1-T1').gesprochen, 'Erdgeschoss, Küche, Boden, Punkt 1 (Ecke A/D), Tiefe 1');
  assert.equal(K.pruefeId('F-REF-2').gesprochen, 'Freimessung, Referenzkern 2, ganzer Bohrkern');
  assert.match(K.pruefeId('EG-WZ-B-12-T1').gesprochen, /außerhalb des Rasters/);
});
ok('Raumkürzel eindeutig, ohne Umlaute, passend zum Muster', () => {
  const k = [...K.RAEUME, ...K.RAEUME_ALT].map(r => r[0]); assert.equal(new Set(k).size, k.length);
  for (const x of k) assert.match(x, /^[A-Z]{2,3}$/);
});
ok('KIZ/TRH neu, alte IDs mit KZ und TH bleiben gültig (Audit Lauf 4, D14)', () => {
  assert.equal(K.raumName('KIZ'), 'Kinderzimmer'); assert.equal(K.raumName('TRH'), 'Treppenhaus');
  assert.ok(!K.RAEUME.some(r => r[0] === 'KZ' || r[0] === 'TH'), 'KZ/TH nicht mehr in der Liste für Baukasten und Wandblatt');
  const kz = K.pruefeId('EG-KZ2-B-7-T1'), th = K.pruefeId('EG-TH-A-3');
  assert.equal(kz.ok, true); assert.deepEqual(kz.fehler, []); assert.deepEqual(kz.hinweise, [], 'alte ID mit KZ: kein Hinweis');
  assert.equal(kz.gesprochen, 'Erdgeschoss, Kinderzimmer 2, Wand B, Punkt 7 (bodennah links), Tiefe 1');
  assert.equal(th.ok, true); assert.ok(!th.hinweise.some(h => /nicht in der Liste/.test(h)), 'alte ID mit TH: Raum bekannt');
  assert.match(th.gesprochen, /^Erdgeschoss, Treppenhaus, Wand A, Punkt 3/);
  const neu = K.pruefeId('EG-KIZ2-B-7-T1'); assert.equal(neu.ok, true); assert.deepEqual(neu.hinweise, []);
  assert.equal(K.pruefeId('EG-TRH-A-3-T1').gesprochen, 'Erdgeschoss, Treppenhaus, Wand A, Punkt 3 (deckennah rechts), Tiefe 1');
  assert.equal(K.pruefeId('EG-KiZ-B-7-T1').ok, false, 'Kern-IDs nur in Großbuchstaben');
});
ok('Wischproben: von groß nach klein, lesbar, leere Teile entfallen', () => {
  assert.equal(K.wischBezeichnung({ gebaeude: 'Haus A', geschoss: 'EG', raum: 'Küche', bauteil: 'Decke', oberflaeche: 'Untersicht', beaufschlagung: 'verrußt', zusatz: 'Brandraum' }),
    'Haus A EG Küche Brandraum Decke verrußt Untersicht', 'Zusatz hinter dem Raum; Beaufschlagung vor Oberflächenart wie in der LabelKit-Übergabe');
  assert.equal(K.wischBezeichnung({ geschoss: 'EG', raum: 'Wohnzimmer', bauteil: 'Wand B', oberflaeche: 'Ansicht', beaufschlagung: 'mit Ruß' }), 'EG Wohnzimmer Wand B mit Ruß Ansicht');
  assert.equal(K.wischBezeichnung({ raum: '  Flur,  Diele ', bauteil: 'Decke' }), 'Flur Diele Decke', 'Kommas in Teilen werden zu Leerzeichen');
  assert.equal(K.wischBezeichnung({}), '');
});
ok('Wischproben: Aufteilung für LabelKit (Raum / Ort, Oberflächenart, Beaufschlagung)', () => {
  assert.deepEqual(K.wischLabelKit({ gebaeude: 'Halle 2', geschoss: 'EG', raum: 'Lager', bauteil: 'Heizkörper', oberflaeche: 'Aufsicht', beaufschlagung: 'mit Belag', zusatz: 'Referenz unbelastet' }),
    { raumOrt: 'Halle 2 EG Lager Referenz unbelastet Heizkörper', oberflaeche: 'Aufsicht', beaufschlagung: 'mit Belag' });
  assert.deepEqual(K.W_OBERFLAECHEN, ['Aufsicht', 'Ansicht', 'Untersicht']);
  assert.deepEqual(K.W_BEAUFSCHLAGUNG, ['gereinigt', 'mit Belag', 'leicht verrußt', 'verrußt', 'mit Ruß', 'mit Kondensat', 'mit Staub']);
});
ok('Wischproben-Listen gleich wie in LabelKit (falls LabelKit daneben liegt)', () => {
  const fs = require('node:fs'), path = require('node:path'), f = path.join(__dirname, '..', '..', 'labelkit', 'index.html');
  if (!fs.existsSync(f)){ assert.ok(!process.env.LABELKIT_PFLICHT, '../labelkit fehlt – Listen nicht verglichen (in der CI Pflicht, Audit Lauf 4 D18)'); return; }
  const h = fs.readFileSync(f, 'utf8'), liste = name => JSON.parse(h.match(new RegExp('const ' + name + '=(\\[[^\\]]*\\])'))[1].replace(/'/g, '"'));
  assert.deepEqual(liste('BEAUFSCHLAGUNG'), K.W_BEAUFSCHLAGUNG); assert.deepEqual(liste('OBERFLAECHEN'), K.W_OBERFLAECHEN);
});
ok('Übung „Lernen durch Machen“: Probenbezeichnungen nach der Wischproben-Regel (Kapitel #uebung, Vorlage der Projektzentrale)', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), m = html.match(/const UEBUNG_PROBEN = (\[[\s\S]*?\]);/);
  assert.ok(m, 'UEBUNG_PROBEN in index.html');
  const proben = JSON.parse(JSON.stringify(vm.runInNewContext(m[1])));   // aus dem vm-Kontext lösen (deepEqual vergleicht sonst die Prototypen)
  assert.deepEqual(proben.map(K.wischLabelKit), [{ raumOrt: 'EG Flur Wand A', oberflaeche: 'Ansicht', beaufschlagung: 'leicht verrußt' }, { raumOrt: 'EG Wohnzimmer Wand C', oberflaeche: 'Ansicht', beaufschlagung: 'mit Staub' }]);
  for (const p of proben){ assert.ok(K.W_BAUTEILE.includes(p.bauteil)); assert.ok(K.W_OBERFLAECHEN.includes(p.oberflaeche)); assert.ok(K.W_BEAUFSCHLAGUNG.includes(p.beaufschlagung)); }
  // Was die Seite ohne Skript zeigt, ist dasselbe (das Skript setzt es ohnehin neu)
  for (const [i, p] of proben.entries()) for (const [teil, wert] of Object.entries(K.wischLabelKit(p)))
    assert.ok(html.includes(`data-ueb-probe="${i}" data-teil="${teil}">${wert}<`), `Kapitel #uebung: ${teil} von Probe ${i}`);
  // Vorbereitete Proben der Projektzentrale (uebung-labelkit-vorlage.json) folgen derselben Regel (falls daneben)
  const v = path.join(__dirname, '..', '..', 'projektzentrale', 'uebung-labelkit-vorlage.json');
  if (!fs.existsSync(v)){ assert.ok(!process.env.UEBUNG_PFLICHT, '../projektzentrale fehlt – Übungsvorlage nicht verglichen (in der CI Pflicht, UEBUNG_PFLICHT=1)'); return; }
  const d = JSON.parse(fs.readFileSync(v, 'utf8'));
  assert.deepEqual(d.proben.map(p => [p.z2, p.z3, p.z4]), [
    { geschoss: 'EG', raum: 'Küche', zusatz: 'Brandraum', bauteil: 'Decke', beaufschlagung: 'verrußt', oberflaeche: 'Untersicht' },
    { geschoss: 'EG', raum: 'Küche', zusatz: 'Brandraum', bauteil: 'Wand B', beaufschlagung: 'verrußt', oberflaeche: 'Ansicht' },
    { geschoss: 'EG', raum: 'Gäste-WC', zusatz: 'Referenz unbelastet', bauteil: 'Wand B', beaufschlagung: 'mit Staub', oberflaeche: 'Ansicht' },
  ].map(K.wischLabelKit).map(x => [x.raumOrt, x.beaufschlagung, x.oberflaeche]));
  assert.equal(d.asbestProben[0].z2, K.wischLabelKit({ geschoss: 'EG', raum: 'Küche', zusatz: 'Brandraum', bauteil: 'Wand A' }).raumOrt);
});
console.log(`OK Konventionen: ${n} Fälle`);

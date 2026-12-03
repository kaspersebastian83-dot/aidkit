/* AidKit – Übungs-Prüfbericht für das Kapitel „Lernen durch Machen“ (#uebung). Reine Rechnung: liest und schreibt nichts selbst.
   Aus der LabelKit-Datei des Übungsprojekts (26.99NN) entsteht ein erfundener Prüfbericht als XML + PDF – so aufgebaut, dass
   ResultKit ihn wie einen echten Bericht importiert (Bauplan: resultkit/tests/lab-fixtures.mjs), aber eindeutig als Übung:
     Labor „Übungslabor (erfunden)“ (nirgends „Eurofins“), Nummer AR-UEBUNG-00NN-01, Kennzeile auf jeder PDF-Seite und im XML.
   Was zusammenpassen muss, damit ResultKit „Keine Hinweise“ zeigt: Probenreferenz „Probe n“ = LabelKit-Nummer, Beschreibung nach
   der ResultKit-Regel (beschreibung = Kopie von description in resultkit/src/labelkit.ts – Gleich-Test tests/uebung-bericht.cjs),
   Probenahmedatum aus LabelKit, Auftragsreferenz mit der Projektnummer, Labor-Nr. nur Ziffern (000-9999-0000000n), XML und PDF
   mit denselben Proben und Werten. Im Bericht stehen nur Proben, die LabelKit ans Labor gegeben hat (Nummer fest durch Laborübergabe,
   Kopieren, Abschluss …; gleiche Liste wie UEBERGABE_ANLAESSE in LabelKit) – ohne solche Proben gibt es keinen Bericht.
   Werte je Stelle (Plan „spektron-tour-plan.md“, Abschnitt 4) über den Raum im Text; unbekannte Stelle → unauffällige Werte.
   Läuft im Browser (globalThis.UebungBericht) und in Node (module.exports). Keine Abhängigkeiten. */
(function(root){
'use strict';

const LABOR = 'Übungslabor (erfunden)';
const KENNZEILE = 'ÜBUNG – erfundener Prüfbericht aus dem Spektron-Handbuch. Kein Laborergebnis, nicht verwenden.';
const PAK = 'Summe 16 EPA-PAK exkl. BG', BAP = 'Benzo[a]pyren', CL = 'Chlorid', U_PAK = 'µg/m²', U_CL = 'µg/cm²';
/** Wie LabelKit UEBERGABE_ANLAESSE: eine Nummer, die so fest wurde, ist beim Labor (Etiketten drucken allein zählt nicht). */
const UEBERGABE_ANLAESSE = new Set(['Kopieren', 'Laborübergabe', 'Laborübergabe (Drucken)', 'Abschluss', 'Bestand', 'Nachauftrag']);
const LISTEN = [['proben', 'PAK'], ['chloridProben', 'Chlorid'], ['asbestProben', 'Asbest'], ['sonstigeProben', 'Sonstige']];
const FEHLT_AUFTRAG = 'Erst in LabelKit „Laborauftrag speichern →“ – dann gibt es etwas, worauf das Labor antworten kann.';
const FEHLT_NACHAUFTRAG = 'Erst in LabelKit den Nachauftrag speichern („Laborauftrag speichern →“ mit „Nachauftrag: nur die … neuen“) – dann gibt es etwas, worauf das Labor antworten kann.';

/* ===== Kopie aus ResultKit src/labelkit.ts (str, description) – nur ohne Typangaben. Gleich halten; Test vergleicht beide. ===== */
const str=(v)=>v===undefined||v===null?'':String(v).replace(/\s+/g,' ').trim();
function description(p){
  if(p.matrix==='Bohrkern'){const parts=[str(p.bkId)||str(p.bkBez),str(p.bkMaterial)];if(str(p.bkVon)&&str(p.bkBis))parts.push(`${str(p.bkVon)}–${str(p.bkBis)} cm`);if(str(p.bkGesamt))parts.push(`Gesamtl. ${str(p.bkGesamt)} cm`);if(str(p.bkRueck))parts.push(`Rückst.: ${str(p.bkRueck)}`);return parts.filter(Boolean).join(' · ');}
  return [str(p.z2),str(p.z3),str(p.z4),p.matrix==='Wischprobe'&&str(p.cm2)?`${str(p.cm2)} cm²`:'',str(p.tiefe)?`Tiefe: ${str(p.tiefe)}`:''].filter(Boolean).join(', ');
}
/* ===== Ende Kopie ===== */

const nfc = s => String(s == null ? '' : s).normalize('NFC');
const nrVon = p => { for (const v of [p._nr, p.chloridNr, p.id]){ const n = Number(v); if (Number.isSafeInteger(n) && n > 0 && n < 1e9) return n; } return 0; };
const beimLabor = p => !!(p && p.nrFest && UEBERGABE_ANLAESSE.has(String(p.nrFest.anlass || '')));
/** „25.11.2026“ oder „2026-11-25“ → „2026-11-25“ (sonst ''). */
function isoDatum(v){
  const s = str(v); let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s), iso = '';
  if (m) iso = s; else if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s))) iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : '';
}
const deDatum = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';
const plusTag = iso => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

/** Laborauftrag einer Probe nach der Regel von LabelKit (ab 5.5.0, Nachauftrag): Merkmal „aN“ an der Probe gilt nur mit fester Nummer UND
    wenn die Nummer in der Liste dieses Auftrags steht (auftrag1.proben bzw. weitereAuftraege[].proben). → N oder 0 (kein gültiges Merkmal). */
/** Laboraufträge wie LabelKit sie nach dem Laden kennt (5.5.0, Block „NACHAUFTRAG“: auftraegeAnwenden + auftraegePruefen): auftrag1 und
    weitereAuftraege aus der Datei; fehlt ein Eintrag (ein älteres LabelKit-Fenster hat gespeichert), aus den Merkmalen der Proben mit fester
    Nummer neu aufgebaut. Ergebnis: Kennung („a1“, „a2“ …) → Probennummern oder null (keine Liste). Verglichen in tests/auftrag-labelkit.cjs. */
const auftragNr = id => { const m = /^a(\d+)$/.exec(String(id || '')); return m ? Number(m[1]) : 0; };
const nrIstFest = p => !!(p && (p.nrFest || p.storniert));
function auftragsListen(daten){
  const d = daten && typeof daten === 'object' ? daten : {};
  let weitere = Array.isArray(d.weitereAuftraege) ? d.weitereAuftraege.filter(a => a && auftragNr(a.id)).map(a => ({ id: a.id, proben: Array.isArray(a.proben) ? a.proben.map(Number) : [] })) : null;
  let a1 = d.auftrag1 && typeof d.auftrag1 === 'object' ? { proben: Array.isArray(d.auftrag1.proben) ? d.auftrag1.proben.map(Number) : null } : null;
  const alle = LISTEN.flatMap(([k]) => Array.isArray(d[k]) ? d[k] : []).filter(p => p && typeof p === 'object');
  const je = new Map(); for (const p of alle) if (auftragNr(p.auftrag) && nrIstFest(p)){ if (!je.has(p.auftrag)) je.set(p.auftrag, []); je.get(p.auftrag).push(Number(p._nr)); }
  if (je.has('a1') && !a1) a1 = { proben: je.get('a1').sort((x, y) => x - y) };
  for (const [id, nrs] of je){ if (id === 'a1' || (weitere || []).some(a => a.id === id)) continue; (weitere = weitere || []).push({ id, proben: nrs.sort((x, y) => x - y) }); }
  return id => { if (id === 'a1') return a1 && a1.proben ? a1.proben : null; const e = (weitere || []).find(a => a.id === id); return e ? e.proben : null; };
}
/** Auftragsnummer einer Probe nach LabelKits Regel (auftragMerkmalGilt): Merkmal „aN“, feste Nummer, Nummer in der Liste von Auftrag N – sonst 0. */
function auftragVon(daten, p, liste){
  if (!p || !auftragNr(p.auftrag) || !nrIstFest(p)) return 0;
  const l = (liste || auftragsListen(daten))(p.auftrag);
  return l && l.includes(Number(p._nr)) ? auftragNr(p.auftrag) : 0;
}
/** Proben, die beim Labor sind: aktiv (nicht storniert), mit Nummer, Nummer durch eine Übergabe fest. Sonstige Proben bekommen keinen Wert.
    auftrag (ab 0.49.0, Nebentour „Zweiter Ortstermin“): 1 = nur Auftrag 1 (Proben ohne gültiges Merkmal oder mit „a1“) – nach einem Nachauftrag
    also wieder genau die Proben des ersten Laborauftrags; 2, 3 … = nur die Proben mit gültigem Merkmal dieses Auftrags; ohne = alle (wie 0.48). */
function probenAusLabelKit(daten, auftrag){
  const aus = { proben: [], sonstige: [], nichtBeimLabor: [] };
  if (!daten || typeof daten !== 'object') return aus;
  const gesehen = new Set(), listen = auftrag ? auftragsListen(daten) : null;
  for (const [liste, typ] of LISTEN) for (const p of Array.isArray(daten[liste]) ? daten[liste] : []){
    if (!p || typeof p !== 'object' || p.storniert) continue;
    const nr = nrVon(p); if (!nr || gesehen.has(nr)) continue;
    if (!beimLabor(p)){ aus.nichtBeimLabor.push(nr); continue; }
    if (auftrag){ const a = auftragVon(daten, p, listen); if (auftrag === 1 ? a > 1 : a !== auftrag){ (aus.andererAuftrag = aus.andererAuftrag || []).push(nr); continue; } }
    gesehen.add(nr);
    if (typ === 'Sonstige'){ aus.sonstige.push(nr); continue; }
    aus.proben.push({ nr, typ, ref: 'Probe ' + nr, desc: description(p).slice(0, 500), art: p.matrix === 'Wischprobe' ? 'Wischprobe' : 'Material', datum: isoDatum(p.datum), raum: str(p.z2) });
  }
  aus.proben.sort((a, b) => a.nr - b.nr); aus.sonstige.sort((a, b) => a - b); aus.nichtBeimLabor.sort((a, b) => a - b);
  return aus;
}

/** Erfundene Werte je Stelle (Plan Abschnitt 4), erkannt am Raum: Referenz → Küche Decke → Küche → Flur → Wohnzimmer; sonst unauffällig. */
const STELLEN = [
  { id: 'referenz', name: 'Gäste-WC (Referenz)', passt: r => /referenz|unbelastet|gäste-?wc/i.test(r), pak: ['< 0,5', '< 0,5'], cl: '0,6' },
  { id: 'kueche-decke', name: 'Küche Decke', passt: r => /küche/i.test(r) && /decke/i.test(r), pak: ['380', '6,8'], cl: '24' },
  { id: 'kueche', name: 'Küche', passt: r => /küche/i.test(r), pak: ['145', '2,9'], cl: '13,5' },
  { id: 'flur', name: 'Flur', passt: r => /flur/i.test(r), pak: ['14', '0,7'], cl: '6,2' },
  { id: 'wohnzimmer', name: 'Wohnzimmer', passt: r => /wohnzimmer/i.test(r), pak: ['3,1', '< 0,5'], cl: '1,4' },
];
const UNAUFFAELLIG = { id: 'unbekannt', name: 'andere Stelle (unauffällig)', pak: ['3,1', '< 0,5'], cl: '1,4' };
/** Bericht 2 – Freimessung nach der Sanierung (Plan „spektron-tour-ortstermin2-plan.md“, Abschnitt 2): alle Werte unter Referenzwert bzw. unterhalb. */
const STELLEN_FREIMESSUNG = [
  { id: 'kueche-decke', name: 'Küche Decke (gereinigt)', passt: r => /küche/i.test(r) && /decke/i.test(r), pak: ['2,4', '< 0,5'], cl: '1,1' },
  { id: 'kueche', name: 'Küche (gereinigt)', passt: r => /küche/i.test(r), pak: ['1,8', '< 0,5'], cl: '0,8' },
  { id: 'flur', name: 'Flur (gereinigt)', passt: r => /flur/i.test(r), pak: ['< 0,5', '< 0,5'], cl: '0,6' },
];
const UNAUFFAELLIG_FREIMESSUNG = { id: 'unbekannt', name: 'andere Stelle (unauffällig)', pak: ['< 0,5', '< 0,5'], cl: '0,6' };
function stelle(raum, freimessung){ return (freimessung ? STELLEN_FREIMESSUNG : STELLEN).find(s => s.passt(nfc(raum))) || (freimessung ? UNAUFFAELLIG_FREIMESSUNG : UNAUFFAELLIG); }
/** Messwerte einer Probe: [{p, r, u, loq, gruppe}] */
function werte(probe){
  const s = stelle(probe.raum, probe.freimessung);
  if (probe.typ === 'PAK') return [{ p: PAK, r: s.pak[0], u: U_PAK, loq: '0,5' }, { p: BAP, r: s.pak[1], u: U_PAK, loq: '0,5' }];
  if (probe.typ === 'Chlorid') return [{ p: CL, r: s.cl, u: U_CL, loq: '0,1' }];
  if (probe.typ === 'Asbest') return [{ p: 'Asbestart', r: 'Kein Asbest nachgewiesen', u: '', gruppe: 'Asbest nach VDI 3866 Blatt 5 Anhang B [NWG 0,001 %]' }];
  return [];
}

/** Projektnummer „26.99NN“ aus der LabelKit-Datei oder dem Ordnernamen. */
function projektNr(daten, projektName){
  const re = /(?<!\d)(26\.99\d\d)(?!\d)/;
  return (re.exec(str(daten && daten.projekt && daten.projekt.nr)) || re.exec(nfc(projektName)) || [])[1] || '';
}
const laborNr = nr => '000-9999-' + String(nr).padStart(8, '0');

/* ---------- XML (Aufbau wie die Eurofins-XML, die ResultKit liest; Namensraum erfunden) ---------- */
const STEUER = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;   // in XML 1.0 nicht erlaubt (ResultKit würde die Datei ablehnen)
const xmlEsc = s => String(s).replace(STEUER, '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
function baueXml(b){
  const t = (n, v) => String(v) === '' ? `<e:${n}/>` : `<e:${n}>${xmlEsc(v)}</e:${n}>`;   // leer: selbstschließend (sonst bekäme der Wert unten einen Zeilenumbruch)
  const proben = b.proben.map((p, i) => `<e:SamplePartner>${t('Description', p.ref)}${t('SamplePartnerCode', laborNr(p.nr))}${t('SampleOrder', String(i + 1))}`
    + (p.datum ? t('SamplingDate', p.datum + 'T12:00:00Z') : '')
    + `<e:AdditionalFields Name="SPLPT_NAME">${t('Value', p.desc)}</e:AdditionalFields><e:AdditionalFields Name="SAMPLETYPE">${t('Value', p.art)}</e:AdditionalFields>`
    + `<e:Lines>${werte(p).map(w => `<e:AnalyticalReportLine>${t('ParameterName', w.p)}${t('Result', w.r)}${t('Unit', w.u)}${w.loq ? t('LOQ', w.loq) : ''}${w.gruppe ? t('GroupLevel1Name', w.gruppe) : ''}</e:AnalyticalReportLine>`).join('')}</e:Lines></e:SamplePartner>`);
  return (`<?xml version="1.0" encoding="utf-8"?><!-- ${KENNZEILE} -->`
    + `<e:AnalyticalReport xmlns:e="urn:spektron-uebung" AnalyticalReportCode="${xmlEsc(b.code)}">`
    + t('Remark', KENNZEILE) + t('LaboratoryName', LABOR) + t('SignatureOn', b.heute + 'T09:00:00Z')
    + `<e:Batches><e:Batch>${t('ClientPurchaseOrderReference', b.referenz)}${t('BatchCode', '000-9999-0000' + b.nn)}<e:Samples>${proben.join('\r\n')}</e:Samples></e:Batch></e:Batches></e:AnalyticalReport>`)
    .replace(/></g, '>\r\n<');
}

/* ---------- PDF (Helvetica, WinAnsi; Aufbau wie labPDF in den ResultKit-Tests, Seite A4) ---------- */
const WIN = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B,
  0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A,
  0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
/** Text → Bytes in WinAnsi (eine Zeichenkette mit Zeichencodes 0–255). Nicht darstellbare Zeichen → „?“ und in fehlt gemerkt. */
function winAnsi(s, fehlt){
  let o = '';
  for (const ch of nfc(s)){ const c = ch.codePointAt(0);
    if (WIN[c]) o += String.fromCharCode(WIN[c]);
    else if (c < 0x80 || (c >= 0xA0 && c <= 0xFF)) o += ch;
    else { o += '?'; if (fehlt) fehlt.push(ch); } }
  return o;
}
const W = 595, H = 842;
function seitenBauen(b){
  const seiten = [], neu = () => { const s = { items: [] }; seiten.push(s); return s; };
  const text = (s, t, x, y, gr = 9, art = '') => s.items.push({ t, x, y, gr, art });
  // Deckblatt
  let s = neu();
  text(s, LABOR, 30, 70, 16, 'fett'); text(s, 'Prüfbericht', 30, 92, 12);
  [['Prüfberichtsnummer', b.code], ['Ihre Auftragsreferenz', b.referenz], ['Anzahl Proben', String(b.proben.length)], ['Probenart', [...new Set(b.proben.map(p => p.art))].join(', ')],
    ['Probenahmezeitraum', b.zeitraum], ['Datum', deDatum(b.heute)]].forEach(([k, v], i) => { text(s, k, 30, 130 + i * 22); text(s, v, 240, 130 + i * 22); });
  [`Dieser Bericht ist erfunden. Er gehört zur Übung „${b.uebung || 'Lernen durch Machen'}“ im Spektron-Handbuch`, 'und dient nur dazu, den Import in ResultKit zu üben. Die Werte sind ausgedacht;',
    'kein Labor hat die Proben untersucht. Nicht an Kunden, Labor oder Büro weitergeben.'].forEach((z, i) => text(s, z, 30, 300 + i * 14, 9));
  // Ergebnistabelle: je Seite vier Proben nebeneinander (Probenreferenz, Datum, Labor-Nr., darunter die Werte)
  for (let start = 0; start < b.proben.length; start += 4){
    s = neu(); const teil = b.proben.slice(start, start + 4);
    text(s, 'Prüfberichtsnummer : ' + b.code, 30, 60);
    const y0 = 100; text(s, 'Probenreferenz', 30, y0); text(s, 'Probenahmedatum', 30, y0 + 18, 7); text(s, 'Probennummer', 30, y0 + 36, 7);
    teil.forEach((p, i) => { const x = 200 + i * 95; text(s, p.ref, x, y0); text(s, deDatum(p.datum), x, y0 + 18); text(s, '000-9999-', x, y0 + 36); text(s, String(p.nr).padStart(8, '0'), x, y0 + 48); });
    const zeilen = []; teil.forEach(p => werte(p).forEach(w => { if (!zeilen.some(z => z.p === w.p && z.u === w.u)) zeilen.push({ p: w.p, u: w.u }); }));
    zeilen.forEach((z, k) => { const y = y0 + 80 + k * 16; text(s, z.p, 30, y, 7); if (z.u) text(s, z.u, 150, y, 7);
      teil.forEach((p, i) => { const w = werte(p).find(x => x.p === z.p && x.u === z.u); if (w) text(s, w.r, 200 + i * 95, y, 7); }); });
  }
  // Beschreibungstabelle (wie Eurofins „Weitere Erläuterungen“): Nr., Probennummer, Probenart, Probenreferenz, Probenbeschreibung, Eingangsdatum
  const kopf = (s, y) => [['Nr.', 30], ['Probennummer', 45], ['Probenart', 155], ['Probenreferenz', 250], ['Probenbeschreibung', 340], ['Eingangsdatum', 490]].forEach(([t, x]) => text(s, t, x, y, 7));
  s = neu(); text(s, 'Weitere Erläuterungen', 30, 60); kopf(s, 85); let y = 110;
  b.proben.forEach((p, i) => {
    const zeilen = ['']; for (const wort of p.desc.split(' ')){ if ((zeilen[zeilen.length - 1] + ' ' + wort).length > 31 && zeilen[zeilen.length - 1]) zeilen.push(wort); else zeilen[zeilen.length - 1] += (zeilen[zeilen.length - 1] ? ' ' : '') + wort; }
    if (y + zeilen.length * 10 > H - 60){ s = neu(); text(s, 'Weitere Erläuterungen (Fortsetzung)', 30, 60); kopf(s, 85); y = 110; }
    text(s, String(i + 1), 32, y, 7); text(s, laborNr(p.nr), 46, y, 7); text(s, p.art, 156, y, 7); text(s, p.ref, 251, y, 7); if (p.datum) text(s, deDatum(plusTag(p.datum)), 491, y, 7);
    zeilen.forEach((z, n) => text(s, z, 341, y + n * 10, 7)); y += zeilen.length * 10 + 10;
  });
  // Auf jeder Seite: Kennzeile oben (rot, fett) und Fußzeile
  seiten.forEach((x, i) => { x.items.unshift({ t: KENNZEILE, x: 30, y: 28, gr: 9, art: 'kenn' }); x.items.push({ t: `${LABOR} · ${b.code} · Seite ${i + 1} von ${seiten.length}`, x: 30, y: H - 24, gr: 7, art: '' }); });
  return seiten;
}
function bauePdf(b){
  const fehlt = [], esc = t => winAnsi(String(t).replace(STEUER, ''), fehlt).replace(/[\\()]/g, '\\$&');
  // Angaben im Dokument (Titel usw.) liest ein PDF-Programm nicht als WinAnsi – als UTF-16BE mit BOM, sonst wird aus „–“ ein „Œ“
  const info = t => '<FEFF' + [...String(t)].map(c => { const u = c.codePointAt(0); return u > 0xFFFF ? [0xD800 + ((u - 0x10000) >> 10), 0xDC00 + ((u - 0x10000) & 0x3FF)] : [u]; }).flat().map(x => x.toString(16).toUpperCase().padStart(4, '0')).join('') + '>';
  const seiten = seitenBauen(b);
  const obj = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title ${info('Übungs-Prüfbericht ' + b.code)} /Author ${info(LABOR)} /Subject ${info(KENNZEILE)} /Producer (Spektron AidKit) >>`], kids = [];
  for (const sei of seiten){
    const i = obj.length + 1; kids.push(i + ' 0 R');
    const strom = sei.items.map(it => `BT ${it.art === 'kenn' ? '0.70 0.15 0.12 rg /F2' : it.art === 'fett' ? '0 0 0 rg /F2' : '0 0 0 rg /F1'} ${it.gr} Tf 1 0 0 1 ${it.x} ${H - it.y} Tm (${esc(it.t)}) Tj ET`).join('\n');
    obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${i + 1} 0 R >>`, `<< /Length ${strom.length} >>\nstream\n${strom}\nendstream`);
  }
  obj[1] = `<< /Type /Pages /Count ${seiten.length} /Kids [${kids.join(' ')}] >>`;
  let t = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const pos = [];
  obj.forEach((o, i) => { pos.push(t.length); t += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = t.length;
  t += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) bytes[i] = t.charCodeAt(i) & 0xFF;
  return { bytes, seiten: seiten.length, fehlt };
}

/** Prüfbericht aus der LabelKit-Datei (Text oder Objekt). heute = „JJJJ-MM-TT“; auftrag = 1, 2 … (ab 0.49.0; ohne = alle Proben wie bis 0.48).
    → { ok:false, grund } oder { ok:true, name, code, referenz, xml, pdf (Uint8Array), seiten, proben, unbekannt:[„Probe n“], sonstige:[n], nichtBeimLabor:[n] } */
function bericht(labelkit, optionen){
  const o = optionen || {};
  let daten = labelkit;
  if (typeof labelkit === 'string'){ try{ daten = JSON.parse(labelkit); }catch(e){ return { ok: false, grund: 'Die LabelKit-Datei des Übungsprojekts ist nicht lesbar.' }; } }
  const nr = projektNr(daten, o.projektName);
  if (!nr) return { ok: false, grund: 'Das ist kein Übungsprojekt (Projektnummer 26.99…).' };
  const auftrag = Number.isSafeInteger(o.auftrag) && o.auftrag > 0 ? o.auftrag : 0, a = probenAusLabelKit(daten, auftrag);
  if (auftrag > 1) a.proben.forEach(p => { p.freimessung = true; });
  if (!a.proben.length) return { ok: false, grund: auftrag > 1 ? FEHLT_NACHAUFTRAG : FEHLT_AUFTRAG, sonstige: a.sonstige, nichtBeimLabor: a.nichtBeimLabor };
  const nn = nr.slice(-2), code = `AR-UEBUNG-00${nn}-${String(auftrag || 1).padStart(2, '0')}`, heute = /^\d{4}-\d{2}-\d{2}$/.test(o.heute || '') ? o.heute : new Date().toISOString().slice(0, 10);
  const tage = [...new Set(a.proben.map(p => p.datum).filter(Boolean))].sort();
  const b = { nn, code, uebung: auftrag > 1 ? 'Zweiter Ortstermin' : '', referenz: `${nr} ÜBUNG Musterstraße`, heute, proben: a.proben, zeitraum: tage.length ? deDatum(tage[0]) + (tage.length > 1 ? ' - ' + deDatum(tage[tage.length - 1]) : '') : '' };
  const pdf = bauePdf(b);
  return { ok: true, name: code, code, referenz: b.referenz, xml: baueXml(b), pdf: pdf.bytes, seiten: pdf.seiten, zeichenFehlen: pdf.fehlt,
    proben: a.proben.length, auftrag: auftrag || 1, andererAuftrag: a.andererAuftrag || [],
    unbekannt: a.proben.filter(p => [UNAUFFAELLIG, UNAUFFAELLIG_FREIMESSUNG].includes(stelle(p.raum, p.freimessung))).map(p => p.ref), sonstige: a.sonstige, nichtBeimLabor: a.nichtBeimLabor };
}

const api = Object.freeze({ LABOR, KENNZEILE, FEHLT_AUFTRAG, FEHLT_NACHAUFTRAG, UEBERGABE_ANLAESSE, STELLEN, UNAUFFAELLIG, STELLEN_FREIMESSUNG, auftragVon, auftragsListen, description, str, isoDatum, probenAusLabelKit, stelle, werte, projektNr, laborNr, winAnsi, seitenBauen, bericht });
root.UebungBericht = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

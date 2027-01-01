// 0.46.0: Kapitel „Lernen durch Machen“ mit den echten Apps – node tests/uebung-browser.cjs [chromium]
// Projektzentrale (../projektzentrale, ab 1.61.0) und LabelKit (../labelkit) laufen auf derselben Adresse wie AidKit und teilen sich
// den Archiv-Griff (IndexedDB „mosaik-suite“/„kv“/„archiv“) – hier ein erfundenes Archiv im privaten Browserdateisystem (OPFS).
//  1. Echtes Archiv: AidKit erkennt keine Übung, Knöpfe ohne Projekt.
//  2. Projektzentrale „🎓 Übung: ein Brandschaden zum Üben“ → AidKit (Fenster der Projektzentrale) findet die Runde, Knöpfe mit #projekt=…
//  3. Vor dem Laborauftrag kein Bericht („Erst in LabelKit …“); LabelKit Station 2 (echt) → „Im Projekt gesehen ✓“, Bericht als zwei Downloads.
//  4. Mit gebautem ResultKit daneben (../resultkit/dist, sonst übersprungen): Import „Keine Hinweise. Jetzt übernehmen?“, 11 von 11.
//  5. „Im Projekt gesehen ✓“ für Fotos, Plan, Bericht, Büro aus Dateien wie die Apps sie schreiben; keine Runde mit Kennzeichen; Zugriff erlauben.
//  6. Übung zurücksetzen → neue Runde 26.9902, alte Download-Zeile weg; Übung beenden → wieder echtes Archiv. Ohne Archivordner: keine IndexedDB angelegt.
//  Außerdem: ein schon offenes App-Fenster wird vom Knopf neu geladen (nicht nur „#projekt=…“ geändert); Doppelklick = ein Bericht; Zugriff verweigert.
//  Durchgehend: AidKit schreibt nie (Schreib- und Löschaufrufe in AidKit-Fenstern mitgezählt: 0), das Archiv ist nach AidKit byte-gleich.
// 0.47.0 – Nebentour „Abrechnung mit BelegKit“ (#uebung-beleg) mit echtem BelegKit (../aufwandkit) und BüroKit (../buerokit), nach Schritt 9:
//  4b. Übergabe über den Link der Projektzentrale (erfundene Word-Datei), BelegKit über die Oberfläche (Zeiten, „abrechnen“, „💾 Stand speichern“)
//      → „Im Projekt gesehen ✓“ erster Stand; erfundene PDF mit fester Seitenzahl daneben, „PDF: 3 Seiten übernehmen“, zweiter Stand → gesehen;
//      BüroKit bis „③ Rechnung geschrieben ✓“ → gesehen. Gegenfälle: nur MUSTER = keine eigene Zeitdatei; PDF ohne zweiten Stand; Rechnung
//      zurückgenommen. App-Knopf BelegKit lädt ein offenes BelegKit-Fenster neu. Am Ende: echtes Archiv byte-gleich (bis auf _Spektron-Uebung).
// 0.49.0 – Nebentour „Zweiter Ortstermin“ (#uebung-termin2), danach (4c): Termin 2 und „Fotos für Termin 2 anlegen“ in der echten Projektzentrale,
//      echtes FotoKit (../bildumbenenner: „Ja“ je Ordner, Bilddoku Termin 2), echter LabelKit-Nachauftrag, „Übungs-Prüfbericht 2“ (-02, nur die
//      6 neuen) → echtes ResultKit „6 von 6 ✓“, „Weitere Mitteilung beginnen …“ (Auftrag 2 vergessen → gelbe Zeile, „ändern“ → gesehen),
//      Übergabe der 2. Mitteilung, BelegKit zweiter Stand, BüroKit „Nur das Neue seit dieser Rechnung“ → „③“. Plan- und Word-Datei so benannt,
//      wie PlanKit und BerichtKit sie schreiben (erfunden). Kernweg-Bericht danach weiter nur Auftrag 1. 6a: Weg A („Später“) live in der neuen Runde.
// Ohne Projektzentrale, LabelKit, BelegKit oder BüroKit daneben: übersprungen (in der CI liegen alle daneben, UEBUNG_PFLICHT=1).
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium', root = path.join(__dirname, '..');
const NEBEN = { projektzentrale: path.join(root, '..', 'projektzentrale'), labelkit: path.join(root, '..', 'labelkit'), resultkit: path.join(root, '..', 'resultkit', 'dist'),
  aufwandkit: path.join(root, '..', 'aufwandkit'), buerokit: path.join(root, '..', 'buerokit'),
  bildumbenenner: [path.join(root, '..', 'bildumbenenner'), path.join(root, '..', 'Bildumbenenner')].find(d => fs.existsSync(path.join(d, 'index.html'))) || path.join(root, '..', 'bildumbenenner') };
const R1 = '26.0612 Teststraße Köln Ric', RUNDE = '26.9901 ÜBUNG Musterstraße Musterstadt Ric', U = ['_Spektron-Uebung', 'Übung Ric', RUNDE];
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain' };
// Erfundene BelegKit-Einstellungen (keine echten Preise) – wie in der Projektzentrale tests/uebung-browser.cjs: mit Asbestposition und Sätzen für 3.002
const EINST = { format: 'aufwandkit-einstellungen', version: 1,
  positionen: [{ key: 'lab-asbest', titel: 2, nr: '2.010', text: 'Asbestanalyse(n)', einheit: '', preis: '7,00' }],
  zuordnung: { 'pak-wisch': 'lab-pak', 'pak-material': 'lab-pak', 'chlorid-wisch': 'lab-chlorid-wisch', 'brandgeruch': '-', 'asbest-material': 'lab-asbest' },
  personen: [{ kuerzel: 'RIC', name: 'Rita Beispiel', rolle: 'Sachverständiger' }], saetze: { seite: '1,00', foto: '0,50', pauschale: '3,00' }, erfunden: 'Testdaten' };
// Kleinste Word-Datei (ZIP ohne Kompression, wie Word sie lesen kann): eine Zeile erfundener Text, keine Seitenzahl in docProps/app.xml –
// wie die Word-Datei aus BerichtKit (BelegKit zeigt dann keinen Word-Vorschlag).
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
function zipOhneKompression(dateien){
  const teile = [], zentral = []; let off = 0;
  for (const [n, t] of dateien){
    const name = Buffer.from(n, 'utf8'), d = Buffer.from(t, 'utf8'), c = crc32(d), lh = Buffer.alloc(30), ch = Buffer.alloc(46);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(33, 12); lh.writeUInt32LE(c, 14); lh.writeUInt32LE(d.length, 18); lh.writeUInt32LE(d.length, 22); lh.writeUInt16LE(name.length, 26);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(33, 14); ch.writeUInt32LE(c, 16); ch.writeUInt32LE(d.length, 20); ch.writeUInt32LE(d.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(off, 42);
    teile.push(lh, name, d); zentral.push(ch, name); off += 30 + name.length + d.length;
  }
  const cd = Buffer.concat(zentral), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(dateien.length, 8); e.writeUInt16LE(dateien.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...teile, cd, e]);
}
const WORD = zipOhneKompression([
  ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
  ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
  ['word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>ÜBUNG – erfundene 1. Mitteilung 26.9901, kein echtes Gutachten.</w:t></w:r></w:p></w:body></w:document>'],
]);
// Erfundene „Büro-PDF“ mit fester Seitenzahl (3) – BelegKit zählt /Count des Seitenbaums
const PDF_SEITEN = 3;
const PDF = ['%PDF-1.4', '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj', `2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count ${PDF_SEITEN} >> endobj`,
  ...[3, 4, 5].map(n => `${n} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj`), 'trailer << /Root 1 0 R >>', '%%EOF', ''].join('\n');
const until = async (fn, was, ms = 20000) => { const ende = Date.now() + ms; for (;;){ const v = await fn().catch(() => null); if (v) return v; if (Date.now() > ende) throw Error('Zeitüberschreitung: ' + was); await new Promise(r => setTimeout(r, 150)); } };
(async () => {
  for (const k of ['projektzentrale', 'labelkit', 'aufwandkit', 'buerokit']) if (!fs.existsSync(path.join(NEBEN[k], 'index.html'))){
    assert.ok(!process.env.UEBUNG_PFLICHT, `../${k} fehlt (UEBUNG_PFLICHT=1)`); console.log(`SKIP Übung im Browser: ../${k} fehlt`); return; }
  assert.ok(fs.existsSync(path.join(NEBEN.projektzentrale, 'uebung.js')), 'Projektzentrale ab 1.61.0 (uebung.js) nötig');
  const mitRK = fs.existsSync(path.join(NEBEN.resultkit, 'index.html')), mitFK = fs.existsSync(path.join(NEBEN.bildumbenenner, 'index.html'));   // 0.49.0: FotoKit für „Zweiter Ortstermin“
  const apps = { aidkit: root, projektzentrale: NEBEN.projektzentrale, labelkit: NEBEN.labelkit, aufwandkit: NEBEN.aufwandkit, buerokit: NEBEN.buerokit, ...(mitRK ? { resultkit: NEBEN.resultkit } : {}), ...(mitFK ? { bildumbenenner: NEBEN.bildumbenenner } : {}) };
  const server = http.createServer((req, res) => {
    try{
      const teile = decodeURIComponent(new URL(req.url, 'http://x').pathname).split('/').filter(Boolean), app = (teile.shift() || '').toLowerCase();
      if (app === 'teamkit'){ res.writeHead(200, { 'content-type': TYP['.html'] }); return res.end('<!doctype html><title>Testziel</title>'); }
      const w = apps[app]; if (!w) throw 0; let f = path.resolve(w, ...teile); if (!f.startsWith(w)) throw 0;
      if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(f));
    }catch(e){ res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = p => `http://127.0.0.1:${server.address().port}${p}`;
  const browser = await playwright[name].launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE', acceptDownloads: true });
  await ctx.addInitScript(() => {
    try{ localStorage.setItem('willkommen-gelesen', '1'); }catch(e){}
    // Nur in AidKit-Fenstern: jeden Schreib- oder Löschversuch an Ordnern, Dateien und IndexedDB mitzählen (und durchlassen – gezählt wird).
    if (!/^\/aidkit\//i.test(location.pathname)) return;
    const log = window.__schreib = [];
    const hake = (proto, n, wann) => { if (!proto || !proto[n]) return; const o = proto[n]; proto[n] = function(...a){ if (!wann || wann(a)) log.push(n + ' ' + JSON.stringify(a[0] ?? '')); return o.apply(this, a); }; };
    const mitCreate = a => !!(a[1] && a[1].create);
    if (typeof FileSystemDirectoryHandle !== 'undefined'){ hake(FileSystemDirectoryHandle.prototype, 'getFileHandle', mitCreate); hake(FileSystemDirectoryHandle.prototype, 'getDirectoryHandle', mitCreate); hake(FileSystemDirectoryHandle.prototype, 'removeEntry'); }
    if (typeof FileSystemFileHandle !== 'undefined'){ hake(FileSystemFileHandle.prototype, 'createWritable'); hake(FileSystemFileHandle.prototype, 'createSyncAccessHandle'); }
    if (typeof FileSystemHandle !== 'undefined'){ hake(FileSystemHandle.prototype, 'move'); hake(FileSystemHandle.prototype, 'remove'); hake(FileSystemHandle.prototype, 'requestPermission', a => !a[0] || a[0].mode !== 'read'); }
    for (const n of ['put', 'add', 'delete', 'clear']) hake(IDBObjectStore.prototype, n);
    hake(IDBFactory.prototype, 'deleteDatabase'); hake(IDBDatabase.prototype, 'createObjectStore');
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${server.address().port}` });   // BüroKit „① Positionen kopieren“
  const errors = [], aidSeiten = [];
  ctx.on('page', p => { p.on('pageerror', e => errors.push(p.url() + ': ' + e.message)); p.on('dialog', d => d.accept()); });
  const page = await ctx.newPage();
  const opfs = (fn, arg) => page.evaluate(fn, arg);
  const abbild = () => opfs(async () => { const A = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'), o = {};
    const lauf = async (d, p) => { for await (const [n, h] of d.entries()){ const q = p + '/' + n; if (h.kind === 'directory'){ o[q + '/'] = 1; await lauf(h, q); }
      else { const f = await h.getFile(); o[q] = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join(''); } } };
    await lauf(A, ''); return o; });
  const schreibe = (pfad, inhalt) => opfs(async ([t, inhalt]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
    for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(t.at(-1), { create: true })).createWritable(); await w.write(inhalt); await w.close(); }, [pfad, inhalt]);
  const schreibeBin = (pfad, buf) => opfs(async ([t, b64]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
    for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(t.at(-1), { create: true })).createWritable();
    await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); }, [pfad, Buffer.from(buf).toString('base64')]);
  const liste = (...t) => opfs(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
    try{ for (const x of t) d = await d.getDirectoryHandle(x); const o = []; for await (const [n, h] of d.entries()) o.push(n + (h.kind === 'directory' ? '/' : '')); return o.sort(); }catch(e){ return []; } }, t);
  const lies = (...t) => opfs(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
    try{ for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x); return await (await (await d.getFileHandle(t.at(-1))).getFile()).text(); }catch(e){ return null; } }, t);
  const neueAid = async hash => { const a = await ctx.newPage(); aidSeiten.push(a); await a.goto(url('/aidkit/' + hash)); return a; };
  const stand = a => a.locator('#ueb-projekt').getAttribute('data-stand');
  const zurueck = async (a, soll) => { await a.bringToFront(); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); if (soll) await until(async () => (await stand(a)) === soll, 'Stand ' + soll); await a.waitForTimeout(200); };
  const standB = a => a.locator('#ueb-beleg-projekt').getAttribute('data-stand');
  // Zurück ins Handbuch-Fenster und warten, bis ein Lesen fertig ist, das NACH dem Zurückkommen begonnen hat: zweimal „focus“, je bis der
  // Lesezähler steigt (läuft beim ersten Mal schon ein Lesen, zählt das zweite Mal für das neue).
  const gelesenB = a => a.locator('#ueb-beleg-projekt').getAttribute('data-gelesen').then(Number);
  const zurueckB = async (a, soll) => { await a.bringToFront();
    for (let i = 0; i < 2; i++){ const vor = await gelesenB(a); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await until(async () => (await gelesenB(a)) > vor, 'Handbuch hat neu gelesen'); }
    if (soll) assert.equal(await standB(a), soll); };
  const gesehenB = a => a.locator('#uebung-beleg [data-ueb-gesehen]').evaluateAll(ps => Object.fromEntries(ps.filter(p => !p.hidden).map(p => [p.dataset.uebGesehen, p.textContent])));
  const gesehen = a => a.locator('#uebung [data-ueb-gesehen]').evaluateAll(ps => Object.fromEntries(ps.filter(p => !p.hidden).map(p => [p.dataset.uebGesehen, p.textContent])));
  try{
    await page.goto(url('/projektzentrale/manifest.webmanifest'));
    if (!(await page.evaluate(async () => { try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; } }))){
      console.log(`OK (${name}, ohne Ordnerzugriff übersprungen)`); return; }
    // ---- erfundenes Archiv (wie Projektzentrale tests/uebung-browser.cjs) ----
    await page.evaluate(async ([R1, EINST]) => {
      const root = await navigator.storage.getDirectory(); for await (const [k] of root.entries()) await root.removeEntry(k, { recursive: true });
      const A = await root.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const sub = async (d, ...t) => { for (const x of t) d = await d.getDirectoryHandle(x, { create: true }); return d; };
      await put(A, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ric', appKuerzel: 'Ric', name: 'Rita Beispiel', aktiv: true }] }));
      await put(A, '_Spektron-BerichtKit.json', '{"format":"spektron-berichtkit-einstellungen","version":1,"labor":"Erfundenes Labor"}');
      await put(A, '_AufwandKit-Einstellungen.json', JSON.stringify(EINST, null, 2));   // 0.47.0: die Projektzentrale kopiert sie in die Runde
      const p = await sub(A, R1); for (const s of ['Fotos', 'Pläne', 'Laboraufträge', 'Laborergebnisse', 'Mitteilungen']) await sub(p, s);
      await put(await sub(p, '_Spektron'), '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: '26.0612', objekt: 'Erfunden', nutzung: 'Wohnen', ortstermin: '2026-11-20' }));
      await new Promise((ok, no) => { const r = indexedDB.open('mosaik-suite', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error);
        r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(A, 'archiv'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
    }, [R1, EINST]);
    const echtVorher = await abbild();

    // ---- 1. echtes Archiv: keine Übung ----
    const a1 = await neueAid('#uebung'); await until(async () => (await stand(a1)) === 'echt', 'echtes Archiv erkannt');
    assert.match(await a1.locator('#ueb-projekt-text').innerText(), /Du arbeitest gerade in deinem echten Archivordner\. Starte die Übung in der Projektzentrale/);
    assert.equal(await a1.locator('#uebung a[data-ueb-app="labelkit"]').getAttribute('href'), '../labelkit/', 'ohne Übung: ohne Projekt');
    assert.equal(await a1.locator('#ueb-bericht-knopf').isDisabled(), true);
    assert.deepEqual(await abbild(), echtVorher, 'AidKit hat im echten Archiv nichts geändert');

    // ---- 2. Übung in der echten Projektzentrale anlegen ----
    await page.evaluate(() => localStorage.setItem('spektron-ich', 'Ric'));
    await page.goto(url('/projektzentrale/')); await page.locator('.proj').first().waitFor({ timeout: 20000 });
    await page.locator('#btnMehr').click(); await page.locator('#btnUebung').click(); await page.locator('#dYes', { hasText: 'Anlegen und wechseln' }).click();
    await page.locator('#uebungBand').waitFor({ timeout: 20000 });
    const popup = await until(async () => ctx.pages().find(p => /\/aidkit\/#uebung$/.test(p.url()) && !aidSeiten.includes(p)), 'Handbuch-Fenster aus der Projektzentrale');
    aidSeiten.push(popup);
    await until(async () => (await stand(popup)) === 'ok', 'Übungsprojekt im Handbuch gefunden');
    assert.match(await popup.locator('#ueb-projekt-text').innerText(), /^Dein Übungsprojekt: 26\.9901 ÜBUNG Musterstraße Musterstadt Ric · Übungsordner „Übung Ric“/);
    const enc = encodeURIComponent(RUNDE);
    assert.deepEqual(await popup.locator('#uebung a[data-ueb-app]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href')))].sort()),
      ['../Bildumbenenner/', '../Probenplan/', '../Projektzentrale/', '../berichtkit/', '../labelkit/', '../resultkit/'].map(b => b + '#projekt=' + enc).sort(), 'Knöpfe mit dem Übungsprojekt');
    assert.deepEqual(await gesehen(popup), { start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da' }, 'vor Station 2 nur der Start');
    await zurueck(a1, 'ok'); assert.equal(await a1.locator('#uebung a[data-ueb-app="labelkit"]').getAttribute('href'), '../labelkit/#projekt=' + enc, 'altes Handbuch-Fenster folgt beim Zurückkommen');

    // ---- 3. Bericht erst nach dem Laborauftrag ----
    await popup.locator('#uebung .schritte [data-geh="5"]').click(); await popup.locator('#ueb-bericht-knopf').click();
    await until(async () => /Erst in LabelKit/.test(await popup.locator('#ueb-bericht-status').innerText()), 'Hinweis ohne Laborauftrag');
    assert.equal(await popup.locator('#ueb-bericht-status').innerText(), 'Erst in LabelKit „Laborauftrag speichern →“ – dann gibt es etwas, worauf das Labor antworten kann.');
    const lk = await ctx.newPage(); await lk.goto(url('/labelkit/#projekt=' + enc));
    await until(() => lk.evaluate(() => typeof proben !== 'undefined' && proben.length === 3), 'LabelKit lädt die Vorlage');
    await lk.evaluate(() => { addProbe(); Object.assign(proben.at(-1), { z2: 'EG Flur Wand A', z3: 'leicht verrußt', z4: 'Ansicht' });
      addProbe(); Object.assign(proben.at(-1), { z2: 'EG Wohnzimmer Wand C', z3: 'mit Staub', z4: 'Ansicht' }); renderTable(); markUnsaved(); alleAlsChloridUebertragen(); lkSchritt(2); });
    await lk.locator('#lk-neben', { hasText: 'Weiter zum Laborauftrag' }).click(); await lk.locator('#lk-haupt', { hasText: 'Laborauftrag speichern →' }).click();
    await until(async () => { const t = await lies(...U, '_Spektron', 'LabelKit', '26.9901_Daten.json'); return t && JSON.parse(t).asbestProben[0].nrFest; }, 'LabelKit: Laborauftrag gespeichert');
    await until(async () => { await zurueck(popup); return (await gesehen(popup)).labelkit; }, 'Station LabelKit gesehen');
    assert.equal((await gesehen(popup)).labelkit, 'Im Projekt gesehen ✓ – Laborauftrag gespeichert, 11 Proben beim Labor');
    const vorBericht = await abbild(), dl = []; popup.on('download', d => dl.push(d));
    await popup.locator('#uebung .schritte [data-geh="5"]').click(); await popup.locator('#ueb-bericht-knopf').dblclick();
    await until(async () => dl.length === 2, 'zwei Downloads'); await popup.waitForTimeout(800); assert.equal(dl.length, 2, 'Doppelklick: nur ein Bericht');
    assert.deepEqual(dl.map(d => d.suggestedFilename()), ['AR-UEBUNG-0001-01.xml', 'AR-UEBUNG-0001-01.pdf']);
    const datei = {}; for (const d of dl) datei[path.extname(d.suggestedFilename())] = fs.readFileSync(await d.path());
    assert.match(await popup.locator('#ueb-bericht-status').innerText(), /^✓ Heruntergeladen: AR-UEBUNG-0001-01\.xml und \.pdf – 11 Proben\. Einzeln: XML · PDF$/);
    assert.match(datei['.xml'].toString('utf8'), /<e:ClientPurchaseOrderReference>26\.9901 ÜBUNG Musterstraße</);
    assert.equal((datei['.pdf'].toString('latin1').match(/\(\xDCBUNG \x96 erfundener Pr\xFCfbericht aus dem Spektron-Handbuch\. Kein Laborergebnis, nicht verwenden\.\) Tj/g) || []).length, 5, 'Kennzeile auf allen 5 Seiten');
    assert.doesNotMatch(datei['.xml'].toString('utf8') + datei['.pdf'].toString('latin1'), /eurofins/i);
    assert.deepEqual(await abbild().then(a => Object.keys(a).length), Object.keys(vorBericht).length, 'Bericht: nichts im Archiv angelegt');
    assert.deepEqual(await abbild(), vorBericht, 'Bericht: Archiv byte-gleich');

    // Schon offenes LabelKit-Fenster (anderes Projekt, gleiche Adresse bis auf „#projekt=…“): der Knopf lädt es neu, statt nur zu springen
    const [lkFenster] = await Promise.all([ctx.waitForEvent('page'), page.evaluate(u => { window.open(u, 'labelkit'); }, url('/labelkit/#projekt=' + encodeURIComponent(R1)))]);
    await lkFenster.waitForLoadState(); await lkFenster.evaluate(() => { window.__alt = 1; });
    await popup.locator('#uebung .schritte [data-geh="3"]').click(); await popup.locator('#uebung .schritt.aktiv a[data-ueb-app="labelkit"]').click();
    await until(async () => lkFenster.url().endsWith('/labelkit/index.html#projekt=' + enc) && (await lkFenster.evaluate(() => !window.__alt)), 'LabelKit-Fenster neu geladen mit dem Übungsprojekt');
    await until(() => lkFenster.evaluate(() => typeof proben !== 'undefined' && proben.length === 5), 'LabelKit zeigt das Übungsprojekt');
    await lkFenster.close();

    // ---- 4. echtes ResultKit (gebaut, daneben) ----
    if (mitRK){
      const rk = await ctx.newPage(); await rk.goto(url('/resultkit/#projekt=' + enc));
      const rs = () => rk.locator('#jetzt .jetzt-stand').textContent();
      await until(async () => /0 von 11/.test(await rs()), 'ResultKit: 0 von 11');
      await rk.locator('#datei-wahl').setInputFiles(['.xml', '.pdf'].map(e => ({ name: 'AR-UEBUNG-0001-01' + e, mimeType: e === '.xml' ? 'application/xml' : 'application/pdf', buffer: datei[e] })));
      const d = rk.locator('#import-dialog'); await d.waitFor();
      assert.match((await d.innerText()).replace(/\s+/g, ' '), /AR-UEBUNG-0001-01\.xml \+ AR-UEBUNG-0001-01\.pdf · 11 Proben · Auftragsreferenz „26\.9901 ÜBUNG Musterstraße“/);
      assert.doesNotMatch(await d.innerText(), /⚠|Hinweis|weicht/, 'Import-Rückfrage ohne Hinweis');
      await d.getByRole('button', { name: 'Ablegen' }).click(); await d.waitFor({ state: 'hidden' });
      await until(async () => /Keine Hinweise\. Jetzt übernehmen\?/.test(await rk.locator('#jetzt').innerText()), 'ResultKit: Keine Hinweise');
      assert.match(await rs(), /^11 von 11 Proben mit Ergebnis$/);
      await rk.locator('#rk-haupt', { hasText: /^Ergebnisse übernehmen →$/ }).click();
      await until(async () => (await rk.locator('#jetzt').getAttribute('data-art')) === 'fertig', 'übernommen');
      assert.match(await rk.locator('#jetzt').innerText(), /Übernommen am [\s\S]*11 von 11 Proben mit Ergebnis/);
      await until(async () => { await zurueck(popup); return (await gesehen(popup)).resultkit; }, 'Station ResultKit gesehen');
      console.log('OK ResultKit (gebaut): Import ohne Hinweis, „Keine Hinweise. Jetzt übernehmen?“, 11 von 11 übernommen');
    } else {
      assert.ok(!process.env.RESULTKIT_PFLICHT, '../resultkit/dist fehlt (RESULTKIT_PFLICHT=1)');
      console.log('SKIP ResultKit-Teil: ../resultkit/dist fehlt (vorher dort pnpm build)');
      await schreibe([...U, '_Spektron', 'ResultKit', '_Ergebnisse.json'], '{"format":"spektron-ergebnisse","version":1}');
    }

    // ---- 4b. Nebentour „Abrechnung mit BelegKit“ (0.47.0): echtes BelegKit und BüroKit, Kernweg bis Schritt 9 ----
    {
      const B = [...U, '_Spektron', 'BelegKit'], txt = async l => (await l.innerText()).replace(/\s+/g, ' ').trim();
      const ab = await neueAid('#uebung-beleg'); await until(async () => (await standB(ab)) === 'ok', 'Nebentour: Übungsprojekt gefunden');
      assert.match(await ab.locator('#ueb-beleg-projekt-text').innerText(), /^Dein Übungsprojekt: 26\.9901 ÜBUNG Musterstraße Musterstadt Ric · Übungsordner „Übung Ric“/);
      assert.deepEqual(await ab.locator('#uebung-beleg a[data-ueb-app]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href') + ' ' + a.target))].sort()),
        ['../Projektzentrale/#projekt=' + enc + ' projektzentrale', '../aufwandkit/#projekt=' + enc + ' aufwandkit'], 'Nebentour: Knöpfe mit dem Übungsprojekt');
      assert.deepEqual(await liste(...B), ['Aufwand_MUSTER.json'], 'Projektzentrale 1.62: nur der Probenehmer MUSTER');
      assert.deepEqual(await gesehenB(ab), { start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da · Probenehmer MUSTER ist vorbereitet' }, 'Gegenfall: nur MUSTER – keine eigene Zeitdatei');
      // Kernweg Schritt 9: Übergabe über den Link der Projektzentrale (wie „Ans Büro übergeben →“ in BerichtKit), erfundene Word-Datei
      await schreibeBin([...U, 'Mitteilungen', '1._Mitteilung_26.9901.docx'], WORD);
      const pz = await ctx.newPage(); await pz.goto(url('/projektzentrale/#projekt=' + enc + '&uebergabe=' + encodeURIComponent('Mitteilungen/1._Mitteilung_26.9901.docx')));
      await pz.locator('[data-ab-los]').waitFor({ timeout: 20000 }); await pz.waitForTimeout(800); await pz.locator('[data-ab-los]').click();
      await until(async () => { if (await pz.locator('#dYes:visible').count()) await pz.locator('#dYes').click(); return /✓ Ans Büro übergeben – erscheint jetzt in BüroKit/.test(await pz.locator('body').innerText()); }, 'Übergabe');
      await zurueckB(ab); await until(async () => /Übergabe liegt beim Büro/.test((await gesehenB(ab)).start || ''), 'Nebentour Start: Übergabe gesehen');
      assert.equal((await gesehenB(ab)).start, 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da · die Übergabe liegt beim Büro · Probenehmer MUSTER ist vorbereitet');
      // Ein schon offenes BelegKit-Fenster (echtes Projekt): der Knopf „BelegKit öffnen ↗“ lädt es neu, statt nur „#projekt=…“ zu ändern
      const [aw] = await Promise.all([ctx.waitForEvent('page'), ab.evaluate(u => { window.open(u, 'aufwandkit'); }, url('/aufwandkit/#projekt=' + encodeURIComponent(R1)))]);   // früher aus dem Handbuch geöffnet
      await aw.waitForLoadState(); await aw.evaluate(() => { window.__alt = 1; });
      await ab.locator('#uebung-beleg .schritte [data-geh="2"]').click(); await ab.locator('#uebung-beleg .schritt.aktiv a[data-ueb-app="aufwandkit"]').click();
      await until(async () => aw.url().endsWith('/aufwandkit/index.html#projekt=' + enc) && (await aw.evaluate(() => !window.__alt)), 'BelegKit-Fenster neu geladen mit dem Übungsprojekt');
      // Station „Zeiten“ (echtes BelegKit, über die Oberfläche)
      await aw.waitForFunction(() => /26\.9901 ÜBUNG/.test(document.getElementById('projekt').textContent), null, { timeout: 20000 });
      await aw.locator('button[data-tab="zeiten"]', { hasText: 'Meine Zeiten' }).click(); await aw.locator('#zNeu', { hasText: '+ Ortstermin' }).click();
      const z0 = aw.locator('#zRows tr').nth(0), pj = JSON.parse(await lies(...U, '_Spektron', '_Projekt.json'));
      assert.equal(await z0.locator('[data-f="datum"]').inputValue(), pj.ortstermin, '„+ Ortstermin“ nimmt den Ortstermin der Runde');
      await z0.locator('[data-f="stunden"]').fill('6'); await z0.locator('[data-f="km"]').fill('84'); await z0.locator('[data-f="spesen"]').fill('1'); await z0.locator('[data-f="spesen"]').blur();
      await aw.locator('#zNeuB', { hasText: '+ Auswertung / Bericht' }).click(); const z1 = aw.locator('#zRows tr').nth(1);
      await z1.locator('[data-f="stunden"]').fill('3'); await z1.locator('[data-f="stunden"]').blur();
      await until(async () => /✓ gespeichert in „_Spektron\/BelegKit\/Aufwand_RIC\.json“/.test(await aw.locator('#status').textContent()), 'Zeitdatei gespeichert');
      const kol = await aw.locator('#kollegen tbody tr').evaluateAll(rs => rs.map(r => r.cells[0].textContent.trim()));
      assert.deepEqual(kol.sort(), ['MUSTER', 'RIC'], '„Alle Kollegen in diesem Projekt“: du und MUSTER');
      await until(async () => { await zurueckB(ab); return (await gesehenB(ab)).zeiten; }, 'Station Zeiten gesehen');
      assert.equal((await gesehenB(ab)).zeiten, 'Im Projekt gesehen ✓ – deine Zeiten in BelegKit (Kürzel RIC)');
      assert.equal((await gesehenB(ab)).stand1, undefined, 'vor dem Stand: kein Stand gesehen');
      // Station „Erster Stand“: „abrechnen“ ohne Seiten, „💾 Stand speichern“
      await aw.bringToFront(); await aw.locator('button[data-tab="proben"]', { hasText: 'Proben' }).click();
      assert.match(await txt(aw.locator('#seite')), /PAK – Wischproben 5[\s\S]*Chlorid – Wischproben 5[\s\S]*Asbest – Materialproben 1/);
      await aw.locator('button[data-tab="bericht"]', { hasText: 'Bericht & Fotos' }).click(); await aw.locator('#bRows').waitFor();
      assert.match(await txt(aw.locator('#bRows tr').first()), /^1\._Mitteilung_26\.9901 1\._Mitteilung_26\.9901\.docx —$/, 'Word aus BerichtKit: kein Seitenvorschlag');
      assert.equal(await aw.locator('th', { hasText: 'abrechnen' }).count(), 1);
      await aw.locator('#bRows input[data-ab="0"]').check(); await until(async () => (await liste(...B)).includes('_Abrechnung.json'), '„abrechnen“ gespeichert');
      await aw.locator('button[data-tab="abrechnung"]', { hasText: 'Abrechnung' }).click();
      assert.match(await txt(aw.locator('#seite')), /Bericht „1\._Mitteilung_26\.9901“: Seitenzahl noch nicht bestätigt\./);
      assert.doesNotMatch(await txt(aw.locator('#seite')), /keiner Position zugeordnet/, 'Einstellungen aus der Kopie: Asbest zugeordnet');
      await aw.locator('#aStand', { hasText: '💾 Stand speichern' }).click();
      await until(async () => /^✓ Stand gespeichert: „_Spektron\/BelegKit\/26-9901_Aufwand_\d{4}-\d{2}-\d{2}\.json“ .* – das Büro rechnet danach ab$/.test(await aw.locator('#status').textContent()), 'Stand 1');
      await until(async () => { await zurueckB(ab); return (await gesehenB(ab)).stand1; }, 'Erster Stand gesehen');
      assert.equal((await gesehenB(ab)).stand1, 'Im Projekt gesehen ✓ – Abrechnungsstand gespeichert');
      // BüroKit: „Wer bist du?“, „Details“, „Rechnung vorbereiten (Positionen aus BelegKit)“ → grün, aber gelber Kasten zur Seitenzahl
      const bk = await ctx.newPage(); await bk.goto(url('/buerokit/'));
      await bk.locator('#dlgIch h3', { hasText: 'Wer bist du?' }).waitFor({ timeout: 20000 });
      await bk.locator('#ich').selectOption({ label: 'Ric · Rita Beispiel' }); await bk.locator('#formIch button.primary', { hasText: 'Weiter' }).click();
      await bk.locator('button[data-mehr]', { hasText: 'Details' }).first().click();
      await bk.locator('summary', { hasText: 'Rechnung vorbereiten (Positionen aus BelegKit)' }).click();
      const rv = () => txt(bk.locator('details.unter').first());
      await until(async () => /✓ Die Angaben sind aktuell/.test(await rv()), 'BüroKit: Stand gelesen');
      assert.match(await rv(), /BelegKit meldete beim Speichern: Bericht „1\._Mitteilung_26\.9901“: Seitenzahl noch nicht bestätigt\./, 'grün und darunter gelb');
      // Station „Zweiter Stand“: erfundene PDF daneben – ohne neuen Stand noch nicht gesehen
      await schreibeBin([...U, 'Mitteilungen', '1._Mitteilung_26.9901.pdf'], Buffer.from(PDF, 'latin1'));
      await zurueckB(ab); assert.equal((await gesehenB(ab)).stand2, undefined, 'Gegenfall: PDF da, aber der neueste Stand ohne Seiten');
      await aw.bringToFront(); await aw.locator('#bNeu', { hasText: 'Neu einlesen' }).click(); await aw.waitForTimeout(800);
      await aw.locator('button[data-tab="bericht"]').click();
      const ue = aw.locator('button[data-uebern]', { hasText: `PDF: ${PDF_SEITEN} Seiten übernehmen` }); await ue.waitFor({ timeout: 15000 }); await ue.click();
      await until(async () => (await aw.locator('input[data-seiten="0"]').inputValue()) === String(PDF_SEITEN), 'Seiten übernommen');
      await aw.locator('button[data-tab="abrechnung"]').click(); await aw.locator('.ok', { hasText: '✓ Keine offenen Punkte.' }).waitFor({ timeout: 15000 });
      assert.match(await txt(aw.locator('#seite')), new RegExp(`${PDF_SEITEN} Berichtsseiten, 8 Fotos`));
      assert.match(await txt(aw.locator('#standAlt')), new RegExp(`Das Büro hat noch den alten Stand .*Seiten 0 → ${PDF_SEITEN}`), 'wie in Schritt 4 beschrieben (BelegKit 1.19.0)');
      await aw.locator('#aStand').click();
      await until(async () => /26-9901_Aufwand_\d{4}-\d{2}-\d{2}_2\.json/.test(await aw.locator('#status').textContent()), 'Stand 2');
      await until(async () => { await zurueckB(ab); return (await gesehenB(ab)).stand2; }, 'Zweiter Stand gesehen');
      assert.equal((await gesehenB(ab)).stand2, `Im Projekt gesehen ✓ – PDF neben der Mitteilung, neuester Stand mit ${PDF_SEITEN} Berichtsseiten`);
      assert.equal((await gesehenB(ab)).stand1, 'Im Projekt gesehen ✓ – 2 Abrechnungsstände gespeichert');
      // Station „Büro“: neu lesen, Gegengelesen, PDF, Versandt, ①, Kopf, ③
      await bk.bringToFront(); await bk.locator('[data-abr-neu]', { hasText: 'neu lesen' }).first().click();
      await until(async () => !/Seitenzahl noch nicht bestätigt/.test(await rv()) && /✓ Die Angaben sind aktuell/.test(await rv()), 'BüroKit: gelber Kasten weg');
      for (const t of ['Gegengelesen ✓', 'PDF ist gemacht ✓']){ await bk.locator('button', { hasText: t }).first().click(); await bk.locator('button', { hasText: t }).waitFor({ state: 'detached', timeout: 15000 }); }
      if (!(await bk.locator('button', { hasText: 'Versandt ✓' }).count())) await bk.locator('button', { hasText: 'Jetzt versenden →' }).click();
      assert.match(await txt(bk.locator('.box', { hasText: '✉ An wen' }).first()), /✉ An wen/);
      await bk.locator('button', { hasText: 'Versandt ✓' }).first().click(); await bk.locator('button', { hasText: 'Versandt ✓' }).waitFor({ state: 'detached', timeout: 15000 });
      await until(async () => /Rechnung schreiben/.test(await txt(bk.locator('main'))), 'Karte unter „Rechnung schreiben“');
      if (!(await bk.locator('button', { hasText: '① Positionen kopieren' }).count())) await bk.locator('button', { hasText: 'Rechnung schreiben →' }).click();
      await bk.locator('button', { hasText: '① Positionen kopieren' }).first().click();
      await until(async () => /^Position\tText\tMenge\tEinheit/.test(await bk.evaluate(() => navigator.clipboard.readText())), 'Positionen kopiert');
      assert.match(await bk.evaluate(() => navigator.clipboard.readText()), /1\.006\tProbenehmer\t5\tStd\.[\s\S]*3\.002\tSchreib-, Versand- und Nebenkosten, Fotos etc\.\t1\tpsch/);
      await bk.locator('button', { hasText: 'Rechnungskopf kopieren' }).first().click();
      await until(async () => /ÜBUNG – Muster-Versicherung AG \(erfunden\)[\s\S]*Unser Zeichen: 26\.9901/.test(await bk.evaluate(() => navigator.clipboard.readText())), 'Rechnungskopf kopiert');
      await zurueckB(ab); assert.equal((await gesehenB(ab)).buero, undefined, 'vor „③“ keine Rechnung gesehen');
      await bk.bringToFront(); await bk.locator('button', { hasText: '③ Rechnung geschrieben ✓' }).first().click();
      await until(async () => /Nichts offen – alles erledigt\. 🎉/.test(await txt(bk.locator('main'))), 'BüroKit: alles erledigt');
      await until(async () => { await zurueckB(ab); return (await gesehenB(ab)).buero; }, 'Station Büro gesehen');
      assert.deepEqual(await gesehenB(ab), {
        start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da · die Übergabe liegt beim Büro · Probenehmer MUSTER ist vorbereitet',
        zeiten: 'Im Projekt gesehen ✓ – deine Zeiten in BelegKit (Kürzel RIC)', stand1: 'Im Projekt gesehen ✓ – 2 Abrechnungsstände gespeichert',
        stand2: `Im Projekt gesehen ✓ – PDF neben der Mitteilung, neuester Stand mit ${PDF_SEITEN} Berichtsseiten`, buero: 'Im Projekt gesehen ✓ – Rechnung geschrieben (im Übungsordner)' });
      assert.equal(await ab.locator('#uebung-beleg .schritt.aktiv h2').innerText(), '2 · BelegKit: Zeiten und km', 'kein Weiterspringen');
      assert.equal(await ab.locator('#uebung-beleg input:checked').count(), 0, 'kein automatisches Abhaken');
      // Gegenfall: „③“ wieder weggenommen (neuerer Vermerk „nein“) → nicht gesehen; wieder gesetzt → gesehen
      const vs = await liste(...U, '_Spektron', 'Buero', 'vermerke'), rech = [];
      for (const n of vs){ const j = JSON.parse(await lies(...U, '_Spektron', 'Buero', 'vermerke', n)); if (j.schritt === 'rechnung') rech.push(j); }
      assert.equal(rech.length, 1, 'genau ein Rechnungs-Vermerk'); assert.equal(rech[0].wert, true);
      const spaeter = (ms, wert) => ({ ...rech[0], id: 'test-' + ms + '-' + wert, zeit: new Date(Date.parse(rech[0].zeit) + ms).toISOString(), wert });
      await schreibe([...U, '_Spektron', 'Buero', 'vermerke', 'test-1000-false.json'], JSON.stringify(spaeter(1000, false)));
      await zurueckB(ab); assert.equal((await gesehenB(ab)).buero, undefined, 'Rechnung zurückgenommen: nicht gesehen');
      await schreibe([...U, '_Spektron', 'Buero', 'vermerke', 'test-2000-true.json'], JSON.stringify(spaeter(2000, true)));
      await zurueckB(ab); assert.equal((await gesehenB(ab)).buero, 'Im Projekt gesehen ✓ – Rechnung geschrieben (im Übungsordner)');
      // Projektzentrale: Kachel „Abrechnung“ abgerechnet
      await pz.bringToFront(); await pz.reload(); await until(async () => /Abrechnung ✓ Abgerechnet/.test(await txt(pz.locator('body'))), 'Projektzentrale: abgerechnet');
      // Kernweg-Fenster daneben: seine Haken sind unberührt
      assert.equal(await popup.evaluate(() => localStorage.getItem('aidkit-uebung-beleg-haken')), null);
      for (const p of [aw, bk, pz]) await p.close();
      console.log('OK Nebentour BelegKit: Zeiten, erster Stand (gelb in BüroKit), PDF + zweiter Stand, BüroKit bis „③ Rechnung geschrieben ✓“ – je Station gesehen');
    }

    // ---- 4c. Nebentour „Zweiter Ortstermin“ (0.49.0): echte Projektzentrale 1.63 (Termin 2, „Fotos für Termin 2 anlegen“, „Weitere Mitteilung
    //      beginnen …“, Übergabe), echtes FotoKit („Ja“ je Ordner, Bilddoku Termin 2), echtes LabelKit (Nachauftrag), Bericht 2 → echtes ResultKit,
    //      Plan- und Word-Datei so benannt wie PlanKit/BerichtKit sie schreiben, echtes BelegKit (zweiter Stand) und BüroKit Weg B („Nur das Neue“).
    //      Gegenfälle: ohne Nachauftrag sagt der Bericht-2-Knopf es; Auftrag 2 fehlt bei der 2. Mitteilung → gelbe Zeile; Kernweg-Bericht danach
    //      wieder nur Auftrag 1 (11 Proben). Weg A (BüroKit „Später“) nicht live – die 1. ist hier schon abgerechnet (offen). ----
    {
      const txt = async l => (await l.innerText()).replace(/\s+/g, ' ').trim();
      const standZ = a => a.locator('#ueb-termin2-projekt').getAttribute('data-stand'), gelesenZ = a => a.locator('#ueb-termin2-projekt').getAttribute('data-gelesen').then(Number);
      const zurueckZ = async a => { await a.bringToFront();
        for (let i = 0; i < 2; i++){ const vor = await gelesenZ(a); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await until(async () => (await gelesenZ(a)) > vor, 'Handbuch hat neu gelesen'); } };
      const gesehenZ = a => a.locator('#uebung-termin2 [data-ueb-gesehen]').evaluateAll(ps => Object.fromEntries(ps.filter(p => !p.hidden).map(p => [p.dataset.uebGesehen, p.textContent])));
      const warnZ = a => a.locator('#uebung-termin2 [data-ueb-warn="mitteilung"]').evaluate(p => p.hidden ? '' : p.textContent);
      const bisGesehen = async (a, k, re) => until(async () => { await zurueckZ(a); const g = (await gesehenZ(a))[k]; return g && (!re || re.test(g)) && g; }, 'gesehen: ' + k);
      const heute = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
      const DE = `${heute.slice(8, 10)}.${heute.slice(5, 7)}.${heute.slice(0, 4)}`, ORD2 = `fotos Ric ${heute.slice(8, 10)}.${heute.slice(5, 7)}`;
      const az = await neueAid('#uebung-termin2'); await until(async () => (await standZ(az)) === 'ok', 'Zweiter Ortstermin: Übungsprojekt gefunden');
      assert.match(await az.locator('#ueb-termin2-projekt-text').innerText(), /^Dein Übungsprojekt: 26\.9901 ÜBUNG Musterstraße Musterstadt Ric · Übungsordner „Übung Ric“/);
      assert.deepEqual(await az.locator('#uebung-termin2 a[data-ueb-app]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href') + ' ' + a.target))].sort()),
        ['../Bildumbenenner/', '../Probenplan/', '../Projektzentrale/', '../aufwandkit/', '../berichtkit/', '../labelkit/', '../resultkit/'].map(b => b + '#projekt=' + enc)
          .map(h => h + ' ' + { Bild: 'bildumbenenner', Prob: 'plankit', Proj: 'projektzentrale', aufw: 'aufwandkit', beri: 'berichtkit', labe: 'labelkit', resu: 'resultkit' }[h.slice(3, 7)]).sort(), 'Knöpfe mit dem Übungsprojekt');
      assert.deepEqual(await gesehenZ(az), { start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da · die 1. Mitteilung liegt beim Büro' }, 'vor Termin 2 nur der Start');
      // Gegenfall: ohne Nachauftrag kein Bericht 2
      await az.locator('#uebung-termin2 .schritte [data-geh="5"]').click(); await az.locator('#ueb-bericht2-knopf').click();
      await until(async () => /^Erst in LabelKit den Nachauftrag/.test(await az.locator('#ueb-bericht2-status').innerText()), 'Bericht 2 ohne Nachauftrag');
      assert.equal(await az.locator('#ueb-bericht2-status').innerText(), 'Erst in LabelKit den Nachauftrag speichern („Laborauftrag speichern →“ mit „Nachauftrag: nur die … neuen“) – dann gibt es etwas, worauf das Labor antworten kann.');
      // Schritt 2 · Termin (echte Projektzentrale)
      const pt = await ctx.newPage(); await pt.goto(url('/projektzentrale/#projekt=' + enc)); await pt.locator('#pjBox').waitFor({ timeout: 20000 });
      if (!await pt.locator('#pjBox').evaluate(d => d.open)) await pt.locator('#pjBox > summary').click();
      await pt.locator('#otNeu', { hasText: '+ Weiterer Ortstermin' }).click(); await pt.locator('#pj_ot_t2_datum').waitFor();
      await pt.locator('#pj_ot_t2_bezeichnung').fill('Freimessung'); await pt.locator('#pj_ot_t2_datum').fill(heute);
      assert.equal(await bisGesehen(az, 'termin'), `Im Projekt gesehen ✓ – zweiter Ortstermin am ${DE} (Freimessung)`);
      // Schritt 3 · Fotos: Knopf im Übungsband, dann echtes FotoKit
      await pt.bringToFront(); await pt.evaluate(() => window.dispatchEvent(new Event('focus'))); await pt.locator('#uebFotos2', { hasText: 'Fotos für Termin 2 anlegen' }).click();
      await until(async () => (await txt(pt.locator('#banner'))).includes(`4 Übungsfotos in „Fotos/${ORD2}“ angelegt – in FotoKit dem Termin zuordnen.`), 'Fotos für Termin 2 angelegt');
      if (mitFK){
        const fk = await ctx.newPage(); await fk.goto(url('/bildumbenenner/#projekt=' + enc));
        await until(async () => (await fk.locator('#list .fk-ordner').count()) >= 2, 'FotoKit: zwei Ordner-Fragen');
        assert.match(await txt(fk.locator('#list .fk-ordner').filter({ has: fk.locator('.o-name', { hasText: ORD2 }) })), new RegExp(`Ortstermin am ${DE.replace(/\./g, '\\.')} \\(Freimessung\\)\\? \\(Datum im Ordnernamen\\)`));
        for (let i = 0; i < 4 && await fk.locator('#list .fk-ordner button', { hasText: /^Ja$/ }).count(); i++){ await fk.locator('#list .fk-ordner button', { hasText: /^Ja$/ }).first().click(); await fk.waitForTimeout(400); }
        await until(async () => !(await fk.locator('#terminWahl').isHidden()) && (await fk.locator('#list .fk-ordner.offen').count()) === 0, 'FotoKit: beide Ordner zugeordnet');
        assert.deepEqual((await fk.locator('#terminWahl button').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).slice(1, 2), [`Termin 2 · ${DE.slice(0, 6)} (4)`]);
        await fk.locator('#terminWahl [data-ansicht="t2"]').click();
        await fk.click('#btnPdf'); await fk.locator('#zOk', { hasText: 'PDF erstellen' }).waitFor(); await fk.locator('#pTermin').selectOption('t2'); await fk.click('#zOk');
        await until(async () => { const t = await lies(...U, '_Spektron', 'FotoKit', '_Bildumbenenner.json') || await lies(...U, 'Fotos', '_Bildumbenenner.json'); const j = t && JSON.parse(t); return j && j.bilddokus && j.bilddokus.t2; }, 'FotoKit: Bilddoku Termin 2 gemerkt', 40000);
        assert.match(await bisGesehen(az, 'fotos'), new RegExp(`^Im Projekt gesehen ✓ – Fotos dem zweiten Termin zugeordnet \\(.*„${ORD2.replace(/\./g, '\\.')}“.*\\), Bilddokumentation für Termin 2$`));
        await fk.close();
      } else { assert.ok(!process.env.FOTOKIT_PFLICHT, '../bildumbenenner fehlt (FOTOKIT_PFLICHT=1)'); console.log('SKIP FotoKit-Teil: ../bildumbenenner fehlt'); }
      // Schritt 4 · Nachauftrag (echtes LabelKit)
      const lz = await ctx.newPage(); await lz.goto(url('/labelkit/#projekt=' + enc));
      await until(() => lz.evaluate(() => typeof proben !== 'undefined' && proben.length === 5 && chloridProben.length === 5), 'LabelKit: Runde nach Station 2');
      await lz.evaluate(() => { document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
        for (const [z2, z4] of [['EG Küche Brandraum Decke', 'Untersicht'], ['EG Küche Brandraum Wand B', 'Ansicht'], ['EG Flur Wand A', 'Ansicht']]){ addProbe(); Object.assign(proben.at(-1), { z2, z3: 'gereinigt', z4 }); }
        renderTable(); markUnsaved(); alleAlsChloridUebertragen(); lkSchritt(2); });
      await lz.waitForFunction(() => document.getElementById('lk-dlg-auftrag1').open);
      assert.match(await txt(lz.locator('#lk-dlg-auftrag1')), /Welche Proben sind schon beim Labor\?[\s\S]*Neu für den Nachauftrag: P12–P17/);
      await lz.locator('#lk-a1-ok', { hasText: 'Übernehmen' }).click(); await lz.locator('#lk-z-welche-2').waitFor();
      assert.equal((await lz.locator('#lk-s2-auftrag [data-sicht]').allInnerTexts())[0], 'Nachauftrag: nur die 6 neuen (P12–P17)');
      assert.equal(await lz.evaluate(() => proben.slice(5).map(p => p.datum).join()), [heute, heute, heute].join(), 'neue Proben mit dem Datum von Termin 2');
      await lz.locator('#lk-neben', { hasText: 'Weiter zum Laborauftrag' }).click(); await lz.locator('#lk-haupt', { hasText: 'Laborauftrag speichern →' }).click();
      await until(async () => { const t = await lies(...U, '_Spektron', 'LabelKit', '26.9901_Daten.json'); const d = t && JSON.parse(t); return d && (d.weitereAuftraege || []).some(a => a.id === 'a2' && a.proben.length === 6); }, 'LabelKit: Nachauftrag gespeichert');
      assert.ok((await liste(...U, 'Laboraufträge')).some(n => /^26\.9901_PAK_.*_Auftrag-2_Laborübergabe\.xls$/.test(n.normalize('NFC'))), 'Auftrag-2-Datei');
      if (process.env.FIXTURE_NACHAUFTRAG) fs.writeFileSync(process.env.FIXTURE_NACHAUFTRAG, await lies(...U, '_Spektron', 'LabelKit', '26.9901_Daten.json'));   // tests/fixtures/uebung-labelkit-nachauftrag.json
      assert.equal(await bisGesehen(az, 'nachauftrag'), 'Im Projekt gesehen ✓ – Nachauftrag gespeichert, 6 neue Proben beim Labor (Auftrag 2)');
      assert.equal(await az.locator('#uebung-termin2 [data-ueb-warn]').count(), 1);
      // Schritt 5 · Bericht 2; der Kernweg-Bericht bleibt bei Auftrag 1
      const dl2 = [], vor2 = await abbild(); az.on('download', d => dl2.push(d));
      await az.locator('#uebung-termin2 .schritte [data-geh="5"]').click(); await az.locator('#ueb-bericht2-knopf').dblclick();
      await until(async () => dl2.length === 2, 'Bericht 2: zwei Downloads'); await az.waitForTimeout(800); assert.equal(dl2.length, 2, 'Doppelklick: ein Bericht');
      assert.deepEqual(dl2.map(d => d.suggestedFilename()), ['AR-UEBUNG-0001-02.xml', 'AR-UEBUNG-0001-02.pdf']);
      assert.match(await az.locator('#ueb-bericht2-status').innerText(), /^✓ Heruntergeladen: AR-UEBUNG-0001-02\.xml und \.pdf – 6 Proben \(Auftrag 2\)\. Einzeln: XML · PDF$/);
      const b2 = {}; for (const d of dl2) b2[path.extname(d.suggestedFilename())] = fs.readFileSync(await d.path());
      assert.deepEqual([...b2['.xml'].toString('utf8').matchAll(/<e:Description>Probe (\d+)</g)].map(m => +m[1]), [12, 13, 14, 15, 16, 17]);
      assert.deepEqual(await abbild(), vor2, 'Bericht 2: Archiv byte-gleich');
      await zurueck(popup); dl.length = 0; await popup.locator('#uebung .schritte [data-geh="5"]').click(); await popup.locator('#ueb-bericht-knopf').click();
      await until(async () => dl.length === 2, 'Kernweg-Bericht nach dem Nachauftrag');
      assert.match(await popup.locator('#ueb-bericht-status').innerText(), /^✓ Heruntergeladen: AR-UEBUNG-0001-01\.xml und \.pdf – 11 Proben\./, 'Kernweg-Knopf: nur Auftrag 1');
      // Schritt 6 · ResultKit
      if (mitRK){
        const rk = await ctx.newPage(); await rk.goto(url('/resultkit/#projekt=' + enc));
        const rs = () => txt(rk.locator('#jetzt .jetzt-stand'));
        await until(async () => /Auftrag 2 \([^)]*\): 0 von 6/.test(await rs()), 'ResultKit: Auftrag 2 offen');
        await rk.locator('#datei-wahl').setInputFiles(['.xml', '.pdf'].map(e => ({ name: 'AR-UEBUNG-0001-02' + e, mimeType: e === '.xml' ? 'application/xml' : 'application/pdf', buffer: b2[e] })));
        const d = rk.locator('#import-dialog'); await d.waitFor(); assert.doesNotMatch(await d.innerText(), /⚠|weicht/, 'Import ohne Hinweis');
        await d.getByRole('button', { name: 'Ablegen' }).click(); await d.waitFor({ state: 'hidden' });
        await until(async () => /Keine Hinweise\. Jetzt übernehmen\?/.test(await rk.locator('#jetzt').innerText()), 'ResultKit: Keine Hinweise');
        await rk.locator('#rk-haupt', { hasText: /^Ergebnisse übernehmen →$/ }).click();
        await until(async () => /Auftrag 1 \([^)]*\): 11 von 11 ✓ · Auftrag 2 \([^)]*\): 6 von 6 ✓/.test(await txt(rk.locator('#jetzt'))), 'ResultKit: beide Aufträge vollständig');
        assert.equal(await bisGesehen(az, 'resultkit'), 'Im Projekt gesehen ✓ – Ergebnisse von Auftrag 2 übernommen (6 Proben)');
        // Gegenfall (Codex): ein Ergebnis von Auftrag 2 fehlt → nicht gesehen; Datei byte-gleich zurück → gesehen
        { let E = [...U, '_Spektron', 'ResultKit']; if (!(await liste(...E)).includes('_Ergebnisse.json')) E = [...U, 'Laborergebnisse'];
          const alt = await lies(...E, '_Ergebnisse.json'), e = JSON.parse(alt); let weg = 0;
          for (const b of e.berichte) for (const q of b.proben) if (q.label === 'P17' && Array.isArray(q.werte) && q.werte.length){ q.werte = []; weg++; }
          assert.ok(weg >= 1, 'P17 hatte Werte'); await schreibe([...E, '_Ergebnisse.json'], JSON.stringify(e));
          await until(async () => { await zurueckZ(az); return (await gesehenZ(az)).resultkit === undefined; }, '5 von 6: ResultKit nicht gesehen');
          await schreibe([...E, '_Ergebnisse.json'], alt);
          assert.equal(await bisGesehen(az, 'resultkit'), 'Im Projekt gesehen ✓ – Ergebnisse von Auftrag 2 übernommen (6 Proben)'); }
        await rk.close();
      }
      // Schritt 7 · Plan: Datei, wie PlanKit 2.7 sie für Termin 2 nennt
      // Gegenfall (Review): eine Ergebniskarte allein ist kein Probenplan
      await schreibeBin([...U, 'Pläne', `Probenplan ${RUNDE} - Termin ${DE} - Ergebniskarte.pdf`], Buffer.from(PDF, 'latin1'));
      await zurueckZ(az); assert.equal((await gesehenZ(az)).plan, undefined, 'nur Ergebniskarte: Plan nicht gesehen');
      await schreibeBin([...U, 'Pläne', `Probenplan ${RUNDE} - Termin ${DE}.pdf`], Buffer.from(PDF, 'latin1'));
      assert.equal(await bisGesehen(az, 'plan'), `Im Projekt gesehen ✓ – Probenplan für den Termin am ${DE}`);
      // Schritt 8 · „Weitere Mitteilung beginnen …“ – zuerst ohne Auftrag 2 (gelb), dann mit „ändern“ richtig
      await pt.bringToFront(); await pt.reload(); await pt.locator('#pjBox').waitFor({ timeout: 20000 });
      if (!await pt.locator('#mtBeginnen').isVisible()) await pt.locator('summary', { hasText: 'Mehr zum Projekt …' }).first().click();
      // die Projektzentrale liest die Mitteilungen nach dem Neuladen kurz neu („bitte gleich noch einmal“) – dann noch einmal klicken
      await until(async () => { if (await pt.locator('#dialog table.mtb').first().isVisible()) return true;
        await pt.locator('#mtBeginnen', { hasText: 'Weitere Mitteilung beginnen …' }).click(); await pt.waitForTimeout(700); return pt.locator('#dialog table.mtb').first().isVisible(); }, '„Weitere Mitteilung beginnen …“: Rückfrage offen');
      assert.equal(await pt.locator('#dialog h3').textContent(), '2. Mitteilung beginnen');
      assert.equal(await pt.locator('#dialog table[data-mtb-auftraege]').count(), 1, 'zweite Tabelle „Laborauftrag“ (LabelKit hat Auftrag 2)');
      await pt.locator('#dialog [data-mtb-termin="t2"][data-mtb-spalte="nr1"]').uncheck(); await pt.locator('#dialog [data-mtb-termin="t2"][data-mtb-spalte="neu"]').check();
      await pt.locator('#dialog [data-mtb-auftrag="a2"][data-mtb-spalte="neu"]').uncheck();   // Gegenfall: Auftrag 2 vergessen
      await pt.locator('#mtbAnlass').fill('Freimessung'); await pt.locator('#dialog #dYes', { hasText: 'Anlegen' }).click();
      await until(async () => (JSON.parse(await lies(...U, '_Spektron', '_Projekt.json')).weitereMitteilungen || []).length === 2, '2. Mitteilung angelegt');
      await until(async () => { await zurueckZ(az); return /Auftrag 2 fehlt bei der 2\. Mitteilung/.test(await warnZ(az)); }, 'gelbe Zeile: Auftrag 2 fehlt');
      assert.equal(await warnZ(az), '⚠ Auftrag 2 fehlt bei der 2. Mitteilung – in der Projektzentrale neben „Bezug der 2. Mitteilung“ „ändern“.');
      assert.equal((await gesehenZ(az)).mitteilung, undefined, 'falsch zugeordnet: nicht gesehen');
      await pt.bringToFront(); await pt.locator('#mtZeile .mt-bezug button', { hasText: 'ändern' }).click(); await pt.locator('#dialog [data-mtb-auftraege]').waitFor();
      await pt.locator('#dialog [data-mtb-auftrag="a2"][data-mtb-spalte="m2"]').check(); await pt.locator('#dialog #dYes').click();
      assert.equal(await bisGesehen(az, 'mitteilung'), 'Im Projekt gesehen ✓ – die 2. Mitteilung hat Termin 2 und Auftrag 2');
      assert.equal(await warnZ(az), '', 'richtig zugeordnet: keine gelbe Zeile');
      // Gegenfall (Codex): ohne gespeicherten Nachauftrag ist die 2. Mitteilung nicht „gesehen“ – LabelKit-Datei kurz wie vor „Laborauftrag speichern →“
      // (P12–P17 ohne Auftragsmerkmal und ohne feste Nummer, keine Liste von Auftrag 2), dann byte-gleich zurück
      const lkAlt = await lies(...U, '_Spektron', 'LabelKit', '26.9901_Daten.json'), lkOhne = JSON.parse(lkAlt); delete lkOhne.weitereAuftraege;
      for (const l of ['proben', 'chloridProben']) for (const q of lkOhne[l]) if (q._nr >= 12){ delete q.auftrag; delete q.nrFest; }
      await schreibe([...U, '_Spektron', 'LabelKit', '26.9901_Daten.json'], JSON.stringify(lkOhne));
      await until(async () => { await zurueckZ(az); return /Auftrag 2 gibt es noch nicht/.test(await warnZ(az)); }, 'gelbe Zeile: Auftrag 2 gibt es noch nicht');
      assert.equal(await warnZ(az), '⚠ Auftrag 2 gibt es noch nicht – erst in LabelKit den Nachauftrag speichern (Schritt 4), dann in der Projektzentrale neben „Bezug der 2. Mitteilung“ „ändern“.');
      assert.equal((await gesehenZ(az)).mitteilung, undefined, 'ohne Nachauftrag: 2. Mitteilung nicht gesehen');
      await schreibe([...U, '_Spektron', 'LabelKit', '26.9901_Daten.json'], lkAlt);
      assert.equal(await bisGesehen(az, 'mitteilung'), 'Im Projekt gesehen ✓ – die 2. Mitteilung hat Termin 2 und Auftrag 2'); assert.equal(await warnZ(az), '');
      await until(async () => /Bezug der 2\. Mitteilung: Termin .*\(Freimessung\) · Auftrag 2/.test(await txt(pt.locator('#mtZeile'))), 'Projektzentrale: Bezug der 2. Mitteilung');
      // Schritt 9 · Bericht: Word-Datei, wie BerichtKit sie für die 2. Mitteilung nennt
      await schreibeBin([...U, 'Mitteilungen', '2._Mitteilung_26.9901.docx'], WORD);
      assert.equal(await bisGesehen(az, 'bericht'), 'Im Projekt gesehen ✓ – Word-Datei der 2. Mitteilung in „Mitteilungen“');
      // Schritt 10 · Übergabe der 2. Mitteilung (Link wie „Ans Büro übergeben →“ in BerichtKit)
      const pu = await ctx.newPage(); await pu.goto(url('/projektzentrale/#projekt=' + enc + '&uebergabe=' + encodeURIComponent('Mitteilungen/2._Mitteilung_26.9901.docx')));
      await pu.locator('[data-ab-los]').waitFor({ timeout: 20000 }); await pu.waitForTimeout(800); await pu.locator('[data-ab-los]').click();
      await until(async () => { if (await pu.locator('#dYes:visible').count()) await pu.locator('#dYes').click(); return /✓ Ans Büro übergeben – erscheint jetzt in BüroKit/.test(await pu.locator('body').innerText()); }, 'Übergabe der 2. Mitteilung');
      assert.equal(await bisGesehen(az, 'buero'), 'Im Projekt gesehen ✓ – die 2. Mitteilung liegt beim Büro');
      // Weg B: BelegKit zweiter Stand (zweiter Ortstermin), BüroKit „Nur das Neue seit dieser Rechnung“ → ① → ③
      const aw = await ctx.newPage(); await aw.goto(url('/aufwandkit/#projekt=' + enc));
      await aw.waitForFunction(() => /26\.9901 ÜBUNG/.test(document.getElementById('projekt').textContent), null, { timeout: 20000 });
      await aw.locator('button[data-tab="zeiten"]').click(); const nZ = await aw.locator('#zRows tr').count(); await aw.locator('#zNeu', { hasText: '+ Ortstermin' }).click();
      await until(async () => (await aw.locator('#zRows tr').count()) === nZ + 1, 'BelegKit: neue Zeile');
      const zn = (await aw.locator('#zRows tr').nth(0).locator('[data-f="stunden"]').inputValue()) === '' ? aw.locator('#zRows tr').nth(0) : aw.locator('#zRows tr').last();
      await zn.locator('[data-f="datum"]').fill(heute); await zn.locator('[data-f="stunden"]').fill('4'); await zn.locator('[data-f="km"]').fill('84'); await zn.locator('[data-f="km"]').blur();
      await until(async () => /✓ gespeichert/.test(await aw.locator('#status').textContent()), 'BelegKit: zweiter Termin gespeichert');
      await aw.locator('button[data-tab="abrechnung"]').click(); await aw.locator('#aStand').click();
      await until(async () => /✓ Stand gespeichert/.test(await aw.locator('#status').textContent()), 'BelegKit: neuer Stand');
      const bk = await ctx.newPage(); await bk.goto(url('/buerokit/')); await bk.waitForTimeout(1500);
      if (await bk.locator('#dlgIch h3', { hasText: 'Wer bist du?' }).isVisible()){ await bk.locator('#ich').selectOption({ label: 'Ric · Rita Beispiel' }); await bk.locator('#formIch button.primary', { hasText: 'Weiter' }).click(); }
      const k2 = gruppe => bk.locator(`${gruppe} .karte`).filter({ has: bk.locator('.titel, .nr', { hasText: '2._Mitteilung_26.9901' }) });
      await k2('main').first().waitFor({ timeout: 20000 });
      for (const t of ['Gegengelesen ✓', 'PDF ist gemacht ✓']){ await k2('main').first().locator('button', { hasText: t }).click(); await k2('main').first().locator('button', { hasText: t }).waitFor({ state: 'detached', timeout: 15000 }); }
      if (!(await k2('main').first().locator('button', { hasText: 'Versandt ✓' }).count())) await k2('main').first().locator('button', { hasText: 'Jetzt versenden →' }).click();
      await k2('main').first().locator('button', { hasText: 'Versandt ✓' }).click();
      await k2('section.rechnung').waitFor({ timeout: 15000 });
      await until(async () => { if (await k2('section.rechnung').locator('[data-abr-kopie]').count()) return true;
        const w = k2('section.rechnung').locator('button', { hasText: 'Rechnung schreiben →' }); if (await w.count()) await w.first().click(); await bk.waitForTimeout(500); return false; }, 'Weg B: Rechnung geöffnet');
      assert.deepEqual(await k2('section.rechnung').locator('[data-umschalt] button').allInnerTexts(), ['Nur das Neue seit dieser Rechnung', 'Alles']);
      assert.equal(await k2('section.rechnung').locator('[data-vergleich="neu"]').getAttribute('aria-pressed'), 'true', 'Weg B: „Nur das Neue“ vorgewählt');
      assert.equal(await k2('section.rechnung').locator('[data-abr-kopie]').innerText(), '① Neue Positionen kopieren');
      await k2('section.rechnung').locator('[data-abr-kopie]').click();
      await k2('section.rechnung').locator('button', { hasText: '③ Rechnung geschrieben ✓' }).click();
      await until(async () => /Nichts offen – alles erledigt\. 🎉/.test(await txt(bk.locator('main'))), 'BüroKit: alles erledigt (Weg B)');
      assert.equal(await bisGesehen(az, 'buero', /Rechnung/), 'Im Projekt gesehen ✓ – die 2. Mitteilung liegt beim Büro · Rechnung geschrieben (im Übungsordner)');
      // Gegenfall (Review): Aufgabe in BüroKit aus der Liste genommen (Vermerk „geloescht“, wie BüroKit ihn schreibt) → nicht gesehen; zurück → gesehen
      { const aufg = []; for (const n of await liste(...U, '_Spektron', 'Buero', 'aufgaben')){ const j = JSON.parse(await lies(...U, '_Spektron', 'Buero', 'aufgaben', n)); if (/^2\._Mitteilung/.test(String(j.word).split('/').pop())) aufg.push(j); }
        assert.equal(aufg.length, 1, 'eine Aufgabe für die 2. Mitteilung');
        const vm0 = { format: 'spektron-buerokit', version: 1, typ: 'vermerk', aufgabe: aufg[0].id, schritt: 'geloescht', von: 'RIC' }, t0 = Date.now() + 60000;
        await schreibe([...U, '_Spektron', 'Buero', 'vermerke', 'test-geloescht-1.json'], JSON.stringify({ ...vm0, id: 'test-geloescht-1', zeit: new Date(t0).toISOString(), wert: true }));
        await until(async () => { await zurueckZ(az); return (await gesehenZ(az)).buero === undefined; }, 'Aufgabe entfernt: Büro nicht gesehen');
        await schreibe([...U, '_Spektron', 'Buero', 'vermerke', 'test-geloescht-2.json'], JSON.stringify({ ...vm0, id: 'test-geloescht-2', zeit: new Date(t0 + 1000).toISOString(), wert: false }));
        assert.equal(await bisGesehen(az, 'buero', /Rechnung/), 'Im Projekt gesehen ✓ – die 2. Mitteilung liegt beim Büro · Rechnung geschrieben (im Übungsordner)'); }
      // Weg A (BüroKit „Später – mit der nächsten Mitteilung“): live in 6a (hier ist die 1. Mitteilung in 4b schon abgerechnet)
      assert.equal(await az.locator('#uebung-termin2 .schritt.aktiv h2').innerText(), '5 · Das Labor hat geantwortet (Bericht 2)', 'kein Weiterspringen');
      assert.equal(await az.locator('#uebung-termin2 input:checked').count(), 0, 'kein automatisches Abhaken');
      for (const p of [pt, pu, lz, aw, bk]) await p.close();
      console.log('OK Nebentour Zweiter Ortstermin: Termin, Fotos (FotoKit), Nachauftrag, Bericht 2 (ResultKit 6 von 6), Plan, 2. Mitteilung (gelb → richtig), Bericht, Übergabe, BüroKit Weg B – je Station gesehen');
    }

    // ---- 5. „Im Projekt gesehen ✓“ aus Dateien, wie die Apps sie schreiben ----
    const schrittVorher = await popup.locator('#uebung .schritt.aktiv h2').innerText();
    await schreibe([...U, 'Fotos', 'Bilddokumentation_26.9901_2026-12-02.pdf'], '%PDF-1.4 erfunden');
    await schreibe([...U, '_Spektron', 'PlanKit', 'Probenplan 26.9901 ÜBUNG Musterstraße Musterstadt Ric.probenplan'], '{}');
    await schreibe([...U, 'Mitteilungen', '1._Mitteilung_26.9901.docx'], 'erfunden');
    await schreibe([...U, '_Spektron', 'Buero', 'aufgaben', 'a-1.json'], JSON.stringify({ format: 'spektron-buerokit', version: 1, typ: 'aufgabe', id: 'a-1', art: 'gutachten', projekt: { name: RUNDE, nr: '26.9901' } }));
    await zurueck(popup);
    await until(async () => Object.keys(await gesehen(popup)).length === 7, 'alle Stationen gesehen');
    // 0.49.0: nach der Nebentour „Zweiter Ortstermin“ (4c) liegen 11 + 6 (Nachauftrag) Proben beim Labor – der Kernweg zählt alle
    assert.deepEqual(await gesehen(popup), { start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da', labelkit: 'Im Projekt gesehen ✓ – Laborauftrag gespeichert, 17 Proben beim Labor',
      fotokit: 'Im Projekt gesehen ✓ – Bilddokumentation in „Fotos“', resultkit: 'Im Projekt gesehen ✓ – Ergebnisse übernommen', plankit: 'Im Projekt gesehen ✓ – Probenplan gespeichert',
      berichtkit: 'Im Projekt gesehen ✓ – Word-Datei in „Mitteilungen“', buero: 'Im Projekt gesehen ✓ – Übergabe liegt beim Büro (im Übungsordner)' });
    for (const cb of await popup.locator('#uebung .schritt.aktiv .check input').all()) assert.equal(await cb.isChecked(), false, 'kein automatisches Abhaken');
    assert.equal(await popup.locator('#uebung .schritt.aktiv h2').innerText(), schrittVorher, 'kein Weiterspringen');
    // Runde ohne Kennzeichen zählt nicht
    const pj = await lies(...U, '_Spektron', '_Projekt.json');
    await schreibe([...U, '_Spektron', '_Projekt.json'], JSON.stringify({ ...JSON.parse(pj), uebung: 'ja' })); await zurueck(popup, 'ohneRunde');
    assert.match(await popup.locator('#ueb-projekt-text').innerText(), /aber dort liegt keine Übungsrunde/);
    assert.equal(await popup.locator('#uebung a[data-ueb-app="labelkit"]').getAttribute('href'), '../labelkit/');
    await schreibe([...U, '_Spektron', '_Projekt.json'], pj); await zurueck(popup, 'ok');
    // Zugriff fehlt (nach Browserneustart): „Zugriff erlauben“, fragt nur Lesen an
    const a2 = await ctx.newPage(); aidSeiten.push(a2);
    await a2.addInitScript(() => { const P = FileSystemHandle.prototype, q = P.queryPermission; let frei = false; window.__angefragt = [];
      P.queryPermission = function(o){ return frei ? q.call(this, o) : Promise.resolve('prompt'); };
      P.requestPermission = function(o){ window.__angefragt.push(o && o.mode); frei = true; return Promise.resolve('granted'); }; });
    await a2.goto(url('/aidkit/#uebung')); await until(async () => (await stand(a2)) === 'recht', 'Zugriff fehlt');
    assert.match(await a2.locator('#ueb-projekt-text').innerText(), /Das Handbuch darf den Ordner „Übung Ric“ gerade nicht lesen/);
    await a2.evaluate(() => { const P = FileSystemHandle.prototype, r = P.requestPermission; P.requestPermission = function(o){ P.requestPermission = r; window.__angefragt.push(o && o.mode); return Promise.resolve('denied'); }; });
    await a2.locator('#ueb-zugriff').click(); await until(async () => /Der Browser hat den Zugriff nicht erlaubt/.test(await a2.locator('#ueb-projekt-text').innerText()), 'verweigert: Hinweis');
    await a2.locator('#ueb-zugriff', { hasText: 'Zugriff erlauben' }).click(); await until(async () => (await stand(a2)) === 'ok', 'nach „Zugriff erlauben“');
    assert.deepEqual(await a2.evaluate(() => window.__angefragt), ['read', 'read'], 'nur Lesen angefragt');
    // 0.47.0: dasselbe im Kapitel „Abrechnung mit BelegKit“ (eigener Knopf, eigene Projekt-Zeile)
    const a3 = await ctx.newPage(); aidSeiten.push(a3);
    await a3.addInitScript(() => { const P = FileSystemHandle.prototype, q = P.queryPermission; let frei = false; window.__angefragt = [];
      P.queryPermission = function(o){ return frei ? q.call(this, o) : Promise.resolve('prompt'); };
      P.requestPermission = function(o){ window.__angefragt.push(o && o.mode); frei = true; return Promise.resolve('granted'); }; });
    await a3.goto(url('/aidkit/#uebung-beleg')); await until(async () => (await standB(a3)) === 'recht', 'Nebentour: Zugriff fehlt');
    assert.match(await a3.locator('#ueb-beleg-projekt-text').innerText(), /Das Handbuch darf den Ordner „Übung Ric“ gerade nicht lesen/);
    await a3.locator('#ueb-beleg-projekt-knopf #ueb-beleg-zugriff', { hasText: 'Zugriff erlauben' }).click(); await until(async () => (await standB(a3)) === 'ok', 'Nebentour: nach „Zugriff erlauben“');
    assert.deepEqual(await a3.evaluate(() => window.__angefragt), ['read'], 'Nebentour: nur Lesen angefragt');

    // ---- 6. Übung zurücksetzen → neue Runde; Übung beenden; Browser ohne Archivordner ----
    assert.doesNotMatch(await popup.locator('#ueb-bericht-status').innerText(), /Heruntergeladen/, 'Runde ohne Kennzeichen: alte Download-Zeile weg');
    await popup.locator('#uebung .schritte [data-geh="5"]').click(); await popup.locator('#ueb-bericht-knopf').click();
    await until(async () => /^✓ Heruntergeladen: AR-UEBUNG-0001-01/.test(await popup.locator('#ueb-bericht-status').innerText()), 'Bericht vor dem Zurücksetzen');
    await page.bringToFront(); await page.locator('#uebReset').click(); await page.locator('#dYes', { hasText: 'Zurücksetzen' }).click();
    await page.waitForFunction(() => /Übung zurückgesetzt – neue Runde: 26\.9902/.test(document.getElementById('banner').textContent), null, { timeout: 20000 });
    const R2 = '26.9902 ÜBUNG Musterstraße Musterstadt Ric';
    await zurueck(popup); await until(async () => /26\.9902/.test(await popup.locator('#ueb-projekt-text').innerText()), 'neue Runde im Handbuch');
    assert.equal(await popup.locator('#uebung a[data-ueb-app="resultkit"]').getAttribute('href'), '../resultkit/#projekt=' + encodeURIComponent(R2));
    assert.equal(await popup.locator('#ueb-bericht-status').innerText(), 'Der Bericht entsteht aus der LabelKit-Datei von ' + R2 + '.', 'Download-Zeile der alten Runde weg');
    assert.deepEqual(await gesehen(popup), { start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da' }, 'neue Runde: nur der Start');
    await popup.locator('#ueb-bericht-knopf').click(); await until(async () => /Erst in LabelKit/.test(await popup.locator('#ueb-bericht-status').innerText()), 'neue Runde: noch kein Laborauftrag');
    // ---- 6a. Weg A live (Kapitel „Zweiter Ortstermin“, Schritt 10) in der neuen Runde – die 1. Mitteilung ist hier noch nicht abgerechnet:
    //      1. übergeben, Termin 2, „Weitere Mitteilung beginnen …“, 2. übergeben; BüroKit: an der 1. „Gegengelesen ✓“, „PDF ist gemacht ✓“, „Versandt ✓“,
    //      „Später – mit der nächsten Mitteilung“; an der 2. dasselbe, „③ Rechnung geschrieben ✓“ → „Ja, auch für die 1. Mitteilung“ → alles erledigt ----
    {
      const txt = async l => (await l.innerText()).replace(/\s+/g, ' ').trim(), U2 = ['_Spektron-Uebung', 'Übung Ric', R2], enc2 = encodeURIComponent(R2);
      const heute = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
      const uebergeben = async word => { await schreibeBin([...U2, 'Mitteilungen', word], WORD);
        const pu = await ctx.newPage(); await pu.goto(url('/projektzentrale/#projekt=' + enc2 + '&uebergabe=' + encodeURIComponent('Mitteilungen/' + word)));
        await pu.locator('[data-ab-los]').waitFor({ timeout: 20000 }); await pu.waitForTimeout(800); await pu.locator('[data-ab-los]').click();
        await until(async () => { if (await pu.locator('#dYes:visible').count()) await pu.locator('#dYes').click(); return /✓ Ans Büro übergeben – erscheint jetzt in BüroKit/.test(await pu.locator('body').innerText()); }, 'Übergabe ' + word);
        await pu.close(); };
      await uebergeben('1._Mitteilung_26.9902.docx');
      const pt = await ctx.newPage(); await pt.goto(url('/projektzentrale/#projekt=' + enc2)); await pt.locator('#pjBox').waitFor({ timeout: 20000 });
      if (!await pt.locator('#pjBox').evaluate(d => d.open)) await pt.locator('#pjBox > summary').click();
      await pt.locator('#otNeu', { hasText: '+ Weiterer Ortstermin' }).click(); await pt.locator('#pj_ot_t2_datum').waitFor();
      await pt.locator('#pj_ot_t2_bezeichnung').fill('Freimessung'); await pt.locator('#pj_ot_t2_datum').fill(heute); await pt.locator('#pj_ot_t2_datum').blur(); await pt.waitForTimeout(1500);
      await pt.goto('about:blank'); await pt.goto(url('/projektzentrale/#projekt=' + enc2)); await pt.locator('#pjBox').waitFor({ timeout: 20000 });
      if (!await pt.locator('#mtBeginnen').isVisible()) await pt.locator('summary', { hasText: 'Mehr zum Projekt …' }).first().click();
      await until(async () => { if (await pt.locator('#dialog table.mtb').first().isVisible()) return true;
        await pt.locator('#mtBeginnen', { hasText: 'Weitere Mitteilung beginnen …' }).click(); await pt.waitForTimeout(700); return pt.locator('#dialog table.mtb').first().isVisible(); }, 'Weg A: Rückfrage offen');
      // Gegenfall: Haken bei der 1. Mitteilung vergessen – ihre Spalte ist danach gesperrt (schon beim Büro) → eigene gelbe Zeile, kein „ändern“
      await pt.locator('#dialog [data-mtb-termin="t2"][data-mtb-spalte="nr1"]').check(); await pt.locator('#dialog [data-mtb-termin="t2"][data-mtb-spalte="neu"]').check();
      await pt.locator('#mtbAnlass').fill('Freimessung'); await pt.locator('#dialog #dYes', { hasText: 'Anlegen' }).click();
      await until(async () => (JSON.parse(await lies(...U2, '_Spektron', '_Projekt.json')).weitereMitteilungen || []).length === 2, 'Weg A: 2. Mitteilung angelegt');
      await pt.locator('#mtZeile .mt-bezug button', { hasText: 'ändern' }).click(); await pt.locator('#dialog [data-mtb-termin="t2"][data-mtb-spalte="m1"]').waitFor();
      assert.equal(await pt.locator('#dialog [data-mtb-termin="t2"][data-mtb-spalte="m1"]').isDisabled(), true, 'Spalte der 1. Mitteilung gesperrt');
      await pt.locator('#dialog button', { hasText: 'Abbrechen' }).first().click(); await pt.close();
      const az2 = await neueAid('#uebung-termin2'); await until(async () => /26\.9902/.test(await az2.locator('#ueb-termin2-projekt-text').innerText()), 'Zweiter Ortstermin: neue Runde');
      const warn2 = () => az2.locator('#uebung-termin2 [data-ueb-warn="mitteilung"]').evaluate(p => p.hidden ? '' : p.textContent);
      await until(async () => { await az2.evaluate(() => window.dispatchEvent(new Event('focus'))); return /die ist schon beim Büro/.test(await warn2()); }, 'gelbe Zeile: 1. Mitteilung gesperrt');
      assert.equal(await warn2(), '⚠ Termin 2 steht auch bei der 1. Mitteilung – die ist schon beim Büro und lässt sich nicht mehr ändern. In der Übung einfach weitermachen; im echten Projekt beim Anlegen den Haken bei der 1. Mitteilung wegnehmen. Außerdem: Auftrag 2 gibt es noch nicht – erst in LabelKit den Nachauftrag speichern (Schritt 4), dann in der Projektzentrale neben „Bezug der 2. Mitteilung“ „ändern“.');
      await uebergeben('2._Mitteilung_26.9902.docx');
      const bk = await ctx.newPage(); await bk.goto(url('/buerokit/')); await bk.waitForTimeout(1500);
      if (await bk.locator('#dlgIch h3', { hasText: 'Wer bist du?' }).isVisible()){ await bk.locator('#ich').selectOption({ label: 'Ric · Rita Beispiel' }); await bk.locator('#formIch button.primary', { hasText: 'Weiter' }).click(); }
      const k = (gruppe, nr) => bk.locator(`${gruppe} .karte`).filter({ has: bk.locator('.titel, .nr', { hasText: `${nr}._Mitteilung_26.9902` }) }).first();
      const versenden = async nr => { await k('main', nr).waitFor({ timeout: 20000 });
        for (const t of ['Gegengelesen ✓', 'PDF ist gemacht ✓']){ await k('main', nr).locator('button', { hasText: t }).click(); await k('main', nr).locator('button', { hasText: t }).waitFor({ state: 'detached', timeout: 15000 }); }
        if (!(await k('main', nr).locator('button', { hasText: 'Versandt ✓' }).count())) await k('main', nr).locator('button', { hasText: 'Jetzt versenden →' }).click();
        await k('main', nr).locator('button', { hasText: 'Versandt ✓' }).click(); await k('section.rechnung', nr).waitFor({ timeout: 15000 });
        await until(async () => { if (await k('section.rechnung', nr).locator('button', { hasText: '③ Rechnung geschrieben ✓' }).count()) return true;
          const w = k('section.rechnung', nr).locator('button', { hasText: 'Rechnung schreiben →' }); if (await w.count()) await w.first().click(); await bk.waitForTimeout(500); return false; }, 'Weg A: Rechnung geöffnet ' + nr); };
      await versenden(1);
      await k('section.rechnung', 1).locator('button[data-akt="spaeter"]', { hasText: 'Später – mit der nächsten Mitteilung' }).click();
      await until(async () => /Rechnung später \(1\)/i.test(await txt(bk.locator('main'))), 'Weg A: die 1. wartet unter „Rechnung später“');
      await versenden(2);
      assert.match(await txt(k('section.rechnung', 2).locator('[data-gilt-auch]')), /Diese Rechnung gilt auch für: 1\. Mitteilung/, 'Weg A: „gilt auch für“ an der 2.');
      await k('section.rechnung', 2).locator('button', { hasText: '③ Rechnung geschrieben ✓' }).click();
      await bk.locator('#dlgMit .knoepfe button', { hasText: 'Ja, auch für die 1. Mitteilung' }).click();
      await until(async () => /Nichts offen – alles erledigt\. 🎉/.test(await txt(bk.locator('main'))), 'BüroKit: alles erledigt (Weg A)');
      await az2.bringToFront(); await until(async () => { await az2.evaluate(() => window.dispatchEvent(new Event('focus'))); const g = await az2.locator('#uebung-termin2 [data-ueb-gesehen="buero"]').evaluate(p => p.hidden ? '' : p.textContent); return /Rechnung/.test(g); }, 'Weg A: Büro gesehen');
      assert.equal(await az2.locator('#uebung-termin2 [data-ueb-gesehen="buero"]').textContent(), 'Im Projekt gesehen ✓ – die 2. Mitteilung liegt beim Büro · Rechnung geschrieben (im Übungsordner)');
      const pz2 = await ctx.newPage(); await pz2.goto(url('/projektzentrale/#projekt=' + enc2));
      await until(async () => /Alles erledigt/.test(await txt(pz2.locator('body'))), 'Projektzentrale: Alles erledigt (Weg A)');
      for (const x of [bk, pz2]) await x.close();
      console.log('OK Nebentour Zweiter Ortstermin, Weg A live: 1. „Später – mit der nächsten Mitteilung“, 2. „③“ + „Ja, auch für die 1. Mitteilung“ → alles erledigt, gesehen');
    }
    await page.bringToFront(); await page.locator('#uebEnde').click(); await page.locator('#uebungBand').waitFor({ state: 'detached', timeout: 15000 });
    await zurueck(popup, 'echt'); assert.equal(await popup.locator('#uebung a[data-ueb-app="plankit"]').getAttribute('href'), '../Probenplan/');
    { const nachher = await abbild(); for (const k of Object.keys(nachher)) if (k.startsWith('/_Spektron-Uebung/')) delete nachher[k];
      assert.deepEqual(nachher, echtVorher, 'echtes Archiv byte-gleich bis auf _Spektron-Uebung (nach Kernweg, Nebentouren BelegKit und Zweiter Ortstermin)'); }
    assert.equal(await popup.locator('#ueb-bericht-knopf').isDisabled(), true); assert.match(await popup.locator('#ueb-bericht-status').innerText(), /^Erst die Übung in der Projektzentrale starten/);
    const leer = await browser.newContext({ serviceWorkers: 'block' }), l = await leer.newPage(); await l.goto(url('/aidkit/#uebung'));
    await l.waitForFunction(() => document.getElementById('ueb-projekt').dataset.stand === 'keinArchiv');
    assert.equal(await l.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'mosaik-suite')), false, 'ohne Archivordner: keine IndexedDB angelegt');
    await leer.close();

    // ---- durchgehend: AidKit schreibt nie ----
    for (const a of aidSeiten) assert.deepEqual(await a.evaluate(() => window.__schreib), [], 'AidKit-Fenster schreibt nicht: ' + a.url());
    assert.deepEqual(errors, []);
    console.log(`OK ${name}: Übung erkannt, Nebentouren BelegKit und Zweiter Ortstermin, Knöpfe mit Projekt, Bericht erst nach dem Laborauftrag, zwei Downloads, „Im Projekt gesehen ✓“, Zugriff erlauben, Übung beenden, AidKit schreibt nie`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });

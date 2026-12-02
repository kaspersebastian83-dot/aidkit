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
// Ohne Projektzentrale oder LabelKit daneben: übersprungen (in der CI liegen beide daneben, UEBUNG_PFLICHT=1).
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium', root = path.join(__dirname, '..');
const NEBEN = { projektzentrale: path.join(root, '..', 'projektzentrale'), labelkit: path.join(root, '..', 'labelkit'), resultkit: path.join(root, '..', 'resultkit', 'dist') };
const R1 = '26.0612 Teststraße Köln Ric', RUNDE = '26.9901 ÜBUNG Musterstraße Musterstadt Ric', U = ['_Spektron-Uebung', 'Übung Ric', RUNDE];
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const until = async (fn, was, ms = 20000) => { const ende = Date.now() + ms; for (;;){ const v = await fn().catch(() => null); if (v) return v; if (Date.now() > ende) throw Error('Zeitüberschreitung: ' + was); await new Promise(r => setTimeout(r, 150)); } };
(async () => {
  for (const k of ['projektzentrale', 'labelkit']) if (!fs.existsSync(path.join(NEBEN[k], 'index.html'))){
    assert.ok(!process.env.UEBUNG_PFLICHT, `../${k} fehlt (UEBUNG_PFLICHT=1)`); console.log(`SKIP Übung im Browser: ../${k} fehlt`); return; }
  assert.ok(fs.existsSync(path.join(NEBEN.projektzentrale, 'uebung.js')), 'Projektzentrale ab 1.61.0 (uebung.js) nötig');
  const mitRK = fs.existsSync(path.join(NEBEN.resultkit, 'index.html'));
  const apps = { aidkit: root, projektzentrale: NEBEN.projektzentrale, labelkit: NEBEN.labelkit, ...(mitRK ? { resultkit: NEBEN.resultkit } : {}) };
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
  const lies = (...t) => opfs(async t => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');
    try{ for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x); return await (await (await d.getFileHandle(t.at(-1))).getFile()).text(); }catch(e){ return null; } }, t);
  const neueAid = async hash => { const a = await ctx.newPage(); aidSeiten.push(a); await a.goto(url('/aidkit/' + hash)); return a; };
  const stand = a => a.locator('#ueb-projekt').getAttribute('data-stand');
  const zurueck = async (a, soll) => { await a.bringToFront(); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); if (soll) await until(async () => (await stand(a)) === soll, 'Stand ' + soll); await a.waitForTimeout(200); };
  const gesehen = a => a.locator('#uebung [data-ueb-gesehen]').evaluateAll(ps => Object.fromEntries(ps.filter(p => !p.hidden).map(p => [p.dataset.uebGesehen, p.textContent])));
  try{
    await page.goto(url('/projektzentrale/manifest.webmanifest'));
    if (!(await page.evaluate(async () => { try{ const r = await navigator.storage.getDirectory(); const h = await r.getFileHandle('probe', { create: true }); if (!h.createWritable) return false; await r.removeEntry('probe'); return true; }catch(e){ return false; } }))){
      console.log(`OK (${name}, ohne Ordnerzugriff übersprungen)`); return; }
    // ---- erfundenes Archiv (wie Projektzentrale tests/uebung-browser.cjs) ----
    await page.evaluate(async R1 => {
      const root = await navigator.storage.getDirectory(); for await (const [k] of root.entries()) await root.removeEntry(k, { recursive: true });
      const A = await root.getDirectoryHandle('Mosaik Archivordner', { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const sub = async (d, ...t) => { for (const x of t) d = await d.getDirectoryHandle(x, { create: true }); return d; };
      await put(A, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ric', appKuerzel: 'Ric', name: 'Rita Beispiel', aktiv: true }] }));
      await put(A, '_Spektron-BerichtKit.json', '{"format":"spektron-berichtkit-einstellungen","version":1,"labor":"Erfundenes Labor"}');
      const p = await sub(A, R1); for (const s of ['Fotos', 'Pläne', 'Laboraufträge', 'Laborergebnisse', 'Mitteilungen']) await sub(p, s);
      await put(await sub(p, '_Spektron'), '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: '26.0612', objekt: 'Erfunden', nutzung: 'Wohnen', ortstermin: '2026-11-20' }));
      await new Promise((ok, no) => { const r = indexedDB.open('mosaik-suite', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error);
        r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(A, 'archiv'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
    }, R1);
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

    // ---- 5. „Im Projekt gesehen ✓“ aus Dateien, wie die Apps sie schreiben ----
    const schrittVorher = await popup.locator('#uebung .schritt.aktiv h2').innerText();
    await schreibe([...U, 'Fotos', 'Bilddokumentation_26.9901_ÜBUNG Musterstraße Musterstadt_2026-12-02.pdf'], '%PDF-1.4 erfunden');
    await schreibe([...U, '_Spektron', 'PlanKit', 'Probenplan 26.9901 ÜBUNG Musterstraße Musterstadt Ric.probenplan'], '{}');
    await schreibe([...U, 'Mitteilungen', '1._Mitteilung_26.9901.docx'], 'erfunden');
    await schreibe([...U, '_Spektron', 'Buero', 'aufgaben', 'a-1.json'], JSON.stringify({ format: 'spektron-buerokit', version: 1, typ: 'aufgabe', id: 'a-1', art: 'gutachten', projekt: { name: RUNDE, nr: '26.9901' } }));
    await zurueck(popup);
    await until(async () => Object.keys(await gesehen(popup)).length === 7, 'alle Stationen gesehen');
    assert.deepEqual(await gesehen(popup), { start: 'Im Projekt gesehen ✓ – dein Übungsprojekt ist da', labelkit: 'Im Projekt gesehen ✓ – Laborauftrag gespeichert, 11 Proben beim Labor',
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
    await page.bringToFront(); await page.locator('#uebEnde').click(); await page.locator('#uebungBand').waitFor({ state: 'detached', timeout: 15000 });
    await zurueck(popup, 'echt'); assert.equal(await popup.locator('#uebung a[data-ueb-app="plankit"]').getAttribute('href'), '../Probenplan/');
    assert.equal(await popup.locator('#ueb-bericht-knopf').isDisabled(), true); assert.match(await popup.locator('#ueb-bericht-status').innerText(), /^Erst die Übung in der Projektzentrale starten/);
    const leer = await browser.newContext({ serviceWorkers: 'block' }), l = await leer.newPage(); await l.goto(url('/aidkit/#uebung'));
    await l.waitForFunction(() => document.getElementById('ueb-projekt').dataset.stand === 'keinArchiv');
    assert.equal(await l.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'mosaik-suite')), false, 'ohne Archivordner: keine IndexedDB angelegt');
    await leer.close();

    // ---- durchgehend: AidKit schreibt nie ----
    for (const a of aidSeiten) assert.deepEqual(await a.evaluate(() => window.__schreib), [], 'AidKit-Fenster schreibt nicht: ' + a.url());
    assert.deepEqual(errors, []);
    console.log(`OK ${name}: Übung erkannt, Knöpfe mit Projekt, Bericht erst nach dem Laborauftrag, zwei Downloads, „Im Projekt gesehen ✓“, Zugriff erlauben, Übung beenden, AidKit schreibt nie`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });

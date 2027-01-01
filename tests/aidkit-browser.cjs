// AidKit im Browser: Kapitel per Adresse, ID-Baukasten, ID-Prüfung, Raumsuche, keine Fehler. Aufruf: node tests/aidkit-browser.cjs chromium
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');
const name = process.argv[2] || 'chromium';
const root = path.join(__dirname, '..');
(async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  let browser;
  try {
    browser = await playwright[name].launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    const base = `http://127.0.0.1:${server.address().port}/index.html`;
    await page.goto(base + '#bohrkern');
    assert.equal(await page.locator('#bohrkern').isVisible(), true, 'Kapitel direkt über die Adresse');
    assert.equal(await page.locator('#ergebnis-id').textContent(), 'EG-WZ-B-7-T2');
    await page.locator('[data-geschoss="1OG"]').click(); await page.locator('#raum').selectOption('KIZ'); await page.locator('#raumnr').selectOption('2');
    await page.locator('[data-punkt="3"]').click(); await page.locator('[data-tiefe="1"]').click();
    assert.equal(await page.locator('#ergebnis-id').textContent(), '1OG-KIZ2-B-3-T1');
    assert.match(await page.locator('#ergebnis-text').textContent(), /Kinderzimmer 2, Wand B, Punkt 3 \(deckennah rechts\), Tiefe 1/);
    await page.locator('[data-flaeche="BO"]').click();
    assert.match(await page.locator('[data-punkt="1"]').getAttribute('aria-label'), /Ecke A\/D/, 'Boden: Raster wie im Grundriss');
    assert.match(await page.locator('#punkt-bezug').innerText(), /wie im Grundriss, Wand A oben/);
    await page.locator('[data-art="referenz"]').click(); await page.locator('#freimessung').check();
    assert.equal(await page.locator('#ergebnis-id').textContent(), 'F-REF-1-T1');
    await page.locator('#pruefen').fill('EG-KÜ-B-7-T2');
    assert.match(await page.locator('#pruef-ergebnis').textContent(), /Umlaute/);
    await page.locator('#pruefen').fill('EG-WZ-B-7-T2');
    assert.match(await page.locator('#pruef-ergebnis').textContent(), /Erdgeschoss, Wohnzimmer/);
    await page.locator('nav a[href="#raumkuerzel"]').click();
    await page.locator('#raum-suche').fill('heiz');
    assert.deepEqual(await page.locator('#raum-tabelle code').allTextContents(), ['HK']);
    // Bohrkerne Schritt für Schritt: Schrittleiste, Haken, Übung Wand, Übung Gefäß
    await page.goto(base + '#bohrkern-ablauf');
    assert.equal(await page.locator('#bohrkern-ablauf .schritte button').count(), 6);
    assert.match(await page.locator('#bohrkern-ablauf .schritt.aktiv h2').innerText(), /1 · Vorbereiten/);
    for (const cb of await page.locator('#bohrkern-ablauf .schritt.aktiv .check input').all()) await cb.check();
    assert.match(await page.locator('#bohrkern-ablauf .schritte button').first().innerText(), /✓/, 'erledigter Schritt bekommt einen Haken');
    await page.locator('#bohrkern-ablauf .schritt-weiter').click();
    assert.match(await page.locator('#bohrkern-ablauf .schritt.aktiv h2').innerText(), /2 · Begehung/);
    await page.locator('#uebung-wand .wand[data-wand="B"] rect').click();
    assert.match(await page.locator('#wand-antwort').innerText(), /Das ist Wand B/);
    await page.locator('#uebung-wand .wand[data-wand="C"] rect').click();
    assert.match(await page.locator('#wand-antwort').innerText(), /Richtig – das ist Wand C/);
    await page.locator('#bohrkern-ablauf .schritte [data-geh="3"]').click(); await page.locator('[data-bp="3"]').click(); await page.locator('[data-bt="1"]').click();
    assert.equal(await page.locator('#beutel-id').innerText(), 'EG-WZ-B-3-T1');
    await page.reload(); await page.locator('#bohrkern-ablauf .schritte button').first().waitFor();
    assert.match(await page.locator('#bohrkern-ablauf .schritte button').first().innerText(), /✓/, 'Haken bleiben im Browser erhalten');
    await page.locator('#bohrkern-ablauf .ablauf-zuruecksetzen').click();
    assert.doesNotMatch(await page.locator('#bohrkern-ablauf .schritte button').first().innerText(), /✓/);
    // Brandschaden von A bis Z: eigene Haken, Überblick springt zum Schritt, App-Knöpfe zeigen auf die Apps
    await page.goto(base + '#brandschaden');
    assert.equal(await page.locator('#brandschaden .schritte button').count(), 9);
    // Apps Schritt für Schritt: jedes Kapitel per Adresse, Schrittleiste, eigene Haken, Übung und App-Knopf
    for (const [id, n, href] of [['app-projektzentrale', 8, '../Projektzentrale/'], ['app-labelkit', 8, '../labelkit/'], ['app-fotokit', 8, '../Bildumbenenner/'], ['app-resultkit', 6, '../resultkit/'], ['app-plankit', 9, '../Probenplan/'], ['app-berichtkit', 9, '../berichtkit/'], ['app-belegkit', 7, '../aufwandkit/'], ['app-spesenkit', 6, '../reisekosten-pro/'], ['app-datenarchiv', 6, '../Projektzentrale/archiv/'], ['app-lagerkit', 9, '../Lagerkit/'], ['app-lektorkit', 4, '../lektorkit/'], ['app-lexikit', 7, '../lexikit/'], ['app-glaskit', 5, '../glaskit/']]) {
      await page.goto(base + '#' + id);
      assert.equal(await page.locator(`#${id}`).isVisible(), true, id + ' sichtbar');
      assert.equal(await page.locator(`#${id} .schritte button`).count(), n, id + ': Schritte');
      assert.equal(await page.locator(`#${id} .app-kopf a.app-oeffnen`).getAttribute('href'), href);
      assert.ok(await page.locator(`#${id} .quiz`).count() >= 1, id + ': mindestens eine Übung');
      for (const q of await page.locator(`#${id} .quiz`).all()) assert.ok(await q.locator('[data-a]').count() >= 2, id + ': Übung hat Antworten');
    }
    // 0.35.0: Projektzentrale 1.54.0 – Mitteilungen als Ebene, zwei Tipps ohne neue Haken (Schritt 4 und 6)
    await page.goto(base + '#app-projektzentrale');
    assert.match(await page.locator('#app-projektzentrale [data-schritt="4"] .tipp').filter({ hasText: 'mehr als eine Mitteilung' }).innerText(), /mehr als eine Mitteilung.*„Weitere Mitteilung beginnen …“/s);
    // 0.38.0: Laboraufträge je Mitteilung (Projektzentrale 1.55.0)
    assert.match(await page.locator('#app-projektzentrale [data-schritt="4"] .tipp').last().innerText(), /^Laboraufträge je Mitteilung \(ab Projektzentrale 1\.55\.0\).*„Gehört zu keiner Mitteilung … – zuordnen …“.*„Auftrag unbekannt: …“/s);
    assert.match(await page.locator('#app-projektzentrale [data-schritt="6"] .tipp').first().innerText(), /Anlagen der gewählten Mitteilung.*Reihenfolge des Berichts/s);
    assert.equal(await page.locator('#app-projektzentrale [data-schritt="4"] input[type=checkbox]').count(), 4, 'keine neuen Haken in Schritt 4');
    assert.equal(await page.locator('#app-projektzentrale [data-schritt="6"] input[type=checkbox]').count(), 5, 'keine neuen Haken in Schritt 6');
    // LagerKit: Schritte, Menü, Startseite, eine Übung
    await page.goto(base + '#app-lagerkit');
    assert.deepEqual(await page.locator('#app-lagerkit .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())), ['Einrichten', 'Erfassen', 'Etikett', 'Frist', 'Scannen', 'Einsammeln', 'Inventur', 'Altbestand & Blanko', 'Ans Labor geben']);
    // 0.41.0 (LagerKit 0.3.0, LabelKit 5.6.0): Schritt „Ans Labor geben“ und Tipp im Kapitel LabelKit – ohne neue Haken
    assert.equal(await page.locator('#app-lagerkit [data-schritt="9"] input[type=checkbox]').count(), 0, 'Ans Labor geben: keine Haken');
    assert.match(await page.locator('#app-lagerkit [data-schritt="9"]').textContent(), /Ganz ans Labor.*Teil ans Labor, Rest bleibt.*anderen Projekt.*beim Labor · Probe 14 · Auftrag 2.*wartet.*Zurücknehmen/s);
    assert.match(await page.locator('#app-labelkit [data-schritt="3"]').textContent(), /Aus LagerKit übernehmen.*ursprüngliche Probenahmedatum/s);
    assert.equal(await page.locator('#app-labelkit [data-schritt="3"] input[type=checkbox]').count(), 4, 'LabelKit Schritt 3: keine neuen Haken');
    assert.match(await page.locator('#app-labelkit [data-schritt="7"] .tipp').filter({ hasText: 'Rolle statt Bogen' }).innerText(), /Rolle 50×30 \(M110\).*Laptop.*Etiketten-Datei speichern \(für den Laptop\).*Beschreibung.*Laborübergabe/s);
    // 0.49.1 (LabelKit 5.7.2): nur, was am echten M110 erprobt ist – Papierformat wörtlich, Querformat, PDF-Weg, Vorschau, Prüf-Etikett
    const rolleDruck = page.locator('#app-labelkit [data-schritt="7"] .tipp').filter({ hasText: 'Auf die Rolle drucken' });
    assert.match(await rolleDruck.innerText(), /Als PDF speichern.*Phomemo M110.*„50 x 30mm“.*Querformat.*„An Druckbereich anpassen“.*Seiten pro Blatt 1.*Vorschau.*hoch oder abgeschnitten.*noch nicht erprobt.*Prüf-Etikett/s);
    for (const tipp of await page.locator('#app-labelkit [data-schritt="7"] .tipp').filter({ hasText: /Rolle/ }).allInnerTexts())
      assert.ok(!/100\s*%|Ränder|Kopf- und Fußzeilen/.test(tipp), 'Rolle: Direktdruck-Einstellungen erst nach dem Versuch am Drucker');
    assert.equal(await rolleDruck.locator('a').getAttribute('href'), '../labelkit/docs/rolle-testetiketten/Pruefetikett_Rolle_50x30.html');
    assert.equal(await page.locator('#app-labelkit [data-schritt="7"] input[type=checkbox]').count(), 5, 'LabelKit Schritt 7: keine neuen Haken (Rolle)');
    // 0.61.0 (LabelKit 5.10.0): nur neue Etiketten, Startfeld auf dem angebrochenen Bogen – als Tipp, ohne neuen Haken
    assert.match(await page.locator('#app-labelkit [data-schritt="7"] .tipp').filter({ hasText: 'Nur neue Etiketten' }).innerText(), /Welche Etiketten\? Nur neue · Alle.*Neue Etiketten drucken →.*Beginnen bei Feld.*angebrochenen Bogen wieder einlegen.*Neuer Bogen.*Alle/s);
    // 0.50.1 (FotoKit 2.7.2): Satz zur Rückfrage bei nahem Termin im Punkt „Mehrere Ortstermine“, ohne neuen Haken
    assert.match(await page.locator('label[for="fk2e"]').textContent(), /Mehrere Ortstermine.*fragt FotoKit ab 2\.7\.2 zuerst „Termin 2 war am 27\.11\.2026 – gehören die Fotos dazu\?“.*„Ja, Termin 2“.*„Neuen Termin … anlegen“.*legt „Anlegen“ ihn in den Projektdaten an/s);
    // 0.50.0 (PlanKit 2.10.0): Tipp „Geräte und Einbauten einzeichnen“ in PlanKit Schritt 3, ohne neue Haken
    assert.match(await page.locator('#app-plankit [data-schritt="3"] #pk-objekt').textContent(), /Geräte und Einbauten einzeichnen.*ab PlanKit 2\.10\.0.*„◫ Objekt“.*Rechteck.*Rund.*Kabeltrasse.*Namensliste.*Griff unten rechts.*Duplizieren.*Skizze.*jeder Ausgabe.*Nachzeichnen.*nur am Bildschirm.*nichts vom Objekt.*PlanKit 2\.10\.0.*neu/s);
    assert.equal(await page.locator('#app-plankit [data-schritt="3"] input[type=checkbox]').count(), 4, 'PlanKit Schritt 3: keine neuen Haken');
    // 0.62.11 (PlanKit 2.16.0): Tipp „Pläne sortieren“ in PlanKit Schritt 3, ohne neue Haken
    assert.match(await page.locator('#app-plankit [data-schritt="3"] #pk-sortieren').textContent(), /Pläne sortieren.*ab PlanKit 2\.16\.0.*ziehen.*Handy und Tablet.*sechs Punkten.*„↑ Nach oben“.*„↓ Nach unten“.*PDF.*Anlage Probenahme.*Strg\+Z.*neu ausgeben/s);
    // 0.49.2 (PlanKit 2.8.0): Tipp „Plan schon gezeichnet, Ergebnisse kommen später“ in PlanKit Schritt 5, ohne neue Haken;
    // Station 6 der Nebentour „Zweiter Ortstermin“ bleibt (neue Proben → dort weiter „Neuerer Laborstand …“ / „Proben übernehmen …“)
    assert.match(await page.locator('#app-plankit [data-schritt="5"] #pk-ergebnisse-spaeter').textContent(), /Plan schon gezeichnet, Ergebnisse kommen später.*ab PlanKit 2\.8\.0.*„Ergebnisse sind da – 3 gesetzte Punkte können jetzt eingefärbt werden\.“.*„Ergebnisse an die Punkte übernehmen →“.*„Werte an 3 Punkte übernehmen“.*Punkte bleiben, wo sie sind.*Ergebniskarte.*Anlage Probenahme ohne die Werte.*ab PlanKit 2\.9\.0/s);
    assert.ok(!/gespeicherter Plan zeigt noch den Stand ohne Ergebnisse/.test(await page.locator('#app-plankit [data-schritt="5"] #pk-ergebnisse-spaeter').textContent()), '0.49.3: alter Satz entfällt');
    assert.equal(await page.locator('#app-plankit [data-schritt="5"] input[type=checkbox]').count(), 4, 'PlanKit Schritt 5: keine neuen Haken');
    assert.match(await page.locator('label[for="b7b"]').textContent(), /Ergebnisse an die Punkte übernehmen →.*Werte an … Punkte übernehmen.*Alle Konflikte: Aktualisieren.*Ergebniskarte ausgeben.*Anlage Probenahme ohne Werte meldet PlanKit in ③/s);
    assert.match(await page.locator('label[for="uz7a"]').textContent(), /Neuerer Laborstand in ResultKit.*„Proben übernehmen …“/s);
    // 0.42.0 (BerichtKit 1.29.0): Tipp „Probe aus dem Lager“ im Kapitel BerichtKit, Satz „Im Bericht …“ in LagerKit Schritt 9 – ohne neue Haken
    assert.match(await page.locator('#app-berichtkit [data-schritt="4"]').textContent(), /Probe aus dem Lager.*als Rückstellprobe aufbewahrt und am 29\.11\.2026 zur Untersuchung an das Labor gegeben.*keine Probenahme/s);
    assert.equal(await page.locator('#app-berichtkit [data-schritt="4"] input[type=checkbox]').count(), 4, 'BerichtKit Schritt 4: keine neuen Haken');
    assert.match(await page.locator('#app-lagerkit [data-schritt="9"]').textContent(), /Im Bericht.*ursprünglichen Datum.*als Rückstellprobe aufbewahrt/s);
    // 0.50.2 (LagerKit 0.3.1): Probenahme bei mehreren Terminen (Schritt 2) und die 14-Tage-Zeile samt Frage (Schritt 9), ohne neue Haken
    assert.match(await page.locator('label[for="lg2c"]').textContent(), /vorbelegt mit dem Ortstermin – bei mehreren Terminen wie in LabelKit mit dem neuesten bis heute\)/);
    // LagerKit 0.4.0: Erfassen wie LabelKit (Kacheln, Geführte Eingabe, Lager-Spalten)
    assert.match(await page.locator('label[for="lg2a"]').textContent(), /Wie in LabelKit \(ab LagerKit 0\.4\.0\).*Kachel.*„\+ Probe“.*„Vorbelegung …“.*Grün/);
    assert.match(await page.locator('label[for="lg2b"]').textContent(), /„Geführte Eingabe“ \(Strg\+Shift\+E.*„\+ Aus Laborproben übernehmen …“/);
    assert.match(await page.locator('label[for="lg2d"]').textContent(), /Kopieren.*„Sonstige Proben“/);
    assert.match(await page.locator('#app-lagerkit [data-schritt="9"]').textContent(), /seit … in LabelKit übernommen, aber noch kein Laborauftrag.*nach 14 Tagen.*Laborauftrag gespeichert\?/s);
    assert.equal(await page.locator('nav a[href="#app-lagerkit"]').getAttribute('aria-current'), 'page');
    // 0.50.3 (LabelKit 5.7.3): Brandgeruch-Tipp in LabelKit Schritt 6 nennt das Prüfdatum (nicht mehr von selbst eingetragen), ohne neue Haken
    assert.match(await page.locator('#app-labelkit [data-schritt="6"] .tipp').textContent(), /„Prüfdatum \(Brandgeruch\)“ ist der Tag der Geruchsprüfung und steht so im Bericht – LabelKit trägt es nicht mehr von selbst ein/);
    assert.equal(await page.locator('#app-labelkit [data-schritt="6"] input[type=checkbox]').count(), 3, 'LabelKit Schritt 6: keine neuen Haken');
    await page.locator('#app-lagerkit .schritte [data-geh="5"]').click();
    const lgq = page.locator('[data-quiz="lg-scan"]'); await lgq.locator('[data-a="1"]').click(); assert.match(await lgq.locator('.antwort').innerText(), /Richtig\. Ohne „Proben hier einräumen“/);
    await lgq.locator('.quiz-weiter').click(); assert.match(await lgq.locator('.zaehler').innerText(), /Frage 2 von 4/);
    await page.goto(base + '#start'); assert.equal(await page.locator('#start a[href="#app-lagerkit"]').count(), 1, 'Startseite: LagerKit in „Die Apps“');
    // LektorKit, LexiKit, GlasKit (0.33.0): Startseite, Menü, je eine Übung
    for (const id of ['app-lektorkit', 'app-lexikit', 'app-glaskit']) {
      await page.goto(base + '#start'); assert.equal(await page.locator(`#start a[href="#${id}"]`).count(), 1, `Startseite: ${id} in „Die Apps“`);
      await page.goto(base + '#' + id); assert.equal(await page.locator(`nav a[href="#${id}"]`).getAttribute('aria-current'), 'page', id + ': Menü');
    }
    await page.goto(base + '#app-lektorkit'); await page.locator('#app-lektorkit .schritte [data-geh="2"]').click();
    const ltq = page.locator('[data-quiz="lt-marke"]'); await ltq.locator('[data-a="1"]').click(); assert.match(await ltq.locator('.antwort').innerText(), /Richtig\. LektorKit rundet nicht/);
    await ltq.locator('.quiz-weiter').click(); assert.match(await ltq.locator('.zaehler').innerText(), /Frage 2 von 5/);
    await page.goto(base + '#app-lexikit'); await page.locator('#app-lexikit .schritte [data-geh="5"]').click();
    const lxq = page.locator('[data-quiz="lx-absatz"]'); await lxq.locator('[data-a="0"]').click(); assert.match(await lxq.locator('.antwort').innerText(), /Nicht ganz\./);
    await page.goto(base + '#app-glaskit'); await page.locator('#app-glaskit .schritte [data-geh="2"]').click();
    const gkq = page.locator('[data-quiz="gk-lesen"]'); await gkq.locator('[data-a="1"]').click(); assert.match(await gkq.locator('.antwort').innerText(), /Richtig\. Raute = Asbest/);
    // Wischproben: Baukasten von groß nach klein, Aufteilung für LabelKit
    await page.goto(base + '#wischprobe');
    assert.equal(await page.locator('nav a[href="#wischprobe"]').count(), 1);
    const wp = page.locator('#wischprobe');
    await page.locator('#wp-gebaeude').fill('Haus A');
    await wp.locator('[data-wpgeschoss="EG"]').click(); await page.locator('#wp-raum').selectOption('Küche');
    await wp.locator('[data-wpbauteil="Decke"]').click(); await wp.locator('[data-wpoberflaeche="Untersicht"]').click();
    await wp.locator('[data-wpbeaufschlagung="verrußt"]').click(); await wp.locator('[data-wpzusatz="Brandraum"]').click();
    assert.equal(await page.locator('#wp-ergebnis').innerText(), 'Haus A EG Küche Brandraum Decke verrußt Untersicht');
    assert.equal(await page.locator('#wp-lk-raum').innerText(), 'Haus A EG Küche Brandraum Decke');
    assert.equal(await page.locator('#wp-lk-ober').innerText(), 'Untersicht'); assert.equal(await page.locator('#wp-lk-beauf').innerText(), 'verrußt');
    assert.equal(await page.locator('#wp-hinweis').innerText(), 'Vollständig.');
    assert.equal(await page.locator('#wp-kopieren').innerText(), 'Für LabelKit „Raum / Ort“ kopieren');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.locator('#wp-kopieren').click();
    await page.waitForFunction(() => /Kopiert|nicht möglich/.test(document.getElementById('wp-hinweis').textContent), null, { timeout: 5000 });
    assert.match(await page.locator('#wp-hinweis').innerText(), /Kopiert: „Haus A EG Küche Brandraum Decke“|Kopieren nicht möglich/, 'nur der Teil für Raum / Ort');
    assert.equal(await wp.locator('[data-wpzusatz="Freimessung"]').count(), 1, 'Freimessung aus konventionen.js');
    await wp.locator('[data-wpzusatz="Brandraum"]').click();   // erneut = abwählen
    await page.locator('#wp-bauteil-frei').fill('Schrank oben');
    assert.equal(await page.locator('#wp-ergebnis').innerText(), 'Haus A EG Küche Schrank oben verrußt Untersicht');
    assert.equal(await wp.locator('[data-wpbauteil="Decke"]').getAttribute('aria-pressed'), 'false', 'eigenes Bauteil ersetzt die Auswahl');
    const wq = page.locator('[data-quiz="wp-regel"]'); await wq.locator('[data-a="0"]').click(); assert.match(await wq.locator('.antwort').innerText(), /Richtig\./);
    // FotoKit: Vorschlag beim Tippen zum Ausprobieren (gleiche Bedienung wie FotoKit 2.28)
    await page.goto(base + '#app-fotokit'); await page.locator('#app-fotokit .schritte [data-geh="3"]').click();
    const sim = page.locator('#fk-sim'), simWert = () => sim.evaluate(e => ({ wert: e.value, markiert: e.value.slice(e.selectionStart, e.selectionEnd) }));
    await sim.click(); await page.keyboard.type('P'); await page.keyboard.type('7');
    assert.deepEqual(await simWert(), { wert: 'P7 Küche verrußt Untersicht', markiert: ' Küche verrußt Untersicht' });
    await page.keyboard.press('Enter');
    assert.match(await page.locator('#fk-sim-liste li').last().innerText(), /Probe-Nr\. P7 · „Küche verrußt Untersicht“/);
    for (const ch of 'Kü') await page.keyboard.type(ch);
    assert.equal((await simWert()).wert, 'Küche verrußt Untersicht', 'zuletzt verwendete Beschreibung zuerst');
    await page.keyboard.press('Escape'); assert.deepEqual(await simWert(), { wert: 'Kü', markiert: '' });
    for (const ch of 'che D') await page.keyboard.type(ch);
    assert.equal((await simWert()).wert, 'Küche Decke');
    await page.keyboard.press('Tab'); await page.keyboard.type(' Detail'); await page.keyboard.press('Enter');
    assert.match(await page.locator('#fk-sim-liste li').last().innerText(), /^Bild 2: „Küche Decke Detail“$/);
    // 0.62.12 (FotoKit 2.28.0): Enter behält nur das Getippte
    for (const ch of 'Küche D') await page.keyboard.type(ch); assert.equal((await simWert()).wert, 'Küche Decke Detail'); await page.keyboard.press('Enter');
    assert.match(await page.locator('#fk-sim-liste li').last().innerText(), /^Bild 3: „Küche D“$/);
    assert.match(await page.locator('label[for="fk3f"]').innerText(), /Tab übernimmt ihn.*Enter behält nur, was Sie selbst getippt haben.*ab FotoKit 2\.28\.0/);
    const fq = page.locator('[data-quiz="fk-vorschlag"]'); await fq.locator('[data-a="0"]').click(); assert.match(await fq.locator('.antwort').innerText(), /Richtig\./);
    // ResultKit: Menü zwischen FotoKit und PlanKit, Übung zum Stand je Probe
    assert.deepEqual(await page.locator('nav a[href^="#app-"]').evaluateAll(as => as.slice(2, 5).map(a => a.getAttribute('href'))), ['#app-fotokit', '#app-resultkit', '#app-plankit']);
    await page.goto(base + '#app-resultkit'); await page.locator('#app-resultkit .schritte [data-geh="2"]').click();
    const rq = page.locator('[data-quiz="rk-stand"]');
    await rq.locator('[data-a="1"]').click(); assert.match(await rq.locator('.antwort').innerText(), /Nicht ganz/);
    await rq.locator('[data-a="0"]').click(); assert.match(await rq.locator('.antwort').innerText(), /Richtig\. Beauftragt, aber noch kein Ergebnis/);
    // Datenarchiv: Ziel sichtbar, Rollentester wie im Archiv, Übung zur Rolle
    await page.goto(base + '#app-datenarchiv');
    assert.match(await page.locator('#app-datenarchiv .karte.ziel').innerText(), /Worum es geht[\s\S]*Erfahrungsschatz[\s\S]*bewertet nicht/);
    const rt = async v => { await page.locator('#rolle-pruefen').fill(v); return page.locator('#rolle-ergebnis b').innerText(); };
    assert.equal(await rt('Brandraum Küche Decke'), 'Brandbereich');
    assert.equal(await rt('REF-1-T2'), 'Referenz (unbelastet)');
    assert.equal(await rt('Parkettkleber Flur'), 'Verdachtsquelle');
    assert.equal(await rt('F-EG-WZ-B-7-T1'), 'Freimessung nach Sanierung');
    assert.equal(await rt('Freimessung Brandraum'), 'Freimessung nach Sanierung');
    assert.match(await page.locator('#rolle-ergebnis').innerText(), /nur Bohrkerne mit „F-“/, 'Wischprobe: Rolle ja, Paarung nur mit F-');
    await rt('F-EG-WZ-B-7-T1'); assert.match(await page.locator('#rolle-ergebnis').innerText(), /gepaart \(vorher \/ nachher\)/);
    assert.equal(await rt('Prefab-Wand Flur'), 'ohne Rolle');
    const dq = page.locator('[data-quiz="da-rolle"]');
    await dq.locator('[data-a="0"]').click(); assert.match(await dq.locator('.antwort').innerText(), /Richtig\./);
    assert.equal(await page.locator('nav a[href="#app-datenarchiv"]').count(), 1);
    // 0.62.13 (BelegKit 1.19.0): Hinweise der Abrechnung als Tipps, ohne neue Haken (Anzahl unten: 24)
    await page.goto(base + '#app-belegkit'); const bkTipp = (n, id) => page.locator(`#app-belegkit [data-schritt="${n}"] #${id}`).textContent();
    assert.match(await bkTipp(3, 'bk-gelb'), /zählt nicht.*ab BelegKit 1\.19\.0.*„7:30“.*„bitte 7,5“.*„184 km“.*„nur die Zahl“.*„7\.30“.*7,3 Stunden/s);
    assert.match(await bkTipp(3, 'bk-rolle'), /„— bitte wählen —“.*„Personen“.*ohne Rolle zählen die Stunden nicht/s);
    assert.match(await bkTipp(5, 'bk-zuordnung'), /sofort für alle Projekte.*„Rückgängig“.*„Neu einlesen“/s);
    assert.match(await bkTipp(7, 'bk-seiten'), /„18 übernehmen“.*„14 ist richtig“/s); assert.match(await bkTipp(7, 'bk-stand-alt'), /Das Büro hat noch den alten Stand.*„💾 Stand speichern“.*BüroKit/s);
    await page.locator('#app-belegkit .schritte [data-geh="3"]').click(); const km = page.locator('[data-quiz="bk-km"]');
    for (const a of [1, 0]){ await km.locator(`[data-a="${a}"]`).click(); await km.locator('.quiz-weiter').click(); }
    await km.locator('[data-a="2"]').click(); assert.match(await km.locator('.antwort').innerText(), /Nicht ganz/); await km.locator('[data-a="1"]').click(); assert.match(await km.locator('.antwort').innerText(), /Richtig\..*7,3 Stunden/s);
    // Übung BelegKit: einzelne Antwort, richtig → nächste Frage
    await page.goto(base + '#app-belegkit'); await page.locator('#app-belegkit .schritte [data-geh="5"]').click();
    const q = page.locator('[data-quiz="bk-proben"]');
    await q.locator('[data-a="0"]').click(); assert.match(await q.locator('.antwort').innerText(), /Nicht ganz/);
    await q.locator('[data-a="1"]').click(); assert.match(await q.locator('.antwort').innerText(), /Richtig\. Je Parameter/);
    await q.locator('.quiz-weiter').click(); assert.match(await q.locator('.zaehler').innerText(), /Frage 2 von 4/);
    // BerichtKit (0.17): neun Schritte mit Brandbericht; Übungen Berichtsart, Schreibweise, Lücken
    await page.goto(base + '#app-berichtkit');
    assert.deepEqual(await page.locator('#app-berichtkit .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())),
      ['Öffnen', 'Vorher erledigt', 'Bericht einstellen', 'Proben', 'Brandbericht', 'Brand-Texte', 'Personen', 'Lücken', 'Speichern']);
    assert.match(await page.locator('#app-berichtkit .schritt.aktiv').innerText(), /Kachel „Bericht“[\s\S]*„Asbestbericht öffnen“[\s\S]*„Brandbericht öffnen“/);
    const aq = page.locator('[data-quiz="br-art"]'); await aq.locator('[data-a="0"]').click(); assert.match(await aq.locator('.antwort').innerText(), /Nicht ganz/);
    await aq.locator('[data-a="1"]').click(); assert.match(await aq.locator('.antwort').innerText(), /Richtig\. Asbestproben aus einem Brandschaden/);
    await page.locator('#app-berichtkit .schritte [data-geh="6"]').click();
    assert.match(await page.locator('#app-berichtkit .schritt.aktiv').innerText(), /## Titel[\s\S]*„\+ Foto einfügen …“[\s\S]*\[Abb: Datei\]/);
    const sq = page.locator('[data-quiz="br-schreibweise"]'); await sq.locator('[data-a="2"]').click(); assert.match(await sq.locator('.antwort').innerText(), /Richtig\. „## Titel“/);
    await sq.locator('.quiz-weiter').click(); assert.match(await sq.locator('.zaehler').innerText(), /Frage 2 von 3/);
    await page.locator('#app-berichtkit .schritte [data-geh="8"]').click();
    assert.match(await page.locator('#app-berichtkit .schritt.aktiv').innerText(), /Stellen noch offen[\s\S]*Kommentar löschen/);
    const lq = page.locator('[data-quiz="br-luecken"]'); await lq.locator('[data-a="1"]').click(); assert.match(await lq.locator('.antwort').innerText(), /Richtig\. Gelb und Kommentar/);
    // Kapitel LabelKit neu (LabelKit 5.0): Haken der alten Fassung (anderer Schlüssel) zählen nicht für die neuen Schritte
    await page.evaluate(() => localStorage.setItem('aidkit-app-labelkit-haken', JSON.stringify({lk7a: true, lk7b: true})));
    await page.goto(base + '#app-labelkit'); await page.reload();
    assert.equal(await page.locator('#lk7a').isChecked(), false, 'alte Haken nicht übernommen');
    assert.equal(await page.evaluate(() => localStorage.getItem('aidkit-app-labelkit-haken')), null, 'alter Schlüssel entfernt');
    // Kapitel PlanKit neu (PlanKit 2.0): alte Haken (anderer Schlüssel) zählen nicht für die neuen Schritte
    await page.evaluate(() => localStorage.setItem('aidkit-app-plankit-haken', JSON.stringify({pk6a: true, pk7a: true})));
    await page.goto(base + '#app-plankit'); await page.reload();
    assert.equal(await page.locator('#pk6a').isChecked(), false, 'PlanKit: alte Haken nicht übernommen');
    assert.equal(await page.evaluate(() => localStorage.getItem('aidkit-app-plankit-haken')), null, 'PlanKit: alter Schlüssel entfernt');
    assert.deepEqual(await page.locator('#app-plankit .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())), ['Öffnen', 'Plan laden', 'Geschosse', 'Maßstab', 'Proben', 'Setzen', 'Markieren', 'Ausgeben', 'Raumbuch']);
    // Übung LabelKit: mehrere Antworten mit „Prüfen“
    await page.goto(base + '#app-labelkit'); await page.locator('#app-labelkit .schritte [data-geh="4"]').click();
    const l = page.locator('[data-quiz="lk-pflicht"]');
    for (const i of [0, 1]) await l.locator(`[data-a="${i}"]`).click();
    await l.locator('.quiz-knopf button').click(); assert.match(await l.locator('.antwort').innerText(), /Nicht ganz/);
    await l.locator('[data-a="2"]').click(); await l.locator('.quiz-knopf button').click(); assert.match(await l.locator('.antwort').innerText(), /Richtig/);
    // Übergabe ans Büro & Rechnung: fünf Schritte, Fluss springt, Übungen
    await page.goto(base + '#buero-uebergabe');
    assert.equal(await page.locator('#buero-uebergabe .schritte button').count(), 5);
    await page.locator('#buero-uebergabe .fluss [data-geh="4"]').click();
    assert.match(await page.locator('#buero-uebergabe .schritt.aktiv h2').innerText(), /4 · Rechnung schreiben/);
    const ur = page.locator('#buero-uebergabe [data-quiz="ub-rechnung"]');
    await ur.locator('[data-a="1"]').click(); assert.match(await ur.locator('.antwort').innerText(), /Nicht ganz/);
    await ur.locator('[data-a="0"]').click(); assert.match(await ur.locator('.antwort').innerText(), /Richtig/);
    await page.locator('#buero-uebergabe .fluss [data-geh="2"]').click();
    const ua = page.locator('#buero-uebergabe [data-quiz="ub-anlagen"]');
    await ua.locator('[data-a="0"]').click(); await ua.locator('[data-a="1"]').click(); await ua.locator('.quiz-knopf button').click();
    assert.match(await ua.locator('.antwort').innerText(), /Richtig/);
    assert.equal(await page.locator('nav a[href="#buero-uebergabe"]').count(), 1);
    await page.goto(base + '#app-buerokit');
    assert.deepEqual(await page.locator('#app-buerokit .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())), ['Einrichten', 'Liste lesen', 'Abhaken', 'Rechnung', 'Eigene Aufgaben']);
    // Haken je Kapitel getrennt
    await page.goto(base + '#app-fotokit'); for (const cb of await page.locator('#app-fotokit .schritt.aktiv .check input').all()) await cb.check();
    await page.goto(base + '#app-plankit'); assert.doesNotMatch(await page.locator('#app-plankit .schritte button').first().innerText(), /✓/, 'Haken nur im eigenen Kapitel');
    await page.goto(base + '#brandschaden');
    // Übung „Was ist Pflicht?“ (Schritt 2) – gleiche Liste wie PJ_PFLICHT in der Projektzentrale
    await page.locator('#brandschaden .schritte [data-geh="2"]').click();
    for (const n of ['Objekt / Adresse', 'Nutzung', 'Auftraggeber / Versicherung', 'Schadenereignis', 'Schadendatum', 'Ortstermin']) await page.locator('#pflicht-chips button', { hasText: n }).click();
    await page.locator('#pflicht-chips button', { hasText: 'Notizen' }).click();
    await page.locator('#pflicht-pruefen').click();
    assert.match(await page.locator('#pflicht-antwort').innerText(), /1 Pflichtangabe fehlt, 1 ist keine Pflicht/);
    await page.locator('#pflicht-chips button', { hasText: 'Notizen' }).click(); await page.locator('#pflicht-chips button', { hasText: 'Sachverständiger' }).click();
    await page.locator('#pflicht-pruefen').click();
    assert.match(await page.locator('#pflicht-antwort').innerText(), /Richtig – sieben Pflichtangaben/);
    // Übung „Welche Skala gilt?“ (Schritt 7)
    await page.locator('#brandschaden .schritte [data-geh="7"]').click();
    assert.match(await page.locator('#skala-fall').innerText(), /Fall 1 von 5/);
    await page.locator('[data-skala="eigen"]').click(); assert.match(await page.locator('#skala-antwort').innerText(), /Nicht ganz/);
    await page.locator('[data-skala="vds"]').click(); assert.match(await page.locator('#skala-antwort').innerText(), /Richtig/);
    await page.waitForFunction(() => /Fall 2 von 5/.test(document.getElementById('skala-fall').textContent));
    await page.locator('[data-skala="eigen"]').click(); assert.match(await page.locator('#skala-antwort').innerText(), /keine VdS-Referenz/);
    await page.locator('#brandschaden .fluss [data-geh="5"]').click();
    assert.match(await page.locator('#brandschaden .schritt.aktiv h2').innerText(), /5 · Fotos/);
    assert.equal(await page.locator('#brandschaden .schritt.aktiv a.app-oeffnen').getAttribute('href'), '../Bildumbenenner/');
    for (const cb of await page.locator('#brandschaden .schritt.aktiv .check input').all()) await cb.check();
    assert.match(await page.locator('#brandschaden .schritte button').nth(4).innerText(), /✓/);
    assert.doesNotMatch(await page.locator('#bohrkern-ablauf .schritte button').nth(4).innerText(), /✓/, 'Haken je Kapitel getrennt');
    const hrefs = await page.locator('#brandschaden a.app-oeffnen').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href')))].sort());
    assert.deepEqual(hrefs, ['../Bildumbenenner/', '../Probenplan/', '../Projektzentrale/', '../aufwandkit/', '../labelkit/', '../resultkit/']);
    await page.locator('#brandschaden h1').click(); await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('#brandschaden .schritt.aktiv h2').innerText(), /6 · Probenplan/, 'Pfeiltasten blättern');
    await page.setViewportSize({ width: 390, height: 800 }); await page.goto(base + '#bohrkern');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'kein waagerechtes Scrollen bei 390 px');
    await page.goto(base + '#brandschaden'); await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Brandschaden: kein waagerechtes Scrollen bei 390 px');
    // Checkliste Ortstermin: erreichbar von Start, Menü und Brandschaden Schritt 3; drei Gruppen; gedruckt nur das Blatt, ein A4-Blatt
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '#start');
    assert.ok(await page.locator('#start a[href="#ortstermin"]').count() >= 1, 'Startseite verlinkt die Checkliste');
    await page.goto(base + '#brandschaden'); await page.locator('#brandschaden .schritte [data-geh="3"]').click();
    await page.locator('#brandschaden .schritt.aktiv a[href="#ortstermin"]').first().click();
    await page.locator('#ortstermin').waitFor({ state: 'visible', timeout: 2000 }).catch(() => {});
    assert.equal(await page.locator('#ortstermin').isVisible(), true, 'Brandschaden Schritt 3 führt zur Checkliste');
    assert.equal(await page.locator('nav a[href="#ortstermin"]').getAttribute('aria-current'), 'page');
    assert.deepEqual(await page.locator('#ortstermin .ot-gruppe').evaluateAll(gs => gs.map(g => g.querySelectorAll('li').length)), [6, 13, 5]);
    assert.equal(await page.locator('#ortstermin .ot-notizen').isVisible(), false, 'Notizlinien nur im Druck');
    await page.evaluate(() => druckeOrtstermin()); await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#ortstermin .ot-notizen').isVisible(), true, 'Druck: Notizlinien');
    assert.equal(await page.locator('#brandschaden').isVisible(), false, 'Druck: nur die Checkliste');
    assert.equal(await page.locator('#ot-drucken').isVisible(), false, 'Druck: ohne Knopf');
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length, 1, 'Checkliste passt auf ein A4-Blatt');
    await page.emulateMedia({ media: 'screen' }); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    assert.equal(await page.evaluate(() => document.body.dataset.druck), undefined, 'nach dem Druck wieder normal');
    await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Checkliste: kein waagerechtes Scrollen bei 390 px');
    // Aufbau eines Gutachtens: erreichbar von Start, Menü und Brandschaden Schritt 8; sechs Kapitel; KI-Teil eingeklappt; gedruckt nur diese Seite
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '#start');
    assert.ok(await page.locator('#start a[href="#gutachten-aufbau"]').count() >= 1, 'Startseite verlinkt den Aufbau');
    assert.equal(await page.locator('nav a[href="#gutachten-aufbau"]').count(), 1);
    await page.goto(base + '#brandschaden'); await page.locator('#brandschaden .schritte [data-geh="8"]').click();
    await page.locator('#brandschaden .schritt.aktiv a[href="#gutachten-aufbau"]').first().click();
    await page.locator('#gutachten-aufbau').waitFor({ state: 'visible', timeout: 2000 }).catch(() => {});
    assert.equal(await page.locator('#gutachten-aufbau').isVisible(), true, 'Brandschaden Schritt 8 führt zum Aufbau');
    assert.equal(await page.locator('nav a[href="#gutachten-aufbau"]').getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('#gutachten-aufbau .gu-kapitel').count(), 5);
    assert.equal(await page.locator('#gutachten-aufbau .gu-check li').count(), 8);
    assert.equal(await page.locator('#gutachten-aufbau .gu-ki pre').first().isVisible(), false, 'KI-Prompts eingeklappt');
    assert.equal(await page.locator('#gutachten-aufbau .gu-ki pre').count(), 4);
    await page.evaluate(() => druckeGutachtenAufbau()); await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#ortstermin').isVisible(), false, 'Druck: nur der Aufbau');
    assert.equal(await page.locator('#gutachten-aufbau .gu-ki').isVisible(), false, 'Druck: ohne KI-Teil');
    assert.equal(await page.locator('#gu-drucken').isVisible(), false, 'Druck: ohne Knopf');
    await page.emulateMedia({ media: 'screen' }); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Aufbau: kein waagerechtes Scrollen bei 390 px');
    // 0.46.0: Lernen durch Machen (#uebung) – ohne Übung im Browser: Kapitel per Adresse, 10 Schritte, eigene Haken, Knöpfe ohne Projekt,
    // Bericht-Knopf aus, keine IndexedDB angelegt; Menü, Startseite, Brandschaden und Projektzentrale verweisen; 390 px; Druck nur das Kapitel.
    // (Mit Übung, echten Apps und „schreibt nie“: tests/uebung-browser.cjs)
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '#uebung');
    assert.equal(await page.locator('#uebung').isVisible(), true, '#uebung über die Adresse');
    assert.equal(await page.title(), 'Lernen durch Machen: ein Brandschaden zum Üben · AidKit · Spektron');
    assert.equal(await page.locator('nav a[href="#uebung"]').getAttribute('aria-current'), 'page');
    assert.deepEqual(await page.locator('#uebung .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())),
      ['Start', 'Projektzentrale', 'LabelKit', 'FotoKit', 'Labor antwortet', 'ResultKit', 'PlanKit', 'BerichtKit', 'Übergabe', 'Geschafft']);
    await page.waitForFunction(() => document.getElementById('ueb-projekt').dataset.stand);
    assert.equal(await page.locator('#ueb-projekt').getAttribute('data-stand'), 'keinArchiv');
    assert.match(await page.locator('#ueb-projekt-text').innerText(), /Starte die Übung in der Projektzentrale: „⋯ Büro & Apps“ › „🎓 Übung: ein Brandschaden zum Üben“/);
    assert.deepEqual(await page.locator('#uebung a[data-ueb-app]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href') + ' ' + a.target))].sort()),
      ['../Bildumbenenner/ bildumbenenner', '../Probenplan/ plankit', '../Projektzentrale/ projektzentrale', '../berichtkit/ berichtkit', '../labelkit/ labelkit', '../resultkit/ resultkit'], 'ohne Übung: Knöpfe ohne Projekt');
    assert.equal(await page.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'mosaik-suite')), false, 'AidKit legt keine IndexedDB an');
    await page.locator('#uebung .schritte [data-geh="5"]').click();
    assert.equal(await page.locator('#ueb-bericht-knopf').isDisabled(), true); assert.match(await page.locator('#ueb-bericht-status').innerText(), /Erst die Übung in der Projektzentrale starten/);
    await page.locator('#uebung .schritte [data-geh="3"]').click();
    assert.match(await page.locator('#uebung .schritt.aktiv').innerText(), /„Raum \/ Ort“ EG Flur Wand A, „Beaufschlagung“ leicht verrußt, „Oberflächenart“ Ansicht[\s\S]*EG Wohnzimmer Wand C, mit Staub, Ansicht/);
    assert.match(await page.locator('#uebung .schritt.aktiv .ueb-rot').innerText(), /nie ins Eurofins-Portal kopieren/);
    for (const cb of await page.locator('#uebung .schritt.aktiv .check input').all()) await cb.check();
    assert.match(await page.locator('#uebung .schritte button').nth(2).innerText(), /✓/);
    assert.doesNotMatch(await page.locator('#brandschaden .schritte button').nth(2).innerText(), /✓/, 'Haken nur im Kapitel Übung');
    assert.deepEqual(Object.keys(JSON.parse(await page.evaluate(() => localStorage.getItem('aidkit-uebung-haken')))).sort(), ['ue3a', 'ue3b', 'ue3c', 'ue3d', 'ue3e', 'ue3f']);
    assert.equal(await page.locator('#uebung input[type=checkbox]').count(), 35, 'Haken im Kapitel');
    await page.locator('#uebung .schritte [data-geh="10"]').click(); await page.locator('#uebung .fluss [data-geh="6"]').click();
    assert.match(await page.locator('#uebung .schritt.aktiv h2').innerText(), /6 · ResultKit/, 'Datenweg springt zum Schritt');
    await page.goto(base + '#start'); assert.ok(await page.locator('#start a[href="#uebung"]').count() >= 2, 'Startseite: „Neu im Team?“ und „Abläufe“');
    await page.goto(base + '#brandschaden'); assert.equal(await page.locator('#brandschaden .lead a[href="#uebung"]').count(), 1, 'Brandschaden verweist');
    assert.equal(await page.locator('#brandschaden input[type=checkbox]').count(), 46, 'Brandschaden: keine neuen Haken (wie 0.45.0)');
    await page.goto(base + '#app-projektzentrale'); assert.equal(await page.locator('#app-projektzentrale .app-kopf a[href="#uebung"]').count(), 1, 'Projektzentrale verweist');
    await page.setViewportSize({ width: 390, height: 800 });
    for (const n of [1, 5, 10]){ await page.goto(base + '#uebung'); await page.locator(`#uebung .schritte [data-geh="${n}"]`).click(); await page.waitForTimeout(50);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Übung Schritt ${n}: kein waagerechtes Scrollen bei 390 px`); }
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '#uebung');
    await page.evaluate(() => { document.body.dataset.druck = '1'; document.getElementById('uebung').classList.add('druckziel'); }); await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#brandschaden').isVisible(), false, 'Druck: nur das Kapitel');
    assert.equal(await page.locator('#uebung .schritt:visible').count(), 10, 'Druck: alle zehn Schritte');
    assert.equal(await page.locator('#ueb-projekt').isVisible(), false, 'Druck: ohne Projektzeile'); assert.equal(await page.locator('#ueb-bericht-knopf').isVisible(), false, 'Druck: ohne Knopf');
    await page.emulateMedia({ media: 'screen' }); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    // 0.47.0: Nebentour „Abrechnung mit BelegKit“ (#uebung-beleg) – ohne Übung: Kapitel per Adresse, sechs Schritte, eigene Haken (getrennt
    // von #uebung), eigene Projektzeile, Knöpfe ohne Projekt (BelegKit im Fenster „aufwandkit“); Verweise aus Menü, Start, Kernweg Schritt 10
    // und BelegKit-Kapitel; 390 px; Druck nur das Kapitel. (Mit Übung und echten Apps: tests/uebung-browser.cjs)
    await page.goto(base + '#uebung-beleg');
    assert.equal(await page.locator('#uebung-beleg').isVisible(), true, '#uebung-beleg über die Adresse');
    assert.equal(await page.title(), 'Abrechnung mit BelegKit: Zeiten, Stand, Rechnung · AidKit · Spektron');
    assert.equal(await page.locator('nav a[href="#uebung-beleg"]').getAttribute('aria-current'), 'page');
    assert.deepEqual(await page.locator('nav a').evaluateAll(as => as.map(a => a.getAttribute('href')).slice(2, 4)), ['#uebung', '#uebung-beleg'], 'Menü: unter „Abläufe“ neben „Lernen durch Machen“');
    assert.deepEqual(await page.locator('#uebung-beleg .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())),
      ['Start', 'Zeiten', 'Erster Stand', 'Zweiter Stand', 'Büro', 'Geschafft']);
    await page.waitForFunction(() => document.getElementById('ueb-beleg-projekt').dataset.stand);
    assert.equal(await page.locator('#ueb-beleg-projekt').getAttribute('data-stand'), 'keinArchiv');
    assert.match(await page.locator('#ueb-beleg-projekt-text').innerText(), /baut auf dem großen Übungsfall auf[\s\S]*Lernen durch Machen bis Schritt 9/);
    assert.equal(await page.locator('#ueb-beleg-projekt-text a[href="#uebung"]').count(), 1);
    assert.deepEqual(await page.locator('#uebung-beleg a.app-oeffnen').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href') + ' ' + a.target))].sort()),
      ['../Projektzentrale/ projektzentrale', '../aufwandkit/ aufwandkit', '../buerokit/ buerokit'], 'ohne Übung: Knöpfe ohne Projekt');
    assert.equal(await page.locator('#uebung-beleg a.app-oeffnen', { hasText: 'BelegKit öffnen ↗' }).first().getAttribute('data-ueb-app'), 'aufwandkit');
    assert.equal(await page.locator('#uebung-beleg input[type=checkbox]').count(), 21, 'Haken im Kapitel');
    assert.deepEqual(await page.locator('#uebung-beleg input[type=checkbox]').evaluateAll(cs => cs.filter(c => !/^ub\d[a-z]$/.test(c.id)).map(c => c.id)), [], 'Haken ub1a …');
    assert.equal(await page.locator('[id^="ub"]').evaluateAll(es => es.filter(e => !e.closest('#uebung-beleg')).length), 0, 'Präfix „ub“ nur im neuen Kapitel');
    await page.locator('#uebung-beleg .schritte [data-geh="3"]').click();
    assert.match(await page.locator('#uebung-beleg .schritt.aktiv').innerText(), /Grün heißt nur „seit dem Stand nichts geändert“ – was fehlt, steht im gelben Kasten/);
    for (const cb of await page.locator('#uebung-beleg .schritt.aktiv .check input').all()) await cb.check();
    assert.match(await page.locator('#uebung-beleg .schritte button').nth(2).innerText(), /✓/);
    assert.deepEqual(Object.keys(JSON.parse(await page.evaluate(() => localStorage.getItem('aidkit-uebung-beleg-haken')))).sort(), ['ub3a', 'ub3b', 'ub3c', 'ub3d']);
    assert.deepEqual(Object.keys(JSON.parse(await page.evaluate(() => localStorage.getItem('aidkit-uebung-haken')))).sort(), ['ue3a', 'ue3b', 'ue3c', 'ue3d', 'ue3e', 'ue3f'], 'Haken des Kernwegs unberührt');
    await page.locator('#uebung-beleg .schritte [data-geh="2"]').click();
    assert.match(await page.locator('#uebung-beleg .schritt.aktiv .ueb-rot').innerText(), /nie in SpesenKit/);
    await page.locator('#uebung-beleg .schritte [data-geh="5"]').click();
    assert.match(await page.locator('#uebung-beleg .schritt.aktiv .ueb-rot').innerText(), /nie in MOS'aik einfügen/);
    await page.goto(base + '#uebung'); await page.locator('#uebung .schritte [data-geh="10"]').click();
    assert.equal(await page.locator('#uebung .schritt.aktiv a[href="#uebung-beleg"]').count(), 1, 'Kernweg Schritt 10 verweist');
    assert.doesNotMatch(await page.locator('#uebung').innerText(), /Das kommt später als eigene kleine Übung/);
    await page.locator('#uebung .schritte [data-geh="9"]').click();
    assert.match(await page.locator('#uebung .schritt.aktiv').innerText(), /„In Word öffnen“, „Word-Pfad kopieren“, „PDF-Pfad kopieren“ und „Projektordner-Pfad kopieren“ in BüroKit ins Leere – der Übungsordner liegt tiefer/);
    await page.goto(base + '#start'); assert.ok(await page.locator('#start a[href="#uebung-beleg"]').count() >= 1, 'Startseite verweist');
    await page.goto(base + '#app-belegkit'); assert.equal(await page.locator('#app-belegkit .app-kopf a[href="#uebung-beleg"]').count(), 1, 'BelegKit-Kapitel verweist');
    assert.equal(await page.locator('#app-belegkit input[type=checkbox]').count(), 24, 'BelegKit-Kapitel: keine neuen Haken (wie 0.46.0)');
    await page.setViewportSize({ width: 390, height: 800 });
    for (const n of [1, 2, 3, 4, 5, 6]){ await page.goto(base + '#uebung-beleg'); await page.locator(`#uebung-beleg .schritte [data-geh="${n}"]`).click(); await page.waitForTimeout(50);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `BelegKit-Übung Schritt ${n}: kein waagerechtes Scrollen bei 390 px`); }
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '#uebung-beleg');
    await page.evaluate(() => { document.body.dataset.druck = '1'; document.getElementById('uebung-beleg').classList.add('druckziel'); }); await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#uebung').isVisible(), false, 'Druck: nur das Kapitel (nicht der Kernweg)');
    assert.equal(await page.locator('#uebung-beleg .schritt:visible').count(), 6, 'Druck: alle sechs Schritte');
    assert.equal(await page.locator('#ueb-beleg-projekt').isVisible(), false, 'Druck: ohne Projektzeile');
    await page.emulateMedia({ media: 'screen' }); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    // 0.49.0: Nebentour „Zweiter Ortstermin“ (#uebung-termin2) – ohne Übung: Kapitel per Adresse, elf Schritte, eigene Haken (uz…, getrennt
    // von #uebung und #uebung-beleg), Projektzeile, Knöpfe ohne Projekt, Bericht-2-Knopf ohne Übung, Verweise aus Menü, Start, Kernweg Schritt 10
    // und BelegKit-Übung Schritt 6; 390 px; Druck nur das Kapitel. (Mit Übung und echten Apps: tests/uebung-browser.cjs, Abschnitt 4c)
    await page.goto(base + '#uebung-termin2');
    assert.equal(await page.locator('#uebung-termin2').isVisible(), true, '#uebung-termin2 über die Adresse');
    assert.equal(await page.title(), 'Zweiter Ortstermin: Nachauftrag und 2. Mitteilung · AidKit · Spektron');
    assert.equal(await page.locator('nav a[href="#uebung-termin2"]').getAttribute('aria-current'), 'page');
    assert.deepEqual(await page.locator('nav a').evaluateAll(as => as.map(a => a.getAttribute('href')).slice(2, 5)), ['#uebung', '#uebung-beleg', '#uebung-termin2'], 'Menü: unter „Abläufe“');
    assert.deepEqual(await page.locator('#uebung-termin2 .schritte button').allInnerTexts().then(t => t.map(x => x.replace(/^\D*\d+\s*·?\s*/, '').replace(/\s*✓$/, '').trim())),
      ['Start', 'Termin', 'Fotos', 'Nachauftrag', 'Labor', 'ResultKit', 'Plan', '2. Mitteilung', 'Bericht', 'Büro', 'Geschafft']);
    await page.waitForFunction(() => document.getElementById('ueb-termin2-projekt').dataset.stand);
    assert.equal(await page.locator('#ueb-termin2-projekt').getAttribute('data-stand'), 'keinArchiv');
    assert.equal(await page.locator('#ueb-termin2-projekt-text a[href="#uebung"]').count(), 1, 'ohne Übung: Verweis auf den großen Übungsfall');
    assert.deepEqual(await page.locator('#uebung-termin2 a.app-oeffnen').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href') + ' ' + a.target))].sort()),
      ['../Bildumbenenner/ bildumbenenner', '../Probenplan/ plankit', '../Projektzentrale/ projektzentrale', '../aufwandkit/ aufwandkit', '../berichtkit/ berichtkit', '../buerokit/ buerokit', '../labelkit/ labelkit', '../resultkit/ resultkit'], 'ohne Übung: Knöpfe ohne Projekt');
    assert.equal(await page.locator('#uebung-termin2 input[type=checkbox]').count(), 30, 'Haken im Kapitel');
    assert.deepEqual(await page.locator('#uebung-termin2 input[type=checkbox]').evaluateAll(cs => cs.filter(c => !/^uz\d+[a-z]$/.test(c.id)).map(c => c.id)), [], 'Haken uz1a …');
    assert.equal(await page.locator('[id^="uz"]').evaluateAll(es => es.filter(e => !e.closest('#uebung-termin2')).length), 0, 'Präfix „uz“ nur im neuen Kapitel');
    assert.equal(await page.locator('#uebung-termin2 [data-ueb-warn]:visible').count(), 0, 'ohne Übung keine gelbe Zeile');
    await page.locator('#uebung-termin2 .schritte [data-geh="5"]').click();
    assert.equal(await page.locator('#ueb-bericht2-knopf', { hasText: 'Übungs-Prüfbericht 2 herunterladen' }).isDisabled(), true, 'ohne Übung kein Bericht 2');
    await page.locator('#uebung-termin2 .schritte [data-geh="4"]').click();
    for (const cb of await page.locator('#uebung-termin2 .schritt.aktiv .check input').all()) await cb.check();
    assert.match(await page.locator('#uebung-termin2 .schritte button').nth(3).innerText(), /✓/);
    assert.deepEqual(Object.keys(JSON.parse(await page.evaluate(() => localStorage.getItem('aidkit-uebung-termin2-haken')))).sort(), ['uz4a', 'uz4b', 'uz4c', 'uz4d']);
    assert.deepEqual(Object.keys(JSON.parse(await page.evaluate(() => localStorage.getItem('aidkit-uebung-beleg-haken')))).sort(), ['ub3a', 'ub3b', 'ub3c', 'ub3d'], 'Haken der BelegKit-Übung unberührt');
    const rot = await page.locator('#uebung-termin2 .ueb-rot').allInnerTexts();
    assert.ok(rot.some(t => /nie ins Eurofins-Portal/.test(t)) && rot.some(t => /nie in MOS'aik einfügen/.test(t)), 'rote Kästen: Eurofins-Portal und MOS\'aik');
    await page.goto(base + '#uebung'); await page.locator('#uebung .schritte [data-geh="10"]').click();
    assert.equal(await page.locator('#uebung .schritt.aktiv a[href="#uebung-termin2"]').count(), 1, 'Kernweg Schritt 10 verweist');
    await page.goto(base + '#uebung-beleg'); await page.locator('#uebung-beleg .schritte [data-geh="6"]').click();
    assert.equal(await page.locator('#uebung-beleg .schritt.aktiv a[href="#uebung-termin2"]').count(), 1, 'BelegKit-Übung Schritt 6 verweist');
    await page.goto(base + '#start'); assert.ok(await page.locator('#start a[href="#uebung-termin2"]').count() >= 1, 'Startseite verweist');
    await page.setViewportSize({ width: 390, height: 800 });
    for (let n = 1; n <= 11; n++){ await page.goto(base + '#uebung-termin2'); await page.locator(`#uebung-termin2 .schritte [data-geh="${n}"]`).click(); await page.waitForTimeout(50);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Zweiter Ortstermin Schritt ${n}: kein waagerechtes Scrollen bei 390 px`); }
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(base + '#uebung-termin2');
    await page.evaluate(() => { document.body.dataset.druck = '1'; document.getElementById('uebung-termin2').classList.add('druckziel'); }); await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#uebung').isVisible(), false, 'Druck: nur das Kapitel');
    assert.equal(await page.locator('#uebung-termin2 .schritt:visible').count(), 11, 'Druck: alle elf Schritte');
    assert.equal(await page.locator('#ueb-termin2-projekt').isVisible(), false, 'Druck: ohne Projektzeile');
    await page.emulateMedia({ media: 'screen' }); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    // Rückmeldung: Links auf der Startseite und im Brandschaden-Ablauf, Programm + Version vorbelegt, eigenes Fenster
    await page.goto(base + '#start');
    const rm = await page.locator('a.rueckmeldung').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel]));
    const ver = (await page.locator('#version').innerText()).replace(/^v/, '');
    assert.equal(rm.length, 2);
    for (const [href, target, rel] of rm) { assert.equal(href, `../rueckmeldung/?app=handbuch&version=${ver}`); assert.equal(target, 'rueckmeldung'); assert.equal(rel, 'noopener'); }

    assert.deepEqual(errors, []);
    console.log(`OK ${name}: Kapitel, ID-Baukasten, Prüfung, Raumsuche, Bohrkern-Ablauf, Brandschaden, Lernen durch Machen, Abrechnung mit BelegKit, Zweiter Ortstermin, Checkliste Ortstermin, Aufbau Gutachten, 390 px`);
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });

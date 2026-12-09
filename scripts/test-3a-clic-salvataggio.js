/*
 * Test — 3a: clic persi e salvataggio automatico (khub_mvp.html).
 *
 * Parte A (Node, funzioni reali estratte dalla pagina): coda di salvataggio per
 * Ricetta, modifiche non salvate, errori, finestra della validazione,
 * salvataggi ridondanti, «Salvato» solo dopo conferma.
 *
 * Parte B (browser Chromium reale): pagina reale + server reale (api/chat.js)
 * della demo locale con il finto database in memoria e dati sintetici
 * (demo/direzione-3/server.js). Mai Supabase, nessuna rete esterna, nessuna
 * AI: il Consulto viene intercettato prima di partire e i salvataggi possono
 * essere rallentati o fatti fallire dal test.
 *
 * Sul codice precedente (main 39d9869) falliscono: A0-A8 (coda e stato non
 * esistono), B1, B2 (clic perso), B3 (ridisegno non rimandato), B4 («Salvato»
 * prima della conferma), B5 (salvataggi sovrapposti), B6 (errore non
 * riconoscibile), B7 (nessuna richiesta di conferma alla chiusura), B9 (campo
 * attivo non salvato con la pagina nascosta). B8 e' un controllo di
 * conservazione: la navigazione salvava gia'.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const net = require('net');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'khub_mvp.html'), 'utf8');
let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log('  ok - ' + name); }
  catch (e) { failed++; console.log('  FAIL - ' + name + '\n    ' + String(e && e.stack || e).split('\n').slice(0, 8).join('\n    ')); }
}
function extract(marker) {
  const start = html.indexOf(marker);
  if (start === -1) throw new Error('marker non trovato: ' + marker);
  const b = html.indexOf('{', start);
  let d = 0;
  for (let i = b; i < html.length; i++) {
    if (html[i] === '{') d++;
    else if (html[i] === '}') { d--; if (d === 0) return html.slice(start, i + 1); }
  }
  throw new Error('graffe non bilanciate: ' + marker);
}
const attesa = ms => new Promise(r => setTimeout(r, ms));

// ── Parte A: sandbox con le funzioni reali ─────────────────────────────
const FUNZIONI = ['function autosave(id)', 'function programmaSalvataggio(id,ms)', 'function statoSalvataggio(id)',
  'function ricettaNonSalvata(id)', 'function ciSonoModificheNonSalvate()', 'function salvaInCoda(recipe)',
  'function avviaSalvataggio(id,recipe)', 'function aggiornaIndicatoreSalvataggio(appenaSalvato)', 'function riprovaSalvataggi()',
  'function upRec(id,fn)', 'function R(id)'];
function client() {
  const log = { invii: [], inCorso: 0, maxInCorso: 0, salvato: 0, attese: [] };
  // Invio simulato: ogni invio resta in attesa finche' il test non lo chiude con un esito.
  const invia = recipe => new Promise(ok => {
    log.inCorso++; log.maxInCorso = Math.max(log.maxInCorso, log.inCorso);
    log.invii.push(JSON.parse(JSON.stringify(recipe)));
    log.attese.push(esito => { log.inCorso--; ok(esito); });
  });
  const el = { classList: { s: new Set(), add(...c) { c.forEach(x => this.s.add(x)); }, remove(...c) { c.forEach(x => this.s.delete(x)); }, contains(c) { return this.s.has(c); } },
    innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, onclick: null };
  const c = new Function('invia', 'log', 'el', `
    'use strict';
    const S={recipes:[{id:'r1',name:'A',v:0},{id:'r2',name:'B',v:0}]};
    let _saveTimer={},_saveLocked=false,_saveIndicatorTimer=null;
    const document={getElementById:()=>el};
    function render(){}
    function showSaveIndicator(){log.salvato++;}
    const _statoSalvataggio={};
    ${FUNZIONI.map(extract).join('\n')}
    const _inviaSalvataggio=invia;
    let saveToSupabase=salvaInCoda;
    return {S, R, upRec, autosave, salva:r=>saveToSupabase(r), stato:id=>_statoSalvataggio[id], ciSonoModificheNonSalvate, riprovaSalvataggi,
      blocca:v=>{_saveLocked=v;}, timer:id=>_saveTimer[id]};
  `)(invia, log, el);
  c.log = log; c.el = el;
  c.chiudi = async (esito = true) => { await attesa(0); const f = log.attese.shift(); assert.ok(f, 'nessun invio in attesa'); f(esito); await attesa(0); await attesa(0); };
  c.modifica = (id, v) => c.upRec(id, r => ({ ...r, v }));
  return c;
}

(async () => {
  console.log('3a — Parte A: coda di salvataggio e modifiche non salvate (funzioni reali)');

  await test('A0. l\'invio vero e proprio (saveToSupabase) resta invariato e tutti i chiamanti passano dalla coda', () => {
    assert.ok(html.includes('const _inviaSalvataggio=saveToSupabase;\nsaveToSupabase=salvaInCoda;'), 'coda collegata');
    assert.ok(/\nasync function saveToSupabase\(recipe\)\{/.test(html), 'saveToSupabase presente');
  });

  await test('A1. un solo salvataggio alla volta per Ricetta; le richieste arrivate nel frattempo diventano UN solo invio, con lo stato piu\' recente', async () => {
    const c = client();
    const p1 = c.salva(c.R('r1'));
    await attesa(0);
    c.modifica('r1', 1); const p2 = c.salva(c.R('r1'));
    c.modifica('r1', 2); const p3 = c.salva(c.R('r1'));
    await attesa(0);
    assert.strictEqual(c.log.invii.length, 1, 'nessun secondo invio mentre il primo e\' in corso');
    await c.chiudi(true);
    assert.strictEqual(c.log.invii.length, 2, 'un solo invio successivo');
    assert.strictEqual(c.log.invii[1].v, 2, 'con lo stato piu\' recente');
    await c.chiudi(true);
    assert.deepStrictEqual(await Promise.all([p1, p2, p3]), [true, true, true]);
    assert.strictEqual(c.log.maxInCorso, 1, 'mai due invii contemporanei');
    assert.strictEqual(c.ciSonoModificheNonSalvate(), false);
  });

  await test('A2. Ricette diverse non si attendono a vicenda', async () => {
    const c = client();
    c.salva(c.R('r1')); c.salva(c.R('r2')); await attesa(0);
    assert.strictEqual(c.log.invii.length, 2);
    await c.chiudi(true); await c.chiudi(true);
  });

  await test('A3. modifica durante un salvataggio: resta «non salvata» finche\' un salvataggio successivo non la conferma', async () => {
    const c = client();
    c.modifica('r1', 1); // salvataggio automatico in attesa (1,5 s)
    assert.strictEqual(c.ciSonoModificheNonSalvate(), true, 'modifica non ancora salvata');
    c.salva(c.R('r1')); await attesa(0);
    assert.ok(!c.timer('r1'), 'il salvataggio automatico in attesa non serve piu\': l\'invio contiene gia\' la modifica');
    c.modifica('r1', 2);
    await c.chiudi(true);
    assert.strictEqual(c.ciSonoModificheNonSalvate(), true, 'la seconda modifica non e\' coperta dal primo invio');
    assert.strictEqual(c.log.salvato, 0, '«Salvato» non mostrato con modifiche ancora da salvare');
    await attesa(1600); // salvataggio automatico reale
    assert.strictEqual(c.log.invii.length, 2);
    await c.chiudi(true);
    assert.strictEqual(c.ciSonoModificheNonSalvate(), false);
    assert.strictEqual(c.log.salvato, 1, '«Salvato» solo dopo la conferma dell\'ultimo invio');
  });

  await test('A4. salvataggio non riuscito: le modifiche restano riconoscibili come non salvate, «Non salvato · Riprova», nuovo tentativo con successo', async () => {
    const c = client();
    c.modifica('r1', 7); c.salva(c.R('r1'));
    await c.chiudi(false);
    assert.strictEqual(c.ciSonoModificheNonSalvate(), true);
    assert.strictEqual(c.stato('r1').errore, true);
    assert.strictEqual(c.log.salvato, 0, 'mai «Salvato» dopo un errore');
    assert.ok(c.el.classList.contains('errore') && /Non salvato/.test(c.el.innerHTML), 'indicatore di errore persistente');
    assert.strictEqual(c.R('r1').v, 7, 'la modifica resta nella pagina');
    c.el.onclick(); // tocco sull'indicatore
    await attesa(0);
    assert.strictEqual(c.log.invii.length, 2, 'nuovo tentativo');
    assert.strictEqual(c.log.invii[1].v, 7);
    await c.chiudi(true);
    assert.strictEqual(c.ciSonoModificheNonSalvate(), false);
    assert.ok(!c.el.classList.contains('errore'), 'indicatore di errore tolto');
    assert.strictEqual(c.log.salvato, 1);
  });

  await test('A5. eccezione nell\'invio (rete assente): salvataggio non riuscito, la Ricetta resta non salvata e la coda non si blocca', async () => {
    let lancia = true;
    const x = new Function('invia', `'use strict';const S={recipes:[{id:'r1'}]};let _saveTimer={},_saveLocked=false,_saveIndicatorTimer=null;
      const document={getElementById:()=>null}; function render(){} function showSaveIndicator(){} const _statoSalvataggio={};
      ${FUNZIONI.map(extract).join('\n')}
      const _inviaSalvataggio=invia; let saveToSupabase=salvaInCoda; return {R, salva:r=>saveToSupabase(r), ciSonoModificheNonSalvate};`)(() => { if (lancia) throw new Error('rete'); return Promise.resolve(true); });
    assert.strictEqual(await x.salva(x.R('r1')), false);
    assert.strictEqual(x.ciSonoModificheNonSalvate(), true);
    lancia = false;
    assert.strictEqual(await x.salva(x.R('r1')), true, 'il salvataggio successivo parte e riesce');
    assert.strictEqual(x.ciSonoModificheNonSalvate(), false);
  });

  await test('A6. finestra della validazione (_saveLocked): la modifica non viene scartata e si salva appena la validazione finisce', async () => {
    const c = client();
    c.blocca(true);
    c.modifica('r1', 5);
    await attesa(1700);
    assert.strictEqual(c.log.invii.length, 0, 'nessun salvataggio durante la validazione');
    assert.strictEqual(c.ciSonoModificheNonSalvate(), true, 'modifica riconosciuta come non salvata');
    c.blocca(false);
    await attesa(600);
    assert.strictEqual(c.log.invii.length, 1, 'salvata dopo la validazione (prima veniva scartata)');
    assert.strictEqual(c.log.invii[0].v, 5);
    await c.chiudi(true);
    assert.strictEqual(c.ciSonoModificheNonSalvate(), false);
  });

  await test('A7. salvataggio esplicito dopo una modifica (come il Consulto): un solo invio, il salvataggio automatico non viene ripetuto', async () => {
    const c = client();
    c.modifica('r1', 9); // upLab/upRec: salvataggio automatico programmato
    c.salva(c.R('r1')); // salvataggio esplicito
    await attesa(0); await c.chiudi(true);
    await attesa(1700);
    assert.strictEqual(c.log.invii.length, 1, 'nessun secondo invio identico');
    assert.strictEqual(c.ciSonoModificheNonSalvate(), false);
  });

  await test('A8. Ricetta eliminata dalla pagina: non risulta «non salvata» e non viene reinviata', async () => {
    const c = client();
    c.modifica('r2', 1);
    c.S.recipes = c.S.recipes.filter(r => r.id !== 'r2');
    assert.strictEqual(c.ciSonoModificheNonSalvate(), false);
    await attesa(1700);
    assert.strictEqual(c.log.invii.length, 0);
  });

  // ── Parte B: browser reale ───────────────────────────────────────────
  console.log('\n3a — Parte B: browser (demo locale, dati sintetici, nessuna AI)');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('  Playwright non disponibile: parte B non eseguita'); failed++; return fine(); }
  const porta = await new Promise(ok => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const srv = spawn(process.execPath, [path.join(ROOT, 'demo/direzione-3/server.js'), String(porta)], { stdio: ['ignore', 'pipe', 'pipe'] });
  let uscita = '';
  srv.stdout.on('data', d => { uscita += d; }); srv.stderr.on('data', d => { uscita += d; });
  const t0 = Date.now();
  while (!uscita.includes('Apri nel browser')) { if (Date.now() - t0 > 15000) throw new Error('demo non avviata: ' + uscita); await attesa(100); }
  const browser = await chromium.launch();
  const URL = 'http://localhost:' + porta + '/khub_mvp.html?ui=d3';
  const ESTERNI = /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr/;

  // Pagina sul LAB di una Ricetta sintetica; salvataggi osservati (e, se richiesto, rallentati o rifiutati).
  async function apri(opzioni = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opzioni.contesto || {}));
    const page = await ctx.newPage();
    const salv = { richieste: 0, inCorso: 0, max: 0, ritardo: 0, fallisci: false, corpi: [] };
    await page.route(u => ESTERNI.test(String(u)), r => r.abort());
    await page.route('**/api/chat', async route => {
      let corpo = null; try { corpo = JSON.parse(route.request().postData() || 'null'); } catch (e) { /* no */ }
      if (corpo && corpo.mode) { await route.fulfill({ status: 500, body: '{}' }); throw new Error('chiamata AI non attesa'); }
      if (!corpo || corpo.supabaseAction !== 'save') return route.continue();
      salv.richieste++; salv.inCorso++; salv.max = Math.max(salv.max, salv.inCorso); salv.corpi.push(corpo);
      try {
        if (salv.ritardo) await attesa(salv.ritardo);
        if (salv.fallisci) await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'simulato' }) });
        else await route.continue();
      } finally { salv.inCorso--; }
    });
    await page.goto(URL);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.recipes && S.recipes.some(r => r.name === 'Risotto agli asparagi'));
    await page.evaluate(() => {
      const r = S.recipes.find(x => x.name === 'Risotto agli asparagi');
      S.selectedId = r.id; S.view = 'recipe'; S.mode = 'lab';
      ensureLabSectionsOpen(r, curLab(r)); Object.keys(S.labSectionsOpen[r.id]).forEach(k => { S.labSectionsOpen[r.id][k] = true; });
      render();
      window.__consulti = 0; runM1 = function () { window.__consulti++; }; // nessuna AI: si conta soltanto il clic
      window.__aggiungi = 0; const orig = addIngredient; addIngredient = function () { window.__aggiungi++; return orig.apply(this, arguments); };
    });
    return { ctx, page, salv };
  }
  const nomeIngrediente = p => p.locator('input[onchange^="onIngName"]').first();
  const pulsanteConsulto = p => p.locator('button[onclick^="runM1"]').first();
  const valore = p => p.evaluate(() => curLab(S.recipes.find(x => x.name === 'Risotto agli asparagi')).ingredients[0].name);

  try {
    await test('B1. mouse: modifica di un campo e clic immediato su «Consulto» o su «Aggiungi» -> il clic funziona e la modifica e\' registrata', async () => {
      const { ctx, page } = await apri();
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso Carnaroli B1');
      await pulsanteConsulto(page).click();
      assert.strictEqual(await page.evaluate(() => window.__consulti), 1, 'Consulto avviato al primo clic');
      assert.strictEqual(await valore(page), 'Riso Carnaroli B1', 'modifica registrata prima del Consulto');
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B1 bis');
      await page.locator('button[onclick^="addIngredient"]').first().click();
      assert.strictEqual(await page.evaluate(() => window.__aggiungi), 1, '«Aggiungi» al primo clic');
      await attesa(100);
      assert.ok(await page.locator('input[value="Riso B1 bis"]').count() >= 1, 'pagina ridisegnata con il valore nuovo');
      await ctx.close();
    });

    await test('B2. touch (telefono): modifica di un campo e tocco immediato su «Aggiungi» o su un\'altra sezione del LAB -> il tocco funziona', async () => {
      const { ctx, page } = await apri({ contesto: { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } } });
      // Sul telefono il LAB mostra una sezione alla volta (Ingredienti): si usano gli elementi visibili.
      const campo = page.locator('input[onchange^="onIngName"]:visible').first();
      const nomi = () => page.evaluate(() => curLab(S.recipes.find(x => x.name === 'Risotto agli asparagi')).ingredients.map(i => i.name));
      await campo.scrollIntoViewIfNeeded(); await campo.tap(); await campo.fill('Riso tocco B2');
      const agg = page.locator('button[onclick^="addIngredient"]:visible').first(); await agg.scrollIntoViewIfNeeded(); await agg.tap();
      await attesa(150);
      assert.strictEqual(await page.evaluate(() => window.__aggiungi), 1, '«Aggiungi» al primo tocco');
      assert.ok((await nomi()).includes('Riso tocco B2'), 'modifica registrata');
      await campo.scrollIntoViewIfNeeded(); await campo.tap(); await campo.fill('Riso tocco B2 bis');
      const tab = page.locator('[onclick^="d3SetLabTab"]:visible').filter({ hasNotText: 'Ingredienti' }).first();
      const codice = await tab.getAttribute('onclick');
      await tab.scrollIntoViewIfNeeded(); await tab.tap();
      await attesa(150);
      const atteso = (codice.match(/d3SetLabTab\('([^']+)'/) || [])[1];
      assert.ok(atteso, 'sezione: ' + codice);
      assert.strictEqual(await page.evaluate(() => S.d3LabTab), atteso, 'cambio di sezione al primo tocco');
      assert.ok((await nomi()).includes('Riso tocco B2 bis'), 'modifica registrata');
      await ctx.close();
    });

    await test('B3. clic annullato (premuto sul pulsante, trascinato fuori, rilasciato) e tocco annullato: nessuna azione, la pagina si ridisegna comunque', async () => {
      const { ctx, page } = await apri();
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B3');
      const box = await pulsanteConsulto(page).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
      await page.mouse.move(box.x - 300, box.y + 200, { steps: 5 }); await page.mouse.up();
      await attesa(600);
      assert.strictEqual(await page.evaluate(() => window.__consulti), 0, 'nessun Consulto');
      assert.ok(await page.locator('input[value="Riso B3"]').count() >= 1, 'ridisegno avvenuto dopo il rilascio');
      // Tocco annullato (es. inizio di uno scorrimento): ridisegno immediato.
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B3 bis');
      const rimandato = await page.evaluate(() => {
        const b = document.querySelector('button[onclick^="runM1"]');
        b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true, pointerType: 'touch' }));
        document.activeElement.blur(); // il campo perde il focus mentre il dito e' appoggiato
        const durante = !!document.querySelector('input[value="Riso B3 bis"]');
        b.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, isPrimary: true, pointerType: 'touch' }));
        return { durante, dopo: !!document.querySelector('input[value="Riso B3 bis"]') };
      });
      assert.deepStrictEqual(rimandato, { durante: false, dopo: true }, 'ridisegno rimandato durante la pressione e fatto all\'annullamento');
      assert.strictEqual(await valore(page), 'Riso B3 bis');
      await ctx.close();
    });

    await test('B4. «Salvato» compare solo dopo la conferma del server (salvataggio lento)', async () => {
      const { ctx, page, salv } = await apri();
      salv.ritardo = 3000; // salvataggio confermato circa 4,5 s dopo la modifica
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B4'); await page.keyboard.press('Tab');
      await attesa(3600); // prima: «Salvato» 1,6 s dopo l'avvio del salvataggio (3,1 s), confermato o no
      assert.strictEqual(salv.richieste, 1, 'salvataggio partito');
      assert.strictEqual(await page.evaluate(() => document.getElementById('save-indicator').classList.contains('visible')), false, 'nessun «Salvato» prima della conferma');
      await page.waitForFunction(() => document.getElementById('save-indicator').classList.contains('visible') && /Salvato/.test(document.getElementById('save-indicator').textContent), null, { timeout: 5000 });
      assert.strictEqual(await page.evaluate(() => ciSonoModificheNonSalvate()), false);
      await ctx.close();
    });

    await test('B5. modifiche durante un salvataggio lento: mai due salvataggi contemporanei; nel database resta l\'ultima versione', async () => {
      const { ctx, page, salv } = await apri();
      salv.ritardo = 2500; // piu' lungo dell'intervallo fra due modifiche
      for (const n of ['Riso B5 uno', 'Riso B5 due', 'Riso B5 tre']) {
        await nomeIngrediente(page).click(); await nomeIngrediente(page).fill(n); await page.keyboard.press('Tab');
        await attesa(1700);
      }
      await attesa(6000);
      assert.strictEqual(salv.inCorso, 0, 'salvataggi conclusi');
      assert.strictEqual(salv.max, 1, 'un solo salvataggio alla volta');
      const ultimo = salv.corpi[salv.corpi.length - 1];
      assert.ok(JSON.stringify(ultimo).includes('Riso B5 tre'), 'ultimo invio con l\'ultima versione');
      // Nuovo caricamento: il database contiene l'ultima versione.
      await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined' && S.recipes && S.recipes.length > 0);
      assert.strictEqual(await valore(page), 'Riso B5 tre');
      await ctx.close();
    });

    await test('B6. salvataggio rifiutato dal server: «Non salvato · Riprova» resta visibile, la modifica resta nella pagina; il tocco riprova e salva', async () => {
      const { ctx, page, salv } = await apri();
      salv.fallisci = true;
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B6'); await page.keyboard.press('Tab');
      await page.waitForFunction(() => document.getElementById('save-indicator').classList.contains('errore'), null, { timeout: 5000 });
      await attesa(2500); // l'indicatore non sparisce da solo
      const ind = await page.evaluate(() => { const e = document.getElementById('save-indicator'); return { errore: e.classList.contains('errore'), testo: e.textContent.trim() }; });
      assert.deepStrictEqual(ind, { errore: true, testo: 'Non salvato · Riprova' });
      assert.strictEqual(await valore(page), 'Riso B6', 'modifica ancora nella pagina');
      salv.fallisci = false;
      await page.locator('#save-indicator').click();
      await page.waitForFunction(() => !ciSonoModificheNonSalvate(), null, { timeout: 5000 });
      assert.strictEqual(await page.evaluate(() => document.getElementById('save-indicator').classList.contains('errore')), false);
      await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined' && S.recipes && S.recipes.length > 0);
      assert.strictEqual(await valore(page), 'Riso B6', 'salvata nel database dopo il nuovo tentativo');
      await ctx.close();
    });

    await test('B7. ricaricamento subito dopo una modifica (campo ancora attivo): il browser chiede conferma; restando sulla pagina la modifica viene salvata', async () => {
      const { ctx, page, salv } = await apri();
      salv.ritardo = 300;
      const dialoghi = [];
      page.on('dialog', d => { dialoghi.push(d.type()); d.dismiss().catch(() => {}); }); // lo chef annulla: resta sulla pagina
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B7'); // senza uscire dal campo
      page.evaluate(() => location.reload()).catch(() => {});
      await attesa(800);
      assert.deepStrictEqual(dialoghi, ['beforeunload'], 'richiesta di conferma del browser');
      assert.strictEqual(salv.richieste, 1, 'salvataggio avviato subito, senza attendere 1,5 s');
      await page.waitForFunction(() => !ciSonoModificheNonSalvate(), null, { timeout: 5000 });
      // Ora il ricaricamento non chiede nulla e la modifica e' nel database.
      await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined' && S.recipes && S.recipes.length > 0);
      assert.strictEqual(await valore(page), 'Riso B7');
      assert.deepStrictEqual(dialoghi, ['beforeunload'], 'nessuna richiesta senza modifiche in sospeso');
      await ctx.close();
    });

    await test('B8. navigazione subito dopo una modifica (altra schermata): la modifica viene salvata', async () => {
      const { ctx, page } = await apri();
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B8'); await page.keyboard.press('Tab');
      await page.evaluate(() => { S.view = 'home'; render(); });
      await attesa(2500); // controllo di conservazione: gia' vero prima di 3a
      await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined' && S.recipes && S.recipes.length > 0);
      assert.strictEqual(await valore(page), 'Riso B8');
      await ctx.close();
    });

    await test('B9. pagina nascosta (app in secondo piano sul telefono) con il campo attivo: modifica registrata e salvataggio avviato subito', async () => {
      const { ctx, page, salv } = await apri();
      await nomeIngrediente(page).click(); await nomeIngrediente(page).fill('Riso B9');
      await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
      await attesa(300);
      assert.strictEqual(salv.richieste, 1, 'salvataggio avviato subito');
      assert.strictEqual(await valore(page), 'Riso B9');
      await page.waitForFunction(() => !ciSonoModificheNonSalvate(), null, { timeout: 5000 });
      await ctx.close();
    });
  } finally {
    await browser.close();
    srv.kill();
  }
  fine();
})().catch(e => { console.error(e); process.exit(1); });

function fine() {
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}

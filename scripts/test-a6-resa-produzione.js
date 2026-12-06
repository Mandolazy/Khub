/*
 * Test — A6 (resa e porzioni): R1, R2, R3.
 *
 * Codice REALE estratto da khub_mvp.html (con la chiusura automatica delle
 * dipendenze) e da api/chat.js. Solo dati sintetici, nessuna rete, nessun
 * Supabase, nessuna chiamata AI.
 *
 * Questo test fallisce sul codice precedente ad A6: per verificarlo,
 *   KHUB_HTML=<file> KHUB_API=<file> node scripts/test-a6-resa-produzione.js
 * con le versioni di main estratte da git (git show origin/main:khub_mvp.html).
 *
 * R2 — obiettivo di Produzione e motore:
 *   «Come da ricetta» = fattore esattamente 1 (con o senza resa valida); la resa
 *   adottata in peso e' anche il riferimento del risultato atteso; volume con
 *   volume, peso con peso, pezzi con la stessa unita' (mai conversioni fra
 *   grandezze); il peso teorico resta teorico; snapshot retrocompatibile con
 *   richiesta e riferimento; Storico con obiettivo e resa riportata alla
 *   formulazione originale (solo informazione).
 * R1 — letture: la resa della ricetta al posto del vecchio Obiettivo.
 * R3 — importazione: porzioni e peso della fonte conservati nella nota della
 *   Bozza, mai salvati come Obiettivo; la resa arriva al contesto AI.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(process.env.KHUB_HTML || path.join(ROOT, 'khub_mvp.html'), 'utf8');
const apiSrc = fs.readFileSync(process.env.KHUB_API || path.join(ROOT, 'api/chat.js'), 'utf8');
let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok - ' + name); passed++; }
  catch (e) { console.log('  FAIL - ' + name); console.log('    ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n    ') : e)); failed++; }
}

function extractFunction(marker) {
  const start = html.indexOf(marker);
  if (start === -1) throw new Error('marker non trovato: ' + marker);
  const braceStart = html.indexOf('{', start + marker.length - 1);
  let depth = 0;
  for (let i = braceStart; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  throw new Error('graffe non bilanciate: ' + marker);
}
// Chiusura delle dipendenze: funzioni e costanti di primo livello richiamate
// dal codice estratto (stesso criterio di test-preview-direzione-3.js).
const SIMULATE = new Set(['render', 'autosave', 'toast']);
function withDependencies(src) {
  const all = {}; let m; const re = /^(async )?function ([A-Za-z0-9_$]+)\(/gm;
  while ((m = re.exec(html))) if (!(m[2] in all)) all[m[2]] = m[0].replace(/\($/, '(') + html.slice(m.index + m[0].length, html.indexOf(')', m.index) + 1);
  const presenti = n => new RegExp('function ' + n.replace(/\$/g, '\\$') + '\\(').test(src);
  const costanti = {}; const rc = /^(?:const|var|let) ([A-Za-z0-9_$]+)\s*=/gm;
  while ((m = rc.exec(html))) if (m[1] !== 'S' && !(m[1] in costanti)) {
    let d = 0, i = m.index, q = null;
    for (; i < html.length; i++) { const ch = html[i]; if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; } if (ch === "'" || ch === '"' || ch === '`') q = ch; else if ('{[('.includes(ch)) d++; else if ('}])'.includes(ch)) d--; else if (ch === ';' && d === 0) break; }
    costanti[m[1]] = html.slice(m.index, i + 1).replace(/^(const|let) /, 'var ');
  }
  const dichiarata = n => new RegExp('(^|[\\s;])(var|const|let) ' + n.replace(/\$/g, '\\$') + '\\s*=', 'm').test(src);
  for (let giro = 0; giro < 60; giro++) {
    const mancanti = Object.keys(all).filter(n => !SIMULATE.has(n) && !presenti(n) && new RegExp('\\b' + n.replace(/\$/g, '\\$') + '\\(').test(src));
    const cm = Object.keys(costanti).filter(n => !dichiarata(n) && !presenti(n) && new RegExp('\\b' + n.replace(/\$/g, '\\$') + '\\b').test(src));
    if (!mancanti.length && !cm.length) return src;
    src += '\n' + mancanti.map(n => extractFunction(all[n])).join('\n') + '\n' + cm.map(n => costanti[n]).join('\n');
  }
  throw new Error('dipendenze non chiuse');
}

const RADICI = ['computeSessionScaling', 'buildSessionSnapshotV1', 'risolviTargetProduzione', 'preparedInputConTarget', 'statoTargetIniziale',
  'obiettivoSessioneLabel', 'riferimentoSessioneLabel', 'buildHistoryRecord', 'renderHistoryCard', 'resaRicettaTesto', 'importPorzioniNota', 'resaPerAi',
  'renderProdRecipe', 'exportPDF', 'computeQuickCalc', 'buildPreparedInputDaRicettaAttiva'];
let api = null, caricamento = null;
try {
  const src = withDependencies(RADICI.map(n => extractFunction('function ' + n + '(')).join('\n'));
  const printed = [];
  api = new Function('window', 'document', `
    var S={recipes:[],productionSessions:[],unitWeights:{},unitWeightFacts:{},productionConversionFacts:{},variantFamilies:{},families:[],mode:'produzione',view:'recipe',
      selectedVariantId:null,labSectionsOpen:{},quickCalc:null,produzioneIntervalli:{},activeYieldEdit:null};
    function render(){} function autosave(){} function toast(){}
    ${src}
    return {S, ${RADICI.join(', ')}};
  `)({ open: () => ({ document: { write: h => printed.push(h), close() {} }, focus() {}, print() {} }) }, { getElementById: () => null, querySelectorAll: () => [] });
  api.printed = printed;
} catch (e) { caricamento = e; }
const A = () => { if (!api) throw caricamento; return api; };

// Ricetta sintetica: 500 g + 250 g, resa a crudo 100% -> peso finito teorico 750 g.
const ing = (id, name, qty, unit) => ({ id, name, qty, unit, estimatedYieldPct: 100 });
function ricetta(resa) {
  const vv = { id: 'vA', name: 'Classica', active: true, status: 'validated', validatedAt: '09/10/2026', portionsCount: 4, gramsPerPortion: 200,
    ingredients: [ing('i1', 'Farina', 500, 'g'), ing('i2', 'Burro', 250, 'g')], steps: ['Impastare'], stepsV2: [], ...(resa || {}) };
  return { recipe: { id: 'rA', name: 'Bignè TEST', category: 'Dolci', parentRecipeId: null, labVersions: [], validatedVariants: [vv] }, vv };
}
const resa = (qty, unit) => ({ declaredYieldQty: qty, declaredYieldUnit: unit });
// Sessione come la crea l'app: obiettivo risolto -> input del motore -> calcolo -> snapshot.
function produci(resaV, stato) {
  const { recipe, vv } = ricetta(resaV);
  const t = A().risolviTargetProduzione(vv, stato);
  assert.ok(t && t.ok, 'obiettivo valido: ' + JSON.stringify(t));
  const input = A().preparedInputConTarget(recipe, vv, t);
  const computed = A().computeSessionScaling(input);
  const snap = A().buildSessionSnapshotV1(input, computed);
  return { recipe, vv, t, input, computed, snap };
}
const qty = (c, id) => c.ingredients.find(i => i.itemKey === id);

(async () => {
  console.log('A6 — R2: obiettivo di Produzione e motore');

  await test('M1. «Come da ricetta»: fattore ESATTAMENTE 1 senza resa, con resa in pezzi, con resa non valida, con resa in volume e in peso; quantita\' identiche alla ricetta', async () => {
    for (const r of [null, resa(30, 'bignè'), resa(30, 'oz'), resa(2, 'l'), resa(4.5, 'kg'), resa(0.75, 'kg'), resa(1234.5678, 'g')]) {
      const k = JSON.stringify(r);
      const { computed, snap } = produci(r, { modo: 'ricetta' });
      assert.ok(Object.is(computed.scaleFactor, 1), k + ': fattore ' + computed.scaleFactor);
      assert.ok(Object.is(snap.target.scaleFactor, 1), k);
      for (const id of ['i1', 'i2']) assert.strictEqual(qty(computed, id).operativeQty, qty(computed, id).baseQty, k + ' ' + id);
      assert.strictEqual(qty(computed, 'i1').operativeQty, 500);
      assert.strictEqual(computed.baseExpectedFinishedTotal, 750, k + ': peso teorico invariato');
    }
  });

  await test('M2. «Come da ricetta» con resa in peso: il risultato atteso e\' la resa adottata (4,5 kg -> 4500 g), il peso teorico resta 750 g', async () => {
    const { computed, snap } = produci(resa(4.5, 'kg'), { modo: 'ricetta' });
    assert.strictEqual(computed.targetFinishedTotal, 4500);
    assert.strictEqual(computed.baseExpectedFinishedTotal, 750);
    assert.deepStrictEqual(snap.target.richiesta, { modo: 'ricetta', qty: 4.5, unit: 'kg' });
    assert.deepStrictEqual(snap.target.riferimento, { tipo: 'resa_dichiarata', qty: 4.5, unit: 'kg' });
    const senza = produci(null, { modo: 'ricetta' });
    assert.strictEqual(senza.computed.targetFinishedTotal, 750, 'senza resa: riferimento = peso finito teorico');
    assert.deepStrictEqual(senza.snap.target.riferimento, { tipo: 'peso_teorico', qty: 750, unit: 'g' });
  });

  await test('M3. stessa grandezza: 2 l -> 6 l = 3; 2 l -> 500 ml = 0,25; 30 -> 60 bignè = 2; 4,5 kg -> 9 kg = 2 con atteso 9000 g; 500 g -> 1,5 kg = 3', async () => {
    const casi = [
      [resa(2, 'l'), { modo: 'resa', resaQty: '6', resaUnit: 'l' }, 3, 2250],
      [resa(2, 'l'), { modo: 'resa', resaQty: '500', resaUnit: 'ml' }, 0.25, 187.5],
      [resa(30, 'bignè'), { modo: 'resa', resaQty: '60' }, 2, 1500],
      [resa(4.5, 'kg'), { modo: 'resa', resaQty: '9', resaUnit: 'kg' }, 2, 9000],
      [resa(4.5, 'kg'), { modo: 'peso', pesoQty: '9', pesoUnit: 'kg' }, 2, 9000],
      [resa(500, 'g'), { modo: 'resa', resaQty: '1,5', resaUnit: 'kg' }, 3, 1500],
    ];
    for (const [r, stato, f, atteso] of casi) {
      const k = JSON.stringify([r, stato]);
      const { computed } = produci(r, stato);
      assert.ok(Math.abs(computed.scaleFactor - f) < 1e-12, k + ': fattore ' + computed.scaleFactor);
      assert.ok(Math.abs(qty(computed, 'i1').operativeQty - 500 * f) < 1e-9, k + ': farina');
      assert.ok(Math.abs(computed.targetFinishedTotal - atteso) < 1e-9, k + ': atteso ' + computed.targetFinishedTotal);
      assert.strictEqual(computed.baseExpectedFinishedTotal, 750, k + ': peso teorico invariato');
    }
  });

  await test('M4. mai conversioni fra grandezze: volume<->peso e pezzi<->porzioni/unita\' diverse rifiutati; senza resa nessun obiettivo «resa»', async () => {
    const { vv: vL } = ricetta(resa(2, 'l'));
    assert.strictEqual(A().risolviTargetProduzione(vL, { modo: 'resa', resaQty: '2', resaUnit: 'kg' }).error, 'invalid_unit');
    const { vv: vK } = ricetta(resa(4.5, 'kg'));
    assert.strictEqual(A().risolviTargetProduzione(vK, { modo: 'resa', resaQty: '3', resaUnit: 'l' }).error, 'invalid_unit');
    const { vv: vB } = ricetta(resa(30, 'bignè'));
    const t = A().risolviTargetProduzione(vB, { modo: 'resa', resaQty: '60', resaUnit: 'porzioni' });
    assert.ok(t.ok && t.richiesta.unit === 'bignè', 'pezzi: sempre l\'unita\' della resa');
    const { vv: v0 } = ricetta(null);
    assert.strictEqual(A().risolviTargetProduzione(v0, { modo: 'resa', resaQty: '2' }).error, 'no_yield');
    // Peso con resa in volume: nessuna conversione, il riferimento e' il peso teorico.
    const p = produci(resa(2, 'l'), { modo: 'peso', pesoQty: '1,5', pesoUnit: 'kg' });
    assert.ok(Math.abs(p.computed.scaleFactor - 2) < 1e-12 && p.computed.targetFinishedTotal === 1500);
    assert.strictEqual(p.snap.target.riferimento.tipo, 'peso_teorico');
  });

  await test('M5. valori non validi rifiutati (nessuna sessione): quantita\' 0/negative/testo, porzioni o g mancanti; motore con scala non valida', async () => {
    const { vv } = ricetta(resa(2, 'l'));
    for (const s of [{ modo: 'resa', resaQty: '0' }, { modo: 'resa', resaQty: '-1' }, { modo: 'resa', resaQty: 'abc' }, { modo: 'peso', pesoQty: '' }])
      assert.strictEqual(A().risolviTargetProduzione(vv, s).error, 'invalid_qty', JSON.stringify(s));
    assert.strictEqual(A().risolviTargetProduzione(vv, { modo: 'porzioni', portions: '', gpp: '100' }).error, 'invalid_portions');
    assert.strictEqual(A().risolviTargetProduzione(vv, { modo: 'porzioni', portions: '4', gpp: '0' }).error, 'invalid_gpp');
    const base = A().preparedInputConTarget(ricetta(null).recipe, ricetta(null).vv, A().risolviTargetProduzione(ricetta(null).vv, { modo: 'ricetta' }));
    for (const scala of [{ target: 0, riferimento: 1 }, { target: 1, riferimento: -2 }, { target: 100, riferimento: null }, { target: 1, riferimento: 1, previstoGrammi: 0 }])
      assert.throws(() => A().computeSessionScaling({ ...base, scala }), /computeSessionScaling/, JSON.stringify(scala));
  });

  await test('M6. porzioni: senza resa in peso stesso calcolo di prima (porzioni x g sul peso teorico); con resa in peso il riferimento e\' la resa', async () => {
    const { recipe, vv } = ricetta(null);
    const t = A().risolviTargetProduzione(vv, { modo: 'porzioni', portions: '6', gpp: '250' });
    assert.strictEqual(t.scala, null, 'nessuna scala: percorso di prima');
    const vecchio = A().computeSessionScaling(A().preparedInputConTarget(recipe, vv, t));
    const diPrima = A().computeSessionScaling(A().buildPreparedInputDaRicettaAttiva(recipe, vv, 6, 250));
    assert.strictEqual(vecchio.scaleFactor, diPrima.scaleFactor);
    assert.ok(Math.abs(vecchio.scaleFactor - 2) < 1e-12 && vecchio.targetFinishedTotal === 1500 && vecchio.targetPortions === 6);
    const conResa = produci(resa(3, 'kg'), { modo: 'porzioni', portions: '6', gpp: '250' });
    assert.ok(Math.abs(conResa.computed.scaleFactor - 0.5) < 1e-12 && conResa.computed.targetFinishedTotal === 1500);
    assert.deepStrictEqual(conResa.snap.target.richiesta, { modo: 'porzioni', portions: 6, gpp: 250 });
  });

  await test('M7. apertura di «Manda in Produzione» e Calcolo rapido: «Come da ricetta» predefinito (il vecchio Obiettivo salvato non e\' piu\' usato)', async () => {
    const { recipe, vv } = ricetta(resa(30, 'bignè'));
    assert.strictEqual(A().statoTargetIniziale(vv, null).modo, 'ricetta');
    const q = A().computeQuickCalc(recipe, vv, A().statoTargetIniziale(vv, null));
    assert.ok(q.ok && Object.is(q.result.scaleFactor, 1), 'fattore 1: ' + JSON.stringify(q).slice(0, 200));
    assert.strictEqual(q.result.ingredients.find(i => i.itemKey === 'i1').operativeQty, 500, 'quantita\' della ricetta, non 4 x 200 g');
  });

  await test('S1. snapshot retrocompatibile: snapshotVersion 1 e campi di sempre; richiesta e riferimento in piu\'; invariato dopo «Correggi resa»', async () => {
    const { vv, snap } = produci(resa(30, 'bignè'), { modo: 'resa', resaQty: '60' });
    assert.strictEqual(snap.snapshotVersion, 1);
    for (const k of ['targetPortions', 'targetGramsPerPortion', 'targetFinishedTotal', 'baseExpectedFinishedTotal', 'scaleFactor', 'normalizationUnit']) assert.ok(k in snap.target, k);
    assert.deepStrictEqual(snap.target.richiesta, { modo: 'resa', qty: 60, unit: 'bignè' });
    assert.deepStrictEqual(snap.target.riferimento, { tipo: 'resa_dichiarata', qty: 30, unit: 'bignè' });
    const prima = JSON.stringify(snap);
    vv.declaredYieldQty = 28; // «Correggi resa» dopo la produzione
    assert.strictEqual(JSON.stringify(snap), prima, 'la Sessione conserva il riferimento del momento');
    // Sessione senza A6 (input di prima): nessun campo nuovo.
    const { recipe, vv: v2 } = ricetta(null);
    const old = A().buildSessionSnapshotV1(A().buildPreparedInputDaRicettaAttiva(recipe, v2, 4, 200), A().computeSessionScaling(A().buildPreparedInputDaRicettaAttiva(recipe, v2, 4, 200)));
    assert.ok(!('richiesta' in old.target) && !('riferimento' in old.target));
  });

  await test('H1. Storico: obiettivo con la sua unita\'; resa effettiva riportata alla formulazione originale = effettiva / fattore (solo informazione); Sessioni precedenti come prima', async () => {
    const { snap, computed } = produci(resa(2, 'l'), { modo: 'resa', resaQty: '6', resaUnit: 'l' });
    const sess = { id: 's1', status: 'completed', recipeId: 'rA', sourceVariantId: 'vA', startedAt: '2026-10-09T08:00:00Z', completedAt: '2026-10-09T09:00:00Z',
      targetFinishedTotal: computed.targetFinishedTotal, actualYieldQty: 2100, actualYieldUnit: 'g', snapshot: snap };
    const r = A().buildHistoryRecord(sess);
    assert.strictEqual(r.objective, '6 l');
    assert.ok(Math.abs(r.actualForOriginal - 700) < 1e-9 && r.scaleFactor === 3);
    const h = A().renderHistoryCard(r);
    assert.ok(h.includes('Obiettivo: 6 l') && /Resa effettiva riportata alla formulazione originale: 700 g/.test(h) && /solo informazione/.test(h), h);
    // Sessione precedente (senza richiesta): etichetta di sempre.
    const vecchia = { ...sess, snapshot: { ...snap, target: { ...snap.target, richiesta: undefined, riferimento: undefined, targetPortions: 4, targetGramsPerPortion: 200 } } };
    delete vecchia.snapshot.target.richiesta; delete vecchia.snapshot.target.riferimento;
    assert.strictEqual(A().buildHistoryRecord(vecchia).objective, '4 porzioni × 200 g');
    // Testo dello chef nell'unita': mostrato come testo.
    const x = produci(resa(30, '<b>bignè</b>'), { modo: 'resa', resaQty: '60' });
    const hx = A().renderHistoryCard(A().buildHistoryRecord({ ...sess, snapshot: x.snap, actualYieldQty: null }));
    assert.ok(!hx.includes('<b>bignè</b>') && hx.includes('&lt;b&gt;'), 'unita\' codificata come testo');
  });

  console.log('A6 — R1: letture della resa');
  await test('L1. intestazione della Produzione: resa della ricetta originale distinta dall\'obiettivo della sessione; nessun vecchio Obiettivo', async () => {
    for (const [r, atteso] of [[null, 'non dichiarata'], [resa(30, 'bignè'), '30 bignè'], [resa(30, 'oz'), 'non valida']]) {
      const { recipe } = ricetta(r);
      A().S.recipes = [recipe];
      const h = A().renderProdRecipe(recipe);
      assert.strictEqual((h.match(/class="scale-total rw-yield">([^<]*)</) || [])[1], atteso);
      assert.ok(/Resa della ricetta/.test(h) && /class="rw-obiettivo-nota"/.test(h) && /L'obiettivo di ogni produzione si sceglie in «Manda in Produzione»/.test(h));
      assert.ok(!/rw-portions|rw-gpp|rw-declared|Target dichiarato/.test(h), 'nessun vecchio Obiettivo (4 x 200)');
    }
  });
  await test('L2. stampa e testo della resa: «Resa 30 bignè» / «Resa non dichiarata»; mai porzioni x g del vecchio Obiettivo', async () => {
    assert.strictEqual(A().resaRicettaTesto(ricetta(resa(30, 'bignè')).vv), 'Resa 30 bignè');
    assert.strictEqual(A().resaRicettaTesto(ricetta(null).vv), 'Resa non dichiarata');
    const { recipe } = ricetta(resa(1.5, 'l'));
    A().S.recipes = [recipe];
    A().exportPDF('rA', 'vA');
    const pdf = A().printed.at(-1);
    assert.ok(pdf.includes('<div class="meta">Validata il 09/10/2026 · Resa 1,5 l</div>') && !/porzion/.test(pdf), pdf.match(/<div class="meta">[^<]*/)[0]);
  });

  console.log('A6 — R3: importazione e contesto AI');
  await test('I1. porzioni e peso della fonte nella nota della Bozza (mai come Obiettivo), accodati a una nota esistente', async () => {
    assert.strictEqual(A().importPorzioniNota('Importata', 12, 85.5), 'Importata · Dalla fonte: 12 porzioni da 85,5 g');
    assert.strictEqual(A().importPorzioniNota('', 12, null), 'Dalla fonte: 12 porzioni');
    assert.strictEqual(A().importPorzioniNota('Importata', null, null), 'Importata');
    assert.strictEqual(A().importPorzioniNota('Importata', 0, -3), 'Importata', 'valori non validi non conservati');
  });
  await test('A1. resa nel contesto AI: dichiarata e peso finito teorico dal frontend; il server la scrive nel testo per MichelinAI e Consulto', async () => {
    const r = A().resaPerAi(ricetta(resa(30, 'bignè')).vv);
    assert.deepStrictEqual(r.dichiarata, { qty: 30, unit: 'bignè' });
    assert.strictEqual(r.pesoFinitoTeoricoG, 750);
    const s = apiSrc.indexOf('function rigaResaAI(resa)');
    assert.ok(s !== -1, 'rigaResaAI presente nel server');
    let d = 0, i = apiSrc.indexOf('{', s); for (; i < apiSrc.length; i++) { if (apiSrc[i] === '{') d++; else if (apiSrc[i] === '}') { d--; if (!d) break; } }
    const riga = new Function(apiSrc.slice(s, i + 1) + '; return rigaResaAI;')();
    assert.strictEqual(riga(r), 'Resa dichiarata della Ricetta: 30 "bignè" (peso finito teorico 750 g)');
    assert.ok(/Resa dichiarata della Ricetta: non indicata/.test(riga(A().resaPerAi(ricetta(null).vv))));
    assert.ok((apiSrc.match(/rigaResaAI\(variant\.resa\)/g) || []).length >= 2, 'usata nei messaggi di MichelinAI (M1) e del Consulto (M2)');
  });

  console.log('');
  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})();

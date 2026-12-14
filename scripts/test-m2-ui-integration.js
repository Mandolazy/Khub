/*
 * Test R3F — M2 UI INTEGRATION + LEGACY ABSORPTION.
 *
 * Stesso stile/harness degli altri file test-m2-*.js: le funzioni vengono
 * ESTRATTE da khub_mvp.html ed ESEGUITE davvero (new Function, stesso
 * realm). Solo document/render/runM2/applyM2Persistence sono mock quando
 * serve isolare il seam sotto test — mai un doppione a mano della logica
 * reale quando la funzione stessa può essere estratta ed eseguita.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0;

function test(name, fn) {
  return (async () => {
    try { await fn(); console.log('  ok - ' + name); passed++; }
    catch (e) { console.log('  FAIL - ' + name); console.log('    ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n    ') : e)); failed++; }
  })();
}

const html = fs.readFileSync(path.join(ROOT, 'khub_mvp.html'), 'utf8');

function extractFunction(startMarker) {
  const start = html.indexOf(startMarker);
  if (start === -1) throw new Error('marker non trovato: ' + startMarker);
  const braceStart = html.indexOf('{', start);
  let depth = 0;
  for (let i = braceStart; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  throw new Error('graffe non bilanciate a partire da: ' + startMarker);
}

// Estrae il testo dell'IIFE del pannello MichelinAI dentro la card LAB,
// a partire dal marker esatto usato nel render, per ispezionare cosa
// finisce davvero nell'HTML mostrato allo chef (mai un doppione: e' il
// testo sorgente reale del template).
function extractTemplateBlock(startMarker, endMarkerRegexSrc) {
  const start = html.indexOf(startMarker);
  if (start === -1) throw new Error('marker non trovato: ' + startMarker);
  const rest = html.slice(start);
  const m = rest.match(new RegExp(endMarkerRegexSrc));
  if (!m) throw new Error('fine blocco non trovata dopo: ' + startMarker);
  return rest.slice(0, m.index + m[0].length);
}

const srcEscAttr = extractFunction('function escAttr(s)'); // P1: renderContenutoL2Umano codifica il contenuto AI
const srcR = extractFunction('function R(id)');
const srcCurLab = extractFunction('function curLab(recipe)');
const srcRenderContenuto = extractFunction('function renderContenutoL2Umano(content)');
const srcRenderPending = extractFunction('function renderMichelinAIPendingActions(recipeId,v)');
const srcInvia = extractFunction('async function inviaMichelinAI(recipeId)');
const srcConfermaEsistente = extractFunction('async function confermaEsistenteM2(recipeId,l2Id)');
const srcConfermaNuovo = extractFunction('async function confermaNuovoM2(recipeId,tempId)');
// 4a: adottaIntentionM2/adottaCriteriaM2 rimosse; le proposte di intenzioni
// e criteri si confermano con confermaPropostaDichiarazioneM2 (test 4a).
const src4a = require('./_khub-4a-helpers').codice4a(html);
const srcRiprova = extractFunction('async function riprovaSalvataggioM2(recipeId)');

function makeS(recipes) {
  return { recipes: recipes, m2Result: {}, m2Loading: false, m2LoadingKey: null, m2Error: {}, m2SaveFailed: {}, michelinAIQuestion: '', m2TurnsByVariant: {} };
}

function makeRecipe(l2Items) {
  return {
    id: 'r1', name: 'Cacio e pepe', category: 'Salato', l3Items: [],
    labVersions: [{
      id: 'v1', name: 'Cacio e pepe', note: '',
      ingredients: [{ id: 'i1', name: 'Pecorino', qty: 200, unit: 'g', isSubRecipe: false }],
      steps: ['Mantecare fuori dal fuoco.'],
      portionsCount: 2, gramsPerPortion: 260,
      l2Items: l2Items || [],
      intentionInitial: null, intentionCurrent: null, criteriaInitial: null, criteriaCurrent: null,
    }],
    currentLabIdx: 0,
  };
}

function makeDocument(inputValue) {
  return { getElementById(id) { return id === 'mai-q-input' ? { value: inputValue } : null; } };
}

// Factory per inviaMichelinAI: runM2/applyM2Persistence/recordM2Turn/render
// sono le uniche dipendenze mockate (il vero confine I/O + il seam sotto
// test; recordM2Turn = cronologia m2_turns, testata a parte in
// test-m2-chat-persistence.js);
// R/curLab sono le funzioni REALI estratte da khub_mvp.html.
function makeInvia(S, opts) {
  opts = opts || {};
  const renderLog = [];
  const runM2Calls = [];
  const applyCalls = [];
  const recordCalls = [];
  const loadCalls = [];
  const acquisizioni = [];
  const runM2Impl = opts.runM2 || (async () => {});
  const applyImpl = opts.apply || (async () => ({ ok: true }));
  const factory = new Function(
    'S', 'document', 'runM2', 'applyM2Persistence', 'render', 'recordM2Turn', 'loadM2Turns', 'acquisisciDichiarazioniM2', 'dichiarazioniNonSalvate', 'toast',
    srcR + '\n' + srcCurLab + '\n' + srcInvia
      // 4a: esito di un salvataggio non confermato (regola di 3b), codice reale.
      + require('./_khub-4a-helpers').codice4a(html, 'm2salva', '3a-stato') + '\nreturn inviaMichelinAI;'
  );
  const inviaMichelinAI = factory(
    S, makeDocument(opts.inputValue),
    async (recipeId, message) => { runM2Calls.push({ recipeId, message }); return runM2Impl(recipeId, message); },
    async (recipeId, options) => { applyCalls.push({ recipeId, options }); return applyImpl(recipeId, options); },
    () => renderLog.push(1),
    (variantId, question, response) => { recordCalls.push({ variantId, question, response }); },
    // P2: prima del turno la cronologia della Ricetta viene caricata (stub: nessuna rete).
    async (variantId) => { loadCalls.push(variantId); if (S.m2TurnsByVariant) S.m2TurnsByVariant[variantId] = S.m2TurnsByVariant[variantId] || { status: 'loaded', turns: [] }; },
    // 4a: acquisizione delle dichiarazioni (testata a parte): qui solo l'ordine rispetto al salvataggio.
    (recipeId) => { acquisizioni.push({ recipeId, applyGiaChiamata: applyCalls.length }); return null; },
    () => false,
    () => {}
  );
  return { inviaMichelinAI, runM2Calls, applyCalls, recordCalls, renderLog, loadCalls, acquisizioni };
}

function makeAzioneChef(srcFn, fnName, S, applyImpl) {
  const applyCalls = [];
  const renderLog = [];
  const factory = new Function(
    'applyM2Persistence', 'render',
    srcFn + '\nreturn ' + fnName + ';'
  );
  const fn = factory(
    async (recipeId, options) => { applyCalls.push({ recipeId, options }); return (applyImpl || (async () => ({ ok: true })))(recipeId, options); },
    () => renderLog.push(1)
  );
  return { fn, applyCalls, renderLog };
}

function makeRenderPending() {
  const factory = new Function(
    'S',
    srcEscAttr + '\n' + src4a + '\n' + srcRenderContenuto + '\n' + srcRenderPending + '\nreturn renderMichelinAIPendingActions;'
  );
  return factory;
}

// Factory per riprovaSalvataggioM2: mai runM2, mai una nuova risposta AI.
// 4a (regola di 3b): il turno e' gia' nella pagina, quindi il retry reinvia
// la Ricetta attuale con la coda di 3a (saveToSupabase) e non riapplica piu'
// il turno (prima: applyM2Persistence(id,{})). applyM2Persistence resta
// iniettata solo per verificare che non venga mai chiamata.
function makeRiprova(S, saveImpl) {
  const applyCalls = [];
  const saveCalls = [];
  const renderLog = [];
  const factory = new Function(
    'S', 'applyM2Persistence', 'render', 'saveToSupabase',
    srcR + '\n' + srcCurLab + '\n' + srcRiprova + require('./_khub-4a-helpers').codice4a(html, 'm2salva', '3a-stato')
      + '\nreturn { riprovaSalvataggioM2, _m2NonSalvato, statoSalvataggio };'
  );
  const out = factory(
    S,
    async (recipeId, options) => { applyCalls.push({ recipeId, options }); return { ok: true }; },
    () => renderLog.push(1),
    async (recipe) => { saveCalls.push(recipe); return (saveImpl || (async () => true))(recipe); }
  );
  return { riprovaSalvataggioM2: out.riprovaSalvataggioM2, interni: out, applyCalls, saveCalls, renderLog };
}

async function run() {
  console.log('1-2. seam: invio -> runM2 (mai chiediMichelinAI)');

  await test('1: click/invio chiama runM2 con (recipeId, message) dalla textarea, non chiediMichelinAI', async () => {
    const recipe = makeRecipe([]);
    const S = makeS([recipe]);
    let recordedResponse = 'Ecco la mia lettura sulla tua Scheda.';
    const { inviaMichelinAI, runM2Calls } = makeInvia(S, {
      inputValue: 'Cosa succede se riduco il burro?',
      runM2: async (recipeId) => { S.m2Result['v1'] = { response: recordedResponse, l2Updates: { applied: [], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
      apply: async () => { delete S.m2Result['v1']; return { ok: true }; },
    });
    await inviaMichelinAI('r1');
    assert.strictEqual(runM2Calls.length, 1);
    assert.strictEqual(runM2Calls[0].recipeId, 'r1');
    assert.strictEqual(runM2Calls[0].message, 'Cosa succede se riduco il burro?');
  });

  await test('2: Cmd/Ctrl+Enter e click #mai-q-send chiamano entrambi inviaMichelinAI(recipe.id), mai chiediMichelinAI', () => {
    assert.match(html, /maiQInput\.addEventListener\('keydown',e=>\{if\(e\.key==='Enter'&&\(e\.metaKey\|\|e\.ctrlKey\)\)\{e\.preventDefault\(\);inviaMichelinAI\(recipe\.id\);\}\}\)/);
    assert.match(html, /maiQSend\.addEventListener\('click',\(\)=>inviaMichelinAI\(recipe\.id\)\)/);
    assert.doesNotMatch(html, /chiediMichelinAI/, 'nessun riferimento residuo alla pipeline legacy');
  });

  console.log('');
  console.log('3-4. risposta visibile, mai JSON/PSL');

  await test('3: turno riuscito -> domanda e risposta registrate nella cronologia DI QUESTA variant (mai uno stato globale)', async () => {
    const recipe = makeRecipe([]);
    const S = makeS([recipe]);
    const { inviaMichelinAI, recordCalls } = makeInvia(S, {
      inputValue: 'Che ne pensi della cottura?',
      runM2: async () => { S.m2Result['v1'] = { response: 'La cottura mi sembra corretta.', l2Updates: { applied: [], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
      apply: async () => { delete S.m2Result['v1']; return { ok: true }; },
    });
    await inviaMichelinAI('r1');
    assert.deepStrictEqual(recordCalls, [{ variantId: 'v1', question: 'Che ne pensi della cottura?', response: 'La cottura mi sembra corretta.' }]);
    assert.ok(!('michelinAILastQuestion' in S) && !('michelinAILastResponse' in S), 'nessuna coppia globale');
  });

  await test('4: il template della card MichelinAI non renderizza mai JSON/PSL/marker interni', () => {
    const block = extractTemplateBlock('return`<div class="ai-panel">', /\}\)\(\):''\}/);
    ['===M2_UPDATE===', 'decision_state', 'operational_state', 'provenanceType', 'provenance_type', 'baselineHash', 'baseline_hash', 'l3Candidates', 'classification'].forEach(tok => {
      assert.doesNotMatch(block, new RegExp(tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'token PSL/interno esposto in UI: ' + tok);
    });
  });

  console.log('');
  console.log('5. auto-persistence dopo runM2');

  await test('5: dopo un runM2 riuscito, auto-apply chiama applyM2Persistence(recipeId,{})', async () => {
    const recipe = makeRecipe([]);
    const S = makeS([recipe]);
    const { inviaMichelinAI, applyCalls } = makeInvia(S, {
      inputValue: 'domanda',
      runM2: async () => { S.m2Result['v1'] = { response: 'ok', l2Updates: { applied: [], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
    });
    await inviaMichelinAI('r1');
    assert.strictEqual(applyCalls.length, 1);
    assert.strictEqual(applyCalls[0].recipeId, 'r1');
    assert.deepStrictEqual(applyCalls[0].options, {});
  });

  console.log('');
  console.log('6-9. azioni chef granulari: existing/new L2');

  await test('6: existing L2 pending e\' visibile con testo letto da v.l2Items (mai inventato)', () => {
    const factory = makeRenderPending();
    const S = {};
    const renderMichelinAIPendingActions = factory(S);
    const v = { l2Items: [{ id: 'l2_a', content: { label: 'Struttura', text: 'La crema rischia di separarsi.' } }] };
    S.m2Result = { v1: { l2Updates: { rejected: [{ id: 'l2_a', reason: 'gate' }] }, l2New: [], intentionChange: null, criteriaChange: null } };
    v.id = 'v1';
    const outHtml = renderMichelinAIPendingActions('r1', v);
    assert.match(outHtml, /La crema rischia di separarsi\./);
    assert.match(outHtml, /Conferma/);
  });

  await test('7: click Conferma existing usa l\'id corretto in confirmExistingL2Ids', async () => {
    const factory = makeRenderPending();
    const S = {};
    const renderMichelinAIPendingActions = factory(S);
    const v = { id: 'v1', l2Items: [{ id: 'l2_a', content: { text: 'Testo esistente' } }] };
    S.m2Result = { v1: { l2Updates: { rejected: [{ id: 'l2_a', reason: 'gate' }] }, l2New: [], intentionChange: null, criteriaChange: null } };
    const outHtml = renderMichelinAIPendingActions('r1', v);
    assert.match(outHtml, /confermaEsistenteM2\('r1','l2_a'\)/);

    const { fn, applyCalls } = makeAzioneChef(srcConfermaEsistente, 'confermaEsistenteM2');
    await fn('r1', 'l2_a');
    assert.strictEqual(applyCalls.length, 1);
    assert.deepStrictEqual(applyCalls[0], { recipeId: 'r1', options: { confirmExistingL2Ids: ['l2_a'] } });
  });

  await test('8: new L2 pending usa tempId (mai un indice posizionale)', () => {
    const factory = makeRenderPending();
    const S = {};
    const renderMichelinAIPendingActions = factory(S);
    const v = { id: 'v1', l2Items: [] };
    S.m2Result = { v1: { l2Updates: { rejected: [] }, l2New: [{ tempId: 'm2new_xyz', proposedNew: { content: { text: 'Nuova osservazione forte' } } }], intentionChange: null, criteriaChange: null } };
    const outHtml = renderMichelinAIPendingActions('r1', v);
    assert.match(outHtml, /Nuova osservazione forte/);
    assert.match(outHtml, /confermaNuovoM2\('r1','m2new_xyz'\)/);
    assert.doesNotMatch(outHtml, /confermaNuovoM2\('r1',0\)/, 'mai un indice numerico');
  });

  await test('9: click Conferma new chiama applyM2Persistence con confirmNewL2Ids (per tempId)', async () => {
    const { fn, applyCalls } = makeAzioneChef(srcConfermaNuovo, 'confermaNuovoM2');
    await fn('r1', 'm2new_xyz');
    assert.strictEqual(applyCalls.length, 1);
    assert.deepStrictEqual(applyCalls[0], { recipeId: 'r1', options: { confirmNewL2Ids: ['m2new_xyz'] } });
  });

  console.log('');
  console.log('10-11. intention / criteria (4a: proposte da confermare, niente piu\' «Adotta»)');

  await test('10: 4a — proposta di intenzione in sospeso: domanda leggibile, «Sì»/«No» con parametri solo in attributi data-*', async () => {
    const factory = makeRenderPending();
    const S = {};
    const renderMichelinAIPendingActions = factory(S);
    const v = { id: 'v1', l2Items: [] };
    S.m2Result = { v1: { l2Updates: { rejected: [] }, l2New: [], dichiarazioniProposte: [{ azione: 'aggiungi', tipo: 'intenzione', id: null, testo: 'Servire in coppa <img src=x onerror=alert(1)>', citazione: '', origine: 'proposta', tempId: "dp_1'x", riferimentoIl: null }] } };
    const outHtml = renderMichelinAIPendingActions('r1', v);
    assert.match(outHtml, /Registrare come intenzione: «Servire in coppa &lt;img src=x onerror=alert\(1\)&gt;»\?/);
    assert.doesNotMatch(outHtml, /<img/);
    assert.match(outHtml, /data-p="dp_1&#39;x"/);
    assert.match(outHtml, /onclick="confermaPropostaDichiarazioneM2\(this\.dataset\.r,this\.dataset\.p\)"/);
    assert.match(outHtml, /onclick="ignoraPropostaDichiarazioneM2\(this\.dataset\.r,this\.dataset\.p\)"/);
    assert.doesNotMatch(outHtml, /Adotta/);
  });

  await test('11: 4a — proposta di modifica/revoca: mostrata solo se la voce e\' ancora attiva, con il suo testo reale', async () => {
    const factory = makeRenderPending();
    const S = {};
    const renderMichelinAIPendingActions = factory(S);
    const v = { id: 'v1', l2Items: [], criteriaCurrent: { formato: 'khub-4a', voci: [{ id: 'dc_a', testo: 'Senza grumi', origine: 'chef' }], revocate: [{ id: 'dc_b', revocata_il: null }], aggiornata_il: null } };
    S.m2Result = { v1: { l2Updates: { rejected: [] }, l2New: [], dichiarazioniProposte: [
      { azione: 'revoca', tipo: 'criterio', id: 'dc_a', testo: '', tempId: 'dp_a', riferimentoIl: null },
      { azione: 'modifica', tipo: 'criterio', id: 'dc_b', testo: 'Revocata: mai riproposta', tempId: 'dp_b', riferimentoIl: null },
    ] } };
    const outHtml = renderMichelinAIPendingActions('r1', v);
    assert.match(outHtml, /Togliere il criterio «Senza grumi»\?/);
    assert.doesNotMatch(outHtml, /Revocata: mai riproposta/);
  });

  console.log('');
  console.log('12-13. niente conferma globale, niente UI L3');

  await test('12: nessun "conferma tutto"/"applica tutto" globale nel pannello MichelinAI; applyM2Persistence mai da un onclick diretto', () => {
    const block = extractTemplateBlock('return`<div class="ai-panel">', /\}\)\(\):''\}/);
    assert.doesNotMatch(block, /[Cc]onferma tutto|[Aa]pplica tutt[oi]/);
    assert.doesNotMatch(html, /onclick="[^"]*applyM2Persistence/);
    const occurrences = (html.match(/applyM2Persistence\(/g) || []).length;
    // 4a: il retry riprovaSalvataggioM2 reinvia la pagina con la coda di 3a (regola di 3b) e non chiama piu' applyM2Persistence.
    assert.strictEqual(occurrences, 4, 'definizione + inviaMichelinAI (auto-apply) + 2 azioni chef granulari, nessun\'altra chiamata (4a: adottaIntentionM2/adottaCriteriaM2 rimosse; retry dalla coda di 3a)');
  });

  await test('13: zero UI L3 — nessun riferimento a l3Candidates/evidence/consolidamento nel pannello o nelle azioni pending', () => {
    const block = extractTemplateBlock('return`<div class="ai-panel">', /\}\)\(\):''\}/);
    ['l3Candidates', 'l3Created', 'evidence', 'consolidat', 'knowledge', 'L3'].forEach(tok => {
      assert.doesNotMatch(block, new RegExp(tok));
    });
    assert.doesNotMatch(srcRenderPending, /l3Candidates\.forEach|l3Candidates\.map/, 'renderMichelinAIPendingActions non deve mai iterare l3Candidates');
  });

  console.log('');
  console.log('14-15. loading / error');

  await test('14: la card usa S.m2Loading/S.m2LoadingKey (mai lo stato legacy michelinAILoading)', () => {
    assert.match(html, /staRispondendo=S\.m2Loading&&S\.m2LoadingKey===chiaveBozzaAttuale/);
    assert.doesNotMatch(html, /michelinAILoading/);
  });

  await test('15: la card mostra S.m2Error[v.id] in modo semplice quando non in loading (e non durante il guardrail save-failed)', () => {
    assert.match(html, /erroreM2=!staRispondendo&&!salvataggioFallito&&S\.m2Error\[v\.id\]/);
    assert.match(html, /erroreM2\?`<div style="margin-top:10px;font-size:13px;color:#c0392b">/);
  });

  console.log('');
  console.log('16-17. legacy irraggiungibile');

  await test('16: chiediMichelinAI() non esiste piu\' e nessun listener/onclick la richiama', () => {
    assert.doesNotMatch(html, /async function chiediMichelinAI\(/);
    assert.doesNotMatch(html, /onclick="[^"]*chiediMichelinAI/);
    assert.doesNotMatch(html, /addEventListener\('(?:click|keydown)',[^)]*chiediMichelinAI/);
  });

  await test('17: interpretaModifiche() non esiste piu\' e nessun onclick la richiama', () => {
    assert.doesNotMatch(html, /async function interpretaModifiche\(/);
    assert.doesNotMatch(html, /onclick="[^"]*interpretaModifiche/);
  });

  console.log('');
  console.log('18-19. diff deterministico preservato');

  await test('18: contaVariabiliCambiate() resta definita e funzionante', () => {
    assert.match(html, /function contaVariabiliCambiate\(/);
    const srcConta = extractFunction('function contaVariabiliCambiate(');
    const srcCnum = extractFunction('function cnum(n)');
    const fn = new Function(srcCnum + '\n' + srcConta + '\nreturn contaVariabiliCambiate;')();
    const prima = [{ id: 'i1', name: 'Farina', qty: 100, unit: 'g' }];
    const dopo = [{ id: 'i1', name: 'Farina', qty: 150, unit: 'g' }, { id: 'i2', name: 'Zucchero', qty: 20, unit: 'g' }];
    const risultato = fn(prima, dopo);
    assert.ok(risultato.numeroIngredientiCoinvolti >= 2, 'rileva sia la modifica che l\'aggiunta');
  });

  await test('19: pannello "Confronta con la Ricetta di partenza" (deterministico) resta presente', () => {
    assert.match(html, /Confronta con la Ricetta di partenza/);
    assert.match(html, /S\.mostraConfrontoOrigine=!S\.mostraConfrontoOrigine/);
    assert.match(html, /contaVariabiliCambiate\(origine\.variant\.ingredients,v\.ingredients\)/);
  });

  console.log('');
  console.log('20. response sopravvive anche a m2Result completamente consumato');

  await test('20: la risposta resta visibile (cronologia) anche se l\'auto-apply consuma interamente m2Result', async () => {
    const recipe = makeRecipe([]);
    const S = makeS([recipe]);
    const { inviaMichelinAI, recordCalls } = makeInvia(S, {
      inputValue: 'domanda che non lascia nulla pending',
      runM2: async () => { S.m2Result['v1'] = { response: 'Tutto a posto, nessuna azione richiesta.', l2Updates: { applied: ['l2_x'], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
      apply: async () => { delete S.m2Result['v1']; return { ok: true }; }, // simula il pruning reale quando nulla resta pending
    });
    await inviaMichelinAI('r1');
    assert.strictEqual(S.m2Result['v1'], undefined, 'm2Result davvero consumato dall\'auto-apply');
    assert.strictEqual(recordCalls.length, 1);
    assert.strictEqual(recordCalls[0].response, 'Tutto a posto, nessuna azione richiesta.', 'la prosa resta nella cronologia, non e\' sparita col result');
  });

  console.log('');
  console.log('21. mobile structural sanity (statico)');

  await test('21: input/bottoni della card hanno un tap target adeguato in mobile (min-height in @media)', () => {
    const mobileBlockMatch = html.match(/@media\(max-width:768px\)\{[\s\S]*?\.ai-input\{font-size:13px;min-height:44px;\}/);
    assert.ok(mobileBlockMatch, '.ai-input deve avere min-height:44px in mobile');
    assert.match(html, /\.btn\{min-height:40px;\}/, 'i bottoni (Invio/Conferma/Adotta usano .btn) hanno un tap target minimo in mobile');
  });

  console.log('');
  console.log('22-30. EDGE CASE: guardrail m2SaveFailed dopo auto-apply fallito');

  await test('22: auto-apply failure attiva S.m2SaveFailed e lascia m2Result invariato', async () => {
    const recipe = makeRecipe([]);
    const S = makeS([recipe]);
    const rispostaOriginale = { response: 'Risposta M2 di prova.', l2Updates: { applied: ['l2_x'], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] };
    const { inviaMichelinAI } = makeInvia(S, {
      inputValue: 'prima domanda',
      runM2: async () => { S.m2Result['v1'] = rispostaOriginale; },
      apply: async () => ({ ok: false, error: 'Salvataggio M2 non riuscito: stato locale ripristinato' }),
    });
    await inviaMichelinAI('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], true);
    assert.deepStrictEqual(S.m2Result['v1'], rispostaOriginale, 'm2Result invariato: nessuna proposta persa');
  });

  await test('23: con il flag attivo un nuovo invio e\' bloccato e runM2 non viene mai chiamato', async () => {
    const recipe = makeRecipe([]);
    const S = makeS([recipe]);
    S.m2SaveFailed['v1'] = true;
    S.m2Result['v1'] = { response: 'Vecchia risposta', l2Updates: { applied: [], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] };
    const { inviaMichelinAI, runM2Calls } = makeInvia(S, { inputValue: 'nuova domanda' });
    await inviaMichelinAI('r1');
    assert.strictEqual(runM2Calls.length, 0, 'runM2 non deve mai essere chiamato mentre il blocco e\' attivo');
    assert.strictEqual(S.m2Result['v1'].response, 'Vecchia risposta', 'm2Result non toccato dal tentativo bloccato');
  });

  await test('24: "Riprova salvataggio" e\' visibile e l\'input e\' disabilitato quando il guardrail e\' attivo', () => {
    assert.match(html, /Il salvataggio non è riuscito\./);
    assert.match(html, /Riprova salvataggio/);
    assert.match(html, /onclick="riprovaSalvataggioM2\('\$\{recipe\.id\}'\)"/);
    assert.match(html, /const inputBloccato=staRispondendo\|\|salvataggioFallito;/);
  });

  // 4a: prima «il retry chiama applyM2Persistence(recipeId,{})». Ora reinvia la Ricetta com'e' nella pagina
  // (stessi identificativi) con la coda di 3a; restano i controlli «mai runM2» e «una sola richiesta».
  await test('25: il retry reinvia la Ricetta attuale con la coda di 3a, mai runM2, mai una nuova applicazione del turno', async () => {
    const S = makeS([makeRecipe([])]);
    const { riprovaSalvataggioM2, applyCalls, saveCalls } = makeRiprova(S, async () => true);
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(saveCalls.length, 1);
    assert.strictEqual(saveCalls[0], S.recipes[0], 'la Ricetta attuale della pagina');
    assert.strictEqual(applyCalls.length, 0);
    assert.doesNotMatch(srcRiprova, /runM2\(/);
  });

  await test('25b: un salvataggio riuscito che non copre ancora il turno non sblocca MichelinAI', async () => {
    const S = makeS([makeRecipe([])]);
    S.m2SaveFailed['v1'] = true;
    const { riprovaSalvataggioM2, interni } = makeRiprova(S, async () => true);
    interni.statoSalvataggio('r1').modifiche = 3; interni.statoSalvataggio('r1').salvate = 1;
    interni._m2NonSalvato['v1'] = { recipeId: 'r1', copre: 3 };
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], true, 'risposta positiva che non copre il turno: resta «non salvato»');
    interni.statoSalvataggio('r1').salvate = 3;
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], undefined, 'coperto: sbloccato');
    assert.strictEqual(interni._m2NonSalvato['v1'], undefined);
  });

  await test('26: retry riuscito rimuove il flag m2SaveFailed', async () => {
    const S = makeS([makeRecipe([])]);
    S.m2SaveFailed['v1'] = true;
    const { riprovaSalvataggioM2 } = makeRiprova(S, async () => true);
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], undefined);
  });

  await test('27: dopo un retry riuscito la risposta precedente resta visibile (cronologia non toccata)', async () => {
    const S = makeS([makeRecipe([])]);
    S.m2SaveFailed['v1'] = true;
    S.m2TurnsByVariant['v1'] = { status: 'loaded', turns: [{ id: 't1', question: 'domanda precedente', response: 'risposta precedente', createdAt: '2026-10-01T00:00:00.000Z', saveState: 'saved' }] };
    const prima = JSON.stringify(S.m2TurnsByVariant);
    const { riprovaSalvataggioM2 } = makeRiprova(S, async () => true);
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(JSON.stringify(S.m2TurnsByVariant), prima);
  });

  await test('28: dopo un retry riuscito un nuovo invio e\' nuovamente consentito (runM2 tornato chiamabile)', async () => {
    const S = makeS([makeRecipe([])]);
    S.m2SaveFailed['v1'] = true; // stato post-fallimento simulato
    const { riprovaSalvataggioM2 } = makeRiprova(S, async () => true);
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], undefined, 'precondizione: flag rimosso dal retry riuscito');

    const { inviaMichelinAI, runM2Calls } = makeInvia(S, {
      inputValue: 'nuova domanda dopo il retry',
      runM2: async () => { S.m2Result['v1'] = { response: 'ok', l2Updates: { applied: [], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
      apply: async () => { delete S.m2Result['v1']; return { ok: true }; },
    });
    await inviaMichelinAI('r1');
    assert.strictEqual(runM2Calls.length, 1, 'runM2 di nuovo chiamabile dopo la rimozione del flag');
  });

  await test('29: retry fallito lascia il flag attivo e m2Result invariato (nessuna proposta persa neanche al secondo fallimento)', async () => {
    const S = makeS([makeRecipe([])]);
    S.m2SaveFailed['v1'] = true;
    const rispostaOriginale = { response: 'ok', l2Updates: { applied: ['l2_x'], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] };
    S.m2Result['v1'] = rispostaOriginale;
    const { riprovaSalvataggioM2 } = makeRiprova(S, async () => false);
    await riprovaSalvataggioM2('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], true);
    assert.deepStrictEqual(S.m2Result['v1'], rispostaOriginale);
  });

  await test('30: un m2Result normale con SOLE proposte chef pending NON attiva il guardrail e non blocca un nuovo turno', async () => {
    const recipe = makeRecipe([{ id: 'l2_a', operationalState: 'open', decisionState: 'probable', content: { text: 'x' }, evidence: null, provenanceType: 'm1', sourceL2ItemId: null, baselineHash: 'h', baselineContext: {} }]);
    const S = makeS([recipe]);

    const primo = makeInvia(S, {
      inputValue: 'domanda con proposta gated',
      runM2: async () => { S.m2Result['v1'] = { response: 'ok, ma una decisione resta da confermare', l2Updates: { applied: [], rejected: [{ id: 'l2_a', reason: 'gate' }] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
      apply: async () => ({ ok: true }), // auto-apply riesce: nulla di automatico da applicare, ma il save e' comunque un successo
    });
    await primo.inviaMichelinAI('r1');
    assert.strictEqual(S.m2SaveFailed['v1'], undefined, 'auto-apply riuscito: nessun guardrail, anche se m2Result sopravvive per la proposta pending');
    assert.ok(S.m2Result['v1'], 'm2Result sopravvive normalmente per la proposta chef pending (caso A, non un fallimento)');

    const secondo = makeInvia(S, {
      inputValue: 'seconda domanda',
      runM2: async () => { S.m2Result['v1'] = { response: 'seconda risposta', l2Updates: { applied: [], rejected: [] }, l2New: [], intentionChange: null, criteriaChange: null, l3Candidates: [] }; },
      apply: async () => { delete S.m2Result['v1']; return { ok: true }; },
    });
    await secondo.inviaMichelinAI('r1');
    assert.strictEqual(secondo.runM2Calls.length, 1, 'il secondo turno NON e\' bloccato da un m2Result che sopravvive solo per proposte chef pending');
  });

  console.log('');
  console.log(`Totale: ${passed} passati, ${failed} falliti`);
  if (failed > 0) process.exit(1);
}

run();

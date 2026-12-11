/*
 * Test M1 — Primo Consulto (STEP R2, KHUB avanzata / MichelinAI 2.0).
 * Nessun framework introdotto: Node puro + assert, stesso stile di
 * test-persistent-state.js.
 *
 * Copre due livelli, onestamente distinti:
 *  A. Unit test reali sulla logica di parsing/validazione della risposta
 *     M1 e sulla costruzione degli L2 — la stessa identica logica di
 *     runM1() in khub_mvp.html, replicata qui 1:1 (nessun modulo
 *     condiviso nel progetto: se cambia una va aggiornata anche l'altra).
 *     Nessuna rete, nessuna credenziale richiesta.
 *  B. Verifiche strutturali su api/chat.js e khub_mvp.html: presenza del
 *     branch mode:'m1', del gate "gia' avvenuto" (D1), che runM1() non
 *     muti mai ingredienti/steps della Ricetta, che il vecchio
 *     runPrimoConsulto() non sia piu' collegato a nessun pulsante (ma
 *     resti presente, invariato, come storico), e che il pannello
 *     "Primo Consulto" nel LAB legga ora L2 provenance='m1' e non piu'
 *     variants.primo_consulto per determinare lo stato corrente.
 *
 * Cosa NON e' eseguibile da questo script (richiede ANTHROPIC_API_KEY e
 * SUPABASE_URL/SUPABASE_ANON_KEY configurate sul deployment Vercel reale,
 * assenti in questo ambiente): la chiamata end-to-end reale al modello e
 * la persistenza reale su Supabase. Per quelli vedi scripts/test-m1-live.js
 * (chiamata live, nessuna persistenza) e la verifica manuale in app.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log('  ok - ' + name); passed++; }
  catch (e) { console.log('  FAIL - ' + name); console.log('    ' + e.message); failed++; }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

// ══════════════════════════════════════════════════════════
// Replica 1:1 della logica di parsing in runM1() (khub_mvp.html)
// ══════════════════════════════════════════════════════════
function parseM1Response(text) {
  if (!text.trim()) throw new Error('Risposta AI vuota');
  const marker = '===M1_OBSERVATIONS===';
  const idx = text.indexOf(marker);
  if (idx === -1) throw new Error('Blocco osservazioni mancante nella risposta');
  const userText = text.slice(0, idx).trim();
  if (!userText) throw new Error('Lettura del Consulto vuota');
  let jsonPart = text.slice(idx + marker.length).trim();
  jsonPart = jsonPart.replace(/```json|```/g, '').trim();
  let parsed;
  try { parsed = JSON.parse(jsonPart); } catch (e) { throw new Error("Blocco osservazioni non e'JSON valido"); }
  if (!parsed || !Array.isArray(parsed.observations)) throw new Error('Formato osservazioni non valido');
  // P2: zero osservazioni e' un esito valido (nessuna criticita').
  const validObs = parsed.observations.filter(o => o && typeof o.content === 'string' && o.content.trim());
  return { userText, validObs };
}

// Replica 1:1 della costruzione L2 in runM1()
function buildL2(validObs, baseline) {
  return validObs.map(o => ({
    id: 'l2_test_' + Math.random().toString(36).slice(2, 8),
    operationalState: 'unengaged', decisionState: 'none',
    content: { label: (o.label && String(o.label).trim()) || o.content.trim().slice(0, 60), text: o.content.trim() },
    evidence: null, provenanceType: 'm1', sourceL2ItemId: null,
    baselineHash: baseline.baseline_hash, baselineContext: baseline.baseline_context,
  }));
}

console.log('A. logica di parsing/validazione M1 (mirror di runM1)');

test('T-parsing: risposta valida -> testo + osservazioni estratti correttamente', () => {
  const text = 'Il piatto ha una base solida ma la mantecatura rischia di stracciare.\n' +
    '===M1_OBSERVATIONS===\n' +
    '{"observations":[{"label":"Rischio mantecatura","content":"La quantita\' di pecorino rispetto all\'acqua di cottura rende la mantecatura instabile a freddo."}]}';
  const { userText, validObs } = parseM1Response(text);
  assert.strictEqual(userText, "Il piatto ha una base solida ma la mantecatura rischia di stracciare.");
  assert.strictEqual(validObs.length, 1);
  assert.match(validObs[0].content, /mantecatura instabile/);
});

test('T-parsing: risposta con blocco JSON avvolto in fence ```json viene comunque letta', () => {
  const text = 'Testo di consulto.\n===M1_OBSERVATIONS===\n```json\n{"observations":[{"label":"x","content":"y"}]}\n```';
  const { validObs } = parseM1Response(text);
  assert.strictEqual(validObs.length, 1);
});

test('risposta vuota viene rifiutata', () => {
  assert.throws(() => parseM1Response('   '), /Risposta AI vuota/);
});

test('marcatore osservazioni mancante viene rifiutato', () => {
  assert.throws(() => parseM1Response('Solo testo, nessun blocco strutturato.'), /Blocco osservazioni mancante/);
});

test('testo user-facing vuoto (marcatore in testa) viene rifiutato', () => {
  const text = '===M1_OBSERVATIONS===\n{"observations":[{"label":"x","content":"y"}]}';
  assert.throws(() => parseM1Response(text), /Lettura del Consulto vuota/);
});

test('JSON malformato dopo il marcatore viene rifiutato', () => {
  const text = 'Testo.\n===M1_OBSERVATIONS===\n{observations: [non valido}';
  assert.throws(() => parseM1Response(text), /non e'JSON valido/);
});

test('observations non-array viene rifiutato', () => {
  const text = 'Testo.\n===M1_OBSERVATIONS===\n{"observations":"non un array"}';
  assert.throws(() => parseM1Response(text), /Formato osservazioni non valido/);
});

test('P2: zero osservazioni (array vuoto) e\' un Consulto valido: testo presente, nessuna osservazione', () => {
  const text = 'Testo.\n===M1_OBSERVATIONS===\n{"observations":[]}';
  assert.deepStrictEqual(parseM1Response(text), { userText: 'Testo.', validObs: [] });
});

test('osservazioni senza content valido vengono filtrate; se restano zero, Consulto valido senza osservazioni (P2)', () => {
  const text = 'Testo.\n===M1_OBSERVATIONS===\n{"observations":[{"label":"x"},{"content":""},{"content":123}]}';
  assert.deepStrictEqual(parseM1Response(text).validObs, []);
  assert.throws(() => parseM1Response('\n===M1_OBSERVATIONS===\n{"observations":[]}'), /Lettura del Consulto vuota/, 'il testo del Consulto resta obbligatorio');
});

test('L2 costruiti da osservazioni valide hanno i campi deterministici corretti (gate M1)', () => {
  const text = 'Testo di consulto con due punti.\n===M1_OBSERVATIONS===\n' +
    '{"observations":[{"label":"A","content":"Primo punto operativo."},{"label":"B","content":"Secondo punto operativo."}]}';
  const { validObs } = parseM1Response(text);
  const baseline = { baseline_hash: 'hash123', baseline_context: { ingredients: [] } };
  const l2 = buildL2(validObs, baseline);
  assert.strictEqual(l2.length, 2);
  l2.forEach(item => {
    assert.strictEqual(item.operationalState, 'unengaged');
    assert.strictEqual(item.decisionState, 'none');
    assert.strictEqual(item.provenanceType, 'm1');
    assert.strictEqual(item.sourceL2ItemId, null);
    assert.strictEqual(item.evidence, null);
    assert.ok(item.baselineHash, 'baseline_hash mancante');
    assert.ok(item.baselineContext, 'baseline_context mancante');
    assert.ok(item.id, 'id mancante');
  });
});

test('tutti gli L2 dello stesso M1 condividono baseline_hash e baseline_context', () => {
  const text = 'Testo.\n===M1_OBSERVATIONS===\n{"observations":[{"content":"a"},{"content":"b"},{"content":"c"}]}';
  const { validObs } = parseM1Response(text);
  const baseline = { baseline_hash: 'sharedhash', baseline_context: { note: 'stato bozza' } };
  const l2 = buildL2(validObs, baseline);
  const hashes = new Set(l2.map(x => x.baselineHash));
  const contexts = new Set(l2.map(x => JSON.stringify(x.baselineContext)));
  assert.strictEqual(hashes.size, 1);
  assert.strictEqual(contexts.size, 1);
});

test('label mancante: usa fallback troncato dal content (mai vuoto)', () => {
  const text = 'Testo.\n===M1_OBSERVATIONS===\n{"observations":[{"content":"Osservazione senza label esplicita ma abbastanza lunga."}]}';
  const { validObs } = parseM1Response(text);
  const l2 = buildL2(validObs, { baseline_hash: 'h', baseline_context: {} });
  assert.ok(l2[0].content.label.length > 0);
});

console.log('');
console.log('B. verifiche strutturali su api/chat.js e khub_mvp.html (base avanzata R2)');

const chat = read('api/chat.js');
const html = read('khub_mvp.html');

test("api/chat.js: esiste il branch mode==='m1'", () => {
  assert.match(chat, /if \(body\.mode === 'm1'\)/);
});

test('api/chat.js: M1_SYSTEM_PROMPT costruito server-side (non passato dal client)', () => {
  assert.match(chat, /const M1_SYSTEM_PROMPT = `/);
  assert.match(chat, /system: M1_SYSTEM_PROMPT/);
});

test('api/chat.js: il branch m1 usa una sola chiamata Anthropic (nessun secondo passaggio)', () => {
  const m1Block = chat.slice(chat.indexOf("body.mode === 'm1'"), chat.indexOf("body.mode === 'm2'"));
  assert.ok(m1Block.length > 0, 'boundary del blocco m1 non trovata');
  const calls = (m1Block.match(/api\.anthropic\.com/g) || []).length;
  assert.strictEqual(calls, 1, 'attesa 1 sola chiamata Anthropic nel branch m1, trovate ' + calls);
});

test('M1_SYSTEM_PROMPT: P6 (assertivita\' proporzionata, commit 27ac7a5) e\' applicato operativamente', () => {
  const promptStart = chat.indexOf('const M1_SYSTEM_PROMPT = `');
  const promptEnd = chat.indexOf('`;', promptStart);
  const prompt = chat.slice(promptStart, promptEnd);
  [
    "non affermare come fatto avvenuto",
    "non attribuire un esito a una soglia numerica precisa",
    "prescrizione universale",
    "se un'informazione che incide sul giudizio non e' disponibile",
    "Questo non significa diventare vago",
    "vale anche per il contenuto che scrivi nel blocco delle osservazioni strutturate",
  ].forEach(clause => {
    assert.ok(prompt.includes(clause), 'clausola operativa P6 mancante nel prompt: "' + clause + '"');
  });
  // Il criterio di successo e il framework restano quelli originali: nessuna nuova regola cognitiva.
  assert.match(prompt, /Costruisci una lettura specifica, selettiva e argomentata/);
  assert.match(prompt, /sensoriale: dolcezza/);
});

test("api/chat.js: il payload Anthropic del branch m1 contiene esplicitamente model, max_tokens, system, messages", () => {
  const m1Block = chat.slice(chat.indexOf("body.mode === 'm1'"), chat.indexOf("body.mode === 'm2'"));
  const bodyStart = m1Block.indexOf('body: JSON.stringify({');
  assert.ok(bodyStart !== -1, 'non trovato "body: JSON.stringify({" nel branch m1');
  const bodyEnd = m1Block.indexOf('}),', bodyStart);
  assert.ok(bodyEnd !== -1, 'non trovata chiusura del body JSON nel branch m1');
  const anthropicPayload = m1Block.slice(bodyStart, bodyEnd);
  ['model:', 'max_tokens:', 'system:', 'messages:'].forEach(key => {
    assert.ok(anthropicPayload.includes(key), 'payload Anthropic del branch m1 manca del campo: ' + key.replace(':', ''));
  });
  assert.match(anthropicPayload, /model:\s*'[^']+'/, "model deve essere una stringa esplicita non vuota, non un campo omesso o undefined");
});

test("api/chat.js (D4): l2_items e' l'ULTIMO step della sequenza di save (nessun L2 orfano se uno step successivo fallisce)", () => {
  const saveBlock = chat.slice(chat.indexOf("body.supabaseAction === 'save'"), chat.indexOf("body.supabaseAction === 'update'"));
  const writeCalls = [...saveBlock.matchAll(/mustSave\('(\w+)'/g)].map(m => m[1]);
  assert.ok(writeCalls.length > 0, 'nessuna chiamata mustSave() trovata nel blocco save');
  assert.strictEqual(writeCalls[writeCalls.length - 1], 'l2_items',
    "l'ultima mustSave() nel blocco save deve essere su l2_items, trovato invece: " + writeCalls[writeCalls.length - 1] + ' (ordine: ' + writeCalls.join(' -> ') + ')');
  const idxL3 = saveBlock.indexOf("mustSave('l3_items'");
  const idxL2 = saveBlock.indexOf("mustSave('l2_items'");
  assert.ok(idxL3 !== -1 && idxL2 !== -1, 'mustSave l3_items o l2_items non trovate nel blocco save');
  assert.ok(idxL3 < idxL2, 'l3_items deve essere scritto prima di l2_items (l2_items ultimo step)');
});

test("api/chat.js: gli altri supabaseAction (families, load, update, delete) e fetchUrl restano presenti e non rotti dal branch m1", () => {
  ['loadFamilies', 'saveFamily', 'saveVariantFamilies', "supabaseAction === 'load'", "supabaseAction === 'update'", "supabaseAction === 'delete'", 'body.fetchUrl'].forEach(needle => {
    assert.ok(chat.includes(needle), 'azione mancante in api/chat.js: ' + needle);
  });
});

test("khub_mvp.html (P2): Consulto ripetibile — nessun gate 'gia' avvenuto' in runM1; 'eseguito' da testo o L2 m1, nessun nuovo flag DB", () => {
  assert.match(html, /function hasM1\(v\)\{return\(\(v&&v\.l2Items\)\|\|\[\]\)\.some\(x=>x\.provenanceType==='m1'\)/);
  assert.match(html, /function hasConsulto\(v\)\{return !!\(v&&v\.m1ReadingText\)\|\|hasM1\(v\);\}/);
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.doesNotMatch(fnBody, /if\(hasM1\(v\)\)return;/, 'il Consulto puo\' essere richiesto piu\' volte');
  assert.doesNotMatch(fnBody, /hasConsulto\(v\)\)return/);
  assert.match(fnBody, /if\(S\.m1Loading\)return;/, 'resta il blocco del doppio clic');
});

test("khub_mvp.html: M1 disponibile solo su Bozze LAB (runM1 opera su curLab, mai su validatedVariants)", () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.match(fnBody, /const v=recipe&&curLab\(recipe\);/);
  assert.doesNotMatch(fnBody, /validatedVariants/);
});

test('khub_mvp.html (D1): runPrimoConsulto() legacy resta definito e invariato, ma non piu\' collegato a nessun pulsante onclick', () => {
  assert.match(html, /async function runPrimoConsulto\(recipeId\)\{/);
  assert.doesNotMatch(html, /onclick="runPrimoConsulto\(/);
});

test('khub_mvp.html (D1): il pannello "Primo Consulto" nel LAB chiama runM1(), non piu\' runPrimoConsulto()', () => {
  assert.match(html, /onclick="runM1\('\$\{recipe\.id\}'\)"/);
});

test('khub_mvp.html (D1): variants.primo_consulto non viene piu\' scritto da nessuna funzione M1 (legacy: colonna letta ma mai scritta da runM1)', () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.doesNotMatch(fnBody, /primoConsulto:/);
});

test('khub_mvp.html: nessun residuo ATTIVO del pannello legacy "Consulente AI" con modifica automatica della Ricetta (solo la nota storica nel commento e\' ammessa)', () => {
  // Il commento a riga ~853 nomina "applyAISugg" solo per dire che e' gia'
  // stato rimosso in Step 3A (prima ancora del recovery avanzato): e' storia,
  // non codice. Qui si verifica che non esista alcun punto di codice VIVO
  // (definizione o chiamata) che lo referenzi.
  ['function applyAISugg(', 'onclick="applyAISugg', 'function sendAI(', 'onclick="sendAI(', 'id="btn-send-ai"', 'aiSugg.map(', 'aiSugg=['].forEach(needle => {
    assert.ok(!html.includes(needle), 'trovato residuo legacy pericoloso ATTIVO: ' + needle);
  });
});

test("khub_mvp.html: M1 usa KhubBaseline.compute() una sola volta per run", () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  const calls = (fnBody.match(/KhubBaseline\.compute\(/g) || []).length;
  assert.strictEqual(calls, 1, 'atteso 1 solo compute() per Primo Consulto, trovati ' + calls);
});

test('khub_mvp.html: lib/baseline.js e\' caricato prima dello script principale', () => {
  const idxBaseline = html.indexOf('<script src="lib/baseline.js"></script>');
  const idxMain = html.indexOf('\n<script>');
  assert.ok(idxBaseline !== -1, 'tag lib/baseline.js non trovato');
  assert.ok(idxMain !== -1 && idxBaseline < idxMain, 'lib/baseline.js deve essere caricato prima dello script principale');
});

test('khub_mvp.html: runM1() non muta mai ingredienti/steps della Ricetta (nessuna chiamata alle funzioni di editing)', () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  ['onIngQty(', 'onIngUnit(', 'onIngName(', 'addIngredient(', 'delIngredient(', 'onStepText(', 'addStep(', 'delStep('].forEach(needle => {
    assert.ok(!fnBody.includes(needle), 'runM1 chiama una funzione di editing Ricetta: ' + needle);
  });
});

test("khub_mvp.html: le mutazioni di stato in runM1() toccano solo l2Items/m1ReadingText, mai ingredients/steps", () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  const upLabCalls = fnBody.match(/upLab\(recipeId,lab=>\(\{[^}]*\}\)\)/g) || [];
  // 3b (decisione della fondatrice): nessun ripristino su salvataggio fallito, quindi
  // la sola upLab del risultato; il controllo su ogni chiamata resta identico.
  assert.ok(upLabCalls.length >= 1, 'attesa almeno 1 chiamata upLab (risultato del Consulto), trovate ' + upLabCalls.length);
  upLabCalls.forEach(call => {
    assert.match(call, /l2Items:/, 'una chiamata upLab in runM1 non tocca l2Items: ' + call);
    assert.doesNotMatch(call, /ingredients:/, 'una chiamata upLab in runM1 tocca ingredients: ' + call);
    assert.doesNotMatch(call, /steps:/, 'una chiamata upLab in runM1 tocca steps: ' + call);
  });
});

console.log('');
console.log('D. mini-sprint E2E — FIX 1 (persistenza prosa M1) e FIX 2 (evoluzione osservazioni)');

test('FIX 1: runM1() salva m1ReadingText NELLA STESSA upLab/save degli L2 (mai una seconda saveToSupabase)', () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.match(
    fnBody,
    // 3b: le osservazioni rivalutate, i successori e le nuove nella STESSA upLab del testo
    // (elenco preparato in l2Risultato per controllarne i collegamenti prima della scrittura).
    /upLab\(recipeId,lab=>\(\{\.\.\.lab,l2Items:l2Risultato,m1ReadingText:userText\}\)\);/,
    'l2Items e m1ReadingText devono essere scritti nella stessa chiamata upLab, prima della save'
  );
  assert.match(fnBody, /const l2Risultato=\[\.\.\.rivalutazione\.items,\.\.\.rivalutazione\.successori,\.\.\.newL2\];/);
  const saveCalls = (fnBody.match(/saveToSupabase\(/g) || []).length;
  assert.strictEqual(saveCalls, 1, 'atteso un solo saveToSupabase() in runM1, trovati ' + saveCalls);
});

// 3b (decisione della fondatrice): sostituisce il ripristino su salvataggio fallito.
// Testo e osservazioni restano insieme nella pagina (nessuna prosa orfana) e vengono
// reinviati insieme dal salvataggio di 3a: nessun ripristino che separi testo e osservazioni.
test('FIX 1 (3b): salvataggio fallito: testo e osservazioni del Consulto restano insieme in pagina, da salvare (nessun ripristino parziale)', () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.doesNotMatch(fnBody, /l2Precedenti|testoPrecedente/, 'nessun ripristino dello stato precedente');
  const ramo = fnBody.slice(fnBody.indexOf('if(!ok){'), fnBody.indexOf('const chiuse='));
  assert.match(ramo, /_consultoNonSalvato\[variantId\]=\{recipeId,copre:statoSalvataggio\(recipeId\)\.modifiche\};/);
  assert.doesNotMatch(ramo, /upLab\(|saveToSupabase\(|fetch\(/, 'nessuna modifica dello stato, nessun nuovo invio, nessuna chiamata AI');
});

test('FIX 1: m1ReadingText NON viene mai scritto/letto da costruisciPayloadM2 (mai memoria cognitiva)', () => {
  const fnBody = html.slice(html.indexOf('function costruisciPayloadM2'), html.indexOf('async function runM2'));
  assert.doesNotMatch(fnBody, /m1ReadingText/, 'costruisciPayloadM2 non deve mai referenziare m1ReadingText');
});

test('FIX 1: load/save mapping del variant LAB include m1_reading_text <-> m1ReadingText', () => {
  assert.match(html, /m1ReadingText:v\.m1_reading_text\|\|null/, 'mapping di caricamento mancante');
  assert.match(html, /m1_reading_text:v\.m1ReadingText\|\|null/, 'mapping di salvataggio mancante');
});

test('FIX 1: rendering usa v.m1ReadingText (persistito), mai lo stato di sessione ritirato S.m1Text', () => {
  const idx = html.indexOf("labSectionHeader(recipe.id,'primoConsulto'");
  const block = html.slice(idx, idx + 4000);
  assert.match(block, /const testoFresco=v\.m1ReadingText\|\|null;/);
  assert.doesNotMatch(html, /S\.m1Text/, 'S.m1Text deve essere stato ritirato, non solo non piu\' letto qui');
});

test('FIX 2: hasM1() resta invariato — basato SOLO sulla presenza di provenance m1, mai su operational_state', () => {
  assert.match(html, /function hasM1\(v\)\{return\(\(v&&v\.l2Items\)\|\|\[\]\)\.some\(x=>x\.provenanceType==='m1'\)/);
  assert.doesNotMatch(html, /function hasM1\(v\)\{return\(\(v&&v\.l2Items\)\|\|\[\]\)\.some\(x=>x\.provenanceType==='m1'&&/, 'hasM1 non deve filtrare per operational_state');
});

test('FIX 2: il render del Primo Consulto divide le osservazioni m1 in attuali (unengaged/open/affected) e risolte/evolute (resolved/superseded)', () => {
  const idx = html.indexOf("labSectionHeader(recipe.id,'primoConsulto'");
  const block = html.slice(idx, idx + 6000); // P2: il pannello contiene ora anche il pulsante "Nuovo Consulto"
  assert.match(block, /osservazioniAttuali=osservazioniM1\.filter\(x=>\['unengaged','open','affected'\]\.includes\(x\.operationalState\)\)/);
  assert.match(block, /osservazioniRisolte=osservazioniM1\.filter\(x=>\['resolved','superseded'\]\.includes\(x\.operationalState\)\)/);
  assert.match(block, /Risolte \/ evolute/, 'la sezione risolte/evolute deve essere visivamente distinta, non assente');
});

// 3b (decisione della fondatrice): il gate 4 resta — il Consulto non e' dichiarato
// completato/salvato senza la conferma del server — ma il risultato resta in pagina.
test('khub_mvp.html: M1 non dichiarato completato se saveToSupabase() fallisce (gate 4); risultato in pagina «non ancora salvato»', () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.match(fnBody, /const ok=await saveToSupabase\(fresh\);/);
  assert.match(fnBody, /if\(!ok\)\{/);
  const ramo = fnBody.slice(fnBody.indexOf('if(!ok){'), fnBody.indexOf('const chiuse='));
  assert.match(ramo, /non ancora salvato/);
  assert.match(ramo, /return;/);
  assert.ok(fnBody.indexOf("'Consulto completato") > fnBody.indexOf('if(!ok){'), '«Consulto completato» solo dopo la conferma del server');
});

test('khub_mvp.html: saveToSupabase() restituisce true/false, cosi\' runM1() puo\' verificare il gate 4', () => {
  const fnBody = html.slice(html.indexOf('async function saveToSupabase'), html.indexOf('async function deleteRecipe'));
  assert.match(fnBody, /return false;/);
  assert.match(fnBody, /return true;/);
});

test('khub_mvp.html: runM1() scarta il risultato se la Bozza e\' cambiata durante l\'attesa (controllo avanzato preservato)', () => {
  const fnBody = html.slice(html.indexOf('async function runM1'), html.indexOf('async function runPrimoConsulto'));
  assert.match(fnBody, /const recipeOra=R\(recipeId\);/);
  assert.match(fnBody, /const labOra=recipeOra&&curLab\(recipeOra\);/);
  assert.match(fnBody, /labOra\.id!==variantId/);
  assert.doesNotMatch(fnBody, /upLab\(recipeId,lab=>\(\{\.\.\.lab,l2Items:\[\.\.\.\(lab\.l2Items\|\|\[\]\),\.\.\.newL2\]\}\)\);\s*\n\s*const recipeOra/, 'il salvataggio degli L2 non deve avvenire prima del controllo bozza-cambiata');
});

test('khub_mvp.html: pannello "Primo Consulto" nel LAB legge le osservazioni da v.l2Items (provenance m1), non piu\' da v.primoConsulto per lo stato corrente', () => {
  const idx = html.indexOf("labSectionHeader(recipe.id,'primoConsulto'");
  assert.ok(idx !== -1, 'sezione "Primo Consulto" non trovata nel render del LAB');
  const block = html.slice(idx, idx + 3000);
  assert.match(block, /const m1Fatto=hasConsulto\(v\);/, 'P2: Consulto eseguito = testo o L2 m1 (hasConsulto usa hasM1)');
  assert.match(block, /osservazioniM1=\(v\.l2Items\|\|\[\]\)\.filter\(x=>x\.provenanceType==='m1'\)/);
});

console.log('');
console.log('C. verifica preservazione funzionalita\' avanzata + PSL (non regressione R1)');

test('khub_mvp.html (R3F): interpretaModifiche/chiediMichelinAI legacy sono state assorbite da M2 e rimosse, mai più raggiungibili', () => {
  assert.doesNotMatch(html, /async function interpretaModifiche\(recipeId\)\{/);
  assert.doesNotMatch(html, /async function chiediMichelinAI\(recipeId\)\{/);
  assert.doesNotMatch(html, /onclick="[^"]*interpretaModifiche/);
  assert.doesNotMatch(html, /addEventListener\('click',\(\)=>chiediMichelinAI/);
});

test('khub_mvp.html: Famiglie/mattoncini, merge Schede, yield analysis, cronologia restano presenti', () => {
  assert.match(html, /async function saveFamilies\(/);
  assert.match(html, /async function confirmMerge\(\)\{/);
  assert.match(html, /async function analyzeYields\(/);
  assert.match(html, /function addHistory\(/);
});

test('khub_mvp.html (D3): identita\' variant.id nel lifecycle resta preservata (onValidate; rendiAttiva non crea Ricette)', () => {
  const onValidateBody = html.slice(html.indexOf('function onValidate()'), html.indexOf('async function confirmValidate()'));
  assert.match(onValidateBody, /id:v\.id,name,/);
  // Percorso approvato: Valida -> Rendi attiva. rendiAttiva non attiva piu' una bozza e non crea varianti.
  const rendiAttivaBody = html.slice(html.indexOf('function rendiAttiva('), html.indexOf('\n}\n', html.indexOf('function rendiAttiva(')));
  assert.doesNotMatch(rendiAttivaBody, /validatedVariants|upRec|id:/);
});

test('khub_mvp.html (D2): active resta la source of truth, nessun residuo funzionale di .shared', () => {
  assert.doesNotMatch(html, /toggleSharedV2/);
  assert.doesNotMatch(html, /\.shared\b/);
});

test('api/chat.js (D2/D3/D4): load a 5 query, save fail-fast, invariati da R1', () => {
  assert.match(chat, /l2_items\?select=\*/);
  assert.match(chat, /const mustSave = async/);
});

console.log('');
console.log(passed + ' passed, ' + failed + ' failed');
console.log('');
console.log('NOTA: la chiamata end-to-end reale al modello Anthropic e la persistenza');
console.log('reale su Supabase NON sono eseguibili da questo ambiente (nessuna');
console.log('credenziale). Usa scripts/test-m1-live.js contro un deployment reale per');
console.log('la revisione qualitativa dell\'output del modello, e verifica manuale in');
console.log('app (Bozza in LAB -> "Avvia il Primo Consulto") per la persistenza reale.');

if (failed > 0) process.exit(1);

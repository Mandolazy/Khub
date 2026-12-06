/*
 * A6 (resa e porzioni) — funzioni di supporto per i test che estraggono
 * singole funzioni da khub_mvp.html.
 *
 * L'intervento A6 ha introdotto poche funzioni nuove (obiettivo della
 * Sessione, resa di riferimento, resa per l'AI, nota delle porzioni della
 * fonte) usate da funzioni gia' verificate dai test esistenti. Questo modulo
 * le estrae dal file REALE, con le stesse regole dei test, cosi' ogni test
 * aggiunge solo il codice mancante: nessuna copia, nessuna versione finta.
 *
 * codiceA6(html, gruppo) -> stringa di codice da concatenare al sorgente
 * valutato dal test. Le dichiarazioni di funzione duplicate sono ammesse
 * (vince l'ultima, identica); le variabili sono dichiarate con var.
 */
'use strict';

function estraiFunzione(html, marker) {
  const start = html.indexOf(marker);
  if (start === -1) throw new Error('marker A6 non trovato: ' + marker);
  const braceStart = html.indexOf('{', start + marker.length - 1);
  let depth = 0;
  for (let i = braceStart; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  throw new Error('graffe non bilanciate: ' + marker);
}

const SESSIONE = [
  'function formatQtyDisplay(value)',
  'function descriviRichiestaProduzione(r)',
  'function obiettivoSessioneLabel(target)',
  'function riferimentoSessioneLabel(target)',
  'function formatHistoryFactor(f)',
];
const RESA = [
  'function parseLocaleNumber(value)',
  'function normalizeDeclaredYield(qty,unit)',
  'function classifyYieldUnit(unit)',
  'function declaredYieldState(v)',
  'function declaredYieldLabel(qty,unit)',
  'function resaRicettaTesto(v)',
];
const PESI = [
  'function chooseConversionAskUnit(unit)',
  'function computeFormulationWeights(ingredients,resolveFact)',
];
const TARGET = [
  'function resaRiferimentoRicetta(vv)',
  'function unitaTargetResa(resa)',
  'function risolviTargetProduzione(vv,stato)',
  'function messaggioTargetProduzione(error)',
  'function statoTargetIniziale(vv,t)',
  'function aggiornaStatoTarget(stato,field,val)',
  'function preparedInputConTarget(recipe,vv,target)',
  'function renderTargetProduzioneFields(vv,stato,handler,prefix)',
];
const AI = ['function resaPerAi(v)'];
const IMPORT = ['function importPorzioniTesto(portions,gpp)', 'function importPorzioniNota(note,portions,gpp)'];

function variabili(html) {
  return [
    html.match(/var DECLARED_YIELD_UNIT_MAX_LENGTH=\d+;/)[0],
    html.match(/var DECLARED_YIELD_MEASURE_UNITS=\{[\s\S]*?\n\};/)[0],
    html.match(/var DECLARED_YIELD_UNSUPPORTED_UNITS=\[[^\]]*\];/)[0],
    html.match(/var TARGET_PESO_UNITA=\{[^}]*\};/)[0],
    html.match(/var TARGET_CAMPO_MODO=\{[^}]*\};/)[0],
  ].join('\n');
}

// gruppo: 'sessione' (etichette di Sessione e Storico), 'resa' (letture della
// resa), 'target' (obiettivo di Produzione e Calcolo rapido), 'ai' (resa nel
// contesto di Consulto e MichelinAI), 'import' (porzioni della fonte).
function codiceA6(html, gruppo) {
  let markers;
  if (gruppo === 'sessione') markers = SESSIONE;
  else if (gruppo === 'resa') markers = SESSIONE.concat(RESA);
  else if (gruppo === 'target') markers = SESSIONE.concat(RESA, PESI, TARGET);
  else if (gruppo === 'ai') markers = SESSIONE.concat(RESA, AI); // senza pesi: resaPerAi li tratta come non calcolabili
  else if (gruppo === 'import') markers = SESSIONE.concat(RESA, IMPORT);
  else throw new Error('gruppo A6 sconosciuto: ' + gruppo);
  const conVariabili = gruppo !== 'sessione';
  return '\n' + (conVariabili ? variabili(html) + '\n' : '') + markers.map(m => estraiFunzione(html, m)).join('\n') + '\n';
}

module.exports = { codiceA6 };

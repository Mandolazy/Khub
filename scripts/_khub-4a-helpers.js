/*
 * 4a (intenzioni e criteri della Bozza) — funzioni di supporto per i test
 * che estraggono singole funzioni da khub_mvp.html.
 *
 * 4a ha introdotto un blocco di funzioni pure (lettura e scrittura delle
 * dichiarazioni, verifica delle citazioni, scelte dello chef, copia nella
 * Nuova bozza) usate da funzioni gia' verificate dai test esistenti
 * (duplicaVersioneLAB, runM1, costruisciPayloadM2, runM2). Questo modulo lo
 * estrae dal file REALE, cosi' ogni test aggiunge solo il codice mancante:
 * nessuna copia, nessuna versione finta.
 *
 * codice4a(html, ...gruppi) -> codice da concatenare al sorgente valutato dal
 * test. Gruppi: 'consulto' aggiunge durateConsulto (e getStructuredSteps, da
 * cui dipende); 'm2' aggiunge l'acquisizione dopo una risposta di
 * MichelinAI (acquisisciDichiarazioniM2 e il suo stato di salvataggio);
 * 'm2salva' aggiunge lo stato dei turni MichelinAI non ancora salvati
 * (stessa regola del Consulto in 3b: nessun ripristino, reinvio dalla coda
 * di 3a); '3a-stato' aggiunge lo stato di salvataggio di 3a
 * (statoSalvataggio), solo per i test che non lo estraggono gia'. Le
 * costanti sono dichiarate con var: le dichiarazioni duplicate sono ammesse
 * (vince l'ultima, identica).
 */
'use strict';

function estraiFunzione(html, marker) {
  const start = html.indexOf(marker);
  if (start === -1) throw new Error('marker 4a non trovato: ' + marker);
  const braceStart = html.indexOf('{', start + marker.length - 1);
  let depth = 0;
  for (let i = braceStart; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  throw new Error('graffe non bilanciate: ' + marker);
}

function codice4a(html, ...gruppi) {
  const inizio = html.indexOf('const DICH_TIPI=');
  if (inizio === -1) throw new Error('blocco 4a non trovato');
  const ultima = 'function copiaDichiarazioni(v,nuovoId,quando)';
  const fineUltima = html.indexOf(ultima);
  if (fineUltima === -1 || fineUltima < inizio) throw new Error('blocco 4a non trovato');
  const blocco = html.slice(inizio, fineUltima) + estraiFunzione(html, ultima);
  let out = '\n' + blocco.replace(/^const /gm, 'var ') + '\n';
  if (gruppi.includes('m2')) {
    const da = html.indexOf('const _dichNonSalvate={};');
    const marker = 'function acquisisciDichiarazioniM2(recipeId)';
    const a = html.indexOf(marker);
    if (da === -1 || a === -1 || a < da) throw new Error('blocco 4a (m2) non trovato');
    out += html.slice(da, a).replace(/^const /gm, 'var ') + estraiFunzione(html, marker) + '\n';
  }
  if (gruppi.includes('3a-stato')) {
    out += 'var _statoSalvataggio={};\n' + estraiFunzione(html, 'function statoSalvataggio(id)') + '\n';
  }
  if (gruppi.includes('m2salva')) {
    const da = html.indexOf('const _m2NonSalvato={};');
    const marker = 'function esitoSalvataggioM2NonConfermato(variantId,esito)';
    const a = html.indexOf(marker);
    if (da === -1 || a === -1 || a < da) throw new Error('blocco 4a (m2salva) non trovato');
    out += html.slice(da, a).replace(/^const /gm, 'var ') + estraiFunzione(html, marker) + '\n';
  }
  if (gruppi.includes('consulto')) {
    out += estraiFunzione(html, 'function getStructuredSteps(legacySteps,stepsV2)') + '\n'
      + estraiFunzione(html, 'function durateConsulto(v)') + '\n';
  }
  return out;
}

module.exports = { codice4a };

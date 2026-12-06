# KHUB — Stato del progetto

**Aggiornato al:** 6 dicembre 2026.

Legenda:
- **[V]** verificato direttamente in una sessione Claude Code (repository, codice, test);
- **[F]** verificato dalla fondatrice (servizi esterni, backup, configurazioni);
- **[C]** da confermare: informazione indiretta o verifica non documentata.

## 1. Versione in Production

- Codice applicativo in Production: commit `a2ad7dc548866616d42d72d13b728fbf6034b49d` [V]. Integrazione di Import Engine, quantità P0-c e Idee (da `5438639`) con Fase 1A, P1 e P2.
- Il 6/12/2026 `main` ha ricevuto, con avanzamento fast-forward, solo i tre documenti del protocollo condiviso; il codice applicativo è invariato rispetto ad `a2ad7dc` [V].
- Rilascio del 26/11/2026: avanzamento fast-forward da `5438639`, senza Preview, su decisione della fondatrice [V].
- Deploy Vercel in Production sul commit `a2ad7dc` [F].
- Deploy precedente per il rollback: `J9JmVm4Pa` (commit `5438639`) [F].

## 2. Architettura e ambienti

- **Frontend:** `khub_mvp.html`, applicazione in un unico file con stato globale `S`, più `lib/baseline.js` e `lib/reconciliation.js`.
- **Backend:**
  - `api/chat.js`, unica funzione Vercel: accesso al database, regole di stato, Produzione, Idee, AI, acquisizione delle pagine;
  - `middleware.js`: login con password unica, sessione firmata di 30 giorni.
- **Database:** Supabase (PostgreSQL), 18 tabelle `public`, accesso solo dal server con chiave secret.
- **AI:** Anthropic `claude-sonnet-5-5` per Consulto (M1), MichelinAI LAB (M2), MichelinAI Idee, importazione, rese e voce [V].
- **Ambienti:**
  - Production = branch `main` su Vercel + progetto Supabase Production, piano Free [V];
  - Preview = tutti gli altri branch [V];
  - Preview e Production usano configurazioni Supabase distinte [F]; KHUB Test è il progetto Supabase separato.
- **Applicazione monoutente:** una password; nessun utente od organizzazione nei dati [V].
- Mappa completa: audit generale del 5/12, §2.

## 3. Funzionalità operative (collaudo di novembre–dicembre, esito complessivo positivo [F])

- Schede e Ricette; LAB; validazione e attivazione; Ricette attive protette.
- Produzione: sessioni, controlli, timer, note, storico e Storico per ricetta.
- Calcolo rapido; PDF; Condividi; Famiglie; Confronto.
- Import Engine: link (dati strutturati schema.org), testo, foto; video esclusi.
- Idee: creazione, conversazione con MichelinAI, «Prepara la Ricetta», passaggio al LAB.
- Consulto ripetibile; MichelinAI con continuità degli ultimi 6 scambi; conoscenze consolidate (L3) in sola lettura.
- Grafica Direzione 3 predefinita; quella classica resta disponibile con `?ui=classic`.
- Nel codice resta la vecchia vista «Ricetta Madre V2» della grafica classica: è un residuo dell'architettura precedente (decisione A1) [V].

**Anomalie note (analizzate, non ancora corrette)** [V]:
- **Resa:** due sistemi indipendenti, cioè resa dichiarata e «Obiettivo di Produzione» nascosto e salvato sulla ricetta. Produzione, Calcolo rapido, PDF, Condividi e contesto AI possono usare valori incoerenti. Audit resa del 5/12; principi in DECISIONI A6.
- **Consulto:** le osservazioni precedenti non vengono rivalutate; quelle risolte restano aperte e visibili. Audit Consulto del 5/12; decisione C5.
- **Interfaccia:** clic perso dopo la modifica di un campo; modifiche perse se si chiude la pagina entro 1,5 secondi.

## 4. Repository

- 12 branch remoti [V]: `main`, `docs/protocollo-sviluppo`, `claude/integrazione-main-p1-p2`, `claude/amazing-allen-p4rz9q`, `rc/khub-idee-import`, `production-pre-direzione-3`, `production-pre-colori-d3`, `recupero/direzione-3`, `feat/history-remove-aggregate-summary`, `hotfix/sonnet-5-5`, `feat/canonical-ingredients-ci3`, `claude/dreamy-rubin-ysj8o8`.
- 10 tag di archivio (`archivio/*`, `production/*`); 210 commit storici tutti raggiungibili [V, 5/12].
- Nessuna protezione di branch o tag su GitHub [F].

## 5. Database e migrazioni

- **Migrazioni nel repository:** 0001–0016 [V]. Il numero 0009 manca: corrisponde agli ingredienti canonici, applicati in Production ma rimasti su un branch.
- **Production:** verifica del 24/11 con query di sola lettura [F]. Conforme fino alla 0016, con cinque differenze note e lasciate invariate per decisione:
  1. manca la chiave esterna `variants.origin_variant_id`; nessun riferimento orfano;
  2. e 3. tabella e colonne `canonical_ingredient_id` della 0009 (3 record);
  4. `m2_turns` senza policy (RLS attiva, accesso solo dal server): **non ripristinare** la policy permissiva;
  5. trigger `trg_variants_touch_contenuto_modificato_il`, non versionato nel repository.
- **Altre particolarità:**
  - 31 Ricette con firma del contenuto ma senza data di modifica [F]; questione rinviata, senza date retroattive (DECISIONI E7);
  - lo script `docs/proposte/elimina_scheda_se_vuota.sql` non si installa più dopo la 0013 [V];
  - nessun registro automatico delle migrazioni applicate: `schema_migrations` è vuoto [F].
- **KHUB Test:** stato delle migrazioni 0015 e 0016 [C].
- Gli «Stato» scritti nei documenti `docs/migrations/*` e `docs/import-engine/*` sono **storici**: questo file è l'unica fonte dello stato attuale.

## 6. Backup, sicurezza e verifiche

- **Git:** backup completo sul Mac (copia speculare e bundle), checksum e prova di ripristino del repository riusciti, 26–27/11 [F].
- **Database Production:**
  - backup manuale del **solo schema `public`**, del 26/11 alle 21:53 (832 KB, 18 tabelle); integrità e leggibilità verificate [F];
  - **non è stata effettuata una prova di ripristino dell'intero database** [F].
- **Supabase Free:** nessun backup automatico; sospensione per inattività già avvenuta (dicembre) [F].
- **Materiali di lavoro delle sessioni:** ZIP del 27/11 conservato dalla fondatrice [F].
- **Chiave Anthropic storica** esposta nei commit di maggio 2026 (mascherata `sk-ant-api03-NmT…4gAA`):
  - non compare più nell'elenco delle chiavi [F];
  - presumibilmente revocata o eliminata, **senza conferma formale** [C];
  - nessuna ulteriore verifica operativa prevista.
- **Token temporaneo GitHub «KHUB-Manutenzione»:**
  - revoca effettuata dalla fondatrice [F];
  - verifica conclusiva della sua assenza dall'elenco dei token **non documentata** [C].

## 7. Test

**Suite ordinaria:** 70 suite in `scripts/` (alcune nel browser con Playwright), senza servizi reali. Comando in `CLAUDE.md` §6.

Esito di riferimento al 5/12 su `a2ad7dc` [V]:
- **69 superate** (1.759 verifiche);
- **1 fallita nota:** `test-m2-contract`, contratto superato.

**Test che richiedono servizi reali:** `test-m1-live` (applicazione pubblicata e AI reale) e `test-supabase-roundtrip` (database reale).
- Sono esclusi dalla suite ordinaria.
- Si eseguono solo con autorizzazione esplicita.
- Non sono stati eseguiti.

Le anomalie del §3 non sono intercettate dalla suite attuale.

## 8. Interventi concordati (in ordine)

1. Definizione del protocollo condiviso (`CLAUDE.md`, `STATO.md`, `DECISIONI.md`) — approvato e integrato in `main` il 6/12/2026; operativo.
2. Correzione dell'architettura della resa e delle porzioni.
3. Correzione del Consulto e dei problemi di clic e autosalvataggio.
4. Collaudo delle correzioni.
5. Ripresa dello sviluppo delle funzionalità.

Per i punti 2 e 3, soluzione tecnica, gestione dei dati preesistenti e perimetro vanno discussi e approvati prima di implementare.

## 9. Questioni aperte o rinviate

- Chiave Anthropic storica e token GitHub: vedi §6 [C].
- Origine dei valori 68 × 20 della ricetta importata del collaudo; numero di Ricette e sessioni con Obiettivo diverso dalla resa [C].
- Appunti della Ricetta e risultati di Produzione nel contesto AI: rinviati (DECISIONI D2, D6).
- Nuova Bozza da Ricetta attiva con continuità selettiva: principio approvato, implementazione rinviata (DECISIONI A2).
- Ricette senza data di modifica: rinviata (DECISIONI E7).
- Test con utenti esterni: rinviata, da affrontare prima di coinvolgerli (DECISIONI E8).
- Ingredienti canonici: funzione sospesa (DECISIONI D4).
- Audit economico AI (branch `claude/dreamy-rubin-ysj8o8`): da riprendere nella documentazione dopo verifica dei contenuti riservati (DECISIONI D5).
- Piano Supabase, prova di ripristino, documentazione degli oggetti del DB non versionati: da decidere (audit generale, P1).

## 10. Riferimenti

Report consegnati alla fondatrice, fuori dal repository:
- **Audit generale del 5/12/2026:** riferimento tecnico, **non un piano approvato**.
- **Audit resa e porzioni del 5/12.**
- **Audit Consulto del 5/12.**
- **Audit M1/M2 del 24/11.**
- **Query di compatibilità del database** (`verifica_compatibilita_khub.sql`, `approfondimento_differenze_khub.sql`).

Nel repository, i documenti tecnici per fase (con lo «Stato» storico come descritto al §5):
- `docs/import-engine/`;
- `docs/migrations/`;
- `docs/release/`;
- `demo/direzione-3/LEGGIMI.md`.

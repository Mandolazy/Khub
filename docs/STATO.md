# KHUB — Stato del progetto

**Aggiornato al:** 15 dicembre 2026 (rilascio di 4a).

Legenda:
- **[V]** verificato direttamente in una sessione Claude Code (repository, codice, test);
- **[F]** verificato dalla fondatrice (servizi esterni, backup, configurazioni);
- **[C]** da confermare: informazione indiretta o verifica non documentata.

## 1. Versione in Production

- **Rilascio del 15/12/2026: 4a, intenzioni e criteri dello chef e autonomia del Consulto** (DECISIONI C10, C11, E13) — commit `8c8b659` e `d9051eb` più questo aggiornamento dei documenti, integrati in `main` con avanzamento fast-forward da `c7d9037` [V]. Modifiche a `khub_mvp.html` e alle sole istruzioni e messaggi dell'AI in `api/chat.js` (Consulto e MichelinAI LAB); nessuna modifica a schema, vincoli, migrazioni, configurazioni, accesso, `middleware.js`, `lib/`, motore di ridimensionamento o Idee [V]. Prima del rilascio: `main` invariato a `c7d9037`, nessun branch con lavoro concorrente e nessun'altra sessione operativa visibile (prime righe dell'elenco delle sessioni; le sessioni avviate sul computer possono non comparire), suite ordinaria eseguita [V]; nuovo backup Production [F, 15/12] (§6). **4a non è chiuso: collaudo funzionale in Production in attesa** [F].
  - **Dati:** intenzioni e criteri scritti solo in `intention_current` e `criteria_current` (formato `khub-4a`, voci revocate senza testo); `intention_initial` e `criteria_initial` non sono più scritti [V, codice e test]. Prima del rilascio tutti e quattro i campi erano vuoti in tutte le 232 varianti [F, 15/12].
  - **Compatibilità con il database reale:** vincoli di `variants` (Q1–Q4 del 12–13/12), `l2_items_handoff_iff_source_chk`, chiavi esterne di `l3_items` (migrazione 0001) e corpo reale del trigger `trg_variants_touch_contenuto_modificato_il` riprodotti nei test simulati [V]; trigger: intenzioni e criteri non entrano nella firma del contenuto, quindi non cambiano la data di modifica [V, codice e test]. `test-supabase-roundtrip` non eseguito [C fino al collaudo].
- **Riferimento per il ripristino di 4a:** **`FMAZF3hyz`** — commit `c7d9037`, branch `main`, Production, «Ready · Latest», «Current», dominio `khub-gold.vercel.app`, indirizzo `khub-5ko529f94-michela-s-projects1.vercel.app`, 11/12/2026 [F, pannello Vercel, 15/12; V, GitHub]. Ripristino: in Vercel, rimettere in Production quel deployment. Il ripristino del codice non cambia i dati: la versione precedente rilegge e risalva le dichiarazioni nel formato di 4a senza perderle e non mostra mai all'AI una voce revocata [V, test C8]; per tornare allo stato precedente dei dati serve il backup del 15/12 (§6).
- **Rilascio dell'11/12/2026: correzione di 3b (persistenza delle osservazioni «aggiornate»)** — commit `f71338a` più questo aggiornamento dei documenti, integrati in `main` con avanzamento fast-forward da `c31fce3` [V]. Solo `khub_mvp.html` e test; nessuna modifica a server, schema del database, vincoli, configurazioni, MichelinAI o Idee [V]. Prima del rilascio: `main` invariato a `c31fce3`, nessuna sessione o branch concorrente, suite ordinaria eseguita [V]; nuovo backup Production [F, 11/12] (§6). **3b non è chiuso: collaudo funzionale in Production in attesa** [F].
  - **Problema riscontrato nel collaudo del 9–11/12** [F, log Vercel]: con l'esito «aggiornata» la nuova osservazione del Consulto veniva salvata con `source_l2_item_id` valorizzato; il database la rifiutava (errore 23514, vincolo `l2_items_handoff_iff_source_chk`: il riferimento è ammesso solo per la provenienza `handoff`, osservazione ripresa da un'altra Ricetta). Il salvataggio falliva a ogni tentativo, anche con «Non salvato · Riprova». La rivalutazione nell'interfaccia funzionava (vaniglia aggiornata, raffreddamento superato, osservazioni «cucina» aperte) [F].
  - **Salvataggio parziale** [F, query di sola lettura dell'11/12]: le varianti sono scritte prima delle osservazioni, quindi nel database è rimasto il testo del nuovo Consulto mentre nessuna osservazione è stata scritta (la richiesta delle osservazioni è unica e viene rifiutata per intero). Nessuna correzione manuale dei dati: il testo sarà sostituito dal prossimo Consulto su quella Ricetta.
  - **Esiti delle verifiche SQL di sola lettura** [F, 11/12]: (a) vincolo effettivo identico alle migrazioni 0001/0002; (b) 192 osservazioni m1 e 14 m2, tutte con `source_l2_item_id` nullo; (c) osservazione originale sulla vaniglia presente, aperta, senza chiusura di 3b; nuova osservazione assente; (d) testo del nuovo Consulto presente nella variante (la query fornita citava `variants.updated_at`, colonna inesistente: eseguita senza); (e) nessuna osservazione con chiusura o classificazione di 3b nel database.
  - **Correzione** (soluzione A, approvata): schema, vincolo e significato di `source_l2_item_id` invariati; la nuova osservazione resta m1 con `source_l2_item_id` nullo e indica nel contenuto `precedente`, la precedente indica `sostituitaDa`; KHUB controlla prima di salvare che i collegamenti siano coerenti, nei due versi e nella stessa Ricetta [V, codice e test]. La compatibilità con il database reale è verificata solo con il vincolo riprodotto nei test, non su Supabase [C fino al collaudo].
  - Causa: i test simulati e la demo locale non applicano i vincoli del database; l'unico test con questa regola (`test-supabase-roundtrip`) richiede il database reale ed è escluso dalla suite. Da qui la regola sulla persistenza in `CLAUDE.md` §4.
  - La pagina rimasta aperta durante il collaudo esegue il codice precedente: va ricaricata (accettando l'avviso) prima di ripetere il Consulto.
- **Riferimenti per il ripristino (distinti):**
  - **`646f300` — `BEWYZTEXw`**: versione precedente a 3b, senza il difetto individuato; «Ready» verificato dalla fondatrice prima del nuovo backup, **non ricontrollato dopo** [F/C]; indirizzo `khub-mzfk562fm-michela-s-projects1.vercel.app` [V, GitHub].
  - **`c31fce3`**: versione immediatamente precedente alla correzione, **con il difetto noto** (salvataggio delle osservazioni «aggiornate» rifiutato); indirizzo `khub-nofmbblsb-michela-s-projects1.vercel.app` [V, GitHub].
  - Il ripristino del codice non cambia i dati; per riportare i dati allo stato precedente serve il backup dell'11/12 (§6).
- **Rilascio del 9/12/2026 (notte): 3b, rivalutazione delle osservazioni del Consulto** (pubblicato con il commit `c31fce3`) — commit `7910986` e `915735a` più questo aggiornamento dei documenti, integrati in `main` con avanzamento fast-forward da `646f300` (DECISIONI C5, E12) [V]. Modifiche a `khub_mvp.html` e `api/chat.js` (istruzioni e messaggio del Consulto); nessuna modifica allo schema del database, alle configurazioni, a MichelinAI o a Idee [V]. Prima del rilascio: nuovo backup del database Production effettuato e verificato [F, 9/12]; `main` invariato e nessuna sessione o branch concorrente [V]. **Implementato e pubblicato; collaudo funzionale con AI reale in attesa** [V/F].
- **Deploy per il ripristino di 3b:** `BEWYZTEXw` [F, 11/12], il deployment Production di `main` `646f300` (3a chiuso), «Ready» e «Current» prima del rilascio di 3b [F, pannello Vercel, 9/12]; indirizzo `khub-mzfk562fm-michela-s-projects1.vercel.app`, creato il 9/12/2026 23:13 UTC [V, GitHub]. Ripristino: in Vercel, rimettere in Production quel deployment. Il ripristino del codice **non** riporta le osservazioni del Consulto allo stato precedente: la versione precedente le legge correttamente (le osservazioni chiuse compaiono in «Risolte / evolute»; i campi aggiunti al contenuto vengono ignorati) [V, codice]; per tornare allo stato precedente dei dati serve il backup del 9/12 [F] (o quello dell'11/12, vedi sopra).
- **Rilascio del 9/12/2026 (sera): 3a, clic persi e salvataggio automatico** — commit `b3fbbec` più questo aggiornamento dei documenti, integrati in `main` con avanzamento fast-forward da `39d9869` (DECISIONI E12) [V]. Solo interfaccia (`khub_mvp.html`): nessuna modifica al database, alle configurazioni, al server o alla logica AI [V]. Pubblicato in Production con il commit `ce3dc42` (codice di `b3fbbec` più i documenti) [V, GitHub]. **Collaudo funzionale in Production concluso con esito positivo per le verifiche principali; 3a chiuso con limiti residui documentati** [F, 9/12] (dettaglio al §3).
- **Deploy per il ripristino di 3a:** `16CEzDHok` — commit `39d9869`, branch `main`, Production, «Ready, Latest, Current» prima del rilascio di 3a [F, pannello Vercel, 9/12]. Ripristino: in Vercel, rimettere in Production quel deployment; 3a non cambia i dati salvati né il loro formato [V, codice].
- **Rilascio precedente, 9/12/2026: A6, resa e porzioni (R1, R2, R3)** — commit `8239df3` più l'aggiornamento dei documenti, integrati in `main` con avanzamento fast-forward da `fcd1b2a` (DECISIONI A6, E11) [V]. Nessuna migrazione e nessuna modifica allo schema del database [V]. **Collaudo funzionale in Production concluso con esito positivo; A6 chiuso** [F, 9/12] (dettaglio al §3); documenti aggiornati in `39d9869`.
- **Deploy per il ripristino precedente ad A6:** `ArVTZZPkQ` — commit `fcd1b2a`, branch `main`, Production, «Ready, Latest, Current» prima del rilascio di A6, dominio `khub-gold.vercel.app` [F, pannello Vercel, 9/12]; indirizzo del deployment `khub-3ab7d9yfz-michela-s-projects1.vercel.app`, creato il 6/12/2026 18:43 UTC [V, GitHub]. Codice applicativo identico ad `a2ad7dc`. Ripristino: in Vercel, rimettere in Production quel deployment; i dati creati con A6 restano leggibili dalla versione precedente [V, codice].
- Versioni precedenti: `a2ad7dc` (rilascio del 26/11/2026, fast-forward da `5438639`, senza Preview) [V]; il 6/12/2026 `main` ha ricevuto solo i documenti del protocollo (`fcd1b2a`) [V]. Deploy più vecchio per il rollback: `J9JmVm4Pa` (commit `5438639`) [F].

## 2. Architettura e ambienti

- **Frontend:** `khub_mvp.html`, applicazione in un unico file con stato globale `S`, più `lib/baseline.js` e `lib/reconciliation.js`.
- **Backend:**
  - `api/chat.js`, unica funzione Vercel: accesso al database, regole di stato, Produzione, Idee, AI, acquisizione delle pagine;
  - `middleware.js`: login con password unica, sessione firmata di 30 giorni.
- **Database:** Supabase (PostgreSQL), 18 tabelle `public`, accesso solo dal server con chiave secret.
- **AI:** Anthropic `claude-sonnet-5-5` per Consulto (M1), MichelinAI LAB (M2), MichelinAI Idee, importazione, rese e voce [V].
- **Ambienti:**
  - Production = branch `main` su Vercel + progetto Supabase Production, piano Free [V];
  - Preview = solo i branch ammessi dall'impostazione Vercel «Ignored Build Step»; per gli altri la build viene annullata (verificato su `8239df3`, 6/12) [V];
  - Preview e Production usano configurazioni Supabase distinte [F]; KHUB Test è il progetto Supabase separato.
  - **Metodo della fase MVP** (DECISIONI E9): una sola sessione operativa alla volta; collaudo principale in Production previa valutazione dei rischi; KHUB Test solo per interventi che richiedono un ambiente isolato, non mantenuto allineato.
- **Applicazione monoutente:** una password; nessun utente od organizzazione nei dati [V].
- Mappa completa: audit generale del 5/12, §2.

## 3. Funzionalità operative (collaudo di novembre–dicembre, esito complessivo positivo [F])

- Schede e Ricette; LAB; validazione e attivazione; Ricette attive protette.
- Produzione: sessioni, controlli, timer, note, storico e Storico per ricetta.
- **Resa e porzioni (A6, dal 9/12):** l'obiettivo si sceglie per la singola produzione («Come da ricetta», quantità nella grandezza della resa, peso totale, porzioni × peso); intestazione, elenchi, Schede e PDF mostrano la resa della ricetta; lo Storico mostra obiettivo e resa riportata alla formulazione originale; Consulto e MichelinAI ricevono la resa [V, test e demo locale].
  - **Collaudo in Production del 9/12, esito positivo** [F]: creazione, salvataggio e persistenza di Schede e Ricette; validazione e attivazione; separazione tra resa dichiarata e peso finito teorico; produzione «Come da ricetta»; ridimensionamento in peso, porzioni e pezzi; Calcolo rapido; Storico e compatibilità con le produzioni precedenti; scostamento e normalizzazione della resa effettiva; PDF; importazione e conservazione delle informazioni della fonte; corretta interpretazione di resa dichiarata e peso teorico da parte di MichelinAI.
  - Il contenuto inviato all'AI in Production non è stato ispezionato direttamente: verificato solo dai test e dalle risposte di MichelinAI [C].
- Calcolo rapido; PDF; Condividi (vedi sotto); Famiglie; Confronto.
- Import Engine: link (dati strutturati schema.org), testo, foto; video esclusi.
- Idee: creazione, conversazione con MichelinAI, «Prepara la Ricetta», passaggio al LAB.
- Consulto ripetibile; MichelinAI con continuità degli ultimi 6 scambi; conoscenze consolidate (L3) in sola lettura.
- Grafica Direzione 3 predefinita; quella classica resta disponibile con `?ui=classic`.
- Nel codice resta la vecchia vista «Ricetta Madre V2» della grafica classica: è un residuo dell'architettura precedente (decisione A1) [V].

**Anomalie note (analizzate, non ancora corrette)** [V]:
- **Resa:** l'anomalia dei due sistemi (resa dichiarata e «Obiettivo di Produzione») è corretta da A6 in Produzione, Calcolo rapido, PDF, Schede, Storico, importazione e contesto AI [V]; resta solo in **Condividi**.
- **Condividi:** possibile residuo dell'architettura precedente (DECISIONI A9); usa ancora i vecchi valori Porzioni/G per porzione; nessun intervento previsto.
- **Consulto:** le osservazioni precedenti non venivano rivalutate; quelle risolte restavano aperte e visibili (audit Consulto del 5/12; decisione C5). **Corretta da 3b** (rilascio del 9/12) [V, codice, test e demo locale con risposte simulate]; **collaudo in Production con AI reale in attesa** [C]. Comportamento:
  - il Consulto riceve a parte le proprie osservazioni aperte e non confermate (codici C1, C2…, nessun identificativo) e indica per ciascuna risolta, aggiornata, pertinente o superata, con motivazione; ogni osservazione indica se si verifica dalla ricetta o in cucina; decisioni confermate e osservazioni di MichelinAI restano contesto e non vengono modificate [V];
  - le regole sono applicate da KHUB: «risolta» solo per osservazioni verificabili dalla ricetta; un'osservazione già classificata «cucina» non si riclassifica e si chiude solo come superata; motivazione obbligatoria; «aggiornata» crea una nuova osservazione collegata alla precedente [V];
  - risultato scartato se durante il Consulto cambiano ingredienti, passaggi, porzioni, note, nome della Ricetta o resa dichiarata con la sua unità [V];
  - salvataggio non confermato: il risultato resta in pagina con gli stessi identificativi, «Non salvato · Riprova» (salvataggio di 3a) e «Consulto effettuato · non ancora salvato» nel pannello; il nuovo tentativo salva senza nuova chiamata AI; nessuna duplicazione anche se il server aveva già scritto (verificato con risposta del server persa nella demo locale, che non applica i vincoli del database) [V]. **Correzione dell'11/12:** il collaudo in Production ha mostrato che con `c31fce3` il salvataggio delle osservazioni «aggiornate» era rifiutato dal database (vedi §1); la frase precedente valeva solo per la demo locale [F/V];
  - «aggiornata»: collegamento storico nel contenuto (`precedente` / `sostituitaDa`), `source_l2_item_id` sempre nullo per il Consulto (dall'11/12, `f71338a`) [V].
  Limiti residui: non verificato con l'AI reale [C]; le osservazioni esistenti non ancora classificate possono essere classificate «ricetta» e chiuse al primo Consulto [V, codice]; una chiusura errata dell'AI non si annulla dall'interfaccia (per C5 nessuna chiusura o riapertura manuale), motivazione e storico restano visibili [V]; chiudendo la pagina confermando l'avviso del browser un Consulto non ancora salvato si perde, come ogni modifica non salvata (limite di 3a) [V, codice].
- **Intenzioni e criteri della Ricetta e autonomia del Consulto (4a, rilascio del 15/12)** [V, codice e test con risposte AI simulate; collaudo in Production in attesa, C]:
  - MichelinAI registra come intenzione o criterio solo ciò che lo chef dichiara in modo esplicito, con una citazione presente in un suo messaggio (mai in una risposta dell'AI); ipotesi e casi ambigui diventano proposte da confermare (Sì/No); vince sempre l'ultima scelta esplicita dello chef; una voce revocata o superata non viene mai recuperata; le scelte di formulazione non vengono registrate; nessuna modifica alla ricetta;
  - riga discreta nell'intestazione della Bozza (Direzione 3 e classica), nascosta se vuota, con modifica e revoca; «non ancora salvato» finché il server non conferma; testi protetti; i pulsanti «Adotta» sono stati sostituiti;
  - «Nuova bozza» copia solo le voci attive, indipendenti dall'originale;
  - il Consulto segue un metodo a fasi (coerenza tra ingredienti e procedimento, anche per i raggruppamenti), riceve le durate dei passaggi e le sole voci attive, presenta la nota automatica come provenienza della Bozza; zero osservazioni è un esito valido; le durate fanno parte dell'impronta del Consulto ma non del riferimento salvato;
  - **salvataggio di MichelinAI non confermato:** stessa regola del Consulto di 3b — nessun ripristino della ricetta; osservazioni, consolidamenti e dichiarazioni restano in pagina con gli stessi identificativi, insieme alle modifiche fatte dallo chef nel frattempo; «Riprova salvataggio» o «Non salvato · Riprova» reinviano la pagina senza nuova chiamata AI e senza duplicati, anche dopo una scrittura parziale o una risposta persa; MichelinAI resta bloccata finché una risposta positiva del server non copre il turno; la coda del turno successivo non viene toccata.
  Limiti residui:
  - il salvataggio del server non è transazionale: **chiudendo la pagina dopo una scrittura parziale il database può restare incompleto** (per esempio intenzioni e criteri del turno scritti, osservazioni no); la coerenza completa non è garantita [V, codice];
  - se il server rifiutasse in modo permanente un'osservazione, la Ricetta resterebbe «Non salvato» finché la pagina è aperta (limite comune a 3a, 3b e 4a; distinzione tra errori permanenti e temporanei rinviata) [V, codice];
  - non verificato con l'AI reale [C].
- **Interfaccia:** clic perso dopo la modifica di un campo; modifiche perse se si chiude la pagina entro 1,5 secondi. **Corretta da 3a** (rilascio del 9/12, `b3fbbec`), compresa la finestra di 3 secondi dopo la validazione in cui una modifica non veniva salvata [V, codice e test]. **Collaudo in Production positivo, 3a chiuso** [F, 9/12]. Verifiche superate [F]: Nuovo Consulto al primo clic dopo una modifica; aggiunta di un ingrediente al primo clic dopo una modifica; avviso del browser con modifiche non ancora salvate; modifiche presenti dopo «Salvato» e ricaricamento; ricaricamento senza avviso dopo il salvataggio; riordinamento dei passaggi nella Direzione 3 con persistenza del nuovo ordine.
  Limiti residui, non bloccanti, nessuna correzione autorizzata in questa fase [F]:
  - passando direttamente da un campo di compilazione a un altro subito dopo una modifica serve un secondo clic (comportamento precedente, confermato nel collaudo) [F];
  - collaudo su smartphone reale rimandato: il comportamento sul telefono è verificato solo con il telefono emulato nei test [V] [C sul dispositivo reale];
  - alla chiusura della pagina il completamento del salvataggio non è garantito dal browser (su iPhone/Safari la richiesta di conferma spesso non compare) e non esiste una copia di emergenza nel dispositivo [V, codice].

## 4. Repository

- 13 branch remoti [V, 9/12]: `claude/busy-newton-x2ecwu` (A6, integrato), `main`, `docs/protocollo-sviluppo`, `claude/integrazione-main-p1-p2`, `claude/amazing-allen-p4rz9q`, `rc/khub-idee-import`, `production-pre-direzione-3`, `production-pre-colori-d3`, `recupero/direzione-3`, `feat/history-remove-aggregate-summary`, `hotfix/sonnet-5-5`, `feat/canonical-ingredients-ci3`, `claude/dreamy-rubin-ysj8o8`.
- 10 tag di archivio (`archivio/*`, `production/*`); 210 commit storici tutti raggiungibili [V, 5/12].
- Nessuna protezione di branch o tag su GitHub [F].

## 5. Database e migrazioni

- **Migrazioni nel repository:** 0001–0016 [V]. Il numero 0009 manca: corrisponde agli ingredienti canonici, applicati in Production ma rimasti su un branch.
- **Production:** verifica del 24/11 con query di sola lettura [F]. Conforme fino alla 0016, con cinque differenze note e lasciate invariate per decisione:
  1. manca la chiave esterna `variants.origin_variant_id`; nessun riferimento orfano;
  2. e 3. tabella e colonne `canonical_ingredient_id` della 0009 (3 record);
  4. `m2_turns` senza policy (RLS attiva, accesso solo dal server): **non ripristinare** la policy permissiva;
  5. trigger `trg_variants_touch_contenuto_modificato_il`, non versionato nel repository; corpo letto il 13/12/2026 [F]: alla creazione la data di modifica si imposta solo se c'è la firma del contenuto; in aggiornamento resta invariata se la riga non aveva firma, cambia solo se la firma cambia. Non dipende da intenzioni e criteri [V, confronto con il codice].
- **Altre particolarità:**
  - 31 Ricette con firma del contenuto ma senza data di modifica [F]; questione rinviata, senza date retroattive (DECISIONI E7);
  - lo script `docs/proposte/elimina_scheda_se_vuota.sql` non si installa più dopo la 0013 [V];
  - nessun registro automatico delle migrazioni applicate: `schema_migrations` è vuoto [F].
- **KHUB Test:** stato delle migrazioni 0015 e 0016 [C]. Non mantenuto allineato nella fase MVP (DECISIONI E9). Nella Preview di A6 (6–9/12) il salvataggio di una Scheda non è riuscito; la verifica sul codice esclude una regressione di A6 (salvataggio invariato, stesso esito con `main` e A6 nella demo locale) [V]; causa nell'ambiente di prova non verificata [C].
- Gli «Stato» scritti nei documenti `docs/migrations/*` e `docs/import-engine/*` sono **storici**: questo file è l'unica fonte dello stato attuale.

## 6. Backup, sicurezza e verifiche

- **Git:** backup completo sul Mac (copia speculare e bundle), checksum e prova di ripristino del repository riusciti, 26–27/11 [F].
- **Database Production:**
  - backup manuale del **solo schema `public`**, del 26/11 alle 21:53 (832 KB, 18 tabelle); integrità e leggibilità verificate [F];
  - **non è stata effettuata una prova di ripristino dell'intero database** [F];
  - **backup prima del rilascio di A6, 9/12/2026 alle 18:29** [F]:
    - file `~/KHUB-backup/KHUB-production-20261209-182821.dump` sul Mac della fondatrice, 866 KB;
    - formato custom, schema `public`, struttura e dati; `TABLE DATA`: 18; `pg_restore --list` eseguito correttamente;
    - SHA-256 `8c8aed3f113e37e116e6deda61a0829fc4ba40eeda89308a8fec1da366cc9e24`;
    - conteggi prima del backup: recipes 144, variants 229, ingredients 1614, production_sessions 28, ideas 5;
    - collegamento tramite Session pooler, password digitata a mano; nessuna modifica a password o configurazioni;
    - **nessuna prova di ripristino effettuata**;
    - procedura per i prossimi rilasci: `docs/release/backup-production.md`.
  - **backup prima del rilascio della correzione di 3b, 11/12/2026 alle 22:11** [F]:
    - file `KHUB-production-20261211-221042.dump`, 870 KB; `TABLE DATA`: 18; `pg_restore --list` eseguito correttamente;
    - SHA-256 `c1026b52df199d04d231643e8c30f2cba6bd57ee5c42a618bb2d0b961c8a169e`;
    - comprende il salvataggio parziale del collaudo di 3b (testo del Consulto senza le osservazioni); precede la prima scrittura di dati di 3b nel database;
    - **nessuna prova di ripristino completo effettuata**.
  - **backup prima del rilascio di 4a, 15/12/2026 alle 00:06 CET** [F]:
    - file `~/KHUB-backup/KHUB-production-20261215-000538.dump`, 872 KB; `TABLE DATA`: 18; `pg_restore --list` eseguito correttamente;
    - SHA-256 `4af9b705d934fe32da1aa1abf281abbeb35816a0e676abaab82edc8ce1d5a638`;
    - conteggi prima del rilascio: recipes 146, variants 232, ingredients 1626, production_sessions 31, ideas 5, l2_items 212, l3_items 0, m2_turns 30; `intention_current`, `criteria_current`, `intention_initial`, `criteria_initial` valorizzati: 0;
    - **nessuna prova di ripristino effettuata**.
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

**Suite ordinaria:** 74 suite in `scripts/` (alcune nel browser con Playwright), senza servizi reali. Comando in `CLAUDE.md` §6.

Esito di riferimento al 15/12 su `d9051eb` (4a) [V]:
- **73 superate su 74**, compreso il nuovo `test-4a-intenzioni-consulto` (27 casi, risposte AI simulate, flusso reale client–server con PostgREST simulato che applica i vincoli di `variants`, `l2_items`, `l3_items` e il corpo reale del trigger): dei 21 casi della prima versione, 20 falliscono sul codice `c7d9037` (B3 passava già); i 6 casi aggiunti sul salvataggio di MichelinAI (X1, X2, D1–D4) falliscono su `8c8b659`;
- **1 fallita nota:** `test-m2-contract` (stesso controllo, preesistente).
- Test esistenti aggiornati dove 4a cambia davvero il comportamento (adozione sostituita dall'acquisizione, nuovo contenuto della richiesta all'AI, nessun ripristino della ricetta dopo un salvataggio di MichelinAI non confermato, impronte ed elenchi delle funzioni modificate), con la motivazione nel codice.
- `test-supabase-roundtrip` e `test-m1-live` non eseguiti.

Esito di riferimento all'11/12 su `f71338a` (correzione di 3b) [V]:
- **72 superate su 73**; `test-3b-consulto-rivalutazione` ha 21 casi e i suoi server simulati applicano il vincolo reale `l2_items_handoff_iff_source_chk`, letto dalle migrazioni; sul codice `c31fce3` falliscono R5, R12, R14–R16, R18, R20, R21 (rifiuto del database come nel collaudo);
- **1 fallita nota:** `test-m2-contract` (stesso controllo).
- `test-supabase-roundtrip` (database reale) non eseguito.

Esito precedente al 9/12 su `915735a` (3b) [V]:
- **72 superate**, compreso il nuovo `test-3b-consulto-rivalutazione` (18 casi, risposte AI simulate; tutti falliscono su `646f300`; R18 descrive anche un comportamento già presente nella prima versione di 3b);
- **1 fallita nota:** `test-m2-contract`, contratto superato (stesso controllo di prima).
- Rispetto a `b3fbbec` cambiano il test nuovo, le impronte e gli elenchi delle funzioni modificate e i simulatori del Consulto; in `test-m1` e `test-p2-continuita-consulto` i controlli sul vecchio ripristino del Consulto descrivono il nuovo comportamento autorizzato (risultato in pagina «Non salvato · Riprova»).

Esito precedente al 9/12 su `b3fbbec` (3a) [V]:
- **71 superate**, compreso il nuovo `test-3a-clic-salvataggio` (18 casi: 17 falliscono sul codice precedente, uno è un controllo di conservazione; parte nel browser sulla demo locale, dati sintetici, nessuna AI);
- **1 fallita nota:** `test-m2-contract`, contratto superato.
- Rispetto a `8239df3` (A6: 70 superate) cambiano solo il test nuovo e gli elenchi delle funzioni modificate in `test-fase1a-l3-storico` e `test-preview-direzione-3`.

**Test che richiedono servizi reali:** `test-m1-live` (applicazione pubblicata e AI reale) e `test-supabase-roundtrip` (database reale).
- Sono esclusi dalla suite ordinaria.
- Si eseguono solo con autorizzazione esplicita.
- Non sono stati eseguiti.

Le anomalie del §3 non sono intercettate dalla suite attuale.

## 8. Interventi concordati (in ordine)

1. Definizione del protocollo condiviso (`CLAUDE.md`, `STATO.md`, `DECISIONI.md`) — approvato e integrato in `main` il 6/12/2026; operativo.
2. Correzione dell'architettura della resa e delle porzioni — A6 (R1–R3) integrato in `main` il 9/12/2026; collaudo in Production positivo; **chiuso**.
3. Correzione del Consulto e dei problemi di clic e autosalvataggio, in due interventi (DECISIONI E12, C5):
   - **3a** — clic persi e salvataggio automatico: integrato in `main` e rilasciato il 9/12/2026; collaudo in Production positivo; **chiuso** con limiti residui documentati (§3);
   - **3b** — rivalutazione delle osservazioni del Consulto (C5): rilasciato il 9/12/2026; collaudo sospeso l'11/12 per il rifiuto del database sulle osservazioni «aggiornate»; correzione rilasciata l'11/12 (`f71338a`); **collaudo funzionale in Production in attesa**; non ancora chiuso.
4. Collaudo delle correzioni.
5. Ripresa dello sviluppo delle funzionalità:
   - **4a** — intenzioni e criteri dello chef, autonomia del Consulto, regola di 3b estesa al salvataggio di MichelinAI: rilasciato il 15/12/2026; **collaudo funzionale in Production in attesa**; non ancora chiuso;
   - **4b**: non implementato; da definire e autorizzare;
   - **data del Consulto**: intervento separato e successivo.

Per i punti 2 e 3, soluzione tecnica, gestione dei dati preesistenti e perimetro vanno discussi e approvati prima di implementare.

## 9. Questioni aperte o rinviate

- Chiave Anthropic storica e token GitHub: vedi §6 [C].
- Origine dei valori 68 × 20 della ricetta importata del collaudo; numero di Ricette e sessioni con Obiettivo diverso dalla resa [C]. Dopo A6 i vecchi valori restano nel database ma non sono più usati.
- Condividi: eventuale rimozione da valutare separatamente (DECISIONI A9).
- **Possibili migliorie emerse dal collaudo di A6** (annotate, non decise né pianificate):
  - campo «Resa prevista» del LAB più riconoscibile;
  - ridondanza tra le modalità «In peso» e «Peso totale» quando la resa è espressa in peso;
  - accesso più intuitivo allo Storico;
  - leggibilità della resa normalizzata nello Storico;
  - distinzione terminologica tra peso teorico e peso effettivo;
  - salvare un'importazione come Idea: non implementato nell'interfaccia; il server e il database gestiscono già Idee di tipo «testo» con anteprima (P2-a.1), ma nessuna schermata le crea. Oggi l'importazione apre sempre l'anteprima della Ricetta, in tutte le modalità; non è una regressione di A6 [V].
- Codice rimasto senza uso dopo A6: `targetSummaryShort`, `targetPrintParts`, `onVarPortions`, `onVarGpp`, `onVarIngQty`; lettura dei campi Porzioni/G per porzione (non più presenti) nel salvataggio dell'anteprima di importazione [V]. Nessun effetto; pulizia da valutare.
- Rivalutazione del metodo operativo prima dell'ingresso di utenti esterni (DECISIONI E8, E9).
- Appunti della Ricetta e risultati di Produzione nel contesto AI: rinviati (DECISIONI D2, D6).
- Nuova Bozza da Ricetta attiva con continuità selettiva: principio approvato, implementazione rinviata (DECISIONI A2).
- Ricette senza data di modifica: rinviata (DECISIONI E7).
- Test con utenti esterni: rinviata, da affrontare prima di coinvolgerli (DECISIONI E8).
- Ingredienti canonici: funzione sospesa (DECISIONI D4).
- Audit economico AI (branch `claude/dreamy-rubin-ysj8o8`): da riprendere nella documentazione dopo verifica dei contenuti riservati (DECISIONI D5).
- Piano Supabase, prova di ripristino, documentazione degli oggetti del DB non versionati: da decidere (audit generale, P1).
- Salvataggio transazionale del server e distinzione tra errori permanenti e temporanei: rinviati (4a).
- Collaudo di 4a con interruzione della rete: distinguere il fallimento della chiamata AI (nessuna risposta, errore di MichelinAI, nulla da salvare) dal fallimento del salvataggio dopo la risposta (risposta visibile, «Riprova salvataggio» e «Non salvato · Riprova»).
- Nei test esistenti diversi da `test-4a-intenzioni-consulto` la simulazione del trigger resta quella precedente (data aggiornata quando cambia la firma); il comportamento reale è riprodotto solo nel test di 4a [V].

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
- `docs/release/` (compresa la procedura di backup di Production, `backup-production.md`);
- `demo/direzione-3/LEGGIMI.md`.

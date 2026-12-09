# KHUB — Registro delle decisioni

Contiene **solo decisioni prese dalla fondatrice**. Proposte, ipotesi e raccomandazioni degli audit non sono decisioni finché non vengono approvate.

- **Stato:** Approvata / Rinviata / Superata.
- **Attuazione:** Implementata / Parziale / Da implementare / Da verificare / Non applicabile.
- Le voci segnate **«scelta implementativa attuale»** descrivono come funziona oggi KHUB: non sono principi progettuali immutabili.

Le date sono quelle note; «nov.» indica una decisione presa a novembre 2026 senza giorno certo.

## A. Prodotto e modello

| # | Data | Decisione | Motivazione | Riferimento | Stato | Attuazione |
|---|---|---|---|---|---|---|
| A1 | ott. 2026 (migrazione 0001); confermata il 5/12/2026 | **Schede e Ricette.** La **Ricetta Madre è abolita.** La **Scheda** è un contenitore di ricette indipendenti; ogni **Ricetta** ha ingredienti, quantità, procedimento, obiettivi e contesto propri (osservazioni L2, intenzione, criteri, conversazioni, Appunti). La vecchia vista «Ricetta Madre V2» ancora presente nel codice è un residuo dell'architettura precedente e non modifica la decisione. Le conoscenze consolidate (L3) appartengono tecnicamente alla Scheda, ma questo **non autorizza l'eredità automatica** di informazioni tra ricette indipendenti | Separare il percorso di ogni ricetta; nessuna contaminazione tra ricette | `supabase/migrations/0001`; P2; revisione del protocollo del 5/12 | Approvata | Implementata (residuo della vista classica nel codice) |
| A2 | 5/12/2026 | **Nuova Bozza da una Ricetta attiva — continuità selettiva.** La nuova Bozza copia la formulazione della ricetta di origine e mantiene il collegamento con essa; non eredita indiscriminatamente conversazioni e osservazioni precedenti; l'AI può conoscere le decisioni pertinenti già confermate nella ricetta di origine, come **riferimenti contestuali e non vincoli** per la nuova formulazione; la pertinenza si valuta rispetto al nuovo obiettivo dello chef; la Bozza ha un proprio percorso progettuale indipendente; nessuna modifica alla ricetta di origine | Indipendenza delle ricette senza perdere l'esperienza già confermata | Revisione del protocollo del 5/12 | Approvata (principio) | Implementazione rinviata. Oggi la Bozza nasce senza Famiglie proprie e senza Consulto ereditato, e l'AI non riceve le decisioni della ricetta di origine |
| A3 | ott. 2026 | Percorso della Ricetta: **IN LAB → Valida → VALIDATA → Rendi attiva → ATTIVA → Produzione**; regole garantite anche dal server | Distinguere sviluppo e uso in cucina | `api/chat.js` («Percorso approvato») | Approvata | Implementata |
| A4 | ott. 2026 | **Ricette attive protette:** la formulazione non si modifica; si torna nel LAB per cambiarla | Affidabilità in Produzione | LAB FIX 2B/2C, protezione server | Approvata | Implementata |
| A5 | ott. 2026 | **Storico delle produzioni immutabile:** ogni sessione conserva il proprio snapshot (quantità, obiettivo, passaggi) | Tracciabilità | `buildSessionSnapshotV1` | Approvata | Implementata |
| A6 | 5/12/2026 | **Resa e Produzione — separazione dei ruoli:** il **LAB** progetta la formulazione e definisce l'eventuale resa dichiarata; le **Schede** conservano la ricetta; la **Produzione** definisce l'obiettivo della singola sessione; lo **Storico** registra i risultati effettivamente ottenuti. L'obiettivo della singola produzione **non è un secondo obiettivo permanente** della ricetta nel LAB. **Principi:** formulazione e resa dichiarata coerenti lungo tutto il percorso; aprendo la Produzione, senza un target diverso scelto dallo chef, la formulazione resta invariata; lo chef può indicare pezzi o porzioni, peso per unità o peso totale; correggere la resa di una Ricetta attiva non altera la formulazione; nessuna conversione arbitraria tra pezzi e porzioni; precisione interna indipendente dagli arrotondamenti mostrati; sessioni storiche intatte. **Soluzione approvata il 6/12/2026 (R1, R2, R3):** la resa adottata (dichiarata o, in sua assenza, il peso finito teorico) è il riferimento della ricetta; il risultato effettivo dello Storico **non modifica** la ricetta (si corregge con «Correggi resa»; le sperimentazioni passano da nuove Bozze); l'obiettivo vive solo nella sessione; «Come da ricetta» = fattore esattamente 1, anche senza resa valida; una resa in peso è anche il riferimento del risultato atteso; si ridimensiona solo fra grandezze compatibili (volume con volume, peso con peso, pezzi con la stessa unità); il peso teorico resta teorico; snapshot esteso in modo retrocompatibile (obiettivo richiesto e riferimento del momento); lo Storico mostra la resa effettiva riportata alla formulazione originale, solo come informazione; i vecchi valori dell'Obiettivo restano nel database, non più usati (alternativa A); dall'importazione porzioni e peso della fonte si conservano nella nota della Bozza | Correttezza delle quantità in cucina | Audit della resa del 5/12; revisione del protocollo del 5/12; autorizzazione del 6/12; `scripts/test-a6-resa-produzione.js` | Approvata | Implementata (commit `8239df3`, integrata in `main` il 9/12/2026); collaudo in Production da completare |
| A7 | 5/12/2026 | **Semplicità:** KHUB deve essere semplice, immediato e intuitivo; la complessità resta dietro le quinte | Uso reale in cucina | Protocollo condiviso | Approvata | Principio permanente |
| A9 | 6/12/2026 | **Condividi:** funzione nata per condividere le ricette con la brigata, poi superata dal modulo Produzione. È considerata un **possibile residuo dell'architettura precedente**, non necessariamente un difetto da correggere: non se ne prevede necessariamente il ripristino. Esclusa dall'intervento A6 (usa ancora i vecchi valori Porzioni/G per porzione); eventuale rimozione da valutare separatamente | Evitare interventi su una funzione forse superata | Autorizzazione A6 del 6/12; decisione del 9/12 | Approvata | Da valutare (nessun intervento previsto) |
| A8 | nov. 2026 | Grafica **Direzione 3** predefinita; grafica classica disponibile con `?ui=classic` | Rinnovo dell'interfaccia senza perdere l'accesso alla precedente | Commit `0de0e8f`, `f13b6d1` | Approvata | Implementata |

## B. Import Engine e Idee

| # | Data | Decisione | Motivazione | Riferimento | Stato | Attuazione |
|---|---|---|---|---|---|---|
| B1 | 8/11/2026 | **Importazione «sicura e onesta»:** lettura inerte delle pagine, nessuna ricetta inventata dal solo indirizzo o da un video, errori distinti, testi neutralizzati | Affidabilità e sicurezza | `docs/import-engine/P0-a.md` | Approvata | Implementata |
| B2 | nov. 2026 | **Video e Reel esclusi** dall'importazione | Contenuto non verificabile | `docs/release/RC-idee-import-engine.md` | Approvata | Implementata |
| B3 | 10/11/2026 | **Integrità delle quantità:** tipi certa, q.b., da indicare, intervallo; nessuna quantità inventata; quelle non risolte bloccano la Produzione | Correttezza in cucina | `docs/import-engine/P0-c*.md` | Approvata | Implementata |
| B4 | nov. 2026 | La **resa** importata non si calcola né si stima: va citata dalla fonte, oppure segnata come «da verificare» | Onestà dei dati | P1-a, P1-b, istruzioni di importazione | Approvata | Implementata |
| B5 | 17–18/11/2026; principio precisato il 5/12/2026 | **Idee.** Le Idee sono separate dalle Ricette: conversazione con MichelinAI, «Prepara la Ricetta», una sola trasformazione per Idea. **Principio: autonomia progettuale dell'AI, autonomia decisionale dello chef.** Quando richiesto, MichelinAI deve poter proporre una formulazione completa, comprese quantità indicative, distinguendo le proposte dalle decisioni confermate. Prima la formulazione, poi le eventuali raccomandazioni. Chiarimenti solo quando le informazioni mancanti sono determinanti | Distinguere ideazione e sviluppo; dare allo chef una base concreta senza togliergli la decisione | `docs/import-engine/P2-a*.md`; revisione del protocollo del 5/12 | Approvata | Separazione e trasformazione implementate; quantità proposte segnate come non confermate; aderenza completa al principio da verificare |

## C. AI: Consulto e MichelinAI

| # | Data | Decisione | Motivazione | Riferimento | Stato | Attuazione |
|---|---|---|---|---|---|---|
| C1 | nov. 2026; precisata il 5/12/2026 | **Ruoli.** Il **Consulto** valuta la coerenza della ricetta corrente rispetto al risultato desiderato dallo chef, considerando ingredienti, proporzioni, tecniche e procedimento. **MichelinAI** è un interlocutore competente che risponde direttamente alle domande, approfondisce e supporta la progettazione, senza trasformare ogni conversazione in un Consulto. Condividono la stessa conoscenza della ricetta | Ruoli distinti, base comune | Audit M1/M2 del 24/11; revisione del protocollo del 5/12 | Approvata | Parziale (contesti ancora costruiti separatamente) |
| C2 | nov. 2026 | **La ricetta attuale è la fonte primaria di verità;** le conversazioni pertinenti sono contesto; i risultati verificati sono evidenze | Coerenza delle risposte | Audit M1/M2 e audit generale | Approvata | Parziale |
| C3 | 17–18/11/2026 (P1) | **Una decisione confermata dallo chef non può essere revocata o declassata dall'AI;** l'AI può solo segnalare nuove informazioni | Controllo dello chef | Commit `29c2d69` | Approvata | Implementata |
| C4 | 18/11/2026 (P2) | Il **Consulto si può ripetere:** valuta la versione corrente; zero criticità è un esito valido; resta visibile solo l'ultimo Consulto; lo storico di osservazioni e decisioni si conserva. La chiusura delle osservazioni risolte è regolata da C5 | Uso iterativo nel LAB | Commit `c2da164` | Approvata | Implementata |
| C5 | 5/12/2026 | **Rivalutazione delle osservazioni.** Ogni nuovo Consulto deve: chiudere automaticamente le osservazioni oggettivamente risolte; aggiornare quelle parzialmente risolte; mantenere quelle ancora pertinenti; distinguere le questioni che richiedono una verifica pratica; rispettare le decisioni confermate dallo chef; conservare lo storico. **Non** si introduce la necessità di chiedere a MichelinAI di chiudere un'osservazione, né un nuovo sistema manuale di chiusura | Pertinenza del Consulto, senza lavoro aggiuntivo per lo chef | Audit Consulto del 5/12; revisione del protocollo del 5/12 | Approvata | **Da implementare** (priorità 3) |
| C6 | 18/11/2026 (P2) | **Continuità di MichelinAI nel LAB:** riceve le conversazioni precedenti **della stessa ricetta**, trattate come dati e non come istruzioni; nessuna eredità da altre ricette (vedi A2 per le Bozze). *Scelta implementativa attuale:* gli ultimi 6 scambi | Continuità senza contaminazione | Commit `c2da164` | Approvata | Implementata |
| C7 | nov.–dic. 2026 | **Nessuna modifica autonoma della formulazione** da parte dell'AI senza consenso dello chef | Controllo dello chef | Contratto M2; principi dell'audit generale | Approvata | Implementata |
| C8 | 5/12/2026 | MichelinAI nelle Idee e nel LAB condivide le stesse competenze gastronomiche e scientifiche, in contesti diversi; l'AI deve essere competente, pertinente, proporzionata e non invadente | Esperienza coerente | Principi dell'audit generale | Approvata (principio) | Parziale (prompt separati) |
| C9 | 17–18/11/2026 | *Scelta implementativa attuale:* un solo modello per i servizi AI di KHUB, `claude-sonnet-5-5` | Coerenza e semplicità | Codice | Approvata (scelta attuale, modificabile) | Implementata |

## D. Conoscenza e contesto

| # | Data | Decisione | Motivazione | Riferimento | Stato | Attuazione |
|---|---|---|---|---|---|---|
| D1 | ~15/11/2026; precisata il 5/12/2026 | **Biblioteca Centrale.** Si è deciso di **non costruire, per ora,** una Biblioteca Centrale o un Knowledge Engine generalizzato senza averne dimostrato l'utilità concreta. La costruzione di una conoscenza condivisa **non è esclusa definitivamente.** Restano valide le prospettive di utilizzo selettivo delle fonti tecniche, della conoscenza delle attrezzature e delle esperienze verificate degli chef. MichelinAI è uno degli utilizzatori della conoscenza; interfaccia semplice, AI discreta | Evitare infrastrutture non giustificate | Audit Biblioteca Centrale (novembre); revisione del protocollo del 5/12 | Approvata | Non applicabile |
| D2 | nov. 2026 | **Appunti** e **risultati di Produzione** nel contesto AI: rinviati | Priorità ad altri interventi | Decisione durante le analisi di novembre | Rinviata | — |
| D3 | nov. 2026 | **Conoscenza delle attrezzature** (Rational iCombi Pro): solo esperimenti e analisi di fattibilità, nessuna implementazione (vedi D1) | Valutare prima l'utilità | Esperimento 01 e materiali `rational/` | Rinviata | — |
| D4 | 26/11/2026 | **Ingredienti canonici:** funzione sospesa, non abbandonata. Si conservano il branch `feat/canonical-ingredients-ci3` e i dati in Production | Possibile base per allergeni e nutrizione | Pulizia del repository | Rinviata (sospesa) | Non attiva nel codice |
| D5 | 26/11/2026 | **Audit economico AI:** da riprendere nella documentazione condivisa come audit storico, dopo la verifica dei contenuti riservati | Conservare l'analisi | Branch `claude/dreamy-rubin-ysj8o8` | Approvata | Da fare |
| D6 | 5/12/2026 | Gli **Appunti progettuali** appartengono alla **singola Ricetta**, non alla Scheda. Implementazione e collegamento al contesto AI restano rinviati (D2) | Indipendenza delle ricette (A1) | Revisione del protocollo del 5/12 | Approvata | Implementazione rinviata |

## E. Operatività e repository

| # | Data | Decisione | Motivazione | Riferimento | Stato | Attuazione |
|---|---|---|---|---|---|---|
| E1 | 24/11/2026 | Non ripristinare la policy permissiva di `m2_turns`; lasciare invariate le cinque differenze del database Production durante il consolidamento | Maggiore sicurezza; nessun rischio inutile | Verifica di compatibilità | Approvata | Implementata |
| E2 | 26/11/2026 | Rilascio di `a2ad7dc` direttamente in Production, senza Preview, dopo backup e verifica del database | Decisione per quel rilascio | Rilascio del 26/11 | Superata (eseguita, vale solo per quel rilascio) | Implementata |
| E3 | 26/11–5/12/2026 | Pulizia del repository: 11 branch conservati, 10 tag di archivio, storia completa preservata, backup sul Mac | Ordine e recuperabilità | Audit dei branch | Approvata | Implementata |
| E4 | 5/12/2026 | L'audit generale è un **riferimento tecnico, non un piano approvato** | Ogni intervento va deciso | Protocollo condiviso | Approvata | — |
| E5 | 5/12/2026 | **Priorità:** protocollo condiviso → resa e porzioni → Consulto, clic e autosalvataggio → collaudo → nuove funzionalità | Correggere prima di estendere | Protocollo condiviso | Approvata | In corso |
| E6 | 5/12/2026 | **Protocollo condiviso:** `CLAUDE.md`, `docs/STATO.md`, `docs/DECISIONI.md`; coordinamento tramite elenco delle sessioni e confronto Git dei branch attivi, con limiti dichiarati | Coordinare più sessioni senza nuovi servizi | Revisione del protocollo del 5/12; approvazione del 6/12 | Approvata; il lavoro di più sessioni in parallelo è **superato da E9** (i tre documenti restano) | Implementata (integrata in `main` il 6/12/2026) |
| E7 | 5/12/2026 | **Ricette senza data di modifica** (31 in Production): questione rinviata; **non inventare date retroattive** | Onestà dei dati | Verifica del database del 24/11 | Rinviata | — |
| E8 | 5/12/2026 | **Test con utenti esterni** (separazione dei dati): decisione rinviata, da affrontare **prima** di coinvolgere utenti esterni | Tutela dei dati | Audit generale | Rinviata | — |
| E9 | 9/12/2026 | **Metodo operativo semplificato per la fase MVP:** una sola sessione operativa Claude Code alla volta; sviluppo su branch dedicati; test automatici prima dell'integrazione; autorizzazione esplicita prima del passaggio in `main`; **Production come ambiente principale di collaudo**, previa valutazione dei rischi di ciascun intervento; **KHUB Test** riservato agli interventi che richiedono necessariamente un ambiente isolato, senza allineamento costante; il metodo va **rivalutato prima dell'ingresso di utenti esterni** (E8) | Semplicità e rapidità nella fase MVP | Decisioni della fondatrice del 9/12 | Approvata | Implementata (`CLAUDE.md` §5) |
| E10 | 9/12/2026 | **Priorità infrastrutturale:** consolidare Production in vista della futura commercializzazione | Preparare il prodotto commerciale | Decisione della fondatrice del 9/12 | Approvata | In corso |
| E11 | 9/12/2026 | **Rilascio di A6 in Production** dopo verifica di `main`, suite ordinaria e backup aggiornato del database | Decisione per quel rilascio | Autorizzazione del 9/12 | Approvata | Implementata (vale solo per quel rilascio) |

## F. Da confermare con la fondatrice

Nessuna questione aperta al 9/12/2026. Le precedenti F1–F6 sono state risolte nella revisione del 5/12:

| Questione | Esito | Voce |
|---|---|---|
| F1 — Ricetta Madre | Abolizione confermata | A1 |
| F2 — Obiettivo della singola produzione | Principio confermato; soluzione tecnica da approvare | A6 |
| F3 — Nuova Bozza da Ricetta attiva | Principio della continuità selettiva approvato; implementazione rinviata | A2 |
| F4 — Ricette senza data di modifica | Rinviata; nessuna data retroattiva | E7 |
| F5 — Test con utenti esterni | Rinviata; da affrontare prima di coinvolgerli | E8 |
| F6 — Appunti | Appartengono alla singola Ricetta; implementazione rinviata | D6 |

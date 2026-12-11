# KHUB — Regole per le sessioni Claude Code

Questo file vale per **ogni** sessione che lavora su KHUB. Leggilo per intero prima di fare qualsiasi cosa.

## 1. Chi decide

- La fondatrice decide su progetto, priorità e operazioni. Tu analizzi, proponi ed esegui solo ciò che è stato autorizzato.
- Metodo di lavoro, sempre in quest'ordine: **ANALISI → DISCUSSIONE → DECISIONE → IMPLEMENTAZIONE → TEST**.
- **Nessuna implementazione senza autorizzazione esplicita.** Un'analisi approvata non autorizza a implementare.
- Prima di ogni intervento spiega:
  - il problema;
  - le alternative;
  - vantaggi e rischi di ciascuna;
  - la tua raccomandazione.
- Resta nel perimetro autorizzato:
  - non estenderlo;
  - non correggere problemi estranei, nemmeno se piccoli;
  - segnalali a parte, alla fine.

## 2. Inizio di ogni sessione

1. Esegui `git fetch origin`.
2. Leggi le versioni **aggiornate su `origin/main`** di `docs/STATO.md` e `docs/DECISIONI.md`, non soltanto quelle del tuo branch:
   `git show origin/main:docs/STATO.md` e `git show origin/main:docs/DECISIONI.md`.
3. Verifica lo stato reale del repository:
   - branch e commit attuali;
   - `git status` (modifiche locali);
   - posizione di `main` rispetto al tuo branch.
4. Verifica che non ci sia un'altra sessione operativa in corso (vedi §5) **prima** di modificare il codice.
5. Se qualcosa non corrisponde a `STATO.md`, fermati e segnalalo.

## 3. Cosa non fare senza autorizzazione esplicita

- Modificare `main`, integrare (merge), pubblicare in Production o avviare deployment.
- Modificare il database:
  - migrazioni, dati, policy;
  - Supabase Test o Production;
  - oppure configurazioni Vercel (variabili, impostazioni).
- Creare, spostare o cancellare tag; cancellare branch; forzare un push.
- Effettuare chiamate AI reali a pagamento. I test usano risposte simulate.
- Introdurre nuove dipendenze, servizi o infrastrutture.
- Fare riscritture, refactoring generalizzati o modifiche puramente estetiche al codice.

**Commit e push sul branch dedicato:**
- sono consentiti nell'ambito di un'implementazione autorizzata;
- non autorizzano merge, modifiche a `main` o pubblicazioni in Production.

Un push su un branch genera una **Preview** su Vercel solo se il branch è ammesso dall'impostazione «Ignored Build Step»; altrimenti la build viene annullata. Verifica, per quanto possibile, l'esito e riportalo nel resoconto.

## 4. Sviluppo

- Lavora su un **branch dedicato** all'attività, creato dal `main` aggiornato. Mai direttamente su `main`.
- **File delicati:** `khub_mvp.html` (tutta l'interfaccia) e `api/chat.js` (tutto il server). Modifiche minime e mirate.
- **Da non toccare senza una decisione specifica:**
  - motore di ridimensionamento (`computeSessionScaling`) e calcolo dei pesi;
  - regole di sicurezza del server e `middleware.js`;
  - protezione delle Ricette attive;
  - snapshot delle sessioni di Produzione;
  - `lib/reconciliation.js`;
  - migrazioni già applicate.
- **Database:**
  - ogni modifica allo schema è un nuovo file in `supabase/migrations/` con verifica di sola lettura prima e dopo e script di rollback;
  - lo applica la fondatrice, solo dopo approvazione.
- **Persistenza (regola obbligatoria, decisione della fondatrice dell'11/12/2026):** ogni intervento che cambia cosa viene salvato o come (campi, valori, collegamenti, ordine o forma delle scritture) deve verificare **prima** di implementare:
  - le migrazioni in `supabase/migrations/` che riguardano le tabelle e le colonne coinvolte;
  - i vincoli effettivi del database Production su quelle tabelle (controlli, chiavi, valori ammessi), con query di sola lettura eseguite dalla fondatrice quando serve;
  - i test di compatibilità pertinenti (per esempio `test-supabase-roundtrip`, solo con autorizzazione), e riprodurre i vincoli reali nei test simulati.
  
  I soli test simulati e la demo locale non dimostrano la compatibilità con il database reale: non applicano i vincoli. Nel piano e nel resoconto va indicato cosa è stato verificato e cosa resta da confermare.
- **Sicurezza:**
  - testi dell'utente e contenuti AI vanno mostrati con la protezione appropriata al punto in cui compaiono (testo in pagina, attributi, indirizzi, PDF, testi condivisi); mai inseriti come codice eseguibile;
  - nessuna chiave o credenziale nel codice, nei documenti o nella chat;
  - ogni nuova chiamata AI passa da un'azione dedicata del server.

## 5. Metodo operativo della fase MVP (DECISIONI E9)

- **Una sola sessione operativa Claude Code alla volta.** Le sessioni di sola analisi non modificano codice, branch o configurazioni.
- **Verifica a inizio sessione** (con i limiti da dichiarare nel resoconto):
  - l'**elenco delle sessioni Claude Code**, se lo strumento è disponibile: nessun'altra sessione operativa in corso;
  - dopo `git fetch origin`, nessun branch con lavoro recente non integrato che tocchi gli stessi file (`git diff --stat origin/main...origin/<branch>`).
  - Limiti: le modifiche non pubblicate non sono visibili; le sessioni avviate sul computer possono non comparire nell'elenco.
- Se trovi un'altra sessione operativa o modifiche concorrenti, **fermati e chiedi**.
- **Integrazione su `main`:** solo con autorizzazione esplicita, una alla volta, dopo aver verificato di nuovo lo stato di `main` e rieseguito la suite ordinaria.
- **Collaudo:** durante la fase MVP l'ambiente principale di collaudo è **Production**, dopo l'integrazione autorizzata e **previa valutazione dei rischi** dell'intervento, presentata alla fondatrice. La valutazione indica sempre:
  - cosa cambia per lo chef e per i dati;
  - se serve un backup aggiornato del database prima del rilascio;
  - il deployment Production attivo da usare per il ripristino e come ripristinare.
- **KHUB Test** si usa solo per gli interventi che richiedono necessariamente un ambiente isolato (per esempio migrazioni rischiose). Non viene mantenuto allineato in questa fase: un problema osservato solo su KHUB Test non è di per sé una regressione e va verificato sul codice.
- **Priorità infrastrutturale:** consolidare Production in vista della commercializzazione.
- Il metodo va **rivalutato prima dell'ingresso di utenti esterni** (DECISIONI E8, E9).

Dai alla sessione un titolo leggibile: `KHUB · <attività> · <area>`.

## 6. Test

- Esegui i test pertinenti e, prima di chiedere un'integrazione, tutta la **suite ordinaria**:
  ```
  for t in scripts/test-*.js; do
    case "$t" in *test-m1-live.js|*test-supabase-roundtrip.js) continue;; esac
    node "$t"
  done
  ```
- I test che richiedono **servizi reali** (`test-m1-live`, `test-supabase-roundtrip`) sono esclusi dalla suite ordinaria. Si eseguono solo con autorizzazione esplicita.
- Per le prove nell'interfaccia prima dell'integrazione usa la demo locale (`demo/direzione-3/`, dati sintetici); il collaudo reale segue §5.
- Confronta l'esito con quello registrato in `STATO.md`: ogni differenza è una regressione finché non viene spiegata.
- **Non modificare i test per farli passare.**
  - Puoi aggiornare un test (per esempio un'impronta di funzione) solo se l'intervento autorizzato cambia davvero quel comportamento.
  - Spiega perché, senza togliere controlli né indebolirli.
- Per ogni correzione, quando possibile, aggiungi un test che fallisce sul codice precedente.

## 7. Comunicazione

- In italiano, con spiegazioni comprensibili anche a una persona non tecnica.
- Distingui sempre ciò che è **verificato** da ciò che è **ipotesi**.
- A fine intervento riporta:
  - modifiche effettuate (file e motivo);
  - test eseguiti ed esiti;
  - problemi residui o segnalazioni a parte;
  - stato del repository (branch, commit, push, eventuale Preview);
  - prossimo passo, in attesa di autorizzazione.

## 8. Aggiornamento di STATO.md e DECISIONI.md

- Si aggiornano **nell'ambito delle integrazioni autorizzate**, insieme alle modifiche che descrivono.
- In `STATO.md` vanno solo informazioni verificate. Ciò che non è verificato va marcato come da confermare.
- In `DECISIONI.md` vanno solo decisioni approvate dalla fondatrice. Proposte e raccomandazioni non sono decisioni.

## 9. Principio di prodotto

**KHUB deve essere semplice, immediato e intuitivo per lo chef.** La complessità tecnica resta dietro le quinte.

Prima di aggiungere qualcosa all'interfaccia o all'AI, chiediti se semplifica davvero il lavoro dello chef.

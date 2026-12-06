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
4. Verifica le sovrapposizioni con altre sessioni (vedi §5) **prima** di modificare il codice.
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

Ogni push può generare automaticamente un deployment **Preview** su Vercel. Verifica, per quanto possibile, se è stato generato e con quale esito, e riportalo nel resoconto.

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
- **Sicurezza:**
  - testi dell'utente e contenuti AI vanno mostrati con la protezione appropriata al punto in cui compaiono (testo in pagina, attributi, indirizzi, PDF, testi condivisi); mai inseriti come codice eseguibile;
  - nessuna chiave o credenziale nel codice, nei documenti o nella chat;
  - ogni nuova chiamata AI passa da un'azione dedicata del server.

## 5. Coordinamento tra sessioni

**Strumenti di coordinamento:**
- l'**elenco delle sessioni Claude Code**, se lo strumento è disponibile: titolo, branch, stato, ultimo aggiornamento;
- il **confronto Git dei branch attivi**: dopo `git fetch origin`, esegui `git diff --stat origin/main...origin/<branch>` per ciascun branch attivo, per vedere quali file tocca.

**Limiti** (da dichiarare quando riporti l'esito della verifica):
- le modifiche locali non ancora pubblicate sul branch non sono visibili;
- alcune sessioni possono non comparire nell'elenco (per esempio quelle avviate sul computer).

**Regole:**
- Analisi e progettazione possono procedere in parallelo.
- Le implementazioni possono procedere in parallelo **solo su aree indipendenti**, dopo averlo verificato.
- In caso di sovrapposizione, **fermati e chiedi**.
- Le integrazioni su `main`, quando autorizzate, si eseguono **una alla volta**. Prima di ciascuna, verifica di nuovo lo stato di `main`.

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
- Per le prove nell'interfaccia usa la demo locale (`demo/direzione-3/`, dati sintetici).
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

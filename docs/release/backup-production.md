# Backup del database Production prima di un rilascio

Procedura usata con successo il 9/12/2026 per il rilascio di A6 (esito in `docs/STATO.md` §6).
Si esegue dal Mac della fondatrice. **Nessuna credenziale va scritta in questo documento, nei comandi o in chat.**

## Prerequisiti

- **Postgres.app** installato, con `pg_dump` e `psql` disponibili nel Terminale (il 9/12: versione 17.11).
- Nessun file `~/.pgpass` e nessuna variabile `PG…` nel Terminale: i comandi chiedono sempre la password.
- Password del database Production (non quella di KHUB né la chiave secret). Il server di KHUB non la usa: accede al database con la chiave secret.

## 1. Conteggi prima del backup (sola lettura)

In Supabase, progetto **Production**, SQL Editor:

```sql
select 'recipes' t, count(*) from public.recipes union all
select 'variants', count(*) from public.variants union all
select 'ingredients', count(*) from public.ingredients union all
select 'production_sessions', count(*) from public.production_sessions union all
select 'ideas', count(*) from public.ideas;
```

Annotare i risultati.

## 2. Prova di collegamento (sola lettura)

Ogni comando legge l'indirizzo dagli appunti e ne toglie la parte password (anche il segnaposto `[YOUR-PASSWORD]`).

1. Copiare il comando e incollarlo nel Terminale, **senza premere Invio**.
2. In Supabase, progetto Production: **Connect → Session pooler** → copiare l'indirizzo. L'utente deve essere `postgres.<identificativo del progetto>`; l'identificativo deve coincidere con quello nell'indirizzo del browser del progetto Production.
3. Tornare nel Terminale e premere **Invio**.
4. Alla richiesta `Password:` **digitare la password a mano**. Incollarla ha causato errori il 9/12, probabilmente per caratteri invisibili.

```bash
U="$(pbpaste | tr -d '[:space:]' | sed -E 's#^(postgres(ql)?://[^:@/]+)(:[^@]*)?@#\1@#')"; PGPASSFILE=/dev/null psql -X -W "$U" -c "begin read only; select current_user as utente, current_database() as database, (select count(*) from public.recipes) as recipes; rollback;"
```

Il numero di `recipes` deve coincidere con il conteggio del punto 1.

## 3. Backup (schema `public`, struttura e dati, formato custom)

Stessa sequenza: incollare il comando, copiare il Session pooler da Supabase, Invio, password digitata a mano.

```bash
U="$(pbpaste | tr -d '[:space:]' | sed -E 's#^(postgres(ql)?://[^:@/]+)(:[^@]*)?@#\1@#')"; mkdir -p ~/KHUB-backup; F=~/KHUB-backup/KHUB-production-$(date +%Y%m%d-%H%M%S).dump; PGPASSFILE=/dev/null pg_dump -W "$U" --schema=public --no-owner --no-privileges --format=custom --file="$F" && echo "Backup: $F"
```

## 4. Verifica del file

Sostituire `NOME_FILE` con il percorso stampato al punto 3:

```bash
pg_restore --list NOME_FILE | grep -c "TABLE DATA"
```

```bash
ls -lh NOME_FILE && shasum -a 256 NOME_FILE
```

- `TABLE DATA` deve corrispondere al numero di tabelle di `public` (18 il 9/12/2026).
- Registrare in `docs/STATO.md` §6: data e ora, nome del file, dimensione, `TABLE DATA`, conteggi del punto 1, impronta SHA-256.

## Problemi già incontrati

- **`password authentication failed for user "postgres"`** (9/12): progetto, utente, ambiente del Mac e `.pgpass` verificati corretti; risolto digitando la password a mano invece di incollarla.
- **Limite:** il backup riguarda solo lo schema `public` (i dati di KHUB). Una prova di ripristino completa non è ancora stata eseguita (`docs/STATO.md` §6).

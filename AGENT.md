# Agent Guide — Nexus Treasure Hunt

Questo file contiene le regole operative per agenti e sviluppatori che modificano il progetto.

## Contesto Prodotto

Nexus Treasure Hunt è una treasure hunt digitale sul valore del tempo. L'esperienza deve restare misteriosa fino al reveal finale: non nominare Nexus, NexusAI o la soluzione di prodotto nei nodi precedenti.

Fonti di verità:

- `PRODUCT.md`: posizionamento, pubblico, tono, principi strategici.
- `DESIGN.md`: design system attuale. Preferirlo a `docs/02-ux-specifications.md` quando i due divergono.
- `docs/07-content.md`: struttura e regole degli enigmi.

## Struttura Principale

- `content/step_NN.json`: contenuto narrativo degli enigmi.
- `content/attachments/`: PDF e TXT usati dagli allegati.
- `src/components/StepForm/`: orchestrazione del nodo corrente.
- `src/components/PasswordInput/`: input risposta.
- `src/components/AttachmentViewer/`: apertura allegati.
- `src/app/document/[stepId]/`: pagina interna per leggere allegati testuali.
- `src/app/api/content/route.ts`: serve il contenuto dello step corrente.
- `src/app/api/validate/route.ts`: valida la risposta rispetto a `STEPS_CONFIG`.
- `scripts/generate-steps-config.ts`: genera una nuova config completa.
- `scripts/update-step-password.ts`: aggiorna una singola risposta in `.env.local`.

## Regole Sugli Enigmi

Ogni enigma deve avere:

- testo dell'enigma
- attività pratica dell'utente
- collegamento al fil rouge del tempo

La risposta deve essere coerente con la storia. Non usare placeholder come lettere greche se non sono motivate narrativamente.

Il copy deve usare italiano naturale e accenti corretti: `è`, `già`, `più`, `po'`.

Evitare che gli enigmi sembrino troppo legati al mondo del lavoro. Partire da situazioni quotidiane e universali; il valore professionale arriva dopo il reveal.

## Risposte E Password

Le risposte non stanno nei file `content/step_NN.json`. Sono hashate nella variabile `STEPS_CONFIG`.

Quando cambia una parola chiave:

1. Aggiornare la UI o il contenuto che la rivela.
2. Aggiornare l'hash in `.env.local`:

   ```bash
   npx tsx scripts/update-step-password.ts <stepId> <nuova-risposta>
   ```

3. Ricordare che anche l'ambiente di deploy deve ricevere la nuova `STEPS_CONFIG`.

Le risposte vengono normalizzate da `src/app/api/validate/route.ts` con `trim().toLowerCase()`.

## Allegati

Gli allegati PDF sono esposti tramite `/api/attachment/[stepId]`.

Se un PDF viene aperto tramite la pagina interna `/document/[stepId]`, deve esistere anche il relativo file `.txt` in `content/attachments/`.

Esempio:

- `content/attachments/step_02.pdf`
- `content/attachments/step_02.txt`

Quando modifichi uno script generatore di allegati, rigenera anche gli asset prodotti e verifica che il contenuto visibile sia coerente.

## UI E Design

Seguire `DESIGN.md`.

Principi importanti:

- Il tempo deve sembrare una risorsa che scorre, non una decorazione.
- Mobile-first: gli enigmi devono funzionare bene su viewport strette.
- Non creare landing page o spiegazioni prodotto prima del reveal.
- Evitare estetica terminal/hacker verde e glitch pesante: sono anti-riferimenti storici, non la direzione attuale.
- Evitare controlli ambigui con troppe opzioni. Preferire gesti chiari e feedback progressivo.

## Testing E Verifiche

Dopo modifiche a codice TypeScript o CSS:

```bash
npm run type-check
npm run lint
```

Per una verifica più ampia:

```bash
npm run build
```

Nota: se `npm run build` fallisce durante `Collecting page data` con `PageNotFoundError` su route esistenti, spesso è una cache `.next` sporca o un dev server concorrente. Fermare eventuali server locali, rimuovere `.next`, poi riprovare.

```bash
rm -rf .next
npm run build
```

## Dev Server

Avvio:

```bash
npm run dev
```

Se la porta `3000` è occupata, Next userà una porta successiva, per esempio `3001`.

## Sicurezza Operativa

- Non committare `.env.local`.
- Non loggare `STEPS_CONFIG`, JWT secret o hash completi nei messaggi finali.
- Non aggirare `progress_token`: gli step successivi devono restare accessibili solo dopo il progresso corretto.
- Non rimuovere il controllo sugli allegati: step maggiori di 1 richiedono token valido.

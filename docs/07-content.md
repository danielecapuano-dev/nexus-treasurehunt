# Content Specifications — Enigmi

Questo documento definisce come progettare, scrivere e implementare gli enigmi di Nexus Treasure Hunt.

## 1. Principio Narrativo

Il fil rouge dell'esperienza è il valore del tempo.

Il tempo è limitato per tutti. Non può essere comprato, venduto o recuperato. L'esperienza deve portare l'utente a riconoscere, un passo alla volta, quanto spesso il tempo venga disperso, misurato male o consumato nel tentativo stesso di controllarlo.

Il prodotto non va nominato prima del reveal. Prima della soluzione, l'utente deve immedesimarsi nel problema, non ricevere una promessa commerciale.

Testo iniziale di riferimento:

```text
Il tempo che hai davanti è limitato.
Non puoi comprarlo, venderlo o recuperarlo.
Puoi solo scegliere di dedicarlo alle cose importanti.
```

## 2. Anatomia Di Un Enigma

Ogni enigma deve passare il proprio concetto con tre elementi coordinati:

1. **Testo dell'enigma**
   La parte narrativa. Deve introdurre il concetto senza spiegarlo in modo didascalico.

2. **Attività pratica dell'utente**
   La parte giocabile. Deve far vivere il concetto, non solo verificarlo.

3. **Fil rouge dell'esperienza**
   Il collegamento con il valore del tempo. Deve essere implicito nel gesto richiesto all'utente.

Se uno dei tre elementi non sostiene gli altri, l'enigma va riscritto.

## 3. Regole Di Scrittura

- Non nominare Nexus, NexusAI o funzionalità di prodotto prima del reveal.
- Evitare risposte arbitrarie o scollegate dalla storia, per esempio lettere greche usate solo come progressione tecnica.
- La parola chiave deve nascere dal concetto dell'enigma o dall'attività pratica.
- Usare italiano naturale, con accenti corretti: `è`, `già`, `più`, `po'`.
- Evitare formulazioni artificiali quando si parla di tempo. Preferire espressioni realmente usate:
  - `un quarto d'ora`
  - `una mezz'oretta`
  - `cinque minuti scarsi`
  - `più o meno venti minuti`
  - `un attimo, poi un altro`
- Non rendere l'esperienza troppo legata al mondo del lavoro. Il tema deve partire da situazioni universali e quotidiane; il valore professionale può emergere solo dopo il reveal.
- Il tono deve restare enigmatico, sobrio, intelligente. Niente comicità esplicita, niente tutorialismi.

## 4. Regole Di Interazione

L'interazione deve essere semplice da capire ma significativa.

Preferire:

- Un gesto chiaro ripetuto più volte.
- Una trasformazione visiva che rende evidente il concetto.
- Feedback progressivo, non solo successo o errore finale.
- Puzzle risolvibili da mobile senza precisione da desktop.

Evitare:

- Troppe categorie contemporanee se la distinzione non è immediata.
- PDF o testi allegati come unica forma di attività per ogni nodo.
- Interazioni che sembrano bug o punizioni.
- Frustrazione gratuita: l'attrito deve comunicare il concetto, non ostacolare l'utente.

## 5. Stato Degli Enigmi

### Nodo 1 — Anomalia Nel Flusso

Concetto: anche quando tutto sembra tracciato, il tempo può nascondere anomalie.

Attività: l'utente consulta un registro e individua la riga che non appartiene al flusso.

Nota: questo nodo può restare più vicino al registro operativo, perché apre l'esperienza e introduce il tema della traccia.

### Nodo 2 — Tracciare Il Tempo È Complesso

Concetto: mantenere traccia del proprio tempo è complesso.

Attività: l'utente ricompone frammenti temporali separati e scopre quale contenitore ha raccolto più tempo disperso.

Messaggio implicito: se non riesci a vedere dove va il tuo tempo, diventa difficile proteggerlo.

### Nodo 3 — Il Paradosso Del Conteggio

Concetto: perdere tempo per contare il tempo è un paradosso.

Attività: l'utente distingue tra tempo `vissuto` e tempo `perso`. Le righe segnate come `perso` sono quelle in cui il tempo viene consumato per ricostruire, stimare, segnare o correggere altro tempo.

Quando il meccanismo si chiude, la parola chiave viene comunicata direttamente: `ciclo`.

Messaggio implicito: se contare il tempo ti costringe a spendere altro tempo, il conteggio diventa parte del problema.

### Nodo 4 — Da Definire

Il nodo 4 deve chiudere l'arco prima del reveal. Non deve usare più riferimenti placeholder come lettere greche o sequenze generiche.

Direzione consigliata: dopo aver riconosciuto il ciclo, l'utente deve arrivare al bisogno di spezzarlo o liberare tempo dalle operazioni che non meritano attenzione.

## 6. Checklist Per Nuovi Enigmi

Prima di implementare o approvare un enigma:

- Il concetto è chiaro in una frase.
- Il testo non nomina la soluzione di prodotto.
- L'attività pratica fa vivere il concetto.
- La parola chiave è coerente con la storia.
- L'interazione è usabile su mobile.
- Il copy usa italiano corretto e accenti reali.
- Il nodo non sembra una demo SaaS o un tutorial.
- Il puzzle non dipende da conoscenze esterne non introdotte dall'esperienza.
- La risposta backend è allineata alla parola rivelata o dedotta.

## 7. Implementazione Contenuti

I testi principali vivono in `content/step_NN.json`.

Campi supportati:

```json
{
  "title": "NODO_03",
  "body": "Testo narrativo dell'enigma.",
  "hint": "Suggerimento interno, se previsto.",
  "attachment": {
    "type": "pdf",
    "label": "ETICHETTA PULSANTE"
  }
}
```

Gli allegati vivono in `content/attachments/`.

Per gli allegati PDF con pagina di lettura interna, mantenere anche la versione `.txt` quando la UI usa `/document/[stepId]`.

Le risposte non sono definite nei JSON contenuto. Sono hashate dentro `STEPS_CONFIG` in `.env.local` o nella variabile d'ambiente del deploy. Quando cambia una parola chiave, aggiornare anche l'hash corrispondente.

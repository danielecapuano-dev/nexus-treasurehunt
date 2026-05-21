# UX Specifications — Nexus Treasure Hunt

## 1. Design Language

### 1.1 Tono Visivo

L'interfaccia deve evocare: **terminale di sistema segreto**, **archivio criptato**, **intelligenza nascosta**. Non è un gioco — è una scoperta. L'utente sente di aver trovato qualcosa che non era destinato a lui.

Riferimenti estetici:
- Terminal hacker anni '90 (verde su nero, scanlines)
- Interfacce di decrittazione cinematografiche
- Estetica brutalist-web minimale
- Glitch art controllato

### 1.2 Palette Colori

| Token | Valore | Uso |
|---|---|---|
| `--color-bg` | `#080808` | Sfondo principale |
| `--color-surface` | `#0f0f0f` | Card / contenitore step |
| `--color-primary` | `#00ff88` | Accento principale (verde terminale) |
| `--color-primary-dim` | `#00ff8840` | Glow, stato idle |
| `--color-text` | `#c8c8c8` | Testo corpo |
| `--color-text-muted` | `#4a4a4a` | Testo secondario, placeholder |
| `--color-error` | `#ff3333` | Feedback errore |
| `--color-error-dim` | `#ff333320` | Background errore |
| `--color-border` | `#1a1a1a` | Bordi sottili |
| `--color-scanline` | `#ffffff04` | Overlay scanline |

### 1.3 Tipografia

| Ruolo | Font | Peso | Dimensione |
|---|---|---|---|
| Corpo testo / enigma | `JetBrains Mono` | 400 | 16px / 1.7 line-height |
| Label / UI chrome | `JetBrains Mono` | 400 | 13px |
| Titoli criptici | `JetBrains Mono` | 700 | 20–28px |
| Input | `JetBrains Mono` | 400 | 18px |

Font delivery: Google Fonts o self-hosted (preferire self-hosted per privacy e velocità). Nessun font system fallback riconoscibile.

### 1.4 Iconografia e Simboli

Nessuna icon library riconoscibile (no FontAwesome, no Heroicons). Usare esclusivamente:
- Caratteri ASCII/Unicode: `▓ ░ █ ▄ ■ ◆ → ⟶ ⌛ ⟳`
- SVG inline custom minimal
- Simboli testuali come elementi decorativi

---

## 2. Layout Globale

### 2.1 Struttura Pagina

```
┌──────────────────────────────────────────────┐
│  [Overlay scanline — fixed, pointer-events:none] │
│                                                │
│  ┌────────────────────────────────────────┐   │
│  │         [Header minimalista]           │   │
│  │   ◆ NEXUS                    [??:??]   │   │
│  └────────────────────────────────────────┘   │
│                                                │
│  ┌────────────────────────────────────────┐   │
│  │                                        │   │
│  │         [Contenuto Step]               │   │
│  │                                        │   │
│  └────────────────────────────────────────┘   │
│                                                │
│  [Footer: stringa criptica fissa]              │
└──────────────────────────────────────────────┘
```

### 2.2 Header

- Logo testuale: `◆ NEXUS` (o variante criptica nello step 1, si rivela progressivamente)
- Destra: orologio live in formato `HH:MM:SS` — sottolinea il tema del tempo
- Nessuna navigazione, nessun menu

### 2.3 Footer

- Stringa fissa: `SISTEMA SICURO · CONNESSIONE CIFRATA · PROTOCOLLO ATTIVO`
- Testo in `--color-text-muted`, dimensione 11px
- Non cliccabile

### 2.4 Overlay Scanline

- `position: fixed`, `z-index: 9999`, `pointer-events: none`
- Background: repeating-linear-gradient di righe semitrasparenti
- Leggera animazione verticale continua (molto lenta, quasi impercettibile)

---

## 3. Schermate

### 3.1 Landing / Step 1

**Scopo**: attirare, insediare, creare curiosità immediata.

**Elementi**:
- Animazione di "boot sequence" al primo caricamento (testo che appare carattere per carattere, come un terminale che si avvia). Durata: 2–4 secondi. Skippabile con qualsiasi tasto.
- Dopo il boot: comparsa del testo dell'enigma con effetto typewriter.
- Prompt di input immediatamente sotto al testo.

**Boot sequence (placeholder narrativo)**:
```
INIZIALIZZAZIONE SISTEMA...
CARICAMENTO PROTOCOLLO NEXUS...
VERIFICA INTEGRITÀ... OK
ACCESSO RICHIESTO.
```

**Transizione in**: fade-in dall'oscurità totale.

---

### 3.2 Step Intermedi (2..N-1)

**Scopo**: mantenere tensione, approfondire il mistero.

**Elementi**:
- Transizione in: effetto glitch (distorsione orizzontale rapida, 300ms) + fade-in.
- Il testo dell'enigma NON appare tutto insieme: typewriter effect, 30ms per carattere, con pausa casuale ogni ~20 caratteri (simula decrittazione in corso).
- Un elemento visivo secondario opzionale: numero di step in codice (es. `LIVELLO_0x02`, `NODO_03`) — non rivela il totale.
- Il prompt di input appare solo dopo che il testo dell'enigma è completamente visualizzato (o dopo 1.5s di timeout).

---

### 3.3 Schermata di Errore (risposta errata)

**Scopo**: punire senza umiliare, mantenere l'atmosfera.

**Elementi**:
- Breve animazione glitch rosso (screen flash + distorsione, 400ms).
- Messaggio testuale criptico che cambia ad ogni tentativo (lista rotante):
  - `ACCESSO NEGATO.`
  - `IDENTIFICAZIONE FALLITA.`
  - `PROTOCOLLO DI SICUREZZA ATTIVATO.`
  - `PARAMETRI NON CONFORMI.`
- Il campo input si svuota e riceve focus automaticamente.
- Nessuna indicazione sul perché la risposta sia sbagliata.

**Dopo 5 tentativi falliti**:
- Il campo input viene disabilitato.
- Countdown visibile: `SISTEMA IN STANDBY: 00:60` che scala a ritroso.
- Messaggio: `TROPPI TENTATIVI. ATTENDI.`
- Dopo il countdown: il campo si riabilita e il contatore si resetta (con soglia escalation — vedi security spec).

---

### 3.4 Schermata di Successo (transizione step)

**Scopo**: ricompensare, alimentare l'hype per il prossimo step.

**Elementi**:
- Animazione di "decryption complete": testo che si risolve (caratteri random → testo reale), durata 600ms.
- Flash verde veloce.
- Messaggio criptico di conferma (durata 1.5s prima della navigazione automatica):
  - `ACCESSO CONSENTITO.`
  - `IDENTITÀ VERIFICATA. PROCEDERE.`
  - `PROTOCOLLO SUCCESSIVO IN CARICAMENTO...`
- Navigazione automatica allo step successivo. Nessun pulsante "avanti".

---

### 3.5 Step Finale — Reveal

**Scopo**: payoff emotivo, rivelazione brand, conversione.

**Elementi**:

1. **Sequenza di reveal** (automatica, ~4 secondi):
   - Schermata nera totale per 500ms.
   - Glitch intenso per 800ms.
   - Comparsa del logo Nexus (animazione da codice ASCII → logo vero).
   - Tagline appare: `Il tempo ha sempre avuto un pattern. Ora puoi vederlo.`

2. **Sezione di reveal prodotto**:
   - Breve descrizione di Nexus (2–3 righe max), sempre con font monospace.
   - Lista di 3 feature chiave con un'animazione di comparsa scalare.
   - CTA principale: **form email** per early access / waitlist.

3. **CTA secondaria**:
   - `Condividi il tuo accesso` → copia link o apre share sheet (testo predefinito: "Ho decifrato Nexus. Puoi farlo anche tu? [URL step 1]").

**Stile reveal**: mantiene l'estetica dark/terminale ma la palette si "apre" leggermente — il verde `--color-primary` diventa più luminoso, compare un sottile glow attorno al logo.

**Struttura visiva del reveal (dopo la sequenza animata)**:
1. Logo e nome del prodotto (prima volta che l'utente vede il brand reale)
2. Tagline — una sola riga
3. 3 feature chiave — lista compatta, una icona ASCII per ognuna
4. Sezione codice sconto:
   ```
   ┌──────────────────────────────────┐
   │  IL TUO ACCESSO                  │
   │                                  │
   │  ████████████████  [COPIA]       │
   │  NEXUS-XXXX-XXXX                 │
   │                                  │
   │  [ ACCEDI ALLA PIATTAFORMA → ]   │
   └──────────────────────────────────┘
   ```
   - Il codice è mostrato in chiaro, con pulsante "Copia" (clipboard API).
   - Il CTA è un link diretto alla piattaforma con `?ref=treasurehunt`.
   - Sotto il codice: testo criptico che ne sottolinea l'unicità (es. "Questo codice è stato generato per te. Non esiste una seconda copia.")

### 3.5b Schermata Reveal — Codici Esauriti

Mostrata quando l'utente completa la caccia ma il pool di codici è già terminato.

**Tono**: non è una sconfitta — l'utente ha completato qualcosa di difficile. Ma i codici erano limitati.

**Elementi**:
- Sequenza di reveal identica (l'utente non sa dell'esaurimento fino alla fine).
- Al posto del codice: messaggio criptico tipo:
  ```
  RISORSE ESAURITE.
  I [MAX_CODES] accessi disponibili sono stati distribuiti.
  Sei arrivato tardi — ma hai dimostrato di meritarlo.
  ```
- Campo email opzionale: "Lascia il tuo indirizzo. Se nuovi accessi saranno disponibili, sarai il primo a saperlo."
- Questo è l'UNICO contesto in cui appare un form email — e rimane facoltativo.

---

## 4. Componenti UI

### 4.0 Layout Step con Allegato

Quando uno step ha un allegato, il layout verticale è:

```
┌──────────────────────────────────────┐
│  [Titolo criptico opzionale]         │
│                                      │
│  [Testo dell'enigma]                 │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  [AttachmentViewer]            │  │
│  │  PDF o Video embed             │  │
│  └────────────────────────────────┘  │
│                                      │
│  > _  [Input password]  [Submit]     │
└──────────────────────────────────────┘
```

L'allegato è sempre posizionato **tra il testo e l'input** — l'utente legge l'indizio, consulta l'allegato, poi inserisce la risposta. Non è possibile invertire l'ordine.

### 4.1 `<PasswordInput>`

```
Stato: idle
┌──────────────────────────────────────────┐
│ > _                                      │
└──────────────────────────────────────────┘
Border: 1px solid --color-border
Background: transparent
Color: --color-primary
Cursor: blinking block (custom con CSS animation)

Stato: focus
Border: 1px solid --color-primary
Box-shadow: 0 0 8px --color-primary-dim

Stato: errore
Border: 1px solid --color-error
Animation: shake (translateX oscillation, 300ms)
Box-shadow: 0 0 8px --color-error-dim

Stato: disabled
Opacity: 0.3
Cursor: not-allowed
```

Il campo NON mostra: icone di visibilità password, label flottanti, autocomplete (`autocomplete="off"`), `spellcheck="false"`, `autocorrect="off"`.

### 4.2 `<SubmitButton>`

Visualmente minimalista: solo testo `[ ACCEDI ]` o `[ INVIA ]`. Nessun bordo decorativo prominente. Al hover: colore testo diventa `--color-primary`, transizione 150ms.

Posizionato a destra del campo input (layout inline su desktop, sotto su mobile).

### 4.3 `<EnigmaText>`

- Testo dell'enigma. Stile: `--color-text`, font monospace.
- Supporta `<em>` (corsivo) per enfasi narrativa.
- Supporta blocchi `<code>` inline per elementi testuali che sembrano codice/hash.
- Nessun altro markup HTML permesso nel testo.

### 4.4 `<CountdownTimer>`

```
SISTEMA IN STANDBY: MM:SS
```
- Aggiornato ogni secondo via `setInterval`.
- Colore: `--color-error`.
- Al raggiungimento di 00:00: scompare, campo input si riabilita.

### 4.5 `<AttachmentViewer>`

Wrapper che renderizza il sotto-componente appropriato in base al tipo di allegato.

**Variant: PDF**

```
Stato: non ancora aperto
┌──────────────────────────────────────┐
│  ▓ DOCUMENTO CIFRATO ALLEGATO        │
│  [ ACCEDI AL DOCUMENTO → ]           │
└──────────────────────────────────────┘
Border: 1px dashed --color-border
Background: --color-surface

Al click sul pulsante:
→ Il PDF viene aperto in una modale full-screen (su desktop)
  o in una nuova scheda (su mobile, dove la modale è impraticabile)
→ Il pulsante cambia testo: "DOCUMENTO APERTO"
→ La modale ha una X in alto a destra per chiudere
```

**Modale PDF (desktop)**:
- Overlay scuro 80% opacity
- `<iframe>` che punta a `/api/attachment/[stepId]`, altezza 80vh
- Header della modale: titolo criptico + pulsante chiudi
- Nessun pulsante di download nella UI (il browser potrebbe ancora permetterlo nativamente)

**Stato aperto (mobile)**:
- Pulsante che apre `/api/attachment/[stepId]` in nuova scheda (`target="_blank"`)
- Sotto il pulsante: nota criptica "il documento si apre in una finestra separata"

**Variant: Video**

```
┌──────────────────────────────────────┐
│  [Label criptica opzionale]          │
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │     [YouTube/Vimeo embed]      │  │
│  │     aspect-ratio: 16/9         │  │
│  │                                │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

- Embed via `<iframe>` con parametri di privacy massimale (vedi §sicurezza)
- `aspect-ratio: 16/9`, width: 100%
- Su mobile: touch-friendly, nessun controllo custom (si usa il player nativo della piattaforma)
- Il player non deve avere autoplay (rispetta le preferenze dell'utente e i limiti dei browser mobile)
- Nessun suggerimento di video correlati a fine video (`rel=0` per YouTube)

### 4.6 `<BootSequence>`

- Componente full-screen attivo solo al primo caricamento (sessione).
- Stato in `sessionStorage`: `boot_shown = true` → skip automatico ai reload.
- Skippa a qualsiasi evento `keydown` o `click`.

---

## 5. Animazioni e Motion

| Evento | Animazione | Durata | Easing |
|---|---|---|---|
| Caricamento step | Fade-in da `opacity:0` | 400ms | `ease-out` |
| Transizione step (successo) | Glitch + fade | 600ms | custom |
| Errore input | Shake orizzontale | 300ms | `ease-in-out` |
| Flash errore | Background flash rosso | 400ms | `linear` |
| Flash successo | Background flash verde | 300ms | `linear` |
| Typewriter text | Carattere per carattere | 30ms/char | `linear` |
| Reveal finale | Sequenza composita | ~4000ms | custom |
| Countdown | Aggiornamento tick | 1000ms | `step-start` |

**Principio**: le animazioni NON devono mai essere di puro intrattenimento. Ogni animazione deve rinforzare la narrazione (decrittazione, accesso, errore di sistema).

**Accessibilità**: rispettare `prefers-reduced-motion`. Se attivo: eliminare glitch e shake, mantenere solo fade-in/out e transizioni opacity.

---

## 6. Responsive Behavior

**Mobile-first**: i CSS sono scritti per mobile come baseline, con breakpoint che estendono per schermi più grandi.

| Breakpoint | Layout |
|---|---|
| `< 640px` (mobile — baseline) | Contenuto full-width, padding laterale 20px, input e button stacked verticalmente, touch target minimo 44px |
| `640px – 1023px` (tablet) | Contenuto centrato, max-width 560px, stesso layout stacked |
| `>= 1024px` (desktop) | Contenuto centrato, max-width 680px, input inline con button |

**Touch specifics**:
- Il campo input ha `font-size: 16px` minimo su mobile per prevenire lo zoom automatico di iOS.
- Il pulsante submit ha `min-height: 48px` e `min-width: 120px`.
- Nessun elemento hover-only — tutti gli stati interattivi devono funzionare con tap.
- Il tasto Invio della tastiera virtuale fa submit (attributo `enterKeyHint="send"` sull'input).

Il mobile è il target primario (traffico da Meta Ads). L'esperienza deve essere identicamente curata su entrambe le piattaforme.

---

## 7. Stato dell'Applicazione (Client)

Il client gestisce solo stato UI effimero — nessuna logica di progressione lato client.

| Stato | Storage | Descrizione |
|---|---|---|
| `progress_token` | `sessionStorage` | JWT emesso dal server per lo step corrente |
| `boot_shown` | `sessionStorage` | Flag per non ripetere la boot sequence |
| `attempt_count` | In-memory (React state) | Contatore tentativi falliti (reset a reload) |
| `lockout_until` | `sessionStorage` | Timestamp fine blocco (sincronia con server) |

`sessionStorage` è scelto su `localStorage` per limitare la persistenza: alla chiusura del tab, il token viene perso e l'utente deve ricominciare (rinforza il senso di urgenza ed esclusività).

> Nota di sicurezza: il server valida sempre il token indipendentemente da ciò che c'è nel client. Il `sessionStorage` è solo per la UX (evitare richieste inutili), non per la sicurezza.

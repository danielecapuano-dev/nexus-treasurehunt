---
name: Nexus Treasure Hunt
description: Time-as-resource digital treasure hunt — ethereal particle aesthetic concealing a brand reveal
colors:
  void-substrate: "#07070f"
  time-surface: "#0e0e1a"
  sand-particle: "#4F8EF7"
  sand-glow: "#4F8EF730"
  flow-text: "#e2e8f0"
  muted-chrome: "#4a5568"
  grid-line: "#1a1a2e"
  denied-signal: "#ff3333"
  denied-glow: "#ff333320"
typography:
  heading:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "clamp(24px, 3.5vw, 32px)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.8
  mono-input:
    fontFamily: "JetBrains Mono, Courier New, monospace"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  mono-chrome:
    fontFamily: "JetBrains Mono, Courier New, monospace"
    fontSize: "11px"
    fontWeight: 400
    letterSpacing: "0.12em"
rounded:
  none: "0px"
  soft: "4px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "24px"
  xl: "40px"
  xxl: "48px"
components:
  password-input:
    backgroundColor: "transparent"
    textColor: "{colors.flow-text}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  password-input-focus:
    backgroundColor: "transparent"
    borderColor: "{colors.sand-particle}"
    boxShadow: "0 0 12px {colors.sand-glow}"
  password-input-error:
    backgroundColor: "transparent"
    textColor: "{colors.denied-signal}"
    boxShadow: "0 0 8px {colors.denied-glow}"
  submit-btn:
    backgroundColor: "transparent"
    textColor: "{colors.muted-chrome}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  submit-btn-hover:
    textColor: "{colors.sand-particle}"
  cta-btn:
    backgroundColor: "{colors.sand-particle}"
    textColor: "#ffffff"
    rounded: "{rounded.soft}"
    padding: "14px 28px"
  code-box:
    backgroundColor: "{colors.time-surface}"
    textColor: "{colors.sand-particle}"
    rounded: "{rounded.none}"
    padding: "24px"
---

# Design System: Nexus Treasure Hunt

## 1. Overview

**Creative North Star: "Sabbia Viva"**

Ogni granulo che cade è un secondo che non torni. Questa interfaccia non è un puzzle da risolvere — è un promemoria che stai spendendo tempo per trovare qualcosa che vale. Il tempo è l'unica risorsa che non puoi acquistare, accumulare o cedere: puoi solo scegliere come usarla.

La logica visiva è quella di un campo di particelle luminose che scorrono verso il basso senza sosta. Il fondo è quasi-nero con una sottile tinta blu — la stessa frequenza cromatica del brand che si rivelerà alla fine. Le particelle non sono decorazione: sono tempo che passa. La loro densità aumenta step dopo step, e l'utente percepisce l'urgenza crescere senza che nulla glielo dica esplicitamente.

Il reveal non è una sorpresa cromatica — il blu era già lì, in ogni granulo, dall'inizio. È una risoluzione.

L'estetica è eterea, non brutale. Dove il brutale rimuove per intimidire, questo sistema rimuove per lasciare spazio al flusso. Il testo non appare: affiora. Le transizioni non glitchano: scorrono. L'interfaccia si comporta come il tempo: continua, direzionale, senza rimpianti.

Il sistema esplicitamente rifiuta: estetica terminal/hacker (verde fosfor, mono ovunque, glitch), SaaS landing warmth (hero sections, rounded cards, gradient accents), qualsiasi cosa che suggerisca che il tempo sia abbondante o recuperabile.

**Caratteristiche chiave:**
- Particelle blu luminose su void quasi-nero — il brand nascosto in piena vista
- Tipografia mista: Inter per i contenuti narrativi, JetBrains Mono solo per codici e input
- Urgenza progressiva: le particelle accelerano ad ogni step
- Scarsità visibile: counter e barra di deplezione in tempo reale
- Motion come flusso, non come errore: le transizioni sono versamenti di sabbia, non crash di sistema
- Reveal come inversione: le particelle si fermano, il buio si apre, il prodotto emerge

---

## 2. Colors: La Palette del Tempo

Un void con tinta blu impercettibile, un solo accento luminoso — lo stesso blu del brand finale — e un vocabolario binario di stato.

### Primary
- **Sand Particle** (`#4F8EF7`): L'unico colore. Calibrato sull'esatto blu del brand NexusAI estratto dalla landing — questo garantisce che al reveal il cervello riconosca la frequenza senza saperla nominare. Usato per: particelle, focus state input, link attivi, codice sconto, logo al reveal. Ogni occorrenza di questo colore è un granulo di tempo che ha trovato forma.

> **Nota implementativa:** Estrarre l'hex esatto dal brand NexusAI (usenexus.tech) e aggiornare questo token prima del deploy. Il principio — stesso blu del brand — è invariante; il valore esatto si calibra sul sorgente.

### Status
- **Denied Signal** (`#ff3333`): Stato di errore, esclusivamente. Input shake e glow su risposta errata, messaggi di errore, countdown lockout. Mai decorativo.
- **Denied Glow** (`#ff333320`): Alone di minaccia. `box-shadow` dietro l'input in stato di errore. A ~12% opacity suggerisce rifiuto senza dominare.

### Neutral
- **Void Substrate** (`#07070f`): Background principale. Nero con tinta blu minima — non `#000000`, che sembrerebbe una scelta di design. Non `#080808` del sistema precedente: la tinta blu è intenzionale, crea la sensazione che le particelle appartengano allo spazio.
- **Time Surface** (`#0e0e1a`): Card e container. Un tono sopra il void, con la stessa tinta blu. L'elevazione è tonale: profondità senza ombre.
- **Flow Text** (`#e2e8f0`): Testo corpo ed enigma. Quasi-bianco con tinta fredda — coerente con il sistema cromatico, mai caldo.
- **Muted Chrome** (`#4a5568`): Chrome UI: placeholder, footer, bottone submit a riposo, counter scarsità secondario. Leggibile se cercato, invisibile se ignorato.
- **Grid Line** (`#1a1a2e`): Bordi strutturali. Blu scurissimo — quasi identico al void, ma leggermente blu. Suggerisce struttura senza dichiararla.
- **Sand Glow** (`#4F8EF730`): Alone diffuso. `box-shadow` dietro input in focus e come fill hover dei bottoni outline. A ~19% opacity l'elemento è vivo.

### Regole Nominate
**La Regola del Blu Unico.** Un solo colore porta tutto il significato. Ogni affordance interattiva, ogni conferma, ogni stato attivo passa per `sand-particle`. Un secondo accento — anche neutro — spaccherebbe la coerenza del sistema e diluirebbe la connessione nascosta col brand.

**La Regola del Binario di Stato.** Il colore codifica esattamente due stati: accesso concesso (Sand Particle) e accesso negato (Denied Signal). Nessun giallo di warning, nessun viola informativo. La palette è un sistema di permessi.

**La Regola della Tinta.** Il void non è nero puro. La tinta blu `#07070f` è intenzionale e non va mai sostituita con `#000000` o `#080808`. È il colore del tempo prima che sia misurabile.

---

## 3. Typography

**Font narrativo:** Inter (Google Fonts o self-hosted)
**Font tecnico:** JetBrains Mono (self-hosted woff2)
**Fallback sans:** system-ui, -apple-system, sans-serif
**Fallback mono:** Courier New, monospace

**Principio:** La divisione del font non è decorativa — è semantica. Inter porta il contenuto umano: enigmi, narrativa, istruzioni. JetBrains Mono porta il contenuto macchina: input password, codici, chrome di sistema. Questa distinzione dice all'utente cosa è scritto dall'autore del puzzle e cosa è output del sistema.

### Gerarchia

- **Heading** (Inter 700, 24–32px, -0.01em letter-spacing): Titolo degli step, heading del reveal, nome brand. Elegante, non freddo. Il negative letter-spacing distingue i titoli dal body senza ricorrere al maiuscolo obbligatorio.
- **Body** (Inter 400, 16px, 1.8 line-height): Testo enigma, copia narrativa, istruzioni. Il typewriter può scrivere carattere per carattere a questa dimensione — il ritmo conta. Max-width ~680px, ~65 caratteri per riga.
- **Mono Input** (JetBrains Mono 400, 16px): Input password, codice sconto nella code-box, qualsiasi stringa che l'utente deve copiare o digitare. Minimum 16px assoluto — previene zoom automatico iOS.
- **Mono Chrome** (JetBrains Mono 400, 11px, 0.12em letter-spacing, uppercase): Footer, counter scarsità, label sezioni, skip hint. Compressione massima dell'informazione — esiste per riempire il chrome senza competere col contenuto.

### Regole Nominate
**La Regola della Divisione Semantica.** Inter per contenuto umano, Mono per output macchina. Non usare Mono per testi narrativi, non usare Inter per input o codici. La distinzione porta significato — non è una scelta stilistica.

**La Regola del Mono Chrome.** Tutto il chrome UI (label, bottoni, footer, counter) usa `text-transform: uppercase` e letter-spacing ≥0.08em quando in JetBrains Mono. I titoli e il corpo in Inter non usano uppercase — appartengono alla voce umana del puzzle.

---

## 4. Particle System

Il cuore del sistema. Le particelle sono il tempo: visibili, direzionali, non recuperabili.

### Specifiche Tecniche
- **Implementazione:** Canvas 2D API — niente WebGL, niente librerie di particle system. Performance-first su mobile.
- **Dimensioni:** 1–3px di diametro, randomizzazione uniforme
- **Colore:** `sand-particle` con opacità variabile (0.4–0.9) per effetto profondità
- **Drift orizzontale:** ±0.3px per frame, randomizzato — le particelle non cadono in linea retta
- **Z-index:** sotto il contenuto, sopra il void — mai davanti ai testi o agli input

### Urgenza Progressiva

| Step | Densità | Velocità | Opacità media |
|---|---|---|---|
| Landing / Boot | 30 particelle | 0.6× | 50% |
| Step 1 | 45 particelle | 1.0× | 60% |
| Step 2 | 60 particelle | 1.4× | 72% |
| Step 3 | 75 particelle | 1.7× | 82% |
| Step 4+ | 90 particelle | 2.0× | 90% |
| Reveal | — | — | dissolvenza verso l'alto 800ms |

La transizione tra step include una interpolazione di 2 secondi verso i nuovi valori — il cambiamento è percepibile ma non brusco.

### Comportamento al Reveal
Quando la brand reveal si attiva: le particelle decelerano in 400ms fino a fermarsi, poi in 800ms dissolvono verso l'alto (`opacity: 0; translateY(-20px)`). Il void si schiarisce leggermente mentre il contenuto del reveal emerge. Il tempo non scorre più — l'utente ha trovato come usarlo.

### Performance
- Particle count ridotto a metà su `prefers-reduced-motion: reduce`
- Pausa animazione quando la tab è in background (`document.visibilityState`)
- Canvas ridimensionato con `devicePixelRatio` per display retina

---

## 5. Scarcity System

La scarsità dei 100 codici è visibile, non nascosta. Rinforza la metafora: anche i posti sono una risorsa limitata.

### Depletion Bar
Linea orizzontale da 2px nella parte superiore della viewport (sotto l'header). Si depleta da destra a sinistra in proporzione ai codici rimanenti. Colore: `sand-particle` a piena intensità. Nessun label diretto sulla barra — il counter testuale è separato.

- Sotto 50% rimasti: la barra pulsa lentamente (opacity 0.7→1.0, 2s loop)
- Sotto 20% rimasti: la velocità delle particelle aumenta di 0.2× per tutti gli utenti attivi, al prossimo render frame

### Counter Testuale
Posizionato nell'header, allineato a destra. Formato: `[87 / 100 ACCESSI RIMASTI]` in Mono Chrome (`muted-chrome`). Quando sotto 20%: colore vira verso `sand-particle`.

Il counter è aggiornato in tempo reale via polling leggero (ogni 30s) o via SSE se disponibile.

### Stato Esaurito
Quando `MAX_CODES` è raggiunto: le particelle si fermano immediatamente (il tempo è finito per davvero). La schermata alternativa nel reveal usa la stessa estetica ma con il counter bloccato a `0 / 100`.

---

## 6. Elevation

Nessuna box-shadow tradizionale. La profondità viene da tre fonti: toni (`#07070f` → `#0e0e1a`), glow (emissione di luce, non occlusione), e il layer delle particelle che crea profondità percettiva.

### Vocabolario Glow
- **Sand Focus Glow** (`box-shadow: 0 0 12px #4F8EF730`): Input in focus. Il campo si illumina — il sistema attende input.
- **Denied Glow** (`box-shadow: 0 0 8px #ff333320`): Input in errore. Il campo irradia rifiuto.
- **Logo Emission** (`text-shadow: 0 0 24px #4F8EF740`): Logo al reveal. Il nome splende come se avesse sempre contenuto questa luce.
- **Code Emission** (`text-shadow: 0 0 16px #4F8EF750`): Codice sconto. L'elemento più luminoso dello schermo al momento culminante.

### Regole Nominate
**La Regola Flat-By-Default.** Le superfici sono tonalmente piatte a riposo. Il glow appare solo come risposta diretta allo stato: focus, errore, reveal. Nessuna decorazione con box-shadow.

---

## 7. Components

Tutti i componenti condividono due invarianti: JetBrains Mono esclusivamente per testo tecnico/input, `background: transparent` a riposo. Il `border-radius: 0` rimane per le superfici tecniche (input, code-box); i bottoni CTA al reveal possono usare `border-radius: 4px` per segnalare che il contesto è cambiato.

### Password Input
Superficie di interazione primaria. Non è più una command line — è un campo che aspetta.
- **Shape:** 0px radius, 1px solid `#1a1a2e` border
- **Font:** JetBrains Mono 16px, `flow-text`
- **Focus:** Border → `sand-particle`, `box-shadow: 0 0 12px #4F8EF730`, transition 200ms ease
- **Error:** Border → `denied-signal`, `box-shadow: 0 0 8px #ff333220`, shake animation (translateX ±8px, 300ms)
- **Disabled:** Opacity 0.3, pointer-events none
- **Placeholder:** `muted-chrome`
- **Nessun prompt prefix `>`** — rimosso, non appartiene a questa estetica

### Submit Button
- **Layout mobile:** Integrato nell'input wrapper, destra, separato da 1px `grid-line`
- **Layout desktop:** Elemento separato, 1px `grid-line` border
- **Label:** `[ ACCEDI ]` o `[ INVIA ]` — Mono Chrome, uppercase
- **Idle:** `muted-chrome`
- **Hover:** `sand-particle`, border → `sand-particle`
- **Touch target:** min-height 48px, min-width 96px

### Outline Button
Azione secondaria: copia codice, apri PDF.
- **Shape:** 0px radius, 1px solid `sand-particle`
- **Idle:** background transparent, testo `sand-particle`
- **Hover:** `background: sand-glow` — il bottone si illumina dall'interno, 150ms ease

### CTA Button (reveal only)
L'unico bottone filled. Appare una volta sola al reveal.
- **Fill:** `sand-particle` background, `#ffffff` testo
- **Border-radius:** 4px — il primo arrotondamento nell'intero sistema. Segnala che il contesto è cambiato.
- **Typography:** Inter 700, 14px, 0.04em letter-spacing
- **Touch target:** min-height 48px
- **Hover:** Opacity 0.88

### Code Box
- **Shape:** 0px radius, 1px solid `grid-line`
- **Background:** `time-surface`
- **Font:** JetBrains Mono per il codice, `sand-particle`, `code-emission` text-shadow
- **Padding:** 24px

### Attachment Viewer
- **Border:** 1px dashed `grid-line` — il tratteggio segnala presenza condizionale
- **Background:** `time-surface`
- **Padding:** 20px

### Boot Sequence
Rimane come rituale di inizializzazione, ma cambia carattere.
- **Layout:** Position fixed, full-screen, `void-substrate`, flex column centrato, max-width 680px
- **Contenuto:** Non più stringhe di sistema — frasi brevi sul tempo. Es: `"il tempo è l'unica risorsa che non puoi acquistare."` → `"ogni secondo speso qui è una scelta."` → `"sei sicuro di voler continuare?"`
- **Line reveal:** opacity 0→1, translateY 6px→0, 300ms ease-out, staggered 400ms
- **Cursor:** 2px × 1em underline, `sand-particle`, 600ms ease-in-out blink — meno aggressivo del block cursor
- **Skip hint:** Bottom-right, Mono Chrome, `muted-chrome`, fade-in dopo 1.5s
- **Dismiss:** Qualsiasi keydown o tap

### Sand Transition (componente firma)
Sostituisce il Glitch Transition. Non è un crash di sistema — è il tempo che scorre da uno step all'altro.
- **Meccanismo:** Le particelle si addensano progressivamente verso il centro-basso dello schermo in 300ms, formando per un singolo frame (~16ms) una colonna verticale densa — la sagoma dell'orologio assente — poi si disperdono lateralmente rivelando il contenuto successivo in 400ms
- **Easing:** ease-in per l'addensamento, ease-out per la dispersione
- **Durata totale:** 700ms
- **Overlay:** Nessuno — la transizione avviene nel canvas delle particelle stesse
- **Reduced motion:** fade-in semplice da opacity 0, 300ms

### EnigmaText
- **Body:** Inter 16px, `flow-text`, 1.8 line-height, `white-space: pre-wrap`
- **Titolo step:** Inter 700, 24–28px, `flow-text`, heading gerarchia
- **Typewriter cursor:** 2px × 1em underline, `sand-particle`, 600ms blink — coerente col Boot Sequence

---

## 8. Do's and Don'ts

### Do:
- **Do** usare `sand-particle` come unico accento. Ogni altra token è substrate, neutrale, o segnale di stato.
- **Do** animare come risposta al flusso del tempo, mai per intrattenimento. Le particelle scorrono sempre, le transizioni versano sabbia, il typewriter scrive — niente esiste senza una ragione diegetica.
- **Do** usare Inter per contenuto narrativo e JetBrains Mono per contenuto tecnico. La distinzione porta significato semantico.
- **Do** mantenere la tinta blu nel void (`#07070f`, `#0e0e1a`, `#1a1a2e`). È la connessione cromatica nascosta col brand. Non sostituire con nero puro.
- **Do** rispettare `prefers-reduced-motion`: ridurre le particelle a metà, eliminare la sand transition, preservare solo i fade-in di opacità.
- **Do** enforziare `font-size: 16px` minimo su tutti gli input mobile.
- **Do** mantenere il contenuto su `max-width: 680px` centrato — il canale stretto fa sentire il tempo che passa intorno, non il vuoto.
- **Do** usare `font-variant-numeric: tabular-nums` sul counter scarsità e qualsiasi sequenza numerica.
- **Do** aggiornare l'hex di `sand-particle` sull'esatto blu NexusAI prima del deploy.

### Don't:
- **Don't** usare verde fosfor (`#00ff88`) o qualsiasi altro colore non presente nella palette. Il sistema è stato costruito per un rivelazione cromatica specifica.
- **Don't** usare `border-radius` sugli input e le superfici tecniche. Il `4px` è concesso esclusivamente al CTA button nel reveal — non prima, non altrove.
- **Don't** usare l'estetica terminal: nessun prompt prefix `>`, nessun glitch, nessuno sfondo `#0f0f0f` con testo verde. Quel sistema è stato sostituito integralmente.
- **Don't** usare font multipli oltre Inter + JetBrains Mono. Nessun serif, nessun display, nessun icon font.
- **Don't** usare glassmorphism (`backdrop-filter: blur`). Gli overlay sono solidi: `rgba(7,7,15,0.88)`.
- **Don't** usare box-shadow per elevazione. Solo tonal layering e glow di stato.
- **Don't** rivelare il brand NexusAI, nomi di feature, o qualsiasi CTA verso il prodotto prima che il reveal si attivi.
- **Don't** usare bounce, spring, o elastic easing. `ease-out` per arrivi di contenuto, `ease-in` per addensamento particelle, `ease-in-out` per il blink del cursor. Il movimento è flusso, non rimbalzo.
- **Don't** aggiungere separatori decorativi orizzontali o elementi che leggono come "design element" piuttosto che "struttura". I bordi `grid-line` sono strutturali.
- **Don't** cambiare il comportamento delle particelle senza aggiornare tutti e quattro i valori della tabella urgenza progressiva (densità, velocità, opacità, interpolazione). Cambiarli disgiuntamente rompe la coerenza dell'urgenza percepita.
